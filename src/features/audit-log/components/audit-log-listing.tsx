"use client";

import { useTranslations } from "next-intl";
import { parseAsInteger, parseAsString, useQueryState } from "nuqs";
import { useEffect, useMemo, useState } from "react";

import { getAuditLogsAction } from "@/actions/common/audit-log-action";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { DataTableWithActionBar } from "@/components/data-table/data-table-with-action-bar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createAuditLogColumns, type AuditLogRow } from "@/features/audit-log/components/columns";
import { useDataTable } from "@/hooks/use-data-table";

export function AuditLogListing() {
  const t = useTranslations("dashboard.audit");
  const [rows, setRows] = useState<AuditLogRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1));
  const [perPage] = useQueryState("perPage", parseAsInteger.withDefault(10));
  const [search] = useQueryState("eventType", parseAsString.withDefault(""));
  const [category] = useQueryState("category", parseAsString.withDefault(""));
  const [action] = useQueryState("action", parseAsString.withDefault(""));
  const [from, setFrom] = useQueryState("from", parseAsString.withDefault(""));
  const [to, setTo] = useQueryState("to", parseAsString.withDefault(""));

  useEffect(() => {
    let active = true;

    const fetchAuditLogs = async () => {
      try {
        setLoading(true);
        const result = await getAuditLogsAction({
          page,
          size: perPage,
          search: search || undefined,
          category: category || undefined,
          action: action || undefined,
          from: from || undefined,
          to: to || undefined,
        });
        if (!active) return;
        setRows(result.rows as AuditLogRow[]);
        setTotal(result.total);
      } catch (error) {
        console.error("Error loading audit logs:", error);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchAuditLogs();

    return () => {
      active = false;
    };
  }, [page, perPage, search, category, action, from, to]);

  const pageCount = Math.max(1, Math.ceil(total / perPage));

  const columns = useMemo(() => createAuditLogColumns(t), [t]);

  const { table } = useDataTable({
    data: rows,
    columns,
    pageCount,
    shallow: false,
    debounceMs: 500,
  });

  if (loading && rows.length === 0) {
    return <div className="p-6 text-center text-sm">{t("loading")}</div>;
  }

  return (
    <DataTableWithActionBar table={table}>
      <div className="space-y-2">
        <DataTableToolbar data={rows} table={table} />
        <div className="mx-4 flex flex-wrap items-end gap-2 md:mx-6 lg:mx-8">
          <div className="space-y-1">
            <Label htmlFor="audit-from" className="text-xs">
              {t("from")}
            </Label>
            <Input
              id="audit-from"
              type="date"
              value={from}
              className="h-8 w-40"
              onChange={(event) => {
                void setFrom(event.target.value);
                void setPage(1);
              }}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="audit-to" className="text-xs">
              {t("to")}
            </Label>
            <Input
              id="audit-to"
              type="date"
              value={to}
              className="h-8 w-40"
              onChange={(event) => {
                void setTo(event.target.value);
                void setPage(1);
              }}
            />
          </div>
        </div>
      </div>
    </DataTableWithActionBar>
  );
}
