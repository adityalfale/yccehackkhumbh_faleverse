import { hasPermission } from "@/lib/auth/rbac";
import type { Permission, UserRole } from "@/types/auth";
import type {
  ActivityLogRow,
  DatasetMetadataRow,
  ProjectRow,
  PublicationRow,
  ReportMetricsRow,
  ResearchNoteRow,
  ResearchReportRow,
} from "@/types/database";

export type McpToolName =
  | "list_research_projects"
  | "get_project_details"
  | "search_publications"
  | "get_dashboard_statistics"
  | "list_dataset_metadata"
  | "get_research_report"
  | "summarize_report"
  | "explain_evaluation_metric"
  | "get_anatomy_information"
  | "get_research_history"
  | "prepare_report_summary";

export interface McpToolDefinition {
  name: McpToolName;
  readOnly: true;
  requiredPermission: Permission;
  description: string;
}

export const BIOSCOPE_MCP_TOOLS: McpToolDefinition[] = [
  {
    name: "list_research_projects",
    readOnly: true,
    requiredPermission: "reports:view_authorized",
    description:
      "List Nipah research projects owned by or shared with the authenticated user.",
  },
  {
    name: "get_project_details",
    readOnly: true,
    requiredPermission: "reports:view_authorized",
    description:
      "Retrieve authorised metadata, linked publications, research notes, and aggregate counts for one project.",
  },
  {
    name: "search_publications",
    readOnly: true,
    requiredPermission: "reports:view_authorized",
    description:
      "Search saved WHO, CDC, NCDC, ICMR, and peer-reviewed Nipah publications.",
  },
  {
    name: "get_dashboard_statistics",
    readOnly: true,
    requiredPermission: "stats:view_aggregate",
    description:
      "Compute non-sensitive aggregate counts from stored projects, publications, and reports.",
  },
  {
    name: "list_dataset_metadata",
    readOnly: true,
    requiredPermission: "reports:view_authorized",
    description:
      "List registered non-sequence dataset metadata records and verification statuses.",
  },
  {
    name: "get_research_report",
    readOnly: true,
    requiredPermission: "reports:view_authorized",
    description:
      "Retrieve one authorised aggregate research report by ID or search title.",
  },
  {
    name: "summarize_report",
    readOnly: true,
    requiredPermission: "reports:view_authorized",
    description:
      "Produce a grounded summary of an existing report including explicit missing-evidence checks.",
  },
  {
    name: "explain_evaluation_metric",
    readOnly: true,
    requiredPermission: "stats:view_aggregate",
    description:
      "Explain AUROC, Recall, Precision, or F1-score in plain research language with limitations.",
  },
  {
    name: "get_anatomy_information",
    readOnly: true,
    requiredPermission: "stats:view_aggregate",
    description:
      "Retrieve educational normal human anatomy information from the verified NIH HuBMAP reference.",
  },
  {
    name: "get_research_history",
    readOnly: true,
    requiredPermission: "reports:view_authorized",
    description:
      "Retrieve permitted research activity timestamps and recent workspace actions.",
  },
  {
    name: "prepare_report_summary",
    readOnly: true,
    requiredPermission: "reports:view_authorized",
    description:
      "Prepare a structured Markdown/text preview for user-approved report export without writing to storage.",
  },
];

export interface McpToolContext {
  userId: string;
  role: UserRole | null;
  isDemoMode: boolean;
}

export interface BioScopeMcpService {
  list_research_projects(ctx: McpToolContext): Promise<ProjectRow[]>;
  get_project_details(
    ctx: McpToolContext,
    projectId: string,
  ): Promise<{
    project: ProjectRow | null;
    publicationsCount: number;
    notes: ResearchNoteRow[];
    reportsCount: number;
  }>;
  search_publications(
    ctx: McpToolContext,
    query: string,
  ): Promise<PublicationRow[]>;
  get_dashboard_statistics(ctx: McpToolContext): Promise<{
    totalProjects: number;
    savedPublications: number;
    totalReports: number;
  }>;
  list_dataset_metadata(ctx: McpToolContext): Promise<DatasetMetadataRow[]>;
  get_research_report(
    ctx: McpToolContext,
    reportIdOrQuery: string,
  ): Promise<ResearchReportRow | null>;
  summarize_report(
    ctx: McpToolContext,
    reportIdOrQuery: string,
  ): Promise<{ report: ResearchReportRow | null; missingFields: string[] }>;
  explain_evaluation_metric(
    ctx: McpToolContext,
    metric: string,
    metricId?: string,
  ): Promise<{
    metric: string;
    explanation: string;
    storedMetric: ReportMetricsRow | null;
  }>;
  get_anatomy_information(
    ctx: McpToolContext,
    organQuery: string,
  ): Promise<{ organName: string; summary: string } | null>;
  get_research_history(ctx: McpToolContext): Promise<ActivityLogRow[]>;
  prepare_report_summary(
    ctx: McpToolContext,
    projectId?: string,
  ): Promise<{ markdownPreview: string }>;
}

/**
 * Authorises a read-only MCP tool invocation against the user's server-side RBAC role.
 */
export function authorizeMcpToolCall(
  ctx: McpToolContext,
  toolName: McpToolName,
): { allowed: boolean; reason?: string } {
  const def = BIOSCOPE_MCP_TOOLS.find((t) => t.name === toolName);
  if (!def) {
    return { allowed: false, reason: `Unknown MCP tool: ${toolName}` };
  }
  if (!ctx.role || !hasPermission(ctx.role, def.requiredPermission)) {
    return {
      allowed: false,
      reason: `Authorisation required (${def.requiredPermission}) before running ${toolName}.`,
    };
  }
  return { allowed: true };
}
