import { z } from "zod";

export const RESEARCH_DOMAINS = [
  "general_anatomy",
  "epidemiology_aggregate",
  "educational_imaging",
  "public_health_summary",
] as const;

export type ResearchDomainOption = (typeof RESEARCH_DOMAINS)[number];

export const RESEARCH_DOMAIN_LABELS: Record<ResearchDomainOption, string> = {
  general_anatomy: "Nipah Educational Anatomy",
  epidemiology_aggregate: "Nipah Epidemiology (Aggregate)",
  educational_imaging: "Nipah Reference Visualisation",
  public_health_summary: "Nipah Public Health Guidance",
};

export const PROJECT_STATUSES = ["draft", "active", "archived"] as const;
export type ProjectStatusOption = (typeof PROJECT_STATUSES)[number];

export const createProjectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Project title must be at least 2 characters.")
    .max(160, "Project title must be 160 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be 2000 characters or fewer.")
    .optional()
    .default(""),
  researchDomain: z.enum(RESEARCH_DOMAINS, {
    error: "Select a valid research domain.",
  }),
  status: z.enum(["draft", "active"]).default("active"),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z.object({
  projectId: z.string().uuid("Invalid project identifier."),
  title: z
    .string()
    .trim()
    .min(2, "Project title must be at least 2 characters.")
    .max(160, "Project title must be 160 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be 2000 characters or fewer.")
    .optional()
    .default(""),
  researchDomain: z.enum(RESEARCH_DOMAINS, {
    error: "Select a valid research domain.",
  }),
  status: z.enum(PROJECT_STATUSES, {
    error: "Select a valid project status.",
  }),
});

export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const archiveProjectSchema = z.object({
  projectId: z.string().uuid("Invalid project identifier."),
  nextStatus: z.enum(["active", "archived"]).default("archived"),
});

export const profileIdentitySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name must be 120 characters or fewer."),
  organization: z
    .string()
    .trim()
    .max(160, "Organization must be 160 characters or fewer.")
    .optional()
    .default(""),
});

export const preferencesUpdateSchema = z.object({
  theme: z.enum(["dark", "system"]),
  reducedMotion: z.boolean(),
  stereoViewEnabled: z.boolean(),
  defaultExportFormat: z.enum(["json", "csv"]),
  emailNotifications: z.boolean(),
});

/**
 * Generates a PostgreSQL-constraint-safe slug (`^[a-z0-9]+(?:-[a-z0-9]+)*$`) for projects.
 */
export function buildProjectSlug(title: string, suffix?: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  const normalizedBase = base || "bioscope-project";
  if (!suffix) {
    return normalizedBase;
  }

  const cleanSuffix = suffix
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return cleanSuffix ? `${normalizedBase}-${cleanSuffix}` : normalizedBase;
}

export const PUBLICATION_CATEGORIES = [
  "overview",
  "surveillance",
  "transmission",
  "prevention",
  "clinical_guidance",
  "published_literature",
] as const;

export const PUBLICATION_CATEGORY_LABELS: Record<
  (typeof PUBLICATION_CATEGORIES)[number],
  string
> = {
  overview: "Overview",
  surveillance: "Surveillance",
  transmission: "Transmission",
  prevention: "Prevention",
  clinical_guidance: "Clinical Guidance",
  published_literature: "Published Literature",
};

export const DATASET_CATEGORIES = [
  "published_literature",
  "aggregate_surveillance",
  "educational_anatomy",
  "evaluation_summary",
  "historical_public_health",
] as const;

export const DATASET_CATEGORY_LABELS: Record<
  (typeof DATASET_CATEGORIES)[number],
  string
> = {
  published_literature: "Published literature",
  aggregate_surveillance: "Aggregate surveillance statistics",
  educational_anatomy: "Educational anatomy resources",
  evaluation_summary: "Research evaluation summaries",
  historical_public_health: "Historical public health reports",
};

export const DATASET_VERIFICATION_STATUSES = [
  "available_reference",
  "imported_aggregate_report",
  "verified_source",
  "missing_information",
] as const;

export const DATASET_STATUS_LABELS: Record<
  (typeof DATASET_VERIFICATION_STATUSES)[number],
  string
> = {
  available_reference: "Available reference",
  imported_aggregate_report: "Imported aggregate report",
  verified_source: "Verified source",
  missing_information: "Missing information",
};

