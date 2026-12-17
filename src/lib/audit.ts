import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type AuditAction =
  | "ARTICLE_CREATE_MANUAL"
  | "ARTICLE_PUBLISH"
  | "ARTICLE_REJECT"
  | "ARTICLE_EDIT"
  | "ARTICLE_DELETE"
  | "ADMIN_CREATE"
  | "ADMIN_UPDATE_ROLE"
  | "ADMIN_TOGGLE_ACTIVE"
  | "ADMIN_CHANGE_PASSWORD"
  | "ADMIN_RESET_PASSWORD"
  | "SETTINGS_UPDATE"
  | "AD_UPDATE";

export type AuditTargetType = "ARTICLE" | "ADMIN" | "SETTINGS" | "AD";

export interface LogAuditInput {
  adminId: string;
  action: AuditAction;
  targetType: AuditTargetType;
  targetId: string;
  metadata?: Prisma.InputJsonValue;
}

export async function logAudit(input: LogAuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        adminId: input.adminId,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId,
        metadata: input.metadata,
      },
    });
  } catch (error) {
    // Audit log failure should be logged prominently without crashing the app silently
    console.error("Failed to write audit log:", error, input);
  }
}
