export type RoleName = "SUPER_ADMIN" | "EDITOR" | "STAFF";

export type Permission =
  | "article:read"
  | "article:create"
  | "article:edit"
  | "article:publish"
  | "article:reject"
  | "article:delete"
  | "admin:manage"
  | "audit:read"
  | "settings:manage"
  | "ads:manage";

export const ROLE_PERMISSIONS: Record<RoleName, readonly Permission[]> = {
  SUPER_ADMIN: [
    "article:read",
    "article:create",
    "article:edit",
    "article:publish",
    "article:reject",
    "article:delete",
    "admin:manage",
    "audit:read",
    "settings:manage",
    "ads:manage",
  ],
  EDITOR: [
    "article:read",
    "article:create",
    "article:edit",
    "article:publish",
    "article:reject",
    "settings:manage",
  ],
  STAFF: ["article:read", "article:create"],
} as const;

export function hasPermission(
  role: RoleName | null | undefined,
  permission: Permission
): boolean {
  if (!role) return false;
  const permissions = ROLE_PERMISSIONS[role];
  if (!permissions) return false;
  return permissions.includes(permission);
}

export function getPermissionsForRole(
  role: RoleName | null | undefined
): readonly Permission[] {
  if (!role) return [];
  return ROLE_PERMISSIONS[role] ?? [];
}
