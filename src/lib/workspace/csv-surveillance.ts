export interface ParsedSurveillanceRow {
  reporting_period: string;
  country: string;
  state_or_region: string;
  published_case_count: number | null;
  published_recovery_count: number | null;
  published_death_count: number | null;
  source_reference: string;
}

export interface CsvValidationIssue {
  rowNumber: number;
  field: string;
  message: string;
}

export interface CsvValidationReport {
  valid: boolean;
  totalRows: number;
  validRows: ParsedSurveillanceRow[];
  errors: CsvValidationIssue[];
  warnings: CsvValidationIssue[];
  duplicateCount: number;
  missingNumericValueCount: number;
  blockedColumns: string[];
}

const REQUIRED_COLUMNS = [
  "reporting_period",
  "country",
  "state_or_region",
  "source_reference",
] as const;

const FORBIDDEN_COLUMN_PATTERNS = [
  /patient/i,
  /person_name/i,
  /first_name/i,
  /last_name/i,
  /dob/i,
  /birth/i,
  /aadhaar/i,
  /ssn/i,
  /phone/i,
  /email/i,
  /address/i,
  /sequence/i,
  /fasta/i,
  /genome/i,
  /nucleotide/i,
  /amino_acid/i,
  /mutation/i,
  /variant/i,
  /strain_rank/i,
];

const PERIOD_PATTERN =
  /^(?:\d{4}(?:-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?)?|\d{4}-?Q[1-4])$/i;

function normalizeHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

/**
 * Splits a CSV line handling double-quoted fields and escaped quotes.
 */
function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

/**
 * Parses an optional non-negative integer count while preserving missing values as null.
 * Never converts missing values into 0.
 */
function parseOptionalNonNegativeInt(
  rawValue: string | undefined,
  rowNumber: number,
  field: string,
  errors: CsvValidationIssue[],
): { value: number | null; wasMissing: boolean } {
  const trimmed = (rawValue ?? "").trim();
  if (
    trimmed === "" ||
    trimmed.toLowerCase() === "na" ||
    trimmed.toLowerCase() === "n/a" ||
    trimmed.toLowerCase() === "null" ||
    trimmed === "-"
  ) {
    return { value: null, wasMissing: true };
  }

  if (!/^\d+$/.test(trimmed)) {
    errors.push({
      rowNumber,
      field,
      message: `Expected non-negative whole number or blank/NA, found "${trimmed}".`,
    });
    return { value: null, wasMissing: false };
  }

  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    errors.push({
      rowNumber,
      field,
      message: `Invalid numeric value "${trimmed}".`,
    });
    return { value: null, wasMissing: false };
  }

  return { value: parsed, wasMissing: false };
}

export function validateSurveillanceCsvFileMeta(fileName: string): string | null {
  const lower = fileName.trim().toLowerCase();
  if (!lower.endsWith(".csv")) {
    return "Unsupported file type. Only aggregate .csv files are accepted.";
  }
  return null;
}

/**
 * Validates and parses aggregate Nipah surveillance CSV text before database or demo import.
 */
