"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Text } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { TDataTableFeatures } from "@/lib/data-table/features";
import type { Option } from "@/types/data-table";

export type AuditLogRow = {
  id: number;
  eventType: string;
  category: string;
  action: string;
  actorEmail: string | null;
  actorId: string | null;
  actorRole: string | null;
  targetType: string | null;
  targetId: string | null;
  targetLabel: string | null;
  ipAddress: string | null;
  createdAt: string | Date;
  changes: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
};

type Translator = (key: string, values?: Record<string, string | number>) => string;

export const getCategoryOptions = (t: Translator): Option[] =>
  ["auth", "user", "organization", "member", "invitation", "security"].map((value) => ({
    value,
    label: t(`categories.${value}`),
  }));

const ACTION_KEYS: { value: string; key: string }[] = [
  { value: "create", key: "create" },
  { value: "update", key: "update" },
  { value: "delete", key: "delete" },
  { value: "switch_organization", key: "switch-organization" },
  { value: "login", key: "login" },
  { value: "login_failed", key: "login-failed" },
  { value: "logout", key: "logout" },
  { value: "password_reset_requested", key: "reset-requested" },
  { value: "password_reset_completed", key: "reset-completed" },
  { value: "password_change", key: "password-change" },
  { value: "enable", key: "enable" },
  { value: "disable", key: "disable" },
  { value: "verify", key: "verify" },
  { value: "revoke", key: "revoke" },
  { value: "ban", key: "ban" },
  { value: "unban", key: "unban" },
  { value: "impersonate", key: "impersonate" },
  { value: "accept", key: "accept" },
  { value: "cancel", key: "cancel" },
  { value: "remove", key: "remove" },
  { value: "set_role", key: "set-role" },
];

export const getActionOptions = (t: Translator): Option[] =>
  ACTION_KEYS.map(({ value, key }) => ({ value, label: t(`actions.${key}`) }));

export const createAuditLogColumns = (t: Translator): ColumnDef<TDataTableFeatures, AuditLogRow>[] => {
  const AuditLogDetails = ({ row }: { row: AuditLogRow }) => (
    <Dialog>
      <DialogTrigger asChild>
        <button
          className="text-primary text-xs underline"
          type="button"
          aria-label={t("columns.view-details", { event: row.eventType })}
        >
          {t("columns.view")}
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{row.eventType}</DialogTitle>
        </DialogHeader>
        <pre className="bg-muted max-h-96 overflow-auto rounded p-3 text-xs">
          {JSON.stringify({ changes: row.changes, metadata: row.metadata }, null, 2)}
        </pre>
      </DialogContent>
    </Dialog>
  );

  return [
    {
      accessorKey: "createdAt",
      id: "createdAt",
      header: t("columns.time"),
      cell: ({ row }) => <span className="whitespace-nowrap">{new Date(row.original.createdAt).toLocaleString()}</span>,
      enableSorting: false,
    },
    {
      accessorKey: "eventType",
      id: "eventType",
      header: t("columns.event"),
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.eventType}</span>,
      meta: {
        label: t("columns.search-label"),
        placeholder: t("columns.search-placeholder"),
        variant: "text",
        icon: Text,
      },
      enableColumnFilter: true,
    },
    {
      accessorKey: "category",
      id: "category",
      header: t("columns.category"),
      cell: ({ row }) => (
        <Badge variant="secondary" className="capitalize">
          {row.original.category}
        </Badge>
      ),
      meta: {
        label: t("columns.category-label"),
        variant: "select",
        options: getCategoryOptions(t),
      },
      enableColumnFilter: true,
    },
    {
      accessorKey: "action",
      id: "action",
      header: t("columns.action"),
      cell: ({ row }) => <span className="text-sm">{row.original.action}</span>,
      meta: {
        label: t("columns.action-label"),
        variant: "select",
        options: getActionOptions(t),
      },
      enableColumnFilter: true,
    },
    {
      id: "actor",
      accessorFn: (row) => row.actorEmail ?? row.actorId ?? "-",
      header: t("columns.actor"),
      cell: ({ row }) => <span className="text-sm">{row.original.actorEmail ?? row.original.actorId ?? "-"}</span>,
      enableSorting: false,
    },
    {
      id: "target",
      accessorFn: (row) => row.targetLabel ?? row.targetId ?? "-",
      header: t("columns.target"),
      cell: ({ row }) => <span className="text-sm">{row.original.targetLabel ?? row.original.targetId ?? "-"}</span>,
      enableSorting: false,
    },
    {
      accessorKey: "ipAddress",
      id: "ipAddress",
      header: t("columns.ip"),
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.ipAddress ?? "-"}</span>,
      enableSorting: false,
    },
    {
      id: "details",
      header: t("columns.details"),
      cell: ({ row }) => <AuditLogDetails row={row.original} />,
      enableSorting: false,
    },
  ];
};
