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

export const CATEGORY_OPTIONS: Option[] = [
  { label: "Auth", value: "auth" },
  { label: "User", value: "user" },
  { label: "Organization", value: "organization" },
  { label: "Member", value: "member" },
  { label: "Invitation", value: "invitation" },
  { label: "Security", value: "security" },
];

export const ACTION_OPTIONS: Option[] = [
  { label: "Create", value: "create" },
  { label: "Update", value: "update" },
  { label: "Delete", value: "delete" },
  { label: "Switch organization", value: "switch_organization" },
  { label: "Login", value: "login" },
  { label: "Login failed", value: "login_failed" },
  { label: "Logout", value: "logout" },
  { label: "Password reset requested", value: "password_reset_requested" },
  { label: "Password reset completed", value: "password_reset_completed" },
  { label: "Password change", value: "password_change" },
  { label: "Enable", value: "enable" },
  { label: "Disable", value: "disable" },
  { label: "Verify", value: "verify" },
  { label: "Revoke", value: "revoke" },
  { label: "Ban", value: "ban" },
  { label: "Unban", value: "unban" },
  { label: "Impersonate", value: "impersonate" },
  { label: "Accept", value: "accept" },
  { label: "Cancel", value: "cancel" },
  { label: "Remove", value: "remove" },
  { label: "Set role", value: "set_role" },
];

const AuditLogDetails = ({ row }: { row: AuditLogRow }) => (
  <Dialog>
    <DialogTrigger asChild>
      <button className="text-primary text-xs underline" type="button" aria-label={`View details for ${row.eventType}`}>
        View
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

export const auditLogColumns: ColumnDef<TDataTableFeatures, AuditLogRow>[] = [
  {
    accessorKey: "createdAt",
    id: "createdAt",
    header: "TIME",
    cell: ({ row }) => <span className="whitespace-nowrap">{new Date(row.original.createdAt).toLocaleString()}</span>,
    enableSorting: false,
  },
  {
    accessorKey: "eventType",
    id: "eventType",
    header: "EVENT",
    cell: ({ row }) => <span className="font-mono text-xs">{row.original.eventType}</span>,
    meta: {
      label: "Search",
      placeholder: "Search actor, target, event",
      variant: "text",
      icon: Text,
    },
    enableColumnFilter: true,
  },
  {
    accessorKey: "category",
    id: "category",
    header: "CATEGORY",
    cell: ({ row }) => (
      <Badge variant="secondary" className="capitalize">
        {row.original.category}
      </Badge>
    ),
    meta: {
      label: "Category",
      variant: "select",
      options: CATEGORY_OPTIONS,
    },
    enableColumnFilter: true,
  },
  {
    accessorKey: "action",
    id: "action",
    header: "ACTION",
    cell: ({ row }) => <span className="text-sm">{row.original.action}</span>,
    meta: {
      label: "Action",
      variant: "select",
      options: ACTION_OPTIONS,
    },
    enableColumnFilter: true,
  },
  {
    id: "actor",
    accessorFn: (row) => row.actorEmail ?? row.actorId ?? "-",
    header: "ACTOR",
    cell: ({ row }) => <span className="text-sm">{row.original.actorEmail ?? row.original.actorId ?? "-"}</span>,
    enableSorting: false,
  },
  {
    id: "target",
    accessorFn: (row) => row.targetLabel ?? row.targetId ?? "-",
    header: "TARGET",
    cell: ({ row }) => <span className="text-sm">{row.original.targetLabel ?? row.original.targetId ?? "-"}</span>,
    enableSorting: false,
  },
  {
    accessorKey: "ipAddress",
    id: "ipAddress",
    header: "IP",
    cell: ({ row }) => <span className="font-mono text-xs">{row.original.ipAddress ?? "-"}</span>,
    enableSorting: false,
  },
  {
    id: "details",
    header: "DETAILS",
    cell: ({ row }) => <AuditLogDetails row={row.original} />,
    enableSorting: false,
  },
];
