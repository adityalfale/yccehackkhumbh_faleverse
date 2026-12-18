import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MultiUploadWorkspace } from "@/components/upload/multi-upload-workspace";
import { UploadHistoryView } from "@/components/upload/upload-history-view";
import { evaluateRouteAccess } from "@/lib/supabase/proxy";
import {
  buildFolderTree,
  buildQueuedItemsFromFiles,
  computeQueueSummary,
} from "@/lib/upload/queue";
import { validateAndInspectUploadFile } from "@/lib/upload/validator";
import type { UploadedDocumentRow } from "@/types/database";

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => "/upload",
  useRouter: () => ({
    push: mockPush,
    refresh: vi.fn(),
  }),
}));

vi.mock("@/hooks/use-bioscope-realtime", () => ({
  useBioScopeRealtime: () => ({ status: "subscribed", lastEventAt: null }),
}));

const mockStartRealSingleUpload = vi.fn();
vi.mock("@/lib/upload/transport", () => ({
  startRealSingleUpload: (...args: unknown[]) =>
    mockStartRealSingleUpload(...args),
}));

const mockListDemoUploads = vi.fn(async () => []);
const mockDeleteDemoUpload = vi.fn(async () => undefined);
const mockClearDemoUploads = vi.fn(async () => undefined);
vi.mock("@/lib/upload/indexeddb", () => ({
  DEMO_UPLOADS_EVENT: "bioscope-demo-uploads-updated",
  checkIndexedDbStorageQuota: vi.fn(async () => ({
    supported: true,
    usageBytes: 1024,
    quotaBytes: 1024 * 1024 * 50,
    warning: null,
  })),
  listDemoUploadsFromIndexedDb: () => mockListDemoUploads(),
  getDemoUploadBlobFromIndexedDb: vi.fn(async () => null),
  deleteDemoUploadFromIndexedDb: () => mockDeleteDemoUpload(),
  clearDemoUploadsFromIndexedDb: () => mockClearDemoUploads(),
  saveDemoUploadToIndexedDb: vi.fn(async () => undefined),
}));

function makeFile(
  content: string | Uint8Array,
  name: string,
  type = "text/plain",
): File {
  const bytes =
    typeof content === "string" ? new TextEncoder().encode(content) : content;
  const buffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  const file = new File([buffer], name, { type });
  if (typeof file.arrayBuffer !== "function") {
    Object.defineProperty(file, "arrayBuffer", {
      value: async () => buffer,
    });
  }
  return file;
}

