import type { DemoSession } from "@/lib/demo/session";
import {
  type DemoStoredUploadRecord,
  saveDemoUploadToIndexedDb,
} from "@/lib/upload/indexeddb";
import { UPLOAD_STORAGE_BUCKET } from "@/lib/upload/limits";
import type { QueuedUploadItem } from "@/lib/upload/queue";
import type { Json, UploadedDocumentRow } from "@/types/database";

export interface SingleUploadHandle {
  abort: () => void;
  promise: Promise<{
    status: "uploaded" | "failed" | "cancelled";
    record?: UploadedDocumentRow;
    error?: string;
  }>;
}

/**
 * Executes a genuine file upload using XMLHttpRequest upload progress events for authenticated users,
 * or real ArrayBuffer + IndexedDB storage for isolated Demo Mode users.
 * Zero fake progress timers are used.
 */
export function startRealSingleUpload(params: {
  item: QueuedUploadItem;
  batchId: string;
  projectId?: string | null;
  demoSession?: DemoSession | null;
  onProgress: (percent: number) => void;
}): SingleUploadHandle {
  const { item, batchId, projectId, demoSession, onProgress } = params;

  if (
    item.format === "unsupported" ||
    item.validationStatus === "invalid" ||
    item.validationStatus === "unsupported"
  ) {
    return {
      abort: () => undefined,
      promise: Promise.resolve({
        status: "failed",
        error: "Item failed validation or is unsupported and cannot be uploaded.",
      }),
    };
  }

  // Isolated Demo Mode IndexedDB upload using FileReader byte progress events
  if (demoSession) {
    let cancelled = false;
    const reader = new FileReader();

    const promise = new Promise<{
      status: "uploaded" | "failed" | "cancelled";
      record?: UploadedDocumentRow;
      error?: string;
    }>((resolve) => {
      reader.onprogress = (evt) => {
        if (evt.lengthComputable && evt.total > 0) {
          onProgress(Math.min(95, Math.round((evt.loaded / evt.total) * 95)));
        }
      };

      reader.onabort = () => {
        resolve({ status: "cancelled", error: "Upload cancelled by user." });
      };

      reader.onerror = () => {
        resolve({
          status: "failed",
          error: reader.error?.message || "Failed reading file bytes.",
        });
      };

      reader.onload = async () => {
        if (cancelled) {
          resolve({ status: "cancelled", error: "Upload cancelled by user." });
          return;
        }
        try {
          const bytes = reader.result as ArrayBuffer;
          const now = new Date().toISOString();
          const record: DemoStoredUploadRecord = {
            id: item.id,
            session_id: demoSession.sessionId,
            owner_id: demoSession.sessionId,
            project_id: projectId || null,
            batch_id: batchId,
            file_name: item.fileName,
            relative_path: item.relativePath,
            folder_name: item.folderName ?? "",
            format: item.format as UploadedDocumentRow["format"],
            mime_type: item.mimeType,
            file_size: item.fileSize,
            sha256_hash: item.inspection.sha256Hash,
            validation_status: item.validationStatus,
            validation_summary: {
              errors: item.errors,
              warnings: item.warnings,
              structureType: item.inspection.structureType,
              missingValueCount: item.inspection.missingValueCount,
            } as Json,
            upload_status: "uploaded",
            storage_bucket: "indexeddb-demo",
            storage_path: `${demoSession.sessionId}/${batchId}/${item.relativePath}`,
            preview_excerpt: item.inspection.previewExcerpt,
            record_count: item.inspection.recordCount,
            field_count: item.inspection.fieldCount,
            table_preview: item.inspection.tablePreview,
            raw_preview: item.inspection.rawPreview,
            field_names: item.inspection.fieldNames,
            missing_value_count: item.inspection.missingValueCount,
            structure_type: item.inspection.structureType,
            created_at: now,
            updated_at: now,
          };

          await saveDemoUploadToIndexedDb(demoSession, record, bytes);
          onProgress(100);
          resolve({ status: "uploaded", record });
        } catch (err) {
          resolve({
            status: "failed",
            error:
              err instanceof Error
                ? err.message
                : "Failed writing document to IndexedDB.",
          });
        }
      };

      reader.readAsArrayBuffer(item.file);
    });

    return {
      abort: () => {
        cancelled = true;
        if (reader.readyState === FileReader.LOADING) {
          reader.abort();
        }
      },
      promise,
    };
  }

  // Authenticated mode: XMLHttpRequest upload to /api/uploads with genuine byte progress
  const xhr = new XMLHttpRequest();
  const formData = new FormData();
  formData.append("file", item.file, item.fileName);
  formData.append("relativePath", item.relativePath);
  formData.append("folderName", item.folderName ?? "");
  formData.append("batchId", batchId);
  if (projectId) {
    formData.append("projectId", projectId);
  }
  formData.append(
    "validationSummary",
    JSON.stringify({
      structureType: item.inspection.structureType,
      warnings: item.warnings,
      missingValueCount: item.inspection.missingValueCount,
    }),
  );

  const promise = new Promise<{
    status: "uploaded" | "failed" | "cancelled";
    record?: UploadedDocumentRow;
    error?: string;
  }>((resolve) => {
    xhr.open("POST", "/api/uploads", true);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && evt.total > 0) {
        onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
      }
    };

    xhr.onabort = () => {
      resolve({ status: "cancelled", error: "Upload cancelled by user." });
    };

    xhr.onerror = () => {
      resolve({ status: "failed", error: "Network error during upload." });
    };

    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText || "{}") as {
          document?: UploadedDocumentRow;
          error?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && json.document) {
          onProgress(100);
          resolve({ status: "uploaded", record: json.document });
        } else {
          resolve({
            status: "failed",
            error:
              json.error || `Upload rejected with HTTP ${xhr.status} in ${UPLOAD_STORAGE_BUCKET}.`,
          });
        }
      } catch {
        resolve({
          status: "failed",
          error: `Unexpected server response (HTTP ${xhr.status}).`,
        });
      }
    };

    xhr.send(formData);
  });

  return {
    abort: () => {
      xhr.abort();
    },
    promise,
  };
}
