import type { Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { logAudit } from "@/lib/audit";
import type { AuthenticatedAdmin } from "@/lib/authorization";
import {
  changeOwnPasswordSchema,
  createAdminSchema,
  resetAdminPasswordSchema,
  toggleAdminActiveSchema,
  updateAdminRoleSchema,
} from "@/lib/security/sanitize";
import { adminRepository } from "@/repositories/admin.repository";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/services/errors";

export const adminService = {
  async createAdmin(
    actor: AuthenticatedAdmin,
    input: { name: string; email: string; password: string; role: string }
  ) {
    const parsed = createAdminSchema.safeParse(input);
    if (!parsed.success) {
      const firstError =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Data admin tidak valid.";
      throw new ValidationError(firstError);
    }

    const existing = await adminRepository.findByEmail(parsed.data.email);
    if (existing) {
      throw new ConflictError("Email admin sudah terdaftar.");
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const created = await adminRepository.create({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      role: parsed.data.role as Role,
    });

    await logAudit({
      adminId: actor.id,
      action: "ADMIN_CREATE",
      targetType: "ADMIN",
      targetId: created.id,
      metadata: {
        email: created.email,
        role: created.role,
      },
    });

    return created;
  },

  async updateAdminRole(
    actor: AuthenticatedAdmin,
    input: { adminId: string; role: Role }
  ) {
    const parsed = updateAdminRoleSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("Input perubahan role tidak valid.");
    }

    if (parsed.data.adminId === actor.id) {
      throw new ValidationError(
        "Anda tidak dapat mengubah role akun Anda sendiri."
      );
    }

    const target = await adminRepository.findById(parsed.data.adminId);
    if (!target) {
      throw new NotFoundError("Admin tidak ditemukan.");
    }

    if (target.role === parsed.data.role) {
      return { changed: false };
    }

    await adminRepository.updateRole(target.id, parsed.data.role as Role);

    await logAudit({
      adminId: actor.id,
      action: "ADMIN_UPDATE_ROLE",
      targetType: "ADMIN",
      targetId: target.id,
      metadata: {
        email: target.email,
        previousRole: target.role,
        newRole: parsed.data.role,
      },
    });

    return { changed: true };
  },

  async toggleAdminActive(
    actor: AuthenticatedAdmin,
    input: { adminId: string; isActive: boolean }
  ) {
    const parsed = toggleAdminActiveSchema.safeParse(input);
    if (!parsed.success) {
      throw new ValidationError("Input status aktif tidak valid.");
    }

    if (parsed.data.adminId === actor.id && !parsed.data.isActive) {
      throw new ValidationError(
        "Anda tidak dapat menonaktifkan akun Anda sendiri."
      );
    }

    const target = await adminRepository.findById(parsed.data.adminId);
    if (!target) {
      throw new NotFoundError("Admin tidak ditemukan.");
    }

    await adminRepository.updateActive(target.id, parsed.data.isActive);

    await logAudit({
      adminId: actor.id,
      action: "ADMIN_TOGGLE_ACTIVE",
      targetType: "ADMIN",
      targetId: target.id,
      metadata: {
        email: target.email,
        previousIsActive: target.isActive,
        newIsActive: parsed.data.isActive,
      },
    });

    return { isActive: parsed.data.isActive };
  },

  async changeOwnPassword(
    actor: AuthenticatedAdmin,
    input: {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    }
  ) {
    const parsed = changeOwnPasswordSchema.safeParse(input);
    if (!parsed.success) {
      const firstError =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Input ubah password tidak valid.";
      throw new ValidationError(firstError);
    }

    const existing = await adminRepository.findByIdWithPassword(actor.id);
    if (!existing || !existing.isActive) {
      throw new NotFoundError("Akun admin tidak ditemukan atau tidak aktif.");
    }

    const currentMatches = await bcrypt.compare(
      parsed.data.currentPassword,
      existing.passwordHash
    );
    if (!currentMatches) {
      throw new ValidationError("Password saat ini salah.");
    }

    const newHash = await bcrypt.hash(parsed.data.newPassword, 12);
    await adminRepository.updatePasswordHash(existing.id, newHash);

    await logAudit({
      adminId: actor.id,
      action: "ADMIN_CHANGE_PASSWORD",
      targetType: "ADMIN",
      targetId: actor.id,
      metadata: {
        email: existing.email,
      },
    });

    return { ok: true };
  },

  async resetAdminPassword(
    actor: AuthenticatedAdmin,
    input: { adminId: string; newPassword: string }
  ) {
    const parsed = resetAdminPasswordSchema.safeParse(input);
    if (!parsed.success) {
      const firstError =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ??
        "Input reset password tidak valid.";
      throw new ValidationError(firstError);
    }

    if (parsed.data.adminId === actor.id) {
      throw new ValidationError(
        "Gunakan menu Ubah Password untuk mengganti password akun Anda sendiri."
      );
    }

    const target = await adminRepository.findById(parsed.data.adminId);
    if (!target) {
      throw new NotFoundError("Admin tidak ditemukan.");
    }

    const newHash = await bcrypt.hash(parsed.data.newPassword, 12);
    await adminRepository.updatePasswordHash(target.id, newHash);

    await logAudit({
      adminId: actor.id,
      action: "ADMIN_RESET_PASSWORD",
      targetType: "ADMIN",
      targetId: target.id,
      metadata: {
        email: target.email,
      },
    });

    return { email: target.email };
  },
};
