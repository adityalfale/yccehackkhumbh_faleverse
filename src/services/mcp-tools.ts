import { hasPermission } from "@/lib/auth/rbac";
import type { Permission, UserRole } from "@/types/auth";
import type {
  DatasetMetadataRow,
  ProjectRow,
  PublicationRow,
  ReportMetricsRow,
  ResearchNoteRow,
  ResearchReportRow,
} from "@/types/database";

export type McpToolName =
  | "list_research_projects"
  | "search_saved_publications"
  | "retrieve_report_summary"
  | "get_dashboard_statistics"
  | "list_dataset_metadata"
  | "retrieve_research_notes"
  | "explain_evaluation_metrics";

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
    name: "search_saved_publications",
    readOnly: true,
    requiredPermission: "reports:view_authorized",
    description:
      "Search saved WHO, CDC, NCDC, ICMR, and peer-reviewed Nipah publications.",
  },
  {
    name: "retrieve_report_summary",
    readOnly: true,
    requiredPermission: "reports:view_authorized",
    description:
      "Retrieve authorised aggregate research report summaries.",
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
    name: "retrieve_research_notes",
    readOnly: true,
    requiredPermission: "reports:view_authorized",
    description:
      "Retrieve project research notes authorised for the calling user.",
  },
  {
    name: "explain_evaluation_metrics",
    readOnly: true,
    requiredPermission: "stats:view_aggregate",
    description:
      "Explain imported published aggregate evaluation metrics (AUROC, Recall, Precision, F1) and their limitations.",
  },
];

export interface McpToolContext {
  userId: string;
  role: UserRole | null;
  isDemoMode: boolean;
}

export interface BioScopeMcpService {
  list_research_projects(ctx: McpToolContext): Promise<ProjectRow[]>;
  search_saved_publications(
    ctx: McpToolContext,
    query: string,
  ): Promise<PublicationRow[]>;
  retrieve_report_summary(
    ctx: McpToolContext,
    reportId: string,
  ): Promise<ResearchReportRow | null>;
  get_dashboard_statistics(ctx: McpToolContext): Promise<{
    totalProjects: number;
    savedPublications: number;
    totalReports: number;
  }>;
  list_dataset_metadata(ctx: McpToolContext): Promise<DatasetMetadataRow[]>;
  retrieve_research_notes(
    ctx: McpToolContext,
    projectId: string,
  ): Promise<ResearchNoteRow[]>;
  explain_evaluation_metrics(
    ctx: McpToolContext,
    metricId: string,
  ): Promise<ReportMetricsRow | null>;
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
    return { allowed: false, reason: "Unknown MCP tool." };
  }
  if (!ctx.role || !hasPermission(ctx.role, def.requiredPermission)) {
    return {
      allowed: false,
      reason: `Forbidden: role "${ctx.role ?? "none"}" lacks "${def.requiredPermission}".`,
    };
  }
  return { allowed: true };
}
