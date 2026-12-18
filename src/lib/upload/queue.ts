import {
  DEFAULT_UPLOAD_LIMITS,
  type SupportedUploadFormat,
  type UploadItemProgressStatus,
  type UploadLimitsConfig,
  type UploadValidationStatus,
} from "@/lib/upload/limits";
import {
  type InspectedFileResult,
  sanitizeRelativePath,
  validateAndInspectUploadFile,
} from "@/lib/upload/validator";

export interface QueuedUploadItem {
  id: string;
  file: File;
  fileName: string;
  relativePath: string;
  folderId: string | null;
  folderName: string | null;
  fileSize: number;
  mimeType: string;
  format: SupportedUploadFormat | "unsupported";
  validationStatus: UploadValidationStatus;
  errors: string[];
  warnings: string[];
  isDuplicate: boolean;
  uploadStatus: UploadItemProgressStatus;
  progressPercent: number;
  uploadError: string | null;
  inspection: InspectedFileResult;
}

export interface FolderTreeNode {
  key: string;
  name: string;
  path: string;
  kind: "folder" | "file";
  folderId?: string;
  itemId?: string;
  fileCount: number;
  totalSize: number;
  children: FolderTreeNode[];
}

export interface QueueSummaryStats {
  filesSelected: number;
  foldersSelected: number;
  supportedFiles: number;
  unsupportedFiles: number;
  totalSizeBytes: number;
  validationErrorCount: number;
}

function makeQueueItemId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `upl-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Normalizes and validates newly added File objects while preserving existing queued files/folders.
 */
export async function buildQueuedItemsFromFiles(params: {
  files: Array<{ file: File; relativePath?: string }>;
  existingItems: QueuedUploadItem[];
  sourceMode: "files" | "folder";
  explicitFolderId?: string;
  limits?: UploadLimitsConfig;
}): Promise<QueuedUploadItem[]> {
  const {
    files,
    existingItems,
    sourceMode,
    explicitFolderId,
    limits = DEFAULT_UPLOAD_LIMITS,
  } = params;

  const created: QueuedUploadItem[] = [];
  const generatedFolderBatchId =
    explicitFolderId ?? `folder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  for (const entry of files) {
    const file = entry.file;
    const rawRel =
      entry.relativePath ||
      (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
      file.name;
    const pathCheck = sanitizeRelativePath(rawRel, file.name);
    const normalizedPath = pathCheck.normalized;

    const segments = normalizedPath.split("/");
    const hasFolderSegments = sourceMode === "folder" || segments.length > 1;
    const rootFolderName = hasFolderSegments ? segments[0] : null;
    const folderId = rootFolderName
      ? `${generatedFolderBatchId}:${rootFolderName}`
      : null;

    const ab = await file.arrayBuffer();
    const inspection = await validateAndInspectUploadFile({
      fileName: file.name,
      relativePath: normalizedPath,
      mimeType: file.type,
      bytes: new Uint8Array(ab),
      limits,
    });

    created.push({
      id: makeQueueItemId(),
      file,
      fileName: file.name,
      relativePath: normalizedPath,
      folderId,
      folderName: rootFolderName,
      fileSize: file.size,
      mimeType: file.type || "application/octet-stream",
      format: inspection.format,
      validationStatus: inspection.status,
      errors: [...inspection.errors],
      warnings: [...inspection.warnings],
      isDuplicate: false,
      uploadStatus: "pending",
      progressPercent: 0,
      uploadError: null,
      inspection,
    });
  }

  return recomputeQueueValidation([...existingItems, ...created], limits);
}

/**
 * Re-evaluates queue-wide limits (combined size, file count) and duplicate detections without mutating file content.
 */
