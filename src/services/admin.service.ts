import type { Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { logAudit } from "@/lib/audit";
import type { AuthenticatedAdmin } from "@/lib/authorization";
import {
  createAdminSchema,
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
};
