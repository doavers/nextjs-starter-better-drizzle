/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { ColumnDef } from "@tanstack/react-table";
import type { RowData } from "@tanstack/react-table";
import { parseAsInteger, useQueryState } from "nuqs";

import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { DataTableWithActionBar } from "@/components/data-table/data-table-with-action-bar";
import { useDataTable } from "@/hooks/use-data-table";
import type { TDataTableFeatures } from "@/lib/data-table/features";

interface OrganizationTableParams<TData extends RowData> {
  data: TData[];
  totalItems: number;
  columns: ColumnDef<TDataTableFeatures, TData, unknown>[];
}

function copyDataExcluded(data: any[]) {
  return data.map(({ logo, ...rest }) => rest);
}

export function OrganizationTable<TData extends RowData>({
  data,
  totalItems,
  columns,
}: OrganizationTableParams<TData>) {
  const [pageSize] = useQueryState("perPage", parseAsInteger.withDefault(10));

  const pageCount = Math.ceil(totalItems / pageSize);

  const { table } = useDataTable({
    data,
    columns,
    pageCount: pageCount,
    shallow: false, // Setting to false triggers a network request with the updated querystring.
    debounceMs: 500,
  });

  return (
    <DataTableWithActionBar table={table}>
      <DataTableToolbar data={copyDataExcluded(data)} table={table} />
    </DataTableWithActionBar>
  );
}
