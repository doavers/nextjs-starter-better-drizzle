import type { AuditCategory, AuditTarget } from "@/lib/audit";
import { recordAudit } from "@/lib/audit";
import { actorFromJwt } from "@/lib/audit-actors";
import { getRequestContext } from "@/lib/request-ip";

export const auditApiAction = async (input: {
  jwtData: unknown;
  request: Request;
  eventType: string;
  category: AuditCategory;
  action: string;
  target?: AuditTarget;
  changes?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}): Promise<void> => {
  await recordAudit({
    eventType: input.eventType,
    category: input.category,
    action: input.action,
    actor: actorFromJwt(input.jwtData),
    target: input.target,
    changes: input.changes,
    metadata: input.metadata,
    context: getRequestContext(input.request.headers),
  });
};
