"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Columns3,
  LayoutList,
  Phone,
  RefreshCw,
  Users,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { searchCandidatesAction } from "@/app/(app)/candidates/actions";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  StageChip,
} from "@/components/ui";
import { formatCairoDate, type DateLocale } from "@/lib/dates";
import { CANDIDATE_STAGES, type CandidateStage } from "@/lib/theme/theme";
import { cn } from "@/lib/utils";
import {
  CANDIDATES_DEFAULT_PAGE_SIZE,
  groupCandidatesForKanban,
  KANBAN_PIPELINE_STAGES,
  type CandidateFilterRequestOption,
  type CandidateFilterSourceOption,
  type CandidateListItem,
  type QuickAddRequestOption,
  type QuickAddSourceOption,
  type SearchCandidatesResult,
} from "./candidate-schemas";
import { QuickAddCandidateButton } from "./quick-add-candidate-drawer";

export interface CandidatesBrowserProps {
  initialResult: SearchCandidatesResult;
  filterRequests: CandidateFilterRequestOption[];
  filterSources: CandidateFilterSourceOption[];
  quickAddRequests: QuickAddRequestOption[];
  quickAddSources: QuickAddSourceOption[];
  canMutate: boolean;
  canViewPhones: boolean;
  showOwner: boolean;
}

interface FilterValues {
  stage: "all" | CandidateStage;
  requestId: string;
  sourceId: string;
  query: string;
}

const DEFAULT_FILTERS: FilterValues = {
  stage: "all",
  requestId: "all",
  sourceId: "all",
  query: "",
};

/**
 * Interactive candidate directory with server-side filtering/pagination,
 * privacy-safe search (never placing phones or queries in URLs), and List/Kanban
 * view switching.
 */