export function validateAggregateSurveillanceCsv(
  csvText: string,
): CsvValidationReport {
  const lines = csvText
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return {
      valid: false,
      totalRows: 0,
      validRows: [],
      errors: [
        {
          rowNumber: 1,
          field: "file",
          message:
            "CSV must include a header row and at least one aggregate data row.",
        },
      ],
      warnings: [],
      duplicateCount: 0,
      missingNumericValueCount: 0,
      blockedColumns: [],
    };
  }

  const headers = parseCsvLine(lines[0]).map(normalizeHeader);
  const errors: CsvValidationIssue[] = [];
  const warnings: CsvValidationIssue[] = [];

  const blockedColumns = headers.filter((header) =>
    FORBIDDEN_COLUMN_PATTERNS.some((pattern) => pattern.test(header)),
  );
  if (blockedColumns.length > 0) {
    errors.push({
      rowNumber: 1,
      field: "headers",
      message: `Blocked sensitive or sequence columns detected: ${blockedColumns.join(", ")}. Patient-identifiable and genetic sequence fields are not permitted.`,
    });
  }

  for (const requiredCol of REQUIRED_COLUMNS) {
    if (!headers.includes(requiredCol)) {
      errors.push({
        rowNumber: 1,
        field: requiredCol,
        message: `Missing required column "${requiredCol}".`,
      });
    }
  }

  if (errors.length > 0) {
    return {
      valid: false,
      totalRows: lines.length - 1,
      validRows: [],
      errors,
      warnings,
      duplicateCount: 0,
      missingNumericValueCount: 0,
      blockedColumns,
    };
  }

  const colIndex = new Map<string, number>();
  headers.forEach((h, idx) => {
    if (!colIndex.has(h)) {
      colIndex.set(h, idx);
    }
  });

  const getCell = (cells: string[], col: string) => {
    const idx = colIndex.get(col);
    return idx === undefined ? "" : (cells[idx] ?? "").trim();
  };

  const validRows: ParsedSurveillanceRow[] = [];
  const seenKeys = new Set<string>();
  let duplicateCount = 0;
  let missingNumericValueCount = 0;

  for (let i = 1; i < lines.length; i += 1) {
    const rowNumber = i + 1;
    const cells = parseCsvLine(lines[i]);
    const rowErrors: CsvValidationIssue[] = [];

    const reportingPeriod = getCell(cells, "reporting_period");
    const country = getCell(cells, "country");
    const stateOrRegion = getCell(cells, "state_or_region");
    const sourceReference = getCell(cells, "source_reference");

    if (!reportingPeriod || !PERIOD_PATTERN.test(reportingPeriod)) {
      rowErrors.push({
        rowNumber,
        field: "reporting_period",
        message: `Invalid or missing reporting_period "${reportingPeriod}". Use YYYY, YYYY-MM, YYYY-MM-DD, or YYYY-Q1..Q4.`,
      });
    }

    if (country.length < 2 || country.length > 100) {
      rowErrors.push({
        rowNumber,
        field: "country",
        message: "Country is required (2-100 characters).",
      });
    }

    if (stateOrRegion.length < 2 || stateOrRegion.length > 120) {
      rowErrors.push({
        rowNumber,
        field: "state_or_region",
        message: "State or region is required (2-120 characters).",
      });
    }

    if (sourceReference.length < 2 || sourceReference.length > 400) {
      rowErrors.push({
        rowNumber,
        field: "source_reference",
        message: "Source reference is required (2-400 characters).",
      });
    }

    const cases = parseOptionalNonNegativeInt(
      getCell(cells, "published_case_count"),
      rowNumber,
      "published_case_count",
      rowErrors,
    );
    const recoveries = parseOptionalNonNegativeInt(
      getCell(cells, "published_recovery_count"),
      rowNumber,
      "published_recovery_count",
      rowErrors,
    );
    const deaths = parseOptionalNonNegativeInt(
      getCell(cells, "published_death_count"),
      rowNumber,
      "published_death_count",
      rowErrors,
    );

    if (cases.wasMissing) missingNumericValueCount += 1;
    if (recoveries.wasMissing) missingNumericValueCount += 1;
    if (deaths.wasMissing) missingNumericValueCount += 1;

    if (cases.wasMissing && recoveries.wasMissing && deaths.wasMissing) {
      warnings.push({
        rowNumber,
        field: "counts",
        message:
          "All numeric counts are blank/missing in this row; missing values will be preserved as null.",
      });
    }

    const dedupeKey = `${reportingPeriod.toLowerCase()}|${country.toLowerCase()}|${stateOrRegion.toLowerCase()}|${sourceReference.toLowerCase()}`;
    if (seenKeys.has(dedupeKey)) {
      duplicateCount += 1;
      rowErrors.push({
        rowNumber,
        field: "duplicate",
        message:
          "Duplicate record for the same reporting_period, country, state_or_region, and source_reference.",
      });
    } else {
      seenKeys.add(dedupeKey);
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
    } else {
      validRows.push({
        reporting_period: reportingPeriod,
        country,
        state_or_region: stateOrRegion,
        published_case_count: cases.value,
        published_recovery_count: recoveries.value,
        published_death_count: deaths.value,
        source_reference: sourceReference,
      });
    }
  }

  return {
    valid: errors.length === 0 && validRows.length > 0,
    totalRows: lines.length - 1,
    validRows,
    errors,
    warnings,
    duplicateCount,
    missingNumericValueCount,
    blockedColumns,
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return "";
  }
  const raw = String(value);
  // Prevent spreadsheet-formula injection when exported CSV is opened in Excel/Sheets
  const safeStr = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (
    safeStr.includes(",") ||
    safeStr.includes('"') ||
    safeStr.includes("\n") ||
    safeStr.includes("\r")
  ) {
    return `"${safeStr.replace(/"/g, '""')}"`;
  }
  return safeStr;
}

export function serializeRowsToCsv(
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>,
): string {
  const headerLine = headers.map(escapeCsvCell).join(",");
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(","));
  return [headerLine, ...dataLines].join("\n");
}