export function recomputeQueueValidation(
  items: QueuedUploadItem[],
  limits: UploadLimitsConfig = DEFAULT_UPLOAD_LIMITS,
): QueuedUploadItem[] {
  const seenPathAndHash = new Map<string, string>();
  const seenHashes = new Map<string, string>();
  const seenFilenames = new Map<string, number>();

  for (const item of items) {
    seenFilenames.set(
      item.fileName.toLowerCase(),
      (seenFilenames.get(item.fileName.toLowerCase()) ?? 0) + 1,
    );
  }

  let runningSize = 0;
  return items.map((item, idx) => {
    runningSize += item.fileSize;

    const errors = [...item.inspection.errors];
    const warnings = [...item.inspection.warnings];
    let isDuplicate = false;

    const pathKey = item.relativePath.toLowerCase();
    const contentKey = `${item.fileSize}:${item.inspection.sha256Hash}`;

    if (seenPathAndHash.has(pathKey)) {
      isDuplicate = true;
      warnings.push(
        `Duplicate relative path "${item.relativePath}" also appears earlier in queue.`,
      );
    } else {
      seenPathAndHash.set(pathKey, item.id);
      if (item.fileSize > 0 && seenHashes.has(contentKey)) {
        isDuplicate = true;
        warnings.push(
          `Identical file content matches "${seenHashes.get(contentKey)}" already in queue.`,
        );
      } else {
        seenHashes.set(contentKey, item.relativePath);
      }
    }

    if (
      (seenFilenames.get(item.fileName.toLowerCase()) ?? 0) > 1 &&
      !isDuplicate
    ) {
      warnings.push(
        `Another file named "${item.fileName}" exists in a different folder; both are preserved independently.`,
      );
    }

    if (idx >= limits.maxFileCount) {
      errors.push(
        `Exceeds maximum batch selection count (${limits.maxFileCount} files).`,
      );
    }

    if (runningSize > limits.maxCombinedSizeBytes && item.format !== "unsupported") {
      errors.push(
        `Combined queue size exceeds ${Math.round(limits.maxCombinedSizeBytes / (1024 * 1024))} MB limit.`,
      );
    }

    let nextStatus: UploadValidationStatus = item.inspection.status;
    if (item.format === "unsupported") {
      nextStatus = "unsupported";
    } else if (errors.length > 0) {
      nextStatus = "invalid";
    } else if (warnings.length > 0) {
      nextStatus = "warning";
    } else {
      nextStatus = "valid";
    }

    return {
      ...item,
      errors,
      warnings,
      isDuplicate,
      validationStatus: nextStatus,
    };
  });
}

export function computeQueueSummary(items: QueuedUploadItem[]): QueueSummaryStats {
  const folderIds = new Set<string>();
  let supportedFiles = 0;
  let unsupportedFiles = 0;
  let totalSizeBytes = 0;
  let validationErrorCount = 0;

  for (const item of items) {
    if (item.folderId) folderIds.add(item.folderId);
    if (item.format === "unsupported") {
      unsupportedFiles += 1;
    } else {
      supportedFiles += 1;
    }
    totalSizeBytes += item.fileSize;
    if (item.validationStatus === "invalid") {
      validationErrorCount += 1;
    }
  }

  return {
    filesSelected: items.length,
    foldersSelected: folderIds.size,
    supportedFiles,
    unsupportedFiles,
    totalSizeBytes,
    validationErrorCount,
  };
}

/**
 * Builds nested folder tree nodes keeping distinct folders separated by folderId root.
 */
