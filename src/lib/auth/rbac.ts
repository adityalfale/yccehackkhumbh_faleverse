import {
  SELF_REGISTER_ROLES,
  type Permission,
  type UserRole,
} from "@/types/auth";

export const PROTECTED_ROUTES = [
  "/dashboard",
  "/workspace",
  "/projects",
  "/upload",
  "/uploads",
  "/knowledge",
  "/datasets",
  "/surveillance",
  "/reports",
  "/history",
  "/profile",
  "/settings",
  "/visualization",
  "/evaluation",
  "/assistant",
] as const;
export const AUTH_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
] as const;

const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
  researcher: new Set<Permission>([
    "projects:create",
    "projects:manage_own",
    "reports:manage_authorized",
    "reports:view_authorized",
    "reports:export_permitted",
    "stats:view_aggregate",
    "visualizations:educational",
  ]),
  public_health_analyst: new Set<Permission>([
    "reports:view_authorized",
    "reports:export_permitted",
    "stats:view_aggregate",
    "visualizations:educational",
  ]),
  administrator: new Set<Permission>([
    "projects:create",
    "projects:manage_own",
    "reports:manage_authorized",
    "reports:view_authorized",
    "reports:export_permitted",
    "stats:view_aggregate",
    "visualizations:educational",
    "users:manage",
    "audit_logs:view",
  ]),
};

/**
 * Returns whether the given role holds a specific server-enforced permission.
 */
export function hasPermission(
  role: UserRole | null | undefined,
  permission: Permission,
): boolean {
  if (!role) {
    return false;
  }
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

/**
 * Returns all permissions assigned to a role in deterministic order.
 */
export function getPermissionsForRole(role: UserRole): Permission[] {
  return Array.from(ROLE_PERMISSIONS[role]);
}

/**
 * Only Researcher and Public Health Analyst can be selected during self-registration.
 */
export function canSelfAssignRole(role: string): boolean {
  return (SELF_REGISTER_ROLES as readonly string[]).includes(role);
}

/**
 * Only active Administrators can manage user roles or review system activity logs.
 */
export function canManageUserRoles(
  actorRole: UserRole | null | undefined,
): boolean {
  return hasPermission(actorRole, "users:manage");
}

export function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

export function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}
