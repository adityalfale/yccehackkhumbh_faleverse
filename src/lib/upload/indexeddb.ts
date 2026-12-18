import type { DemoSession } from "@/lib/demo/session";
import type { UploadedDocumentRow } from "@/types/database";

const DB_NAME = "bioscope_demo_uploads_v1";
const DB_VERSION = 1;
const META_STORE = "upload_records";
const BLOB_STORE = "upload_blobs";

export const DEMO_UPLOADS_EVENT = "bioscope-demo-uploads-updated";

export interface DemoStoredUploadRecord extends UploadedDocumentRow {
  session_id: string;
  table_preview?: Array<Record<string, string | number | boolean | null>>;
  raw_preview?: string;
  field_names?: string[];
  missing_value_count?: number;
  structure_type?: string;
}

interface DemoStoredUploadBlob {
  id: string;
  session_id: string;
  bytes: ArrayBuffer;
}

function dispatchUploadsUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(DEMO_UPLOADS_EVENT));
  }
}

function openDemoUploadsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB is not available in this browser."));
      return;
    }

    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(META_STORE)) {
        const meta = db.createObjectStore(META_STORE, { keyPath: "id" });
        meta.createIndex("by_session", "session_id", { unique: false });
      }
      if (!db.objectStoreNames.contains(BLOB_STORE)) {
        const blobs = db.createObjectStore(BLOB_STORE, { keyPath: "id" });
        blobs.createIndex("by_session", "session_id", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(req.error ?? new Error("Failed to open IndexedDB store."));
  });
}

export async function saveDemoUploadToIndexedDb(
  session: DemoSession,
  record: DemoStoredUploadRecord,
  bytes: ArrayBuffer,
): Promise<void> {
  if (record.validation_status === "unsupported" || record.validation_status === "invalid") {
    throw new Error("Unsupported or invalid documents cannot be stored in Demo IndexedDB.");
  }

  const db = await openDemoUploadsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([META_STORE, BLOB_STORE], "readwrite");
      tx.objectStore(META_STORE).put({
        ...record,
        session_id: session.sessionId,
      });
      const blobEntry: DemoStoredUploadBlob = {
        id: record.id,
        session_id: session.sessionId,
        bytes,
      };
      tx.objectStore(BLOB_STORE).put(blobEntry);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error("IndexedDB transaction failed."));
    });
    dispatchUploadsUpdated();
  } finally {
    db.close();
  }
}

export async function listDemoUploadsFromIndexedDb(
  session: DemoSession,
): Promise<DemoStoredUploadRecord[]> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return [];
  }
  const db = await openDemoUploadsDb();
  try {
    return await new Promise<DemoStoredUploadRecord[]>((resolve, reject) => {
      const tx = db.transaction(META_STORE, "readonly");
      const index = tx.objectStore(META_STORE).index("by_session");
      const req = index.getAll(session.sessionId);
      req.onsuccess = () => {
        const list = (req.result as DemoStoredUploadRecord[]) ?? [];
        list.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
        resolve(list);
      };
      req.onerror = () =>
        reject(req.error ?? new Error("Failed reading IndexedDB uploads."));
    });
  } finally {
    db.close();
  }
}

export async function getDemoUploadBlobFromIndexedDb(
  session: DemoSession,
  uploadId: string,
): Promise<{ record: DemoStoredUploadRecord; bytes: ArrayBuffer } | null> {
  const db = await openDemoUploadsDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction([META_STORE, BLOB_STORE], "readonly");
      const metaReq = tx.objectStore(META_STORE).get(uploadId);
      const blobReq = tx.objectStore(BLOB_STORE).get(uploadId);
      tx.oncomplete = () => {
        const record = metaReq.result as DemoStoredUploadRecord | undefined;
        const blob = blobReq.result as DemoStoredUploadBlob | undefined;
        if (!record || !blob || record.session_id !== session.sessionId) {
          resolve(null);
          return;
        }
        resolve({ record, bytes: blob.bytes });
      };
      tx.onerror = () =>
        reject(tx.error ?? new Error("Failed reading demo upload bytes."));
    });
  } finally {
    db.close();
  }
}

export async function deleteDemoUploadFromIndexedDb(
  session: DemoSession,
  uploadId: string,
): Promise<void> {
  const db = await openDemoUploadsDb();
  try {
    const existing = await getDemoUploadBlobFromIndexedDb(session, uploadId);
    if (!existing) return;

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([META_STORE, BLOB_STORE], "readwrite");
      tx.objectStore(META_STORE).delete(uploadId);
      tx.objectStore(BLOB_STORE).delete(uploadId);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error("Failed deleting demo upload."));
    });
    dispatchUploadsUpdated();
  } finally {
    db.close();
  }
}

export async function clearDemoUploadsFromIndexedDb(
  session: DemoSession,
): Promise<void> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return;
  }
  const records = await listDemoUploadsFromIndexedDb(session);
  if (records.length === 0) return;

  const db = await openDemoUploadsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([META_STORE, BLOB_STORE], "readwrite");
      const meta = tx.objectStore(META_STORE);
      const blobs = tx.objectStore(BLOB_STORE);
      for (const rec of records) {
        meta.delete(rec.id);
        blobs.delete(rec.id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error("Failed clearing demo IndexedDB store."));
    });
    dispatchUploadsUpdated();
  } finally {
    db.close();
  }
}

export async function checkIndexedDbStorageQuota(): Promise<{
  supported: boolean;
  usageBytes: number | null;
  quotaBytes: number | null;
  warning: string | null;
}> {
  if (typeof navigator === "undefined" || !navigator.storage?.estimate) {
    return {
      supported: typeof window !== "undefined" && "indexedDB" in window,
      usageBytes: null,
      quotaBytes: null,
      warning: null,
    };
  }

  try {
    const est = await navigator.storage.estimate();
    const usage = est.usage ?? null;
    const quota = est.quota ?? null;
    const warning =
      usage !== null && quota !== null && quota > 0 && usage / quota > 0.8
        ? "Browser IndexedDB storage usage exceeds 80% of estimated quota."
        : null;
    return {
      supported: true,
      usageBytes: usage,
      quotaBytes: quota,
      warning,
    };
  } catch {
    return {
      supported: typeof window !== "undefined" && "indexedDB" in window,
      usageBytes: null,
      quotaBytes: null,
      warning: null,
    };
  }
}
