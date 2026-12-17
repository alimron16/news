"use server";

import type { Role } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { signOut } from "@/lib/auth";
import {
  AuthorizationError,
  requireAuth,
  requirePermission,
} from "@/lib/authorization";
import { adminService } from "@/services/admin.service";
import { AppError } from "@/services/errors";

export interface AdminActionResult<T = undefined> {
  ok: boolean;
  message?: string;
  error?: string;
  data?: T;
}

function handleAdminActionError(error: unknown): AdminActionResult<never> {
  if (error instanceof AuthorizationError || error instanceof AppError) {
    return { ok: false, error: error.message };
  }
  console.error("Admin action error:", error);
  return { ok: false, error: "Terjadi kesalahan pada server." };
}

export async function createAdminAction(
  formData: FormData
): Promise<AdminActionResult<{ id: string }>> {
  try {
    const actor = await requirePermission("admin:manage");
    const created = await adminService.createAdmin(actor, {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      role: String(formData.get("role") ?? ""),
    });

    revalidatePath("/admin/users");

    return {
      ok: true,
      message: "Akun admin baru berhasil ditambahkan.",
      data: { id: created.id },
    };
  } catch (error) {
    return handleAdminActionError(error);
  }
}

export async function updateAdminRoleAction(input: {
  adminId: string;
  role: Role;
}): Promise<AdminActionResult> {
  try {
    const actor = await requirePermission("admin:manage");
    const { changed } = await adminService.updateAdminRole(actor, input);

    if (changed) {
      revalidatePath("/admin/users");
    }

    return {
      ok: true,
      message: changed
        ? "Role admin berhasil diperbarui."
        : "Role tidak berubah.",
    };
  } catch (error) {
    return handleAdminActionError(error);
  }
}

export async function toggleAdminActiveAction(input: {
  adminId: string;
  isActive: boolean;
}): Promise<AdminActionResult> {
  try {
    const actor = await requirePermission("admin:manage");
    const { isActive } = await adminService.toggleAdminActive(actor, input);

    revalidatePath("/admin/users");

    return {
      ok: true,
      message: isActive
        ? "Akun admin berhasil diaktifkan."
        : "Akun admin berhasil dinonaktifkan.",
    };
  } catch (error) {
    return handleAdminActionError(error);
  }
}

export async function changeOwnPasswordAction(
  formData: FormData
): Promise<AdminActionResult> {
  try {
    const actor = await requireAuth();
    await adminService.changeOwnPassword(actor, {
      currentPassword: String(formData.get("currentPassword") ?? ""),
      newPassword: String(formData.get("newPassword") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    });

    return {
      ok: true,
      message: "Password Anda berhasil diperbarui.",
    };
  } catch (error) {
    return handleAdminActionError(error);
  }
}

export async function resetAdminPasswordAction(input: {
  adminId: string;
  newPassword: string;
}): Promise<AdminActionResult> {
  try {
    const actor = await requirePermission("admin:manage");
    const { email } = await adminService.resetAdminPassword(actor, input);

    revalidatePath("/admin/users");

    return {
      ok: true,
      message: `Password untuk ${email} berhasil direset.`,
    };
  } catch (error) {
    return handleAdminActionError(error);
  }
}

export async function logoutAdminAction(): Promise<void> {
  await signOut({ redirectTo: "/admin/login" });
}
