import readXlsxFile from "read-excel-file/universal-single-thread";
import {
  BLOCKED_BINARY_EXTENSIONS,
  DEFAULT_UPLOAD_LIMITS,
  EXPECTED_MIME_PREFIXES,
  FORBIDDEN_UPLOAD_FIELD_PATTERNS,
  SUPPORTED_EXTENSIONS_BY_FORMAT,
  type SupportedUploadFormat,
  type UploadLimitsConfig,
  type UploadValidationStatus,
} from "@/lib/upload/limits";

export interface InspectedFileResult {
  format: SupportedUploadFormat | "unsupported";
  status: UploadValidationStatus;
  errors: string[];
  warnings: string[];
  recordCount: number | null;
  fieldCount: number | null;
  fieldNames: string[];
  missingValueCount: number;
  structureType: string;
  tablePreview: Array<Record<string, string | number | boolean | null>>;
  rawPreview: string;
  previewExcerpt: string;
  sha256Hash: string;
}

export function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  if (idx <= 0 || idx === fileName.length - 1) return "";
  return fileName.slice(idx).toLowerCase();
}

export function sanitizeRelativePath(
  rawPath: string | null | undefined,
  fallbackName: string,
): { normalized: string; valid: boolean; reason?: string } {
  const candidate = (rawPath || fallbackName || "").replace(/\\/g, "/").trim();
  if (!candidate) {
    return { normalized: fallbackName, valid: false, reason: "Missing file path." };
  }
  if (candidate.includes("\0") || candidate.startsWith("/")) {
    return {
      normalized: candidate,
      valid: false,
      reason: "Invalid relative path (leading slash or null byte).",
    };
  }
  const parts = candidate.split("/").filter((seg) => seg.length > 0 && seg !== ".");
  if (parts.some((seg) => seg === ".." || /[<>:"|?*]/.test(seg))) {
    return {
      normalized: candidate,
      valid: false,
      reason: "Invalid relative path (directory traversal or restricted characters).",
    };
  }
  if (parts.length === 0) {
    return { normalized: fallbackName, valid: false, reason: "Empty relative path." };
  }
  return { normalized: parts.join("/"), valid: true };
}

export function detectFormatFromExtension(
  fileName: string,
): SupportedUploadFormat | "unsupported" {
  const ext = getExtension(fileName);
  if (!ext || BLOCKED_BINARY_EXTENSIONS.has(ext)) {
    return "unsupported";
  }
  for (const [format, exts] of Object.entries(SUPPORTED_EXTENSIONS_BY_FORMAT)) {
    if (exts.includes(ext)) {
      return format as SupportedUploadFormat;
    }
  }
  return "unsupported";
}

export async function computeSha256Hex(bytes: Uint8Array): Promise<string> {
  try {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      const digest = await crypto.subtle.digest("SHA-256", copy.buffer);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    // Fallback below if subtle crypto is restricted
  }
  // Deterministic lightweight fallback digest
  let hash = 2166136261;
  for (let i = 0; i < Math.min(bytes.length, 65536); i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}-${bytes.length}`;
}

function hasBinaryNullBytes(bytes: Uint8Array): boolean {
  const checkLen = Math.min(bytes.length, 8192);
  for (let i = 0; i < checkLen; i++) {
    if (bytes[i] === 0) return true;
  }
  return false;
}

function isZipMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07)
  );
}

function isPdfMagic(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  const header = new TextDecoder("ascii").decode(bytes.subarray(0, 5));
  return header === "%PDF-";
}

function hasForbiddenFieldName(keys: string[]): string[] {
  return keys.filter((k) =>
    FORBIDDEN_UPLOAD_FIELD_PATTERNS.some((pattern) => pattern.test(k)),
  );
}

function checkTabularRows(
  rows: Array<Record<string, unknown>>,
): {
  fieldNames: string[];
  missingCount: number;
  forbiddenFields: string[];
  preview: Array<Record<string, string | number | boolean | null>>;
} {
  const fieldSet = new Set<string>();
  for (const row of rows.slice(0, 200)) {
    for (const key of Object.keys(row)) {
      if (key !== "__proto__" && key !== "constructor" && key !== "prototype") {
        fieldSet.add(key);
      }
    }
  }
  const fieldNames = Array.from(fieldSet);
  const forbiddenFields = hasForbiddenFieldName(fieldNames);

  let missingCount = 0;
  const preview: Array<Record<string, string | number | boolean | null>> = [];

  for (let idx = 0; idx < rows.length; idx++) {
    const row = rows[idx];
    const cleanRow: Record<string, string | number | boolean | null> = {};
    for (const field of fieldNames) {
      const val = row[field];
      if (
        val === null ||
        val === undefined ||
        (typeof val === "string" && val.trim() === "")
      ) {
        missingCount += 1;
        if (idx < 25) cleanRow[field] = null;
      } else if (
        typeof val === "string" ||
        typeof val === "number" ||
        typeof val === "boolean"
      ) {
        if (idx < 25) cleanRow[field] = val;
      } else {
        if (idx < 25) cleanRow[field] = JSON.stringify(val);
      }
    }
    if (idx < 25) preview.push(cleanRow);
  }

  return { fieldNames, missingCount, forbiddenFields, preview };
}

function parseSimpleCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

/**
 * Validates and inspects a single selected file against extension, MIME, magic header, size,
 * path safety, schema, and BioScope non-sequence / non-PII scientific policies.
 */
export async function validateAndInspectUploadFile(params: {
  fileName: string;
  relativePath?: string;
  mimeType?: string;
  bytes: Uint8Array;
  limits?: UploadLimitsConfig;
}): Promise<InspectedFileResult> {
  const {
    fileName,
    relativePath,
    mimeType = "",
    bytes,
    limits = DEFAULT_UPLOAD_LIMITS,
  } = params;

  const format = detectFormatFromExtension(fileName);
  const sha256Hash = await computeSha256Hex(bytes);
  const pathCheck = sanitizeRelativePath(relativePath, fileName);

  // Unsupported files are catalogued strictly by metadata and never parsed or uploaded.
  if (format === "unsupported") {
    return {
      format: "unsupported",
      status: "unsupported",
      errors: [],
      warnings: [
        "Unsupported or restricted file type; excluded from upload and content inspection.",
      ],
      recordCount: null,
      fieldCount: null,
      fieldNames: [],
      missingValueCount: 0,
      structureType: "Unsupported / restricted item (metadata only)",
      tablePreview: [],
      rawPreview: "",
      previewExcerpt: "",
      sha256Hash,
    };
  }

  const errors: string[] = [];
  const warnings: string[] = [];

  if (!pathCheck.valid && pathCheck.reason) {
    errors.push(pathCheck.reason);
  }

  if (bytes.byteLength === 0) {
    errors.push("File is empty (0 bytes).");
  }

  if (bytes.byteLength > limits.maxFileSizeBytes) {
    errors.push(
      `File exceeds per-file limit (${Math.round(limits.maxFileSizeBytes / (1024 * 1024))} MB max).`,
    );
  }

  const normalizedMime = mimeType.trim().toLowerCase().split(";")[0];
  if (
    normalizedMime &&
    !EXPECTED_MIME_PREFIXES[format].includes(normalizedMime)
  ) {
    warnings.push(
      `Browser MIME type "${normalizedMime}" differs from expected ${format.toUpperCase()} MIME; validated actual content signature instead.`,
    );
  }

  if (errors.length > 0) {
    return {
      format,
      status: "invalid",
      errors,
      warnings,
      recordCount: null,
      fieldCount: null,
      fieldNames: [],
      missingValueCount: 0,
      structureType: `${format.toUpperCase()} validation failed`,
      tablePreview: [],
      rawPreview: "",
      previewExcerpt: "",
      sha256Hash,
    };
  }

  try {
    if (format === "json") {
      if (hasBinaryNullBytes(bytes)) {
        errors.push("Binary null bytes detected in .json file.");
      } else {
        const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        const parsed: unknown = JSON.parse(text);

        let records: Array<Record<string, unknown>> = [];
        let structureType = "JSON aggregate document";

        if (Array.isArray(parsed)) {
          structureType = "JSON array of aggregate records";
          if (parsed.length === 0) {
            warnings.push("JSON array contains 0 records.");
          }
          records = parsed.filter(
            (item): item is Record<string, unknown> =>
              typeof item === "object" && item !== null && !Array.isArray(item),
          );
          if (records.length !== parsed.length) {
            warnings.push(
              "Some array elements are primitive values; wrapping primitives under 'value' column for preview.",
            );
            records = parsed.map((item) =>
              typeof item === "object" && item !== null && !Array.isArray(item)
                ? (item as Record<string, unknown>)
                : { value: item },
            );
          }
        } else if (typeof parsed === "object" && parsed !== null) {
          const obj = parsed as Record<string, unknown>;
          const arrayCandidateKey = ["records", "data", "rows", "items", "results"].find(
            (k) => Array.isArray(obj[k]),
          );
          if (arrayCandidateKey) {
            structureType = `JSON keyed collection (${arrayCandidateKey}[])`;
            const arr = obj[arrayCandidateKey] as unknown[];
            records = arr.map((item) =>
              typeof item === "object" && item !== null && !Array.isArray(item)
                ? (item as Record<string, unknown>)
                : { value: item },
            );
          } else {
            structureType = "JSON aggregate metadata object";
            records = [obj];
          }
        } else {
          errors.push("JSON root must be an object or array of aggregate records.");
        }

        const analysis = checkTabularRows(records);
        if (analysis.forbiddenFields.length > 0) {
          errors.push(
            `Blocked restricted fields detected (${analysis.forbiddenFields.join(", ")}). Patient records and biological sequences are not permitted.`,
          );
        }
        if (analysis.missingCount > 0) {
          warnings.push(
            `${analysis.missingCount} missing value(s) detected and preserved cleanly as null/Unavailable.`,
          );
        }

        const formattedJson = JSON.stringify(parsed, null, 2).slice(0, 4000);
        return {
          format,
          status:
            errors.length > 0
              ? "invalid"
              : warnings.length > 0
                ? "warning"
                : "valid",
          errors,
          warnings,
          recordCount: records.length,
          fieldCount: analysis.fieldNames.length,
          fieldNames: analysis.fieldNames,
          missingValueCount: analysis.missingCount,
          structureType,
          tablePreview: analysis.preview,
          rawPreview: formattedJson,
          previewExcerpt: formattedJson.slice(0, 320),
          sha256Hash,
        };
      }
    }

    if (format === "csv") {
      if (hasBinaryNullBytes(bytes)) {
        errors.push("Binary null bytes detected in .csv file.");
      } else {
        const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        const lines = text
          .replace(/^\uFEFF/, "")
          .split(/\r?\n/)
          .filter((l) => l.trim().length > 0);
        if (lines.length < 2) {
          errors.push("CSV file must include a header row and at least one data row.");
        } else {
          const headers = parseSimpleCsvLine(lines[0]).map(
            (h, idx) => h || `column_${idx + 1}`,
          );
          const forbidden = hasForbiddenFieldName(headers);
          if (forbidden.length > 0) {
            errors.push(
              `Blocked restricted columns detected (${forbidden.join(", ")}).`,
            );
          }

          const rows: Array<Record<string, unknown>> = [];
          for (let i = 1; i < lines.length; i++) {
            const cells = parseSimpleCsvLine(lines[i]);
            const obj: Record<string, unknown> = {};
            headers.forEach((h, colIdx) => {
              obj[h] = cells[colIdx] ?? null;
            });
            rows.push(obj);
          }
          const analysis = checkTabularRows(rows);
          if (analysis.missingCount > 0) {
            warnings.push(
              `${analysis.missingCount} blank cell(s) detected and preserved cleanly.`,
            );
          }
          return {
            format,
            status:
              errors.length > 0
                ? "invalid"
                : warnings.length > 0
                  ? "warning"
                  : "valid",
            errors,
            warnings,
            recordCount: rows.length,
            fieldCount: headers.length,
            fieldNames: headers,
            missingValueCount: analysis.missingCount,
            structureType: "CSV aggregate table",
            tablePreview: analysis.preview,
            rawPreview: text.slice(0, 4000),
            previewExcerpt: text.slice(0, 320),
            sha256Hash,
          };
        }
      }
    }

    if (format === "xlsx") {
      if (!isZipMagic(bytes)) {
        errors.push("Invalid .xlsx container signature (missing OOXML ZIP header).");
      } else {
        const sheets = await readXlsxFile(bytes);
        const firstSheet = sheets[0];
        if (!firstSheet || firstSheet.data.length < 2) {
          errors.push("Workbook first sheet must contain a header row and data rows.");
        } else {
          const rawHeaderRow = firstSheet.data[0];
          const headers = rawHeaderRow.map((cell, i) =>
            cell !== null && cell !== undefined && String(cell).trim()
              ? String(cell).trim()
              : `column_${i + 1}`,
          );
          const forbidden = hasForbiddenFieldName(headers);
          if (forbidden.length > 0) {
            errors.push(
              `Blocked restricted spreadsheet columns (${forbidden.join(", ")}).`,
            );
          }

          const rows: Array<Record<string, unknown>> = [];
          for (let r = 1; r < firstSheet.data.length; r++) {
            const rawRow = firstSheet.data[r];
            const obj: Record<string, unknown> = {};
            headers.forEach((h, colIdx) => {
              const v = rawRow[colIdx];
              obj[h] = v instanceof Date ? v.toISOString().slice(0, 10) : (v ?? null);
            });
            rows.push(obj);
          }

          const analysis = checkTabularRows(rows);
          if (analysis.missingCount > 0) {
            warnings.push(
              `${analysis.missingCount} blank spreadsheet cell(s) preserved cleanly.`,
            );
          }

          return {
            format,
            status:
              errors.length > 0
                ? "invalid"
                : warnings.length > 0
                  ? "warning"
                  : "valid",
            errors,
            warnings,
            recordCount: rows.length,
            fieldCount: headers.length,
            fieldNames: headers,
            missingValueCount: analysis.missingCount,
            structureType: `Excel workbook (${sheets.length} sheet${sheets.length === 1 ? "" : "s"})`,
            tablePreview: analysis.preview,
            rawPreview: JSON.stringify(analysis.preview.slice(0, 10), null, 2),
            previewExcerpt: `Sheet "${firstSheet.sheet}" • ${rows.length} rows`,
            sha256Hash,
          };
        }
      }
    }

    if (format === "pdf") {
      if (!isPdfMagic(bytes)) {
        errors.push("Invalid PDF header signature (expected %PDF-).");
      } else {
        const headerLine = new TextDecoder("ascii")
          .decode(bytes.subarray(0, 64))
          .split(/\r?\n/)[0];
        return {
          format,
          status: warnings.length > 0 ? "warning" : "valid",
          errors,
          warnings,
          recordCount: null,
          fieldCount: null,
          fieldNames: [],
          missingValueCount: 0,
          structureType: `PDF document (${headerLine || "%PDF"})`,
          tablePreview: [],
          rawPreview: `Verified PDF signature: ${headerLine}\nSize: ${bytes.byteLength} bytes.\nBinary document stored securely for download.`,
          previewExcerpt: `Verified PDF (${headerLine})`,
          sha256Hash,
        };
      }
    }

    if (format === "txt" || format === "markdown") {
      if (hasBinaryNullBytes(bytes)) {
        errors.push(`Binary null bytes detected inside ${format} file.`);
      } else {
        const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        if (/^>[A-Za-z0-9_.\-|]+[\r\n]+[ACGTUNacgtun]{16,}/m.test(text)) {
          errors.push(
            "Biological sequence FASTA content detected. Genetic sequence files are prohibited.",
          );
        } else {
          const lineCount = text.split(/\r?\n/).length;
          return {
            format,
            status:
              errors.length > 0
                ? "invalid"
                : warnings.length > 0
                  ? "warning"
                  : "valid",
            errors,
            warnings,
            recordCount: lineCount,
            fieldCount: null,
            fieldNames: [],
            missingValueCount: 0,
            structureType:
              format === "markdown"
                ? `Markdown research documentation (${lineCount} lines)`
                : `Plain text research notes (${lineCount} lines)`,
            tablePreview: [],
            rawPreview: text.slice(0, 4000),
            previewExcerpt: text.slice(0, 320),
            sha256Hash,
          };
        }
      }
    }
  } catch (err) {
    errors.push(
      err instanceof Error
        ? `Unable to parse ${format.toUpperCase()} content: ${err.message}`
        : `Malformed ${format.toUpperCase()} content.`,
    );
  }

  return {
    format,
    status: "invalid",
    errors: errors.length > 0 ? errors : ["Validation failed."],
    warnings,
    recordCount: null,
    fieldCount: null,
    fieldNames: [],
    missingValueCount: 0,
    structureType: "Invalid document",
    tablePreview: [],
    rawPreview: "",
    previewExcerpt: "",
    sha256Hash,
  };
}
