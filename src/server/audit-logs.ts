import { and, count, desc, eq, gte, ilike, lte, or, type SQL } from "drizzle-orm";

import { db } from "@/db/drizzle";
import { auditLogs } from "@/db/schema";

export type AuditLogFilters = {
  page?: number;
  size?: number;
  category?: string;
  action?: string;
  search?: string;
  from?: string;
  to?: string;
};

const parseDate = (value: string, endOfDay = false) => {
  const date = new Date(endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T23:59:59.999Z` : value);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

const escapeLike = (value: string) => value.replace(/[\\%_]/g, (char) => `\\${char}`);

export const getAuditLogs = async (filters: AuditLogFilters) => {
  const rawPage = filters.page ?? 1;
  const page = Number.isInteger(rawPage) && rawPage > 0 ? Math.min(rawPage, 1_000_000) : 1;
  const rawSize = filters.size ?? 10;
  const size = Number.isInteger(rawSize) && rawSize > 0 ? Math.min(rawSize, 100) : 10;
  const conditions: SQL[] = [];

  if (filters.category) conditions.push(eq(auditLogs.category, filters.category));
  if (filters.action) conditions.push(eq(auditLogs.action, filters.action));
  if (filters.search) {
    const pattern = `%${escapeLike(filters.search)}%`;
    conditions.push(
      or(
        ilike(auditLogs.actorEmail, pattern),
        ilike(auditLogs.actorId, pattern),
        ilike(auditLogs.targetLabel, pattern),
        ilike(auditLogs.targetId, pattern),
        ilike(auditLogs.eventType, pattern),
      ) as SQL,
    );
  }
  const from = filters.from ? parseDate(filters.from) : undefined;
  const to = filters.to ? parseDate(filters.to, true) : undefined;
  if (from) conditions.push(gte(auditLogs.createdAt, from));
  if (to) conditions.push(lte(auditLogs.createdAt, to));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, totalRows] = await Promise.all([
    db
      .select()
      .from(auditLogs)
      .where(where)
      .orderBy(desc(auditLogs.createdAt))
      .limit(size)
      .offset((page - 1) * size),
    db.select({ value: count() }).from(auditLogs).where(where),
  ]);

  const total = totalRows[0]?.value ?? 0;
  return {
    rows,
    total,
    page,
    size,
    totalPages: Math.max(1, Math.ceil(total / size)),
  };
};
