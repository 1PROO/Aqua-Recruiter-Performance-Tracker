"use client";

import * as React from "react";
import { Download, FileSpreadsheet, ShieldCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import type { CsvLocale, ExportReportType } from "./csv-export";

export interface ExportReportFilters {
  preset?: string;
  fromDateStr?: string | null;
  toDateStr?: string | null;
  recruiterId?: string;
  familyId?: string;
}

export interface ExportReportsPanelProps {
  /** Whether the active role is permitted to view candidate phone numbers (false for viewer). */
  canViewPhones?: boolean;
  /** Optional active analytics filters forwarded to the export API query string. */
  filters?: ExportReportFilters;
  /** Optional explicit locale override (defaults to active next-intl locale). */
  locale?: CsvLocale;
  className?: string;
}

export interface BuildReportExportHrefOptions {
  locale: CsvLocale;
  filters?: ExportReportFilters;
}

const REPORT_TYPES: readonly ExportReportType[] = ["funnel", "sources", "candidates"] as const;

/**
 * Builds the `/api/reports/export?...` download URL for the specified report and filters.
 */
export function buildReportExportHref(
  report: ExportReportType,
  options: BuildReportExportHrefOptions,
): string {
  const params = new URLSearchParams();
  params.set("report", report);
  params.set("locale", options.locale);

  const filters = options.filters;
  if (filters?.preset) {
    params.set("preset", filters.preset);
  }
  if (filters?.preset === "custom") {
    if (filters.fromDateStr) {
      params.set("from", filters.fromDateStr);
    }
    if (filters.toDateStr) {
      params.set("to", filters.toDateStr);
    }
  }
  if (filters?.recruiterId && filters.recruiterId !== "all") {
    params.set("recruiter", filters.recruiterId);
  }
  if (filters?.familyId && filters.familyId !== "all") {
    params.set("family", filters.familyId);
  }

  return `/api/reports/export?${params.toString()}`;
}

export function ExportReportsPanel({
  canViewPhones = false,
  filters,
  locale: explicitLocale,
  className,
}: ExportReportsPanelProps) {
  const t = useTranslations("admin.export");
  const activeLocale = useLocale();
  const locale: CsvLocale = explicitLocale ?? (activeLocale === "en" ? "en" : "ar");

  return (
    <Card className={cn("min-w-0", className)} data-testid="export-reports-panel">
      <CardHeader className="pb-3">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="bg-brand-100 text-brand-700 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
              <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <CardTitle className="text-base">{t("title")}</CardTitle>
              <CardDescription>{t("subtitle")}</CardDescription>
            </div>
          </div>

          <Badge variant="neutral" className="shrink-0 tabular-nums">
            {t("formatBadge")}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex min-w-0 flex-col gap-3">
        {!canViewPhones && (
          <div
            role="note"
            data-testid="viewer-phone-omission-notice"
            className="border-border bg-info-bg/50 text-info flex min-w-0 items-start gap-2 rounded-md border px-3 py-2 text-xs leading-relaxed sm:items-center"
          >
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" aria-hidden="true" />
            <span>{t("viewerNotice")}</span>
          </div>
        )}

        <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-3">
          {REPORT_TYPES.map((report) => {
            const href = buildReportExportHref(report, { locale, filters });
            return (
              <div
                key={report}
                className="border-border bg-surface-subtle/40 flex min-w-0 flex-col justify-between gap-2.5 rounded-lg border p-3"
              >
                <div className="flex min-w-0 flex-col gap-1 text-start">
                  <span className="text-text text-sm font-semibold">
                    {t(`reports.${report}.label`)}
                  </span>
                  <span className="text-text-muted text-xs leading-relaxed">
                    {t(`reports.${report}.description`)}
                  </span>
                </div>

                <Button
                  asChild
                  variant="secondary"
                  size="default"
                  className="min-h-11 w-full justify-center"
                >
                  <a href={href} download data-export-report={report}>
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{t(`reports.${report}.label`)}</span>
                  </a>
                </Button>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