export function CandidatesBrowser({
  initialResult,
  filterRequests,
  filterSources,
  quickAddRequests,
  quickAddSources,
  canMutate,
  canViewPhones,
  showOwner,
}: CandidatesBrowserProps) {
  const t = useTranslations("candidates");
  const tUi = useTranslations("ui");
  const locale = useLocale();
  const isArabic = locale === "ar";
  const dateLocale: DateLocale = isArabic ? "ar" : "en";

  const stageSelectId = React.useId();
  const requestSelectId = React.useId();
  const sourceSelectId = React.useId();

  const [viewMode, setViewMode] = React.useState<"list" | "kanban">("list");
  const [filters, setFilters] = React.useState<FilterValues>(DEFAULT_FILTERS);
  const [result, setResult] = React.useState<SearchCandidatesResult>(initialResult);
  const [isLoading, setIsLoading] = React.useState(false);
  const [hasError, setHasError] = React.useState(initialResult.status !== "ok");
  const [showTerminalKanban, setShowTerminalKanban] = React.useState(false);

  const debounceTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestSeqRef = React.useRef(0);

  React.useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const hasActiveFilters =
    filters.query.trim().length > 0 ||
    filters.stage !== "all" ||
    filters.requestId !== "all" ||
    filters.sourceId !== "all";

  const runSearch = React.useCallback(async (nextFilters: FilterValues, nextPage: number) => {
    const seq = ++requestSeqRef.current;
    setIsLoading(true);
    setHasError(false);

    try {
      const nextResult = await searchCandidatesAction({
        stage: nextFilters.stage,
        requestId: nextFilters.requestId,
        sourceId: nextFilters.sourceId,
        query: nextFilters.query,
        page: nextPage,
        pageSize: CANDIDATES_DEFAULT_PAGE_SIZE,
      });

      if (seq !== requestSeqRef.current) {
        return;
      }

      if (nextResult.status !== "ok") {
        setHasError(true);
        return;
      }

      setResult(nextResult);
    } catch {
      if (seq === requestSeqRef.current) {
        setHasError(true);
      }
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  function handleQueryChange(nextQuery: string) {
    const nextFilters: FilterValues = { ...filters, query: nextQuery };
    setFilters(nextFilters);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      void runSearch(nextFilters, 1);
    }, 250);
  }

  function handleSelectFilterChange<K extends "stage" | "requestId" | "sourceId">(
    key: K,
    value: FilterValues[K],
  ) {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    const nextFilters: FilterValues = { ...filters, [key]: value };
    setFilters(nextFilters);
    void runSearch(nextFilters, 1);
  }

  function handleClearFilters() {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    setFilters(DEFAULT_FILTERS);
    void runSearch(DEFAULT_FILTERS, 1);
  }

  function resolveJobTitle(item: CandidateListItem): string {
    return isArabic ? item.jobTitleAr : item.jobTitleEn;
  }

  function resolveSourceName(item: CandidateListItem): string {
    return isArabic ? item.sourceNameAr : item.sourceNameEn;
  }

  const kanbanBuckets = React.useMemo(() => groupCandidatesForKanban(result.items), [result.items]);

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* Header bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-text text-2xl leading-tight font-semibold">{t("list.title")}</h1>
            <Badge variant="brand" className="tabular-nums">
              {t("list.totalCount", { count: result.totalCount })}
            </Badge>
          </div>
          <p className="text-text-muted text-sm leading-relaxed">{t("list.subtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={t("list.viewToggleLabel")}
            className="border-border bg-surface inline-flex items-center gap-1 rounded-md border p-1"
          >
            <Button
              type="button"
              variant={viewMode === "list" ? "primary" : "ghost"}
              size="sm"
              aria-pressed={viewMode === "list"}
              onClick={() => setViewMode("list")}
              className="min-h-11"
            >
              <LayoutList className="h-4 w-4" aria-hidden="true" />
              <span>{t("list.listView")}</span>
            </Button>
            <Button
              type="button"
              variant={viewMode === "kanban" ? "primary" : "ghost"}
              size="sm"
              aria-pressed={viewMode === "kanban"}
              onClick={() => setViewMode("kanban")}
              className="min-h-11"
            >
              <Columns3 className="h-4 w-4" aria-hidden="true" />
              <span>{t("list.kanbanView")}</span>
            </Button>
          </div>

          {canMutate && (
            <QuickAddCandidateButton
              requests={quickAddRequests}
              sources={quickAddSources}
              onSuccess={() => void runSearch(filters, 1)}
            />
          )}
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-4">
              <Input
                type="search"
                label={t("list.searchLabel")}
                placeholder={
                  canViewPhones ? t("list.searchPlaceholder") : t("list.searchNameOnlyPlaceholder")
                }
                value={filters.query}
                onChange={(event) => handleQueryChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    if (debounceTimerRef.current) {
                      clearTimeout(debounceTimerRef.current);
                    }
                    void runSearch(filters, 1);
                  }
                }}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1.5 md:col-span-3">
              <Label htmlFor={stageSelectId}>{t("list.stageFilterLabel")}</Label>
              <Select
                value={filters.stage}
                onValueChange={(value) =>
                  handleSelectFilterChange("stage", value as FilterValues["stage"])
                }
              >
                <SelectTrigger id={stageSelectId}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("list.allStages")}</SelectItem>
                  {CANDIDATE_STAGES.map((stageKey) => (
                    <SelectItem key={stageKey} value={stageKey}>
                      {tUi(`stages.${stageKey}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex min-w-0 flex-col gap-1.5 md:col-span-3">
              <Label htmlFor={requestSelectId}>{t("list.requestFilterLabel")}</Label>
              <Select
                value={filters.requestId}
                onValueChange={(value) => handleSelectFilterChange("requestId", value)}
              >
                <SelectTrigger id={requestSelectId}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("list.allRequests")}</SelectItem>
                  {filterRequests.map((req) => (
                    <SelectItem key={req.id} value={req.id}>
                      {`${isArabic ? req.jobTitleAr : req.jobTitleEn} — ${req.department}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex min-w-0 flex-col gap-1.5 md:col-span-2">
              <Label htmlFor={sourceSelectId}>{t("list.sourceFilterLabel")}</Label>
              <Select
                value={filters.sourceId}
                onValueChange={(value) => handleSelectFilterChange("sourceId", value)}
              >
                <SelectTrigger id={sourceSelectId}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("list.allSources")}</SelectItem>
                  {filterSources.map((src) => (
                    <SelectItem key={src.id} value={src.id}>
                      {isArabic ? src.nameAr : src.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="min-h-11"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{t("list.clearFilters")}</span>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Content states: Loading / Error / Empty / List or Kanban */}
      {isLoading ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index}>
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <Skeleton className="h-5 w-44 max-w-full" />
                  <Skeleton className="h-4 w-64 max-w-full" />
                </div>
                <Skeleton className="h-9 w-24 shrink-0" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : hasError ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <AlertCircle className="text-danger h-8 w-8" aria-hidden="true" />
            <p className="text-text text-sm font-medium">{t("list.loadError")}</p>
            <Button
              type="button"
              variant="secondary"
              onClick={() => void runSearch(filters, result.page || 1)}
              className="min-h-11"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>{t("list.retry")}</span>
            </Button>
          </CardContent>
        </Card>
      ) : result.items.length === 0 ? (
        <EmptyState
          icon={Users}
          title={hasActiveFilters ? t("list.emptyFilteredTitle") : t("list.emptyTitle")}
          description={
            hasActiveFilters ? t("list.emptyFilteredDescription") : t("list.emptyDescription")
          }
          action={
            hasActiveFilters ? (
              <Button
                type="button"
                variant="secondary"
                onClick={handleClearFilters}
                className="min-h-11"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{t("list.clearFilters")}</span>
              </Button>
            ) : canMutate ? (
              <QuickAddCandidateButton
                requests={quickAddRequests}
                sources={quickAddSources}
                onSuccess={() => void runSearch(filters, 1)}
              />
            ) : undefined
          }
        />
      ) : viewMode === "list" ? (
        <>
          {/* Mobile stacked cards */}
          <div className="flex flex-col gap-3 md:hidden" data-slot="candidates-mobile-list">
            {result.items.map((item) => (
              <Card key={item.id}>
                <CardContent className="flex flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-text truncate text-base font-semibold">
                        {item.fullName ?? t("list.unnamed")}
                      </p>
                      <p className="text-text-muted truncate text-sm">
                        {`${resolveJobTitle(item)} — ${item.department}`}
                      </p>
                    </div>
                    <StageChip stage={item.stage} className="shrink-0" />
                  </div>

                  <div className="text-text-muted flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                    {canViewPhones && item.phoneDisplay && (
                      <span
                        dir="ltr"
                        className="text-text inline-flex items-center gap-1 font-medium tabular-nums"
                      >
                        <Phone className="text-brand-600 h-3.5 w-3.5" aria-hidden="true" />
                        <span>{item.phoneDisplay}</span>
                      </span>
                    )}
                    <span>{resolveSourceName(item)}</span>
                    {showOwner && item.ownerName && <span>{item.ownerName}</span>}
                    <span className="tabular-nums">
                      {formatCairoDate(item.stageChangedAt, dateLocale)}
                    </span>
                  </div>

                  <Link
                    href={`/candidates/${item.id}`}
                    className={cn(
                      "border-border-strong bg-surface text-brand-700 hover:bg-brand-50 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors duration-150",
                      "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                    )}
                  >
                    <span>{t("list.viewDetails")}</span>
                    <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop table */}
          <Card className="hidden md:block" data-slot="candidates-desktop-table">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead>
                  <tr className="border-border bg-surface-subtle text-text-muted border-b text-xs font-semibold">
                    <th className="px-4 py-3 text-start">{t("list.columns.candidate")}</th>
                    {canViewPhones && (
                      <th className="px-4 py-3 text-start">{t("list.columns.phone")}</th>
                    )}
                    <th className="px-4 py-3 text-start">{t("list.columns.job")}</th>
                    <th className="px-4 py-3 text-start">{t("list.columns.source")}</th>
                    <th className="px-4 py-3 text-start">{t("list.columns.stage")}</th>
                    {showOwner && (
                      <th className="px-4 py-3 text-start">{t("list.columns.owner")}</th>
                    )}
                    <th className="px-4 py-3 text-start">{t("list.columns.updatedAt")}</th>
                    <th className="px-4 py-3 text-end">{t("list.columns.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.items.map((item) => (
                    <tr
                      key={item.id}
                      className="border-border hover:bg-brand-50/40 border-b transition-colors duration-150 last:border-b-0"
                    >
                      <td className="text-text px-4 py-3 font-medium">
                        {item.fullName ?? t("list.unnamed")}
                      </td>
                      {canViewPhones && (
                        <td className="text-text px-4 py-3 tabular-nums">
                          {item.phoneDisplay ? (
                            <span dir="ltr" className="inline-block">
                              {item.phoneDisplay}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <div className="flex min-w-0 flex-col">
                          <span className="text-text font-medium">{resolveJobTitle(item)}</span>
                          <span className="text-text-muted text-xs">{item.department}</span>
                        </div>
                      </td>
                      <td className="text-text-muted px-4 py-3">{resolveSourceName(item)}</td>
                      <td className="px-4 py-3">
                        <StageChip stage={item.stage} />
                      </td>
                      {showOwner && (
                        <td className="text-text-muted px-4 py-3">{item.ownerName ?? "—"}</td>
                      )}
                      <td className="text-text-muted px-4 py-3 tabular-nums">
                        {formatCairoDate(item.stageChangedAt, dateLocale)}
                      </td>
                      <td className="px-4 py-3 text-end">
                        <Link
                          href={`/candidates/${item.id}`}
                          className={cn(
                            "text-brand-700 hover:bg-brand-50 inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150",
                            "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                          )}
                        >
                          <span>{t("list.viewDetails")}</span>
                          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        /* Kanban board view */
        <div className="flex flex-col gap-4" data-slot="candidates-kanban">
          <div className="flex gap-3 overflow-x-auto pb-3">
            {KANBAN_PIPELINE_STAGES.map((colStage) => {
              const colItems = kanbanBuckets.columns[colStage];
              return (
                <section
                  key={colStage}
                  aria-label={tUi(`stages.${colStage}`)}
                  className="border-border bg-surface-subtle flex w-72 shrink-0 flex-col gap-2.5 rounded-lg border p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <StageChip stage={colStage} />
                    <Badge variant="neutral" className="tabular-nums">
                      {colItems.length}
                    </Badge>
                  </div>

                  {colItems.length === 0 ? (
                    <p className="text-text-muted py-6 text-center text-xs">
                      {t("kanban.emptyColumn")}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {colItems.map((item) => (
                        <Card key={item.id}>
                          <CardContent className="flex flex-col gap-2 p-3">
                            <p className="text-text truncate text-sm font-semibold">
                              {item.fullName ?? t("list.unnamed")}
                            </p>
                            <p className="text-text-muted truncate text-xs">
                              {`${resolveJobTitle(item)} — ${item.department}`}
                            </p>
                            {canViewPhones && item.phoneDisplay && (
                              <p
                                dir="ltr"
                                className="text-text text-start text-xs font-medium tabular-nums"
                              >
                                {item.phoneDisplay}
                              </p>
                            )}
                            <div className="text-text-muted flex items-center justify-between gap-2 text-xs">
                              <span className="truncate">{resolveSourceName(item)}</span>
                              <span className="shrink-0 tabular-nums">
                                {formatCairoDate(item.stageChangedAt, dateLocale)}
                              </span>
                            </div>
                            <Link
                              href={`/candidates/${item.id}`}
                              className={cn(
                                "border-border bg-surface-subtle text-brand-700 hover:bg-brand-50 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1 rounded-md border px-2.5 py-2 text-xs font-medium transition-colors duration-150",
                                "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                              )}
                            >
                              <span>{t("list.viewDetails")}</span>
                              <ChevronRight
                                className="h-3.5 w-3.5 rtl:rotate-180"
                                aria-hidden="true"
                              />
                            </Link>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {kanbanBuckets.terminal.length > 0 && (
            <div className="flex flex-col gap-3">
              <Button
                type="button"
                variant="secondary"
                aria-expanded={showTerminalKanban}
                onClick={() => setShowTerminalKanban((prev) => !prev)}
                className="min-h-11 w-fit"
              >
                <span>
                  {showTerminalKanban
                    ? t("kanban.hideTerminal", { count: kanbanBuckets.terminal.length })
                    : t("kanban.showTerminal", { count: kanbanBuckets.terminal.length })}
                </span>
              </Button>

              {showTerminalKanban && (
                <section
                  aria-label={t("kanban.terminalBucket")}
                  className="border-border bg-surface-subtle flex flex-col gap-3 rounded-lg border p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-text text-sm font-semibold">
                      {t("kanban.terminalBucket")}
                    </h2>
                    <Badge variant="danger" className="tabular-nums">
                      {kanbanBuckets.terminal.length}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {kanbanBuckets.terminal.map((item) => (
                      <Card key={item.id}>
                        <CardContent className="flex flex-col gap-2 p-3">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-text truncate text-sm font-semibold">
                              {item.fullName ?? t("list.unnamed")}
                            </p>
                            <StageChip stage={item.stage} className="shrink-0" />
                          </div>
                          <p className="text-text-muted truncate text-xs">
                            {`${resolveJobTitle(item)} — ${item.department}`}
                          </p>
                          <Link
                            href={`/candidates/${item.id}`}
                            className={cn(
                              "border-border bg-surface-subtle text-brand-700 hover:bg-brand-50 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1 rounded-md border px-2.5 py-2 text-xs font-medium transition-colors duration-150",
                              "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                            )}
                          >
                            <span>{t("list.viewDetails")}</span>
                            <ChevronRight
                              className="h-3.5 w-3.5 rtl:rotate-180"
                              aria-hidden="true"
                            />
                          </Link>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      )}

      {/* Server pagination */}
      {!isLoading && !hasError && result.totalPages > 1 && (
        <nav
          aria-label={t("list.pageOf", { page: result.page, totalPages: result.totalPages })}
          className="flex flex-wrap items-center justify-between gap-3 pt-1"
        >
          <p className="text-text-muted text-sm tabular-nums">
            {t("list.pageOf", { page: result.page, totalPages: result.totalPages })}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={result.page <= 1}
              onClick={() => void runSearch(filters, result.page - 1)}
              className="min-h-11"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              <span>{t("list.previousPage")}</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={result.page >= result.totalPages}
              onClick={() => void runSearch(filters, result.page + 1)}
              className="min-h-11"
            >
              <span>{t("list.nextPage")}</span>
              <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}