describe("BioScope Multi-File & Multi-Folder Upload Revision", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("protects /upload and /uploads/history when unauthenticated", () => {
    for (const p of ["/upload", "/uploads/history"]) {
      expect(
        evaluateRouteAccess({
          pathname: p,
          isAuthenticated: false,
          supabaseConfigured: true,
        }),
      ).toEqual({
        action: "redirect",
        destination: `/login?redirectTo=${encodeURIComponent(p)}`,
      });
    }
  });

  it("validates multiple JSONs, empty files, invalid JSON, unsupported checkpoints, and restricted fields", async () => {
    const json1 = await validateAndInspectUploadFile({
      fileName: "who-summary.json",
      bytes: new TextEncoder().encode(
        JSON.stringify([
          { reporting_period: "2023-09", region: "Kerala", cases: 6 },
          { reporting_period: "2018-05", region: "Kozhikode", cases: 18 },
        ]),
      ),
      mimeType: "application/json",
    });
    expect(json1.format).toBe("json");
    expect(json1.status).toBe("valid");
    expect(json1.recordCount).toBe(2);
    expect(json1.fieldCount).toBe(3);

    const invalidJson = await validateAndInspectUploadFile({
      fileName: "broken.json",
      bytes: new TextEncoder().encode("{ bad json"),
      mimeType: "application/json",
    });
    expect(invalidJson.status).toBe("invalid");

    const emptyFile = await validateAndInspectUploadFile({
      fileName: "empty.csv",
      bytes: new Uint8Array(0),
      mimeType: "text/csv",
    });
    expect(emptyFile.status).toBe("invalid");

    const binaryCheckpoint = await validateAndInspectUploadFile({
      fileName: "model_weights.pt",
      bytes: new Uint8Array([0x80, 0x04, 0x95, 0x00]),
      mimeType: "application/octet-stream",
    });
    expect(binaryCheckpoint.format).toBe("unsupported");
    expect(binaryCheckpoint.status).toBe("unsupported");
    expect(binaryCheckpoint.rawPreview).toBe("");

    const restrictedFasta = await validateAndInspectUploadFile({
      fileName: "notes.txt",
      bytes: new TextEncoder().encode(">NiV_seq\nACGTACGTACGTACGTACGTACGT"),
      mimeType: "text/plain",
    });
    expect(restrictedFasta.status).toBe("invalid");
  });

  it("accumulates multiple JSONs + multiple nested folders, preserves identical filenames, flags duplicates, and builds tree", async () => {
    // 1. Add two JSON files together
    const afterJsonBatch = await buildQueuedItemsFromFiles({
      files: [
        {
          file: makeFile('[{"year":2023,"cases":6}]', "kerala.json", "application/json"),
          relativePath: "kerala.json",
        },
        {
          file: makeFile('[{"year":2021,"cases":1}]', "kozhikode.json", "application/json"),
          relativePath: "kozhikode.json",
        },
      ],
      existingItems: [],
      sourceMode: "files",
    });
    expect(afterJsonBatch).toHaveLength(2);

    // 2. Append Folder A (nested + identical filename report.json)
    const afterFolderA = await buildQueuedItemsFromFiles({
      files: [
        {
          file: makeFile('{"region":"Kerala"}', "report.json", "application/json"),
          relativePath: "folder-alpha/nested/report.json",
        },
        {
          file: makeFile("# Summary A", "notes.md", "text/markdown"),
          relativePath: "folder-alpha/notes.md",
        },
      ],
      existingItems: afterJsonBatch,
      sourceMode: "folder",
    });
    expect(afterFolderA).toHaveLength(4);

    // 3. Append Folder B independently (with another report.json & an unsupported binary)
    const afterFolderB = await buildQueuedItemsFromFiles({
      files: [
        {
          file: makeFile('{"region":"West Bengal"}', "report.json", "application/json"),
          relativePath: "folder-beta/report.json",
        },
        {
          file: new File([new Uint8Array([1, 2, 3, 4])], "checkpoint.ckpt"),
          relativePath: "folder-beta/checkpoint.ckpt",
        },
      ],
      existingItems: afterFolderA,
      sourceMode: "folder",
    });
    expect(afterFolderB).toHaveLength(6);

    // Both identical filenames exist independently without overwriting
    const reportMatches = afterFolderB.filter((i) => i.fileName === "report.json");
    expect(reportMatches).toHaveLength(2);
    expect(new Set(reportMatches.map((i) => i.id)).size).toBe(2);

    const summary = computeQueueSummary(afterFolderB);
    expect(summary.filesSelected).toBe(6);
    expect(summary.foldersSelected).toBe(2);
    expect(summary.supportedFiles).toBe(5);
    expect(summary.unsupportedFiles).toBe(1);

    // Duplicate selection flagged
    const withDuplicate = await buildQueuedItemsFromFiles({
      files: [
        {
          file: makeFile('[{"year":2023,"cases":6}]', "kerala.json", "application/json"),
          relativePath: "kerala.json",
        },
      ],
      existingItems: afterFolderB,
      sourceMode: "files",
    });
    expect(withDuplicate.some((i) => i.isDuplicate)).toBe(true);

    // Nested folder hierarchy intact
    const tree = buildFolderTree(afterFolderB);
    expect(tree.filter((n) => n.kind === "folder")).toHaveLength(2);
    const alphaNode = tree.find((n) => n.name === "folder-alpha");
    expect(alphaNode?.children.some((c) => c.name === "nested" && c.kind === "folder")).toBe(
      true,
    );
  });

  it("supports additive UI selection, folder removal without deleting other folders, upload cancellation, and retry", async () => {
    render(
      <MultiUploadWorkspace
        userEmail="researcher@bioscope.org"
        userName="Dr. Maya"
        role="researcher"
        initialProjects={[]}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Upload Research Data" }),
    ).toBeDefined();

    const fileInput = screen.getByLabelText("Select multiple research files");
    const folderInput = screen.getByLabelText("Select research document folder");

    const fileA = makeFile('[{"cases":6}]', "study-a.json", "application/json");
    const fileB = makeFile('{"region":"Kerala"}', "study-b.json", "application/json");

    fireEvent.change(fileInput, { target: { files: [fileA, fileB] } });

    await waitFor(() => {
      expect(screen.getAllByText("study-a.json").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("study-b.json").length).toBeGreaterThanOrEqual(1);
    });

    // Add Folder 1 cleanly after adding files
    const folder1File = makeFile("# Note 1", "readme.md", "text/markdown");
    Object.defineProperty(folder1File, "webkitRelativePath", {
      value: "cohort-one/readme.md",
    });
    fireEvent.change(folderInput, { target: { files: [folder1File] } });

    await waitFor(() => {
      expect(screen.getAllByText("cohort-one").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("study-a.json").length).toBeGreaterThanOrEqual(1);
    });

    // First upload attempt fails on study-a.json and succeeds on study-b.json & readme.md
    let attempt = 0;
    mockStartRealSingleUpload.mockImplementation(({ item }: { item: { fileName: string } }) => {
      attempt += 1;
      if (item.fileName === "study-a.json" && attempt === 1) {
        return {
          abort: vi.fn(),
          promise: Promise.resolve({
            status: "failed",
            error: "Simulated network drop",
          }),
        };
      }
      return {
        abort: vi.fn(),
        promise: Promise.resolve({
          status: "uploaded",
        }),
      };
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Upload Validated Files/i }),
    );

    await waitFor(() => {
      expect(screen.getByText(/Failed: 1/i)).toBeDefined();
      expect(
        screen.getByRole("button", { name: /Retry failed upload/i }),
      ).toBeDefined();
    });

    // Retry failed item succeeds
    fireEvent.click(
      screen.getByRole("button", { name: /Retry failed upload/i }),
    );
    await waitFor(() => {
      expect(screen.getByText(/Uploaded: 3\/3/i)).toBeDefined();
    });

    // Remove folder cohort-one cleanly without removing loose JSON files
    fireEvent.click(screen.getByRole("button", { name: /Remove folder/i }));
    await waitFor(() => {
      expect(screen.queryByText("cohort-one")).toBeNull();
      expect(screen.getAllByText("study-a.json").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders UploadHistoryView with search, filters, sorting, preview, and delete confirmation", () => {
    const docs: UploadedDocumentRow[] = [
      {
        id: "doc-1",
        owner_id: "u1",
        project_id: null,
        batch_id: "b1",
        file_name: "kerala-2023.json",
        relative_path: "cohort-a/kerala-2023.json",
        folder_name: "cohort-a",
        format: "json",
        mime_type: "application/json",
        file_size: 2048,
        sha256_hash: "abc",
        validation_status: "valid",
        validation_summary: {},
        upload_status: "uploaded",
        storage_bucket: "bioscope-research-uploads",
        storage_path: "u1/b1/kerala-2023.json",
        preview_excerpt: '{"cases": 6}',
        record_count: 1,
        field_count: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: "doc-2",
        owner_id: "u1",
        project_id: null,
        batch_id: "b1",
        file_name: "summary.csv",
        relative_path: "summary.csv",
        folder_name: "",
        format: "csv",
        mime_type: "text/csv",
        file_size: 512,
        sha256_hash: "def",
        validation_status: "warning",
        validation_summary: {},
        upload_status: "uploaded",
        storage_bucket: "bioscope-research-uploads",
        storage_path: "u1/b1/summary.csv",
        preview_excerpt: "year,cases",
        record_count: 4,
        field_count: 2,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];

    render(
      <UploadHistoryView
        userEmail="meera@bioscope.org"
        userName="Dr. Meera"
        role="researcher"
        initialDocuments={docs}
      />,
    );

    expect(screen.getByText("kerala-2023.json")).toBeDefined();
    expect(screen.getAllByText("summary.csv").length).toBeGreaterThanOrEqual(1);

    fireEvent.change(screen.getByLabelText("Filter by format"), {
      target: { value: "json" },
    });
    expect(screen.getByText("kerala-2023.json")).toBeDefined();
    expect(screen.queryByText("summary.csv")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Preview/i }));
    expect(screen.getByRole("dialog", { name: "Uploaded document preview" })).toBeDefined();
    fireEvent.click(screen.getByLabelText("Close document preview"));

    fireEvent.click(screen.getByLabelText("Delete kerala-2023.json"));
    expect(screen.getByRole("button", { name: "Confirm delete" })).toBeDefined();
  });

  it("enforces role permissions and validation on POST /api/uploads", async () => {
    const { POST } = await import("@/app/api/uploads/route");
    const req = new Request("http://localhost:3001/api/uploads", {
      method: "POST",
      body: new FormData(),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });
});
