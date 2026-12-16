"use client";

import type { Column, RowData } from "@tanstack/react-table";
import { CrossIcon, FileDownIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { DataTableDateFilter } from "@/components/data-table/data-table-date-filter";
import { DataTableFacetedFilter } from "@/components/data-table/data-table-faceted-filter";
import { DataTableSliderFilter } from "@/components/data-table/data-table-slider-filter";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DataTableInstance, TDataTableFeatures } from "@/lib/data-table/features";
import { exportToCSV, exportToXLSX } from "@/lib/export";
import { cn } from "@/lib/utils";

interface DataTableToolbarProps<TData extends RowData> extends React.ComponentProps<"div"> {
  data: TData[];
  table: DataTableInstance<TData>;
}

export function DataTableToolbar<TData extends RowData>({
  data,
  table,
  children,
  className,
  ...props
}: DataTableToolbarProps<TData>) {
  const t = useTranslations("dashboard.common");
  const isFiltered = table.state.columnFilters.length > 0;

  const columns = React.useMemo(() => table.getAllColumns().filter((column) => column.getCanFilter()), [table]);

  const onReset = React.useCallback(() => {
    table.resetColumnFilters();
  }, [table]);

  return (
    <div
      role="toolbar"
      aria-orientation="horizontal"
      className={cn("mx-4 flex flex-wrap items-start justify-between gap-2 p-1 md:mx-6 lg:mx-8", className)}
      {...props}
    >
      <div className="flex flex-1 flex-wrap items-center gap-2">
        {columns.map((column) => (
          <DataTableToolbarFilter key={column.id} column={column} />
        ))}
        {isFiltered && (
          <Button
            aria-label={t("reset-filters")}
            variant="outline"
            size="sm"
            className="border-dashed"
            onClick={onReset}
          >
            <CrossIcon />
            {t("reset")}
          </Button>
        )}
      </div>
      <div className="ml-auto flex items-center gap-2">
        {children}
        <Button aria-label={t("export-csv")} className="mr-2" onClick={() => exportToCSV(data, "export_data")}>
          <FileDownIcon />
          <span className="hidden sm:inline">{t("export-csv")}</span>
          <span className="sm:hidden">CSV</span>
        </Button>
        <Button aria-label={t("export-xlsx")} className="mr-2" onClick={() => exportToXLSX(data, "export_data")}>
          <FileDownIcon />
          <span className="hidden sm:inline">{t("export-xlsx")}</span>
          <span className="sm:hidden">XLSX</span>
        </Button>
        <DataTableViewOptions table={table} />
      </div>
    </div>
  );
}
interface DataTableToolbarFilterProps<TData extends RowData> {
  column: Column<TDataTableFeatures, TData>;
}

function DataTableToolbarFilter<TData extends RowData>({ column }: DataTableToolbarFilterProps<TData>) {
  {
    const columnMeta = column.columnDef.meta;

    const onFilterRender = React.useCallback(() => {
      if (!columnMeta?.variant) return null;

      switch (columnMeta.variant) {
        case "text":
          return (
            <Input
              placeholder={columnMeta.placeholder ?? columnMeta.label}
              value={(column.getFilterValue() as string) ?? ""}
              onChange={(event) => column.setFilterValue(event.target.value)}
              className="h-8 w-40 lg:w-56"
            />
          );

        case "number":
          return (
            <div className="relative">
              <Input
                type="number"
                inputMode="numeric"
                placeholder={columnMeta.placeholder ?? columnMeta.label}
                value={(column.getFilterValue() as string) ?? ""}
                onChange={(event) => column.setFilterValue(event.target.value)}
                className={cn("h-8 w-[120px]", columnMeta.unit && "pr-8")}
              />
              {columnMeta.unit && (
                <span className="bg-accent text-muted-foreground absolute top-0 right-0 bottom-0 flex items-center rounded-r-md px-2 text-sm">
                  {columnMeta.unit}
                </span>
              )}
            </div>
          );

        case "range":
          return <DataTableSliderFilter column={column} title={columnMeta.label ?? column.id} />;

        case "date":
        case "dateRange":
          return (
            <DataTableDateFilter
              column={column}
              title={columnMeta.label ?? column.id}
              multiple={columnMeta.variant === "dateRange"}
            />
          );

        case "select":
        case "multiSelect":
          return (
            <DataTableFacetedFilter
              column={column}
              title={columnMeta.label ?? column.id}
              options={columnMeta.options ?? []}
              multiple={columnMeta.variant === "multiSelect"}
            />
          );

        default:
          return null;
      }
    }, [column, columnMeta]);

    return onFilterRender();
  }
}
