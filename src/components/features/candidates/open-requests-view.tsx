"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Briefcase,
  Building2,
  Calendar,
  ChevronRight,
  Layers,
  Users,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type {
  QuickAddRequestOption,
  QuickAddSourceOption,
} from "@/components/features/candidates/candidate-schemas";
import { QuickAddCandidateButton } from "@/components/features/candidates/quick-add-candidate-drawer";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from "@/components/ui";
import { formatCairoDate, type DateLocale } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Enums } from "@/types/database.types";
import {
  computeRequestProgress,
  filterHiringRequests,
  REQUEST_PRIORITIES_DESC,
  type OpenRequestItem,
  type OpenRequestsFilterState,
} from "./home-requests-helpers";

export interface OpenRequestsViewProps {
  requests: OpenRequestItem[];
  quickAddRequests: QuickAddRequestOption[];
  quickAddSources: QuickAddSourceOption[];
  canMutate: boolean;
  loadError?: boolean;
}

const DEFAULT_FILTERS: OpenRequestsFilterState = {
  query: "",
  priority: "all",
  showClosed: false,
};

function getPriorityBadgeVariant(
  priority: Enums<"request_priority">,
): "danger" | "warning" | "info" | "neutral" {
  switch (priority) {
    case "urgent":
      return "danger";
    case "high":
      return "warning";
    case "normal":
      return "info";
    case "low":
      return "neutral";
  }
}

function getStatusBadgeVariant(status: Enums<"request_status">): "brand" | "neutral" | "danger" {
  switch (status) {
    case "open":
      return "brand";
    case "closed":
      return "neutral";
    case "cancelled":
      return "danger";
  }
}

/**
 * Hiring Requests directory for recruiters, admins, and viewers.
 * Defaults to open requests sorted by priority then newest, with client-side
 * search, priority filtering, closed/cancelled toggle, and Quick-Add trigger
 * for mutating roles.
 */
