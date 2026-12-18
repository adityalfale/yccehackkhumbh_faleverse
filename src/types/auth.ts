export const USER_ROLES = [
  "researcher",
  "public_health_analyst",
  "administrator",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const SELF_REGISTER_ROLES = [
  "researcher",
  "public_health_analyst",
] as const;

export type SelfRegisterRole = (typeof SELF_REGISTER_ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  researcher: "Researcher",
  public_health_analyst: "Public Health Analyst",
  administrator: "Administrator",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  researcher:
    "Create and manage owned research projects, manage authorized aggregate reports, and access educational visualizations.",
  public_health_analyst:
    "View explicitly authorized reports, access aggregate statistics, and export permitted reports.",
  administrator:
    "Manage authorized users and permissions, and review system activity logs.",
};

export type Permission =
  | "projects:create"
  | "projects:manage_own"
  | "reports:manage_authorized"
  | "reports:view_authorized"
  | "reports:export_permitted"
  | "stats:view_aggregate"
  | "visualizations:educational"
  | "users:manage"
  | "audit_logs:view";
