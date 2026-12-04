"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { EmptyState } from "./empty-state";
import { Skeleton } from "./skeleton";

export interface TableColumn<T> {
  /** Unique column identifier. */
  id: string;
  /** Column header text or element (used in desktop <th> and default mobile card label). */
  header: React.ReactNode;
  /** Cell renderer for a row. */
  cell: (row: T, index: number) => React.ReactNode;
  /** Optional mobile card label override when header is complex. */
  mobileLabel?: React.ReactNode;
  /** Applies tabular-nums alignment for numeric metrics. */
  numeric?: boolean;
  /** Hide this column inside mobile stacked cards (<640px). */
  hideOnMobile?: boolean;
  /** Optional cell/header className. */
  className?: string;
}

export interface TableProps<T> {
  /** Data rows to render. */
  data: readonly T[];
  /** Column definitions. */
  columns: readonly TableColumn<T>[];
  /** Stable unique key extractor per row. */
  getRowKey: (row: T, index: number) => string | number;
  /** Accessible table caption (rendered visually hidden unless showCaption=true). */
  caption?: string;
  /** Render the caption visibly above the table. */
  showCaption?: boolean;
  /** Show skeleton rows and mobile card skeletons while fetching. */
  loading?: boolean;
  /** Number of skeleton rows when loading=true. */
  loadingRowCount?: number;
  /** Custom empty state element when data is empty. */
  emptyState?: React.ReactNode;
  /** Optional default empty state title override. */
  emptyTitle?: string;
  /** Optional default empty state description. */
  emptyDescription?: string;
  /** Optional row click handler (activates keyboard + pointer row interaction). */
  onRowClick?: (row: T) => void;
  /** Additional outer container classes. */
  className?: string;
}

function TableRoot({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <table
      data-slot="table"
      className={cn("w-full border-collapse text-start text-sm", className)}
      {...props}
    />
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("bg-surface-subtle border-border border-b", className)}
      {...props}
    />
  );
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("divide-border bg-surface divide-y", className)}
      {...props}
    />
  );
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn("transition-colors duration-150", className)}
      {...props}
    />
  );
}

function TableHead({ className, scope = "col", ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      scope={scope}
      className={cn(
        "text-text-muted px-4 py-3 text-start text-xs font-semibold whitespace-nowrap",
        className,
      )}
      {...props}
    />
  );
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn("text-text px-4 py-3 text-start align-middle text-sm", className)}
      {...props}
    />
  );
}

function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("text-text-muted px-4 py-2 text-start text-xs", className)}
      {...props}
    />
  );
}

/**
 * Responsive data table that renders a semantic <table> on >=640px viewports
 * and stacked mobile cards on <640px viewports to guarantee zero horizontal overflow on 375px.
 */
function Table<T>({
  data,
  columns,
  getRowKey,
  caption,
  showCaption = false,
  loading = false,
  loadingRowCount = 4,
  emptyState,
  emptyTitle,
  emptyDescription,
  onRowClick,
  className,
}: TableProps<T>) {
  const t = useTranslations("ui");
  const mobileColumns = columns.filter((col) => !col.hideOnMobile);

  if (loading) {
    return (
      <div
        data-slot="table-loading"
        aria-busy="true"
        aria-label={t("batch2.table.loading")}
        className={cn("min-w-0", className)}
      >
        <div className="border-border bg-surface shadow-card hidden overflow-hidden rounded-lg border sm:block">
          <div className="bg-surface-subtle border-border flex gap-4 border-b px-4 py-3">
            {columns.map((col) => (
              <Skeleton key={col.id} className="h-4 flex-1" />
            ))}
          </div>
          <div className="divide-border divide-y">
            {Array.from({ length: loadingRowCount }).map((_, idx) => (
              <div key={idx} className="flex gap-4 px-4 py-3.5">
                {columns.map((col) => (
                  <Skeleton key={col.id} className="h-4 flex-1" />
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:hidden">
          {Array.from({ length: loadingRowCount }).map((_, idx) => (
            <div
              key={idx}
              className="border-border bg-surface shadow-card flex flex-col gap-2.5 rounded-lg border p-4"
            >
              {mobileColumns.slice(0, 3).map((col) => (
                <div key={col.id} className="flex items-center justify-between gap-3">
                  <Skeleton className="h-3.5 w-20" />
                  <Skeleton className="h-4 w-28" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div data-slot="table-empty" className={cn("min-w-0", className)}>
        {emptyState ?? (
          <EmptyState
            title={emptyTitle ?? t("batch2.table.noData")}
            description={emptyDescription}
          />
        )}
      </div>
    );
  }

  return (
    <div data-slot="table-container" className={cn("min-w-0", className)}>
      {/* Desktop semantic table */}
      <div className="border-border bg-surface shadow-card hidden overflow-x-auto rounded-lg border sm:block">
        <TableRoot>
          {caption && (
            <TableCaption className={showCaption ? undefined : "sr-only"}>{caption}</TableCaption>
          )}
          <TableHeader>
            <TableRow>
              {columns.map((col) => (
                <TableHead key={col.id} className={cn(col.numeric && "tabular-nums", col.className)}>
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row, rowIndex) => {
              const key = getRowKey(row, rowIndex);
              return (
                <TableRow
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  tabIndex={onRowClick ? 0 : undefined}
                  className={cn(
                    onRowClick &&
                      "hover:bg-brand-50/70 focus-visible:outline-brand-600 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2",
                  )}
                >
                  {columns.map((col) => (
                    <TableCell
                      key={col.id}
                      className={cn(col.numeric && "tabular-nums", col.className)}
                    >
                      {col.cell(row, rowIndex)}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </TableRoot>
      </div>

      {/* Mobile stacked cards (<640px) */}
      <div
        data-slot="table-mobile-list"
        className="flex min-w-0 flex-col gap-3 sm:hidden"
        aria-label={caption}
      >
        {data.map((row, rowIndex) => {
          const key = getRowKey(row, rowIndex);
          const cardContent = (
            <dl className="divide-border flex min-w-0 flex-col divide-y">
              {mobileColumns.map((col) => (
                <div
                  key={col.id}
                  className="flex min-w-0 items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0"
                >
                  <dt className="text-text-muted shrink-0 text-xs font-medium">
                    {col.mobileLabel ?? col.header}
                  </dt>
                  <dd
                    className={cn(
                      "text-text min-w-0 text-end text-sm",
                      col.numeric && "tabular-nums",
                    )}
                  >
                    {col.cell(row, rowIndex)}
                  </dd>
                </div>
              ))}
            </dl>
          );

          if (onRowClick) {
            return (
              <button
                key={key}
                type="button"
                data-slot="table-mobile-card"
                onClick={() => onRowClick(row)}
                className="border-border bg-surface shadow-card hover:bg-brand-50/70 focus-visible:outline-brand-600 min-h-11 w-full min-w-0 cursor-pointer rounded-lg border p-4 text-start transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {cardContent}
              </button>
            );
          }

          return (
            <div
              key={key}
              data-slot="table-mobile-card"
              className="border-border bg-surface shadow-card min-w-0 rounded-lg border p-4"
            >
              {cardContent}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export {
  Table,
  TableRoot,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
};
