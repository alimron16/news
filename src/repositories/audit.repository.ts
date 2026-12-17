import { prisma } from "@/lib/prisma";

export const auditRepository = {
  async listRecent(limit = 100) {
    return prisma.auditLog.findMany({
      orderBy: [{ createdAt: "desc" }],
      take: limit,
      include: {
        admin: {
          select: {
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });
  },
};
