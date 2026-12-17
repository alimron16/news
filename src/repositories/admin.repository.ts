import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const adminRepository = {
  async findById(id: string) {
    return prisma.admin.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
      },
    });
  },

  async findByEmail(email: string) {
    return prisma.admin.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
      },
    });
  },

  async listAll() {
    return prisma.admin.findMany({
      orderBy: [{ createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
  },

  async create(data: {
    name: string;
    email: string;
    passwordHash: string;
    role: Role;
  }) {
    return prisma.admin.create({
      data: {
        ...data,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
      },
    });
  },

  async updateRole(id: string, role: Role) {
    return prisma.admin.update({
      where: { id },
      data: { role },
      select: { id: true, email: true, role: true },
    });
  },

  async findByIdWithPassword(id: string) {
    return prisma.admin.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        isActive: true,
      },
    });
  },

  async updateActive(id: string, isActive: boolean) {
    return prisma.admin.update({
      where: { id },
      data: { isActive },
      select: { id: true, email: true, isActive: true },
    });
  },

  async updatePasswordHash(id: string, passwordHash: string) {
    return prisma.admin.update({
      where: { id },
      data: { passwordHash },
      select: { id: true, email: true },
    });
  },
};
