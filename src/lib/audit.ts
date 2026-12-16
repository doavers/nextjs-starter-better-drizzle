import { db } from "@/db/drizzle";
import { auditLogs } from "@/db/schema";
import { redact } from "@/lib/audit-utils";
import logger from "@/lib/logger";
import type { AuditRequestContext } from "@/lib/request-ip";

export type AuditCategory = "auth" | "user" | "organization" | "member" | "invitation" | "security";

export type AuditActor = {
  id?: string | null;
  email?: string | null;
  role?: string | null;
};

export type AuditTarget = {
  type: string;
  id?: string | null;
  label?: string | null;
};

export type AuditInput = {
  eventType: string;
  category: AuditCategory;
  action: string;
  actor?: AuditActor;
  target?: AuditTarget;
  changes?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  context?: AuditRequestContext;
};

export const recordAudit = async (input: AuditInput): Promise<void> => {
  const eventType = typeof input?.eventType === "string" ? input.eventType : "unknown";

  try {
    await db.insert(auditLogs).values({
      eventType: input.eventType,
      category: input.category,
      action: input.action,
      actorId: input.actor?.id ?? null,
      actorEmail: input.actor?.email ?? null,
      actorRole: input.actor?.role ?? null,
      targetType: input.target?.type ?? null,
      targetId: input.target?.id ?? null,
      targetLabel: input.target?.label ?? null,
      ipAddress: input.context?.ipAddress ?? null,
      userAgent: input.context?.userAgent ?? null,
      requestId: input.context?.requestId ?? null,
      changes: input.changes ? (redact(input.changes) as Record<string, unknown>) : null,
      metadata: input.metadata ? (redact(input.metadata) as Record<string, unknown>) : null,
    });
  } catch (error) {
    try {
      logger.error("audit.recordAudit failed", {
        additionalInfo: {
          eventType,
          error: error instanceof Error ? error.message : String(error),
        },
      });
    } catch {
      // Swallow logging failures so audit never breaks the caller.
    }
  }
};
