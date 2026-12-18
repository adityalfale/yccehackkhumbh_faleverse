export type SupportedUploadFormat =
  | "json"
  | "csv"
  | "xlsx"
  | "pdf"
  | "txt"
  | "markdown";

export type UploadValidationStatus =
  | "valid"
  | "warning"
  | "invalid"
  | "unsupported";

export type UploadItemProgressStatus =
  | "pending"
  | "uploading"
  | "uploaded"
  | "failed"
  | "cancelled";

export interface UploadLimitsConfig {
  maxFileSizeBytes: number;
  maxCombinedSizeBytes: number;
  maxFileCount: number;
}

export const DEFAULT_UPLOAD_LIMITS: UploadLimitsConfig = {
  maxFileSizeBytes: 10 * 1024 * 1024, // 10 MiB per file
  maxCombinedSizeBytes: 50 * 1024 * 1024, // 50 MiB combined queue
  maxFileCount: 100,
};

export const UPLOAD_STORAGE_BUCKET = "bioscope-research-uploads";

export const SUPPORTED_EXTENSIONS_BY_FORMAT: Record<
  SupportedUploadFormat,
  readonly string[]
> = {
  json: [".json"],
  csv: [".csv"],
  xlsx: [".xlsx"],
  pdf: [".pdf"],
  txt: [".txt"],
  markdown: [".md", ".markdown"],
};

export const FORMAT_LABELS: Record<SupportedUploadFormat | "unsupported", string> = {
  json: "JSON Aggregate Record",
  csv: "CSV Spreadsheet",
  xlsx: "Excel Workbook (.xlsx)",
  pdf: "PDF Document",
  txt: "Plain Text Note",
  markdown: "Markdown Document",
  unsupported: "Unsupported / Binary",
};

export const EXPECTED_MIME_PREFIXES: Record<SupportedUploadFormat, readonly string[]> = {
  json: ["application/json", "text/json", "text/plain", ""],
  csv: ["text/csv", "application/csv", "application/vnd.ms-excel", "text/plain", ""],
  xlsx: [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/zip",
    "application/octet-stream",
    "",
  ],
  pdf: ["application/pdf", "application/x-pdf", ""],
  txt: ["text/plain", ""],
  markdown: ["text/markdown", "text/x-markdown", "text/plain", ""],
};

/**
 * Restricted biological sequence, model binary, and patient PII terms blocked from upload/processing.
 */
export const BLOCKED_BINARY_EXTENSIONS = new Set([
  ".pt",
  ".pth",
  ".ckpt",
  ".safetensors",
  ".onnx",
  ".h5",
  ".hdf5",
  ".pkl",
  ".pickle",
  ".joblib",
  ".bin",
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".fasta",
  ".fa",
  ".fna",
  ".fastq",
  ".fq",
  ".bam",
  ".sam",
  ".vcf",
]);

export const FORBIDDEN_UPLOAD_FIELD_PATTERNS = [
  /patient/i,
  /person_name/i,
  /full_name/i,
  /\bmrn\b/i,
  /medical_record/i,
  /\bssn\b/i,
  /aadhaar/i,
  /passport/i,
  /\bdob\b/i,
  /date_of_birth/i,
  /phone/i,
  /address/i,
  /\bemail\b/i,
  /sequence/i,
  /nucleotide/i,
  /amino_?acid/i,
  /fasta/i,
  /fastq/i,
  /genome/i,
  /mutation/i,
  /variant_call/i,
  /spike_protein/i,
  /epitope/i,
];

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}
