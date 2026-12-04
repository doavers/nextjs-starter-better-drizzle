import type { ColumnDef, RowData } from "@tanstack/react-table";

import type { TDataTableFeatures } from "@/lib/data-table/features";

import { dragColumn } from "./drag-column";

export function withDndColumn<T extends RowData>(
  columns: ColumnDef<TDataTableFeatures, T>[],
): ColumnDef<TDataTableFeatures, T>[] {
  return [dragColumn as ColumnDef<TDataTableFeatures, T>, ...columns];
}
