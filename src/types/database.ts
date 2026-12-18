import type { UserRole } from "@/types/auth";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ResearchDomain =
  | "general_anatomy"
  | "epidemiology_aggregate"
  | "educational_imaging"
  | "public_health_summary";

export type ProjectStatus = "draft" | "active" | "archived";
export type ProjectMemberRole = "owner" | "editor" | "viewer";
export type ReportType =
  | "aggregate_summary"
  | "educational_anatomy"
  | "public_health_brief";
export type ReportVisibility = "private" | "project" | "authorized_analysts";
export type ThemePreference = "dark" | "system";
export type ExportFormatPreference = "json" | "csv";

export type PublicationCategory =
  | "overview"
  | "surveillance"
  | "transmission"
  | "prevention"
  | "clinical_guidance"
  | "published_literature";

export type DatasetCategory =
  | "published_literature"
  | "aggregate_surveillance"
  | "educational_anatomy"
  | "evaluation_summary"
  | "historical_public_health";

export type DatasetVerificationStatus =
  | "available_reference"
  | "imported_aggregate_report"
  | "verified_source"
  | "missing_information";

export type EvaluationVerificationStatus =
  | "published_result"
  | "unavailable_evaluation";

export type BookmarkResourceType = "publication" | "dataset";

export type ProfileRow = {
  id: string;
  email: string;
  full_name: string;
  organization: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ProjectRow = {
  id: string;
  owner_id: string;
  title: string;
  slug: string;
  description: string;
  research_domain: ResearchDomain;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
};

export type ProjectMemberRow = {
  id: string;
  project_id: string;
  user_id: string;
  member_role: ProjectMemberRole;
  invited_by: string | null;
  created_at: string;
};

export type ResearchReportRow = {
  id: string;
  project_id: string;
  author_id: string;
  title: string;
  summary: string;
  report_type: ReportType;
  visibility: ReportVisibility;
  is_exportable: boolean;
  aggregate_metadata: Json;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ActivityLogRow = {
  id: string;
  actor_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  metadata: Json;
  created_at: string;
};

export type UserPreferencesRow = {
  user_id: string;
  theme: ThemePreference;
  reduced_motion: boolean;
  stereo_view_enabled: boolean;
  default_export_format: ExportFormatPreference;
  email_notifications: boolean;
  created_at: string;
  updated_at: string;
};

export type PublicationRow = {
  id: string;
  owner_id: string;
  project_id: string | null;
  title: string;
  source_org: string;
  publication_date: string;
  source_url: string;
  summary: string;
  category: PublicationCategory;
  last_reviewed_date: string;
  created_at: string;
  updated_at: string;
};

export type DatasetMetadataRow = {
  id: string;
  owner_id: string;
  project_id: string | null;
  dataset_name: string;
  publishing_org: string;
  category: DatasetCategory;
  description: string;
  publication_date: string;
  version: string;
  citation: string;
  licence: string;
  source_reference: string;
  verification_status: DatasetVerificationStatus;
  last_updated_date: string;
  created_at: string;
  updated_at: string;
};

export type ResearchNoteRow = {
  id: string;
  project_id: string;
  author_id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
};

export type AggregateSurveillanceRow = {
  id: string;
  project_id: string;
  owner_id: string;
  reporting_period: string;
  country: string;
  state_or_region: string;
  published_case_count: number | null;
  published_recovery_count: number | null;
  published_death_count: number | null;
  source_reference: string;
  import_batch_id: string;
  created_at: string;
};

export type ReportMetricsRow = {
  id: string;
  project_id: string | null;
  owner_id: string;
  report_title: string;
  auroc: number | null;
  recall: number | null;
  precision_score: number | null;
  f1_score: number | null;
  reported_baseline: string;
  evaluation_period: string;
  sample_count: number | null;
  publication_source: string;
  limitations: string;
  verification_status: EvaluationVerificationStatus;
  evaluation_method?: string;
  evaluation_date?: string;
  training_period?: string;
  source_citation?: string;
  created_at: string;
  updated_at: string;
};

export type AssistantToolActivityEntry = {
  toolName: string;
  status: "completed" | "blocked" | "timeout" | "error";
  startedAt: string;
  completedAt: string;
  recordCount: number;
  sanitizedSummary: string;
};

export type AssistantSourceRef = {
  title: string;
  sourceType: "project" | "report" | "publication" | "dataset" | "anatomy" | "metric";
  url?: string;
};

export type AssistantConversationRow = {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  created_at: string;
  updated_at: string;
};

export type AssistantMessageRow = {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  tool_activity: AssistantToolActivityEntry[];
  sources: AssistantSourceRef[];
  created_at: string;
};

export type UploadedDocumentRow = {
  id: string;
  owner_id: string;
  project_id: string | null;
  batch_id: string;
  file_name: string;
  relative_path: string;
  folder_name: string;
  format: "json" | "csv" | "xlsx" | "pdf" | "txt" | "markdown";
  mime_type: string;
  file_size: number;
  sha256_hash: string;
  validation_status: "valid" | "warning" | "invalid" | "unsupported";
  validation_summary: Json;
  upload_status: "pending" | "uploading" | "uploaded" | "failed" | "cancelled";
  storage_bucket: string;
  storage_path: string;
  preview_excerpt: string;
  record_count: number | null;
  field_count: number | null;
  created_at: string;
  updated_at: string;
};

export type BookmarkRow = {
  id: string;
  user_id: string;
  resource_type: BookmarkResourceType;
  resource_key: string;
  title: string;
  source_org: string;
  source_url: string;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          email: string;
          full_name?: string;
          organization?: string;
          role?: UserRole;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string;
          organization?: string;
          role?: UserRole;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      projects: {
        Row: ProjectRow;
        Insert: {
          id?: string;
          owner_id: string;
          title: string;
          slug: string;
          description?: string;
          research_domain?: ResearchDomain;
          status?: ProjectStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          slug?: string;
          description?: string;
          research_domain?: ResearchDomain;
          status?: ProjectStatus;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "projects_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      project_members: {
        Row: ProjectMemberRow;
        Insert: {
          id?: string;
          project_id: string;
          user_id: string;
          member_role?: ProjectMemberRole;
          invited_by?: string | null;
          created_at?: string;
        };
        Update: {
          member_role?: ProjectMemberRole;
        };
        Relationships: [];
      };
      research_reports: {
        Row: ResearchReportRow;
        Insert: {
          id?: string;
          project_id: string;
          author_id: string;
          title: string;
          summary?: string;
          report_type?: ReportType;
          visibility?: ReportVisibility;
          is_exportable?: boolean;
          aggregate_metadata?: Json;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          summary?: string;
          report_type?: ReportType;
          visibility?: ReportVisibility;
          is_exportable?: boolean;
          aggregate_metadata?: Json;
          published_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      activity_logs: {
        Row: ActivityLogRow;
        Insert: {
          id?: string;
          actor_id?: string | null;
          action: string;
          resource_type: string;
          resource_id?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      user_preferences: {
        Row: UserPreferencesRow;
        Insert: {
          user_id: string;
          theme?: ThemePreference;
          reduced_motion?: boolean;
          stereo_view_enabled?: boolean;
          default_export_format?: ExportFormatPreference;
          email_notifications?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          theme?: ThemePreference;
          reduced_motion?: boolean;
          stereo_view_enabled?: boolean;
          default_export_format?: ExportFormatPreference;
          email_notifications?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      publications: {
        Row: PublicationRow;
        Insert: {
          id?: string;
          owner_id: string;
          project_id?: string | null;
          title: string;
          source_org: string;
          publication_date?: string;
          source_url: string;
          summary?: string;
          category?: PublicationCategory;
          last_reviewed_date?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          project_id?: string | null;
          title?: string;
          source_org?: string;
          publication_date?: string;
          source_url?: string;
          summary?: string;
          category?: PublicationCategory;
          last_reviewed_date?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      dataset_metadata: {
        Row: DatasetMetadataRow;
        Insert: {
          id?: string;
          owner_id: string;
          project_id?: string | null;
          dataset_name: string;
          publishing_org: string;
          category: DatasetCategory;
          description?: string;
          publication_date?: string;
          version?: string;
          citation?: string;
          licence?: string;
          source_reference: string;
          verification_status?: DatasetVerificationStatus;
          last_updated_date?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          project_id?: string | null;
          dataset_name?: string;
          publishing_org?: string;
          category?: DatasetCategory;
          description?: string;
          publication_date?: string;
          version?: string;
          citation?: string;
          licence?: string;
          source_reference?: string;
          verification_status?: DatasetVerificationStatus;
          last_updated_date?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      research_notes: {
        Row: ResearchNoteRow;
        Insert: {
          id?: string;
          project_id: string;
          author_id: string;
          title: string;
          content?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          content?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      aggregate_surveillance: {
        Row: AggregateSurveillanceRow;
        Insert: {
          id?: string;
          project_id: string;
          owner_id: string;
          reporting_period: string;
          country: string;
          state_or_region: string;
          published_case_count?: number | null;
          published_recovery_count?: number | null;
          published_death_count?: number | null;
          source_reference: string;
          import_batch_id?: string;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      report_metrics: {
        Row: ReportMetricsRow;
        Insert: {
          id?: string;
          project_id?: string | null;
          owner_id: string;
          report_title: string;
          auroc?: number | null;
          recall?: number | null;
          precision_score?: number | null;
          f1_score?: number | null;
          reported_baseline?: string;
          evaluation_period?: string;
          sample_count?: number | null;
          publication_source: string;
          limitations?: string;
          verification_status?: EvaluationVerificationStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          report_title?: string;
          auroc?: number | null;
          recall?: number | null;
          precision_score?: number | null;
          f1_score?: number | null;
          reported_baseline?: string;
          evaluation_period?: string;
          sample_count?: number | null;
          publication_source?: string;
          limitations?: string;
          verification_status?: EvaluationVerificationStatus;
          updated_at?: string;
        };
        Relationships: [];
      };
      bookmarks: {
        Row: BookmarkRow;
        Insert: {
          id?: string;
          user_id: string;
          resource_type: BookmarkResourceType;
          resource_key: string;
          title: string;
          source_org?: string;
          source_url?: string;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      assistant_conversations: {
        Row: AssistantConversationRow;
        Insert: {
          id?: string;
          user_id: string;
          project_id?: string | null;
          title: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          project_id?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      assistant_messages: {
        Row: AssistantMessageRow;
        Insert: {
          id?: string;
          conversation_id: string;
          user_id: string;
          role: "user" | "assistant";
          content: string;
          tool_activity?: AssistantToolActivityEntry[];
          sources?: AssistantSourceRef[];
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      uploaded_documents: {
        Row: UploadedDocumentRow;
        Insert: {
          id?: string;
          owner_id: string;
          project_id?: string | null;
          batch_id: string;
          file_name: string;
          relative_path: string;
          folder_name?: string;
          format: "json" | "csv" | "xlsx" | "pdf" | "txt" | "markdown";
          mime_type: string;
          file_size: number;
          sha256_hash?: string;
          validation_status: "valid" | "warning" | "invalid" | "unsupported";
          validation_summary?: Json;
          upload_status: "pending" | "uploading" | "uploaded" | "failed" | "cancelled";
          storage_bucket?: string;
          storage_path: string;
          preview_excerpt?: string;
          record_count?: number | null;
          field_count?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          project_id?: string | null;
          upload_status?: "pending" | "uploading" | "uploaded" | "failed" | "cancelled";
          validation_summary?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      current_user_role: {
        Args: Record<PropertyKey, never>;
        Returns: UserRole;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      record_activity: {
        Args: {
          p_action: string;
          p_resource_type: string;
          p_resource_id?: string | null;
          p_metadata?: Json;
        };
        Returns: string;
      };
    };
  };
};
