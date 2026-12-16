"use client";

import { Column, ColumnDef } from "@tanstack/react-table";
import { Text, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";

import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import type { TDataTableFeatures } from "@/lib/data-table/features";
import { OrganizationType } from "@/types/common/organization-type";

import { CellAction } from "./cell-action";

type Translator = (key: string, values?: Record<string, string | number>) => string;

export const createOrganizationColumns = (t: Translator): ColumnDef<TDataTableFeatures, OrganizationType>[] => [
  {
    accessorKey: "logo",
    id: "avatar",
    header: t("columns.logo"),
    cell: ({ row }) => {
      const logoUrl = row.original.logo;
      const name = row.original.name;

      return (
        <div className="h-10 w-10">
          <Avatar className="h-10 w-10">
            <AvatarImage src={logoUrl || undefined} alt={name} />
            <AvatarFallback className="bg-teal-500 text-white">
              {name ? name.charAt(0).toUpperCase() : "O"}
            </AvatarFallback>
          </Avatar>
        </div>
      );
    },
  },
  {
    id: "name",
    accessorKey: "name",
    header: ({ column }: { column: Column<TDataTableFeatures, OrganizationType, unknown> }) => (
      <DataTableColumnHeader column={column} title={t("columns.name")} />
    ),
    cell: ({ row }) => {
      const name = row.original.name;
      const slug = row.original.slug;

      return (
        <div className="flex flex-col">
          <span className="font-medium">{name}</span>
          <span className="text-muted-foreground text-sm">{slug}</span>
        </div>
      );
    },
    meta: {
      label: t("columns.name-label"),
      placeholder: t("columns.search-placeholder"),
      variant: "text",
      icon: Text,
    },
    enableColumnFilter: true,
  },
  {
    accessorKey: "memberCount",
    header: ({ column }: { column: Column<TDataTableFeatures, OrganizationType, unknown> }) => (
      <DataTableColumnHeader column={column} title={t("columns.members")} />
    ),
    cell: ({ cell }) => {
      const memberCount = cell.getValue() as number;
      return (
        <div className="flex items-center gap-2">
          <Users className="text-muted-foreground h-4 w-4" />
          <span className="text-sm">{memberCount || 0}</span>
        </div>
      );
    },
    enableSorting: true,
  },
  {
    accessorKey: "createdAt",
    header: ({ column }: { column: Column<TDataTableFeatures, OrganizationType, unknown> }) => (
      <DataTableColumnHeader column={column} title={t("columns.created-at")} />
    ),
    cell: ({ cell }) => {
      const createdAt = cell.getValue() as string;
      if (!createdAt) return <span className="text-muted-foreground text-sm">-</span>;

      try {
        const date = new Date(createdAt);
        return (
          <div className="text-sm">
            <div>{date.toLocaleDateString()}</div>
            <div className="text-muted-foreground">{date.toLocaleTimeString()}</div>
          </div>
        );
      } catch {
        return <span className="text-muted-foreground text-sm">-</span>;
      }
    },
    enableColumnFilter: true,
  },
  {
    id: "actions",
    header: t("columns.actions"),
    cell: ({ row }) => <CellAction data={row.original} />,
  },
];

export const useOrganizationColumns = () => {
  const t = useTranslations("dashboard.organization");
  return useMemo(() => createOrganizationColumns(t), [t]);
};

export const columns = createOrganizationColumns((key) => key);