export function OpenRequestsView({
  requests,
  quickAddRequests,
  quickAddSources,
  canMutate,
  loadError = false,
}: OpenRequestsViewProps) {
  const t = useTranslations("candidates.requests");
  const locale = useLocale();
  const router = useRouter();
  const isArabic = locale === "ar";
  const dateLocale: DateLocale = isArabic ? "ar" : "en";

  const prioritySelectId = React.useId();
  const showClosedSwitchId = React.useId();

  const [filters, setFilters] = React.useState<OpenRequestsFilterState>(DEFAULT_FILTERS);

  const openTotalCount = React.useMemo(
    () => requests.filter((req) => req.status === "open").length,
    [requests],
  );

  const visibleRequests = React.useMemo(
    () => filterHiringRequests(requests, filters),
    [requests, filters],
  );

  const hasActiveFilters =
    filters.query.trim().length > 0 || filters.priority !== "all" || filters.showClosed;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-text text-2xl leading-tight font-semibold">{t("title")}</h1>
            <Badge variant="brand" className="tabular-nums">
              {t("openCount", { count: openTotalCount })}
            </Badge>
          </div>
          <p className="text-text-muted text-sm leading-relaxed">{t("subtitle")}</p>
        </div>

        {canMutate && (
          <QuickAddCandidateButton
            requests={quickAddRequests}
            sources={quickAddSources}
            onSuccess={() => router.refresh()}
          />
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <Input
                type="search"
                label={t("searchLabel")}
                placeholder={t("searchPlaceholder")}
                value={filters.query}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, query: event.target.value }))
                }
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1.5 md:col-span-3">
              <Label htmlFor={prioritySelectId}>{t("priorityLabel")}</Label>
              <Select
                value={filters.priority}
                onValueChange={(value) =>
                  setFilters((prev) => ({
                    ...prev,
                    priority: value as OpenRequestsFilterState["priority"],
                  }))
                }
              >
                <SelectTrigger id={prioritySelectId}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("allPriorities")}</SelectItem>
                  {REQUEST_PRIORITIES_DESC.map((priorityKey) => (
                    <SelectItem key={priorityKey} value={priorityKey}>
                      {t(`priority.${priorityKey}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-border bg-surface-subtle px-3 py-2 md:col-span-4">
              <Label
                htmlFor={showClosedSwitchId}
                className="cursor-pointer text-sm font-medium text-text"
              >
                {t("showClosedToggle")}
              </Label>
              <Switch
                id={showClosedSwitchId}
                checked={filters.showClosed}
                onCheckedChange={(checked) =>
                  setFilters((prev) => ({ ...prev, showClosed: checked }))
                }
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-text-muted text-xs tabular-nums">
              {t("totalShown", { count: visibleRequests.length })}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="min-h-11"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{t("clearFilters")}</span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Load error banner */}
      {loadError && (
        <Card className="border-danger/30 bg-danger-bg">
          <CardContent className="flex items-center gap-2.5 p-4 text-danger">
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="text-sm font-medium">{t("loadError")}</p>
          </CardContent>
        </Card>
      )}

      {/* List or Empty */}
      {visibleRequests.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={hasActiveFilters ? t("emptyFilteredTitle") : t("emptyTitle")}
          description={hasActiveFilters ? t("emptyFilteredDescription") : t("emptyDescription")}
          action={
            hasActiveFilters ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="min-h-11"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{t("clearFilters")}</span>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" data-slot="open-requests-grid">
          {visibleRequests.map((req) => {
            const jobTitle = req.job ? (isArabic ? req.job.titleAr : req.job.titleEn) : "—";
            const familyName = req.job
              ? isArabic
                ? req.job.familyNameAr
                : req.job.familyNameEn
              : null;
            const progress = computeRequestProgress(req.hiredCount, req.headcount);

            return (
              <Card key={req.id} className="flex min-w-0 flex-col justify-between">
                <CardHeader className="gap-3 pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <CardTitle className="truncate text-lg">{jobTitle}</CardTitle>
                      <div className="text-text-muted flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        {familyName && (
                          <span className="inline-flex items-center gap-1">
                            <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{familyName}</span>
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{req.department}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <Badge variant={getPriorityBadgeVariant(req.priority)}>
                        {t(`priority.${req.priority}`)}
                      </Badge>
                      {req.status !== "open" && (
                        <Badge variant={getStatusBadgeVariant(req.status)}>
                          {t(`status.${req.status}`)}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {req.job && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={req.job.decisionTrack === "recruiter" ? "brand" : "accent"}>
                        {t(`track.${req.job.decisionTrack}`)}
                      </Badge>
                      <Badge variant="neutral">{t(`volume.${req.job.volumeType}`)}</Badge>
                    </div>
                  )}
                </CardHeader>

                <CardContent className="flex flex-col gap-3 pb-4">
                  {/* Headcount progress bar */}
                  <div className="flex flex-col gap-1.5 rounded-md bg-surface-subtle p-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-text">{t("progress.label")}</span>
                      <span className="font-semibold text-text tabular-nums">
                        {t("progress.hiredRatio", {
                          hired: progress.hired,
                          headcount: progress.headcount,
                        })}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={t("progress.label")}
                      aria-valuenow={progress.percent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-2.5 w-full overflow-hidden rounded-pill bg-border"
                    >
                      <div
                        className={cn(
                          "h-full rounded-pill transition-[width] duration-200",
                          progress.isComplete ? "bg-success" : "bg-brand-600",
                        )}
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                    <div className="text-text-muted flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{t("progress.pipelineCount", { count: req.activePipelineCount })}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {req.targetDate
                            ? t("progress.targetDate", {
                                date: formatCairoDate(req.targetDate, dateLocale),
                              })
                            : t("progress.noTargetDate")}
                        </span>
                      </span>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <Link
                    href={`/requests/${req.id}`}
                    className={cn(
                      "border-border-strong bg-surface text-brand-700 hover:bg-brand-50 inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors duration-150 sm:flex-initial",
                      "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                    )}
                  >
                    <span>{t("actions.viewDetails")}</span>
                    <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  </Link>

                  {canMutate && req.status === "open" && (
                    <QuickAddCandidateButton
                      defaultRequestId={req.id}
                      requests={quickAddRequests}
                      sources={quickAddSources}
                      onSuccess={() => router.refresh()}
                      className="flex-1 sm:flex-initial"
                    />
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
