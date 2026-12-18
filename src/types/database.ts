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
        Relationships: [
          {
            foreignKeyName: "project_members_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "project_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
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
        Relationships: [
          {
            foreignKeyName: "research_reports_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_reports_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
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
        Relationships: [
          {
            foreignKeyName: "activity_logs_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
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
        Relationships: [
          {
            foreignKeyName: "user_preferences_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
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
