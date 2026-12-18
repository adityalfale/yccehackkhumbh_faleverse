import { z } from "zod";

export const RESEARCH_DOMAINS = [
  "general_anatomy",
  "epidemiology_aggregate",
  "educational_imaging",
  "public_health_summary",
] as const;

export type ResearchDomainOption = (typeof RESEARCH_DOMAINS)[number];

export const RESEARCH_DOMAIN_LABELS: Record<ResearchDomainOption, string> = {
  general_anatomy: "General Anatomy",
  epidemiology_aggregate: "Epidemiology (Aggregate)",
  educational_imaging: "Educational Imaging",
  public_health_summary: "Public Health Summary",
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
