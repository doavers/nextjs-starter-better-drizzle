"use server";

import { requireAdmin } from "@/lib/server-access-control";
import { getAuditLogs, type AuditLogFilters } from "@/server/audit-logs";

export const getAuditLogsAction = async (filters: AuditLogFilters) => {
  await requireAdmin();
  return getAuditLogs(filters);
};