export function buildFolderTree(items: QueuedUploadItem[]): FolderTreeNode[] {
  const rootMap = new Map<string, FolderTreeNode>();
  const looseFiles: FolderTreeNode[] = [];

  for (const item of items) {
    if (!item.folderId || !item.folderName) {
      looseFiles.push({
        key: `file:${item.id}`,
        name: item.fileName,
        path: item.relativePath,
        kind: "file",
        itemId: item.id,
        fileCount: 1,
        totalSize: item.fileSize,
        children: [],
      });
      continue;
    }

    let rootNode = rootMap.get(item.folderId);
    if (!rootNode) {
      rootNode = {
        key: `folder:${item.folderId}`,
        name: item.folderName,
        path: item.folderName,
        kind: "folder",
        folderId: item.folderId,
        fileCount: 0,
        totalSize: 0,
        children: [],
      };
      rootMap.set(item.folderId, rootNode);
    }

    rootNode.fileCount += 1;
    rootNode.totalSize += item.fileSize;

    const parts = item.relativePath.split("/");
    let currentChildren = rootNode.children;
    let builtPath = parts[0];

    for (let i = 1; i < parts.length; i++) {
      const seg = parts[i];
      builtPath = `${builtPath}/${seg}`;
      const isLeaf = i === parts.length - 1;

      if (isLeaf) {
        currentChildren.push({
          key: `file:${item.id}`,
          name: seg,
          path: item.relativePath,
          kind: "file",
          folderId: item.folderId,
          itemId: item.id,
          fileCount: 1,
          totalSize: item.fileSize,
          children: [],
        });
      } else {
        let subFolder = currentChildren.find(
          (c) => c.kind === "folder" && c.name === seg,
        );
        if (!subFolder) {
          subFolder = {
            key: `subfolder:${item.folderId}:${builtPath}`,
            name: seg,
            path: builtPath,
            kind: "folder",
            folderId: item.folderId,
            fileCount: 0,
            totalSize: 0,
            children: [],
          };
          currentChildren.push(subFolder);
        }
        subFolder.fileCount += 1;
        subFolder.totalSize += item.fileSize;
        currentChildren = subFolder.children;
      }
    }
  }

  return [...Array.from(rootMap.values()), ...looseFiles];
}

interface DropFileEntry {
  file: File;
  relativePath: string;
}

type WebkitEntryLike = {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  fullPath: string;
  file?: (cb: (f: File) => void, err?: (e: unknown) => void) => void;
  createReader?: () => {
    readEntries: (
      cb: (entries: WebkitEntryLike[]) => void,
      err?: (e: unknown) => void,
    ) => void;
  };
};

async function readEntryRecursively(
  entry: WebkitEntryLike,
  parentPath = "",
): Promise<DropFileEntry[]> {
  const relPath = parentPath ? `${parentPath}/${entry.name}` : entry.name;
  if (entry.isFile && entry.file) {
    return new Promise((resolve) => {
      entry.file!(
        (file) => resolve([{ file, relativePath: relPath }]),
        () => resolve([]),
      );
    });
  }
  if (entry.isDirectory && entry.createReader) {
    const reader = entry.createReader();
    const collected: DropFileEntry[] = [];
    const readAllChunks = async (): Promise<void> => {
      const batch = await new Promise<WebkitEntryLike[]>((resolve) => {
        reader.readEntries(
          (entries) => resolve(entries),
          () => resolve([]),
        );
      });
      if (batch.length === 0) return;
      for (const child of batch) {
        collected.push(...(await readEntryRecursively(child, relPath)));
      }
      await readAllChunks();
    };
    await readAllChunks();
    return collected;
  }
  return [];
}

/**
 * Extracts files and nested directory structures from drag-and-drop DataTransfer objects cleanly.
 */
export async function collectFilesFromDataTransfer(
  dataTransfer: DataTransfer,
): Promise<{ files: DropFileEntry[]; hasDirectories: boolean }> {
  const items = dataTransfer.items ? Array.from(dataTransfer.items) : [];
  const withEntry = items
    .map((item) => {
      const getter = (
        item as DataTransferItem & { webkitGetAsEntry?: () => WebkitEntryLike | null }
      ).webkitGetAsEntry;
      return typeof getter === "function" ? getter.call(item) : null;
    })
    .filter((entry): entry is WebkitEntryLike => entry !== null);

  if (withEntry.length > 0) {
    const hasDirectories = withEntry.some((e) => e.isDirectory);
    const out: DropFileEntry[] = [];
    for (const entry of withEntry) {
      out.push(...(await readEntryRecursively(entry)));
    }
    return { files: out, hasDirectories };
  }

  const fallbackFiles = Array.from(dataTransfer.files ?? []).map((file) => ({
    file,
    relativePath:
      (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
      file.name,
  }));
  return {
    files: fallbackFiles,
    hasDirectories: fallbackFiles.some((f) => f.relativePath.includes("/")),
  };
}