export const createPublicationSchema = z.object({
  projectId: z.string().optional().default(""),
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters.")
    .max(240, "Title must be 240 characters or fewer."),
  sourceOrg: z
    .string()
    .trim()
    .min(2, "Source organisation is required.")
    .max(160, "Source organisation must be 160 characters or fewer."),
  publicationDate: z
    .string()
    .trim()
    .max(40, "Publication date must be 40 characters or fewer.")
    .optional()
    .default("Unavailable"),
  sourceUrl: z
    .string()
    .trim()
    .url("Enter a valid http/https source URL.")
    .refine(
      (url) => url.startsWith("https://") || url.startsWith("http://"),
      "URL must start with http:// or https://",
    ),
  summary: z
    .string()
    .trim()
    .max(4000, "Summary must be 4000 characters or fewer.")
    .optional()
    .default(""),
  category: z.enum(PUBLICATION_CATEGORIES).default("published_literature"),
  lastReviewedDate: z
    .string()
    .trim()
    .max(40)
    .optional()
    .default("Unavailable"),
});

export const createDatasetMetadataSchema = z.object({
  projectId: z.string().optional().default(""),
  datasetName: z
    .string()
    .trim()
    .min(2, "Dataset name is required.")
    .max(200),
  publishingOrg: z
    .string()
    .trim()
    .min(2, "Publishing organisation is required.")
    .max(160),
  category: z.enum(DATASET_CATEGORIES),
  description: z.string().trim().max(4000).optional().default(""),
  publicationDate: z.string().trim().max(40).optional().default("Unavailable"),
  version: z.string().trim().max(60).optional().default("Unavailable"),
  citation: z.string().trim().max(1000).optional().default(""),
  licence: z.string().trim().max(160).optional().default("Unavailable"),
  sourceReference: z
    .string()
    .trim()
    .min(2, "Source reference is required.")
    .max(400),
  verificationStatus: z
    .enum(DATASET_VERIFICATION_STATUSES)
    .default("available_reference"),
  lastUpdatedDate: z.string().trim().max(40).optional().default("Unavailable"),
});

export const researchNoteSchema = z.object({
  noteId: z.string().optional().default(""),
  projectId: z.string().min(1, "Project identifier is required."),
  title: z
    .string()
    .trim()
    .min(2, "Note title must be at least 2 characters.")
    .max(200),
  content: z.string().trim().max(10000).optional().default(""),
});

export const reportMetricsSchema = z.object({
  projectId: z.string().optional().default(""),
  reportTitle: z
    .string()
    .trim()
    .min(2, "Report title is required.")
    .max(200),
  auroc: z.number().min(0).max(1).nullable(),
  recall: z.number().min(0).max(1).nullable(),
  precisionScore: z.number().min(0).max(1).nullable(),
  f1Score: z.number().min(0).max(1).nullable(),
  reportedBaseline: z
    .string()
    .trim()
    .max(200)
    .optional()
    .default("Unavailable"),
  evaluationPeriod: z
    .string()
    .trim()
    .max(100)
    .optional()
    .default("Unavailable"),
  sampleCount: z.number().int().min(0).nullable(),
  publicationSource: z
    .string()
    .trim()
    .min(2, "Publication source is required.")
    .max(300),
  evaluationMethod: z
    .string()
    .trim()
    .max(160)
    .optional()
    .default("Unavailable"),
  evaluationDate: z
    .string()
    .trim()
    .max(60)
    .optional()
    .default("Unavailable"),
  trainingPeriod: z
    .string()
    .trim()
    .max(100)
    .optional()
    .default("Unavailable"),
  sourceCitation: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default(""),
  limitations: z.string().trim().max(2000).optional().default(""),
  verificationStatus: z
    .enum(["published_result", "unavailable_evaluation"])
    .default("published_result"),
});

export const createReportSchema = z.object({
  projectId: z.string().min(1, "Select a research project."),
  title: z
    .string()
    .trim()
    .min(2, "Report title must be at least 2 characters.")
    .max(200),
  summary: z
    .string()
    .trim()
    .min(10, "Provide a brief aggregate summary (at least 10 characters).")
    .max(4000),
  reportType: z
    .enum(["aggregate_summary", "educational_anatomy", "public_health_brief"])
    .default("aggregate_summary"),
  visibility: z
    .enum(["private", "project", "authorized_analysts"])
    .default("project"),
  isExportable: z.boolean().default(true),
  isDraft: z.boolean().optional().default(false),
});

export const updateReportSchema = z.object({
  reportId: z.string().min(1, "Missing report identifier."),
  title: z.string().trim().min(2).max(200),
  summary: z.string().trim().min(10).max(4000),
  reportType: z.enum([
    "aggregate_summary",
    "educational_anatomy",
    "public_health_brief",
  ]),
  visibility: z.enum(["private", "project", "authorized_analysts"]),
  saveMode: z.enum(["publish", "draft", "archive"]).default("publish"),
});
