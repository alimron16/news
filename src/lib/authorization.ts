import type { Role } from "@prisma/client";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import {
  getPermissionsForRole,
  hasPermission,
  ROLE_PERMISSIONS,
  type Permission,
} from "@/lib/permissions";
import { adminRepository } from "@/repositories/admin.repository";

export { getPermissionsForRole, hasPermission, ROLE_PERMISSIONS };
export type { Permission };

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
}

export class AuthorizationError extends Error {
  public readonly statusCode: 401 | 403;

  constructor(message: string, statusCode: 401 | 403 = 403) {
    super(message);
    this.name = "AuthorizationError";
    this.statusCode = statusCode;
  }
}

/**
 * Verifies the caller has an active authenticated admin session.
 * Always re-checks `isActive === true` and latest `role` directly from PostgreSQL.
 */
export async function requireAuth(): Promise<AuthenticatedAdmin> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    throw new AuthorizationError(
      "Autentikasi diperlukan. Silakan login kembali.",
      401
    );
  }

  const admin = await adminRepository.findById(userId);
  if (!admin || !admin.isActive) {
    throw new AuthorizationError(
      "Akun admin tidak aktif atau tidak ditemukan.",
      401
    );
  }

  return admin;
}

/**
 * Centralized RBAC/PBAC guard.
 * MUST be invoked as the first line in every protected Server Action and API Route.
 */
export async function requirePermission(
  permission: Permission
): Promise<AuthenticatedAdmin> {
  const admin = await requireAuth();

  if (!hasPermission(admin.role, permission)) {
    throw new AuthorizationError(
      `Akses ditolak: izin '${permission}' diperlukan.`,
      403
    );
  }

  return admin;
}

/**
 * Convenience guard for Admin Server Component pages.
 * Redirects unauthenticated users to `/admin/login` and unauthorized roles to `/admin`.
 */
export async function requirePagePermission(
  permission: Permission
): Promise<AuthenticatedAdmin> {
  try {
    return await requirePermission(permission);
  } catch (error) {
    if (error instanceof AuthorizationError) {
      if (error.statusCode === 401) {
        redirect("/admin/login");
      }
      redirect("/admin");
    }
    throw error;
  }
}
