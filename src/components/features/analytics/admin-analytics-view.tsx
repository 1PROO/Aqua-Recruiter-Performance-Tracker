"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Briefcase,
  CalendarCheck,
  Clock,
  FileCheck2,
  Filter,
  GitBranch,
  LayoutGrid,
  PhoneCall,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldCheck,
  TrendingUp,
  Users,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DateRangePicker,
  EmptyState,
  FunnelChart,
  Label,
  ProgressBar,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  StageChip,
  Stat,
  Table,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  formatCairoDateInput,
  parseCairoDateInput,
  resolveDateRangePreset,
  type DateRangeValue,
  type FunnelStep,
  type TableColumn,
} from "@/components/ui";
import { ExportReportsPanel } from "@/components/features/admin/export/export-reports-panel";
import type { DateLocale } from "@/lib/dates";
import { HEATMAP_SCALE } from "@/lib/theme/theme";
import { cn } from "@/lib/utils";
import {
  ADMIN_ANALYTICS_TABS,
  buildAdminAnalyticsHref,
  type AdminAnalyticsFilters,
  type AdminAnalyticsTab,
  type AdminFamilyBreakdownRow,
  type AdminRateSummary,
  type AdminRecruiterBreakdownRow,
  type AdminSourceAnalysisRow,
  type BuildAdminAnalyticsResult,
} from "./analytics-helpers";

export interface AdminAnalyticsViewProps {
  data: BuildAdminAnalyticsResult;
  loadError?: boolean;
  canViewPhones?: boolean;
}

function toDateRangeValue(filters: AdminAnalyticsFilters): DateRangeValue {
  if (filters.preset === "custom") {
    return {
      preset: "custom",
      from: filters.fromDateStr ? parseCairoDateInput(filters.fromDateStr, "start") : null,
      to: filters.toDateStr ? parseCairoDateInput(filters.toDateStr, "end") : null,
    };
  }
  return resolveDateRangePreset(filters.preset);
}

export function AdminAnalyticsView({
  data,
  loadError = false,
  canViewPhones = false,
}: AdminAnalyticsViewProps) {
  const t = useTranslations("analytics");
  const rawLocale = useLocale();
  const dateLocale: DateLocale = rawLocale === "en" ? "en" : "ar";
  const router = useRouter();

  const recruiterSelectId = React.useId();
  const familySelectId = React.useId();

  const {
    filters,
    minSample,
    recruiterOptions,
    familyOptions,
    hasFunnelData,
    kpis,
    funnel,
    recruiterBreakdown,
    familyBreakdown,
    timeInStage,
    sourceAnalysis,
    heatmap,
  } = data;

  const [activeTab, setActiveTab] = React.useState<AdminAnalyticsTab>(filters.tab);

  const dateRangeValue = React.useMemo(() => toDateRangeValue(filters), [filters]);

  const hasNonDefaultFilters =
    filters.preset !== "this_month" ||
    filters.recruiterId !== "all" ||
    filters.familyId !== "all";

  function navigateWithFilters(patch: Partial<AdminAnalyticsFilters>) {
    const next: AdminAnalyticsFilters = {
      ...filters,
      ...patch,
      tab: activeTab,
    };
    router.replace(buildAdminAnalyticsHref(next));
  }

  function handleDateRangeChange(next: DateRangeValue) {
    const fromDateStr =
      next.preset === "custom" ? (formatCairoDateInput(next.from) || null) : null;
    const toDateStr =
      next.preset === "custom" ? (formatCairoDateInput(next.to) || null) : null;
    navigateWithFilters({
      preset: next.preset,
      fromDateStr,
      toDateStr,
    });
  }

  function handleClearFilters() {
    navigateWithFilters({
      preset: "this_month",
      fromDateStr: null,
      toDateStr: null,
      recruiterId: "all",
      familyId: "all",
    });
  }

  const funnelSteps: FunnelStep[] = React.useMemo(() => {
    if (!funnel) {
      return [];
    }
    return [
      { id: "registered", label: t("admin.funnelChart.steps.registered"), count: funnel.registered },
      {
        id: "interview_scheduled",
        label: t("admin.funnelChart.steps.interview_scheduled"),
        count: funnel.interview_scheduled,
      },
      {
        id: "interview_attended",
        label: t("admin.funnelChart.steps.interview_attended"),
        count: funnel.interview_attended,
      },
      { id: "accepted", label: t("admin.funnelChart.steps.accepted"), count: funnel.accepted },
      {
        id: "contract_signed",
        label: t("admin.funnelChart.steps.contract_signed"),
        count: funnel.contract_signed,
      },
      { id: "working", label: t("admin.funnelChart.steps.working"), count: funnel.working },
      {
        id: "retained_30d",
        label: t("admin.funnelChart.steps.retained_30d"),
        count: funnel.retained_30d,
      },
    ];
  }, [funnel, t]);

  const recruiterColumns = React.useMemo<TableColumn<AdminRecruiterBreakdownRow>[]>(
    () => [
      {
        id: "recruiter",
        header: t("admin.recruiterTable.columns.recruiter"),
        cell: (row) => (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Link
              href={`/profile/${row.recruiterId}`}
              className="text-brand-700 hover:text-brand-600 focus-visible:outline-brand-600 inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {row.displayName}
            </Link>
            <Badge variant="neutral" className="tabular-nums">
              {t("admin.recruiterTable.sampleBadge", { count: row.sampleCount })}
            </Badge>
          </div>
        ),
      },
      {
        id: "score",
        header: t("admin.recruiterTable.columns.score"),
        numeric: true,
        cell: (row) => (
          <div className="flex flex-wrap items-center gap-2 tabular-nums">
            <span className="font-semibold">
              {row.score !== null
                ? t("admin.recruiterTable.scoreValue", { score: row.score })
                : t("admin.recruiterTable.noScoreYet")}
            </span>
            {row.score !== null && row.isProvisional && (
              <Badge variant="warning">{t("admin.recruiterTable.provisional")}</Badge>
            )}
          </div>
        ),
      },
      {
        id: "registered",
        header: t("admin.recruiterTable.columns.registered"),
        numeric: true,
        cell: (row) => <span className="font-medium tabular-nums">{row.registeredCount}</span>,
      },
      {
        id: "reachRate",
        header: t("admin.recruiterTable.columns.reachRate"),
        numeric: true,
        cell: (row) => (
          <span className="tabular-nums">
            {t("admin.kpis.rateDetail", {
              rate: row.reachRate.ratePct,
              numerator: row.reachRate.numerator,
              denominator: row.reachRate.denominator,
            })}
          </span>
        ),
      },
      {
        id: "showRate",
        header: t("admin.recruiterTable.columns.showRate"),
        numeric: true,
        cell: (row) => (
          <span className="tabular-nums">
            {t("admin.kpis.rateDetail", {
              rate: row.showRate.ratePct,
              numerator: row.showRate.numerator,
              denominator: row.showRate.denominator,
            })}
          </span>
        ),
      },
      {
        id: "contracts",
        header: t("admin.recruiterTable.columns.contracts"),
        numeric: true,
        cell: (row) => <span className="font-medium tabular-nums">{row.contractsSignedCount}</span>,
      },
      {
        id: "retained",
        header: t("admin.recruiterTable.columns.retained"),
        numeric: true,
        cell: (row) => <span className="font-medium tabular-nums">{row.retained30dCount}</span>,
      },
    ],
    [t],
  );

  const renderFamilyRateCell = React.useCallback(
    (rate: AdminRateSummary, familyMinSample: number) => {
      if (rate.denominator < familyMinSample) {
        return (
          <div className="inline-flex flex-wrap items-center gap-1.5">
            <Badge variant="neutral">{t("admin.familyTable.insufficientData")}</Badge>
            <span className="text-text-muted text-xs font-medium tabular-nums">
              {t("admin.familyTable.sampleCount", { count: rate.denominator })}
            </span>
          </div>
        );
      }

      return (
        <span className="tabular-nums">
          {t("admin.kpis.rateDetail", {
            rate: rate.ratePct,
            numerator: rate.numerator,
            denominator: rate.denominator,
          })}
        </span>
      );
    },
    [t],
  );

  const familyColumns = React.useMemo<TableColumn<AdminFamilyBreakdownRow>[]>(
    () => [
      {
        id: "family",
        header: t("admin.familyTable.columns.family"),
        cell: (row) => (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="text-text font-semibold">
              {dateLocale === "en" ? row.nameEn : row.nameAr}
            </span>
            {!row.hasSufficientSample && (
              <div className="inline-flex items-center gap-1.5">
                <Badge variant="neutral">{t("admin.familyTable.insufficientData")}</Badge>
                <span className="text-text-muted text-xs font-medium tabular-nums">
                  {t("admin.familyTable.sampleCount", { count: row.sampleCount })}
                </span>
              </div>
            )}
          </div>
        ),
      },
      {
        id: "registered",
        header: t("admin.familyTable.columns.registered"),
        numeric: true,
        cell: (row) => <span className="font-medium tabular-nums">{row.registeredCount}</span>,
      },
      {
        id: "reachRate",
        header: t("admin.familyTable.columns.reachRate"),
        numeric: true,
        cell: (row) => renderFamilyRateCell(row.reachRate, row.minSample),
      },
      {
        id: "showRate",
        header: t("admin.familyTable.columns.showRate"),
        numeric: true,
        cell: (row) => renderFamilyRateCell(row.showRate, row.minSample),
      },
      {
        id: "contractRate",
        header: t("admin.familyTable.columns.contractRate"),
        numeric: true,
        cell: (row) => renderFamilyRateCell(row.contractRate, row.minSample),
      },
      {
        id: "retentionRate",
        header: t("admin.familyTable.columns.retentionRate"),
        numeric: true,
        cell: (row) => renderFamilyRateCell(row.retentionRate, row.minSample),
      },
    ],
    [dateLocale, renderFamilyRateCell, t],
  );

  const bottleneckItem = React.useMemo(
    () => timeInStage.stages.find((item) => item.isBottleneck) ?? null,
    [timeInStage.stages],
  );

  const sourceColumns = React.useMemo<TableColumn<AdminSourceAnalysisRow>[]>(
    () => [
      {
        id: "source",
        header: t("admin.sources.columns.source"),
        cell: (row) => {
          const label = dateLocale === "en" ? row.nameEn : row.nameAr;
          return (
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="text-text font-semibold">{label}</span>
              {!row.isActive && (
                <Badge variant="neutral">{t("admin.sources.inactiveBadge")}</Badge>
              )}
            </div>
          );
        },
      },
      {
        id: "registered",
        header: t("admin.sources.columns.registered"),
        numeric: true,
        cell: (row) => {
          const label = dateLocale === "en" ? row.nameEn : row.nameAr;
          return (
            <div className="flex min-w-32 flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                <span className="text-text text-sm font-semibold">{row.registeredCount}</span>
                <span className="text-text-muted font-medium">
                  {t("admin.sources.shareLabel", { share: row.sharePct })}
                </span>
              </div>
              <ProgressBar
                value={row.sharePct}
                max={100}
                size="sm"
                tone="brand"
                ariaLabel={t("admin.sources.shareProgressAria", {
                  source: label,
                  share: row.sharePct,
                })}
              />
            </div>
          );
        },
      },
      {
        id: "scheduled",
        header: t("admin.sources.columns.scheduled"),
        numeric: true,
        cell: (row) => <span className="font-medium tabular-nums">{row.scheduledCount}</span>,
      },
      {
        id: "attended",
        header: t("admin.sources.columns.attended"),
        numeric: true,
        cell: (row) => <span className="font-medium tabular-nums">{row.attendedCount}</span>,
      },
      {
        id: "showRate",
        header: t("admin.sources.columns.showRate"),
        numeric: true,
        cell: (row) => {
          const label = dateLocale === "en" ? row.nameEn : row.nameAr;
          if (row.showRate.denominator === 0) {
            return <span className="text-text-muted tabular-nums">—</span>;
          }
          return (
            <div className="flex min-w-28 flex-col gap-1.5">
              <span className="text-xs font-medium tabular-nums">
                {t("admin.kpis.rateDetail", {
                  rate: row.showRate.ratePct,
                  numerator: row.showRate.numerator,
                  denominator: row.showRate.denominator,
                })}
              </span>
              <ProgressBar
                value={row.showRate.ratePct}
                max={100}
                size="sm"
                tone="brand"
                ariaLabel={t("admin.sources.showProgressAria", {
                  source: label,
                  rate: row.showRate.ratePct,
                })}
              />
            </div>
          );
        },
      },
      {
        id: "workStarted",
        header: t("admin.sources.columns.workStarted"),
        numeric: true,
        cell: (row) => <span className="font-medium tabular-nums">{row.workStartedCount}</span>,
      },
      {
        id: "retentionRate",
        header: t("admin.sources.columns.retentionRate"),
        numeric: true,
        cell: (row) => {
          const label = dateLocale === "en" ? row.nameEn : row.nameAr;
          if (row.retentionRate.denominator === 0) {
            return row.retentionPending ? (
              <Badge variant="neutral">{t("admin.kpis.retentionPending")}</Badge>
            ) : (
              <span className="text-text-muted tabular-nums">—</span>
            );
          }
          return (
            <div className="flex min-w-28 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium tabular-nums">
                  {t("admin.kpis.rateDetail", {
                    rate: row.retentionRate.ratePct,
                    numerator: row.retentionRate.numerator,
                    denominator: row.retentionRate.denominator,
                  })}
                </span>
                {!row.hasSufficientRetentionSample && (
                  <Badge variant="neutral">{t("admin.sources.insufficientSample")}</Badge>
                )}
              </div>
              <ProgressBar
                value={row.retentionRate.ratePct}
                max={100}
                size="sm"
                tone="success"
                ariaLabel={t("admin.sources.retentionProgressAria", {
                  source: label,
                  rate: row.retentionRate.ratePct,
                })}
              />
            </div>
          );
        },
      },
    ],
    [dateLocale, t],
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Page Header */}
      <div className="flex min-w-0 items-start gap-3">
        <span className="bg-brand-100 text-brand-700 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg">
          <BarChart3 className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-text text-xl leading-snug font-semibold sm:text-2xl">
            {t("admin.title")}
          </h1>
          <p className="text-text-muted text-sm leading-relaxed">{t("admin.subtitle")}</p>
        </div>
      </div>

      {/* Filters Card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Filter className="text-brand-600 h-4 w-4 shrink-0" aria-hidden="true" />
              <CardTitle className="text-base">{t("admin.filters.title")}</CardTitle>
            </div>
            {hasNonDefaultFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="min-h-11"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t("admin.filters.clearFilters")}</span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="flex min-w-0 flex-col gap-4">
          <div className="flex min-w-0 flex-col gap-1.5">
            <span className="text-text text-sm font-medium">{t("admin.filters.dateRange")}</span>
            <DateRangePicker
              value={dateRangeValue}
              onChange={handleDateRangeChange}
              label={t("admin.filters.dateRange")}
            />
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor={recruiterSelectId}>{t("admin.filters.recruiter")}</Label>
              <Select
                value={filters.recruiterId}
                onValueChange={(value) => navigateWithFilters({ recruiterId: value })}
              >
                <SelectTrigger id={recruiterSelectId}>
                  <SelectValue placeholder={t("admin.filters.allRecruiters")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("admin.filters.allRecruiters")}</SelectItem>
                  {recruiterOptions.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor={familySelectId}>{t("admin.filters.family")}</Label>
              <Select
                value={filters.familyId}
                onValueChange={(value) => navigateWithFilters({ familyId: value })}
              >
                <SelectTrigger id={familySelectId}>
                  <SelectValue placeholder={t("admin.filters.allFamilies")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("admin.filters.allFamilies")}</SelectItem>
                  {familyOptions.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {dateLocale === "en" && option.labelEn ? option.labelEn : option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {loadError ? (
        <div role="alert" className="flex min-w-0 flex-col gap-4">
          <EmptyState
            icon={AlertCircle}
            title={t("admin.errorTitle")}
            description={t("admin.errorDescription")}
            action={
              <Button
                type="button"
                variant="secondary"
                onClick={() => router.refresh()}
                className="min-h-11"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>{t("admin.retry")}</span>
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <Tabs
            value={activeTab}
          onValueChange={(value) => {
            if ((ADMIN_ANALYTICS_TABS as readonly string[]).includes(value)) {
              setActiveTab(value as AdminAnalyticsTab);
            }
          }}
        >
          <TabsList aria-label={t("admin.tabs.label")}>
            <TabsTrigger value="funnel">
              <GitBranch className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t("admin.tabs.funnel")}</span>
            </TabsTrigger>
            <TabsTrigger value="timeInStage">
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t("admin.tabs.timeInStage")}</span>
            </TabsTrigger>
            <TabsTrigger value="sources">
              <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t("admin.tabs.sources")}</span>
            </TabsTrigger>
            <TabsTrigger value="heatmap">
              <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t("admin.tabs.heatmap")}</span>
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Funnel Analytics */}
          <TabsContent value="funnel" className="flex min-w-0 flex-col gap-6">
            {!hasFunnelData ? (
              <EmptyState
                icon={BarChart3}
                title={t("admin.funnelChart.emptyTitle")}
                description={t("admin.funnelChart.emptyDescription")}
              />
            ) : (
              <>
                <section
                  aria-label={t("admin.kpis.sectionLabel")}
                  className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
                >
                  <Stat
                    title={t("admin.kpis.registered")}
                    value={kpis.registeredCount}
                    subtitle={t("admin.kpis.registeredSub", { calls: kpis.callsCount })}
                    icon={Users}
                  />
                  <Stat
                    title={t("admin.kpis.reachRate")}
                    value={`${kpis.reachRate.ratePct}%`}
                    subtitle={t("admin.kpis.rateDetail", {
                      rate: kpis.reachRate.ratePct,
                      numerator: kpis.reachRate.numerator,
                      denominator: kpis.reachRate.denominator,
                    })}
                    icon={PhoneCall}
                  />
                  <Stat
                    title={t("admin.kpis.showRate")}
                    value={`${kpis.showRate.ratePct}%`}
                    subtitle={t("admin.kpis.rateDetail", {
                      rate: kpis.showRate.ratePct,
                      numerator: kpis.showRate.numerator,
                      denominator: kpis.showRate.denominator,
                    })}
                    icon={CalendarCheck}
                  />
                  <Stat
                    title={t("admin.kpis.contractRate")}
                    value={`${kpis.contractRate.ratePct}%`}
                    subtitle={t("admin.kpis.rateDetail", {
                      rate: kpis.contractRate.ratePct,
                      numerator: kpis.contractRate.numerator,
                      denominator: kpis.contractRate.denominator,
                    })}
                    icon={FileCheck2}
                  />
                  <Stat
                    title={t("admin.kpis.retentionRate")}
                    value={`${kpis.retentionRate.ratePct}%`}
                    subtitle={t("admin.kpis.rateDetail", {
                      rate: kpis.retentionRate.ratePct,
                      numerator: kpis.retentionRate.numerator,
                      denominator: kpis.retentionRate.denominator,
                    })}
                    delta={
                      kpis.retentionPending
                        ? { value: t("admin.kpis.retentionPending"), tone: "neutral" }
                        : undefined
                    }
                    icon={ShieldCheck}
                  />
                </section>

                <FunnelChart
                  title={t("admin.funnelChart.title")}
                  steps={funnelSteps}
                  emptyTitle={t("admin.funnelChart.emptyTitle")}
                  emptyDescription={t("admin.funnelChart.emptyDescription")}
                />

                {/* Breakdown by Recruiter */}
                <Card data-testid="recruiter-breakdown-card">
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <Users className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
                      <CardTitle>{t("admin.recruiterTable.title")}</CardTitle>
                    </div>
                    <CardDescription>{t("admin.recruiterTable.subtitle")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table
                      data={recruiterBreakdown}
                      columns={recruiterColumns}
                      getRowKey={(row) => row.recruiterId}
                      caption={t("admin.recruiterTable.caption")}
                      emptyTitle={t("admin.recruiterTable.emptyTitle")}
                      emptyDescription={t("admin.recruiterTable.emptyDescription")}
                    />
                  </CardContent>
                </Card>

                {/* Breakdown by Job Family */}
                <Card data-testid="family-breakdown-card">
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <Briefcase className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
                      <CardTitle>{t("admin.familyTable.title")}</CardTitle>
                    </div>
                    <CardDescription>
                      {t("admin.familyTable.subtitle", { minSample })}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table
                      data={familyBreakdown}
                      columns={familyColumns}
                      getRowKey={(row) => row.familyId}
                      caption={t("admin.familyTable.caption")}
                      emptyTitle={t("admin.familyTable.emptyTitle")}
                      emptyDescription={t("admin.familyTable.emptyDescription")}
                    />
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Tab 2: Time in Stage */}
          <TabsContent value="timeInStage" className="flex min-w-0 flex-col gap-6">
            {timeInStage.stages.length === 0 ? (
              <EmptyState
                icon={Clock}
                title={t("admin.timeInStage.emptyTitle")}
                description={t("admin.timeInStage.emptyDescription")}
              />
            ) : (
              <>
                {bottleneckItem && (
                  <Card
                    data-testid="bottleneck-highlight-card"
                    className="border-warning bg-warning-bg/35"
                  >
                    <CardContent className="flex min-w-0 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="bg-warning-bg text-warning inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="flex min-w-0 flex-col gap-1">
                          <span className="text-warning text-xs font-semibold">
                            {t("admin.timeInStage.bottleneckLabel")}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <StageChip stage={bottleneckItem.stage} />
                            <span className="text-text text-sm font-medium tabular-nums">
                              {t("admin.timeInStage.bottleneckSummary", {
                                avg: bottleneckItem.avgDays,
                                median: bottleneckItem.medianDays,
                                count: bottleneckItem.sampleCount,
                              })}
                            </span>
                          </div>
                        </div>
                      </div>

                      <Badge variant="neutral" className="self-start tabular-nums sm:self-auto">
                        {t("admin.timeInStage.totalTransitions", {
                          count: timeInStage.totalTransitions,
                        })}
                      </Badge>
                    </CardContent>
                  </Card>
                )}

                <Card data-testid="time-in-stage-card">
                  <CardHeader>
                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Clock className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
                        <CardTitle>{t("admin.timeInStage.title")}</CardTitle>
                      </div>
                      <Badge variant="neutral" className="tabular-nums">
                        {t("admin.timeInStage.totalTransitions", {
                          count: timeInStage.totalTransitions,
                        })}
                      </Badge>
                    </div>
                    <CardDescription>{t("admin.timeInStage.subtitle")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ol className="flex min-w-0 flex-col gap-3">
                      {timeInStage.stages.map((item) => (
                        <li
                          key={item.stage}
                          data-stage-duration={item.stage}
                          data-bottleneck={item.isBottleneck ? "true" : "false"}
                          className={cn(
                            "flex min-w-0 flex-col gap-3 rounded-lg border p-3.5",
                            item.isBottleneck
                              ? "border-warning bg-warning-bg/25"
                              : "border-border bg-surface-subtle/40",
                          )}
                        >
                          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                            <div className="flex min-w-0 flex-wrap items-center gap-2">
                              <StageChip stage={item.stage} />
                              {item.isBottleneck && (
                                <Badge variant="warning">
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>{t("admin.timeInStage.bottleneckBadge")}</span>
                                </Badge>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                              <Badge variant="neutral">
                                {t("admin.timeInStage.sampleCount", { count: item.sampleCount })}
                              </Badge>
                              <span className="text-text font-semibold">
                                {t("admin.timeInStage.avgDays", { days: item.avgDays })}
                              </span>
                              <span className="text-text-muted font-medium">
                                {t("admin.timeInStage.medianDays", { days: item.medianDays })}
                              </span>
                            </div>
                          </div>

                          <ProgressBar
                            value={item.avgDays}
                            max={timeInStage.maxAvgDays > 0 ? timeInStage.maxAvgDays : 1}
                            tone={item.isBottleneck ? "warning" : "brand"}
                            ariaLabel={t("admin.timeInStage.progressAria", {
                              stage: item.stage,
                              avg: item.avgDays,
                            })}
                          />
                        </li>
                      ))}
                    </ol>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Tab 3: Sources & Platforms */}
          <TabsContent value="sources" className="flex min-w-0 flex-col gap-6">
            {sourceAnalysis.sources.length === 0 ? (
              <EmptyState
                icon={Share2}
                title={t("admin.sources.emptyTitle")}
                description={t("admin.sources.emptyDescription")}
              />
            ) : (
              <>
                <section
                  aria-label={t("admin.sources.title")}
                  className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
                >
                  <Stat
                    title={t("admin.sources.stats.topVolumeTitle")}
                    value={
                      sourceAnalysis.topVolumeSource
                        ? dateLocale === "en"
                          ? sourceAnalysis.topVolumeSource.nameEn
                          : sourceAnalysis.topVolumeSource.nameAr
                        : "—"
                    }
                    subtitle={
                      sourceAnalysis.topVolumeSource
                        ? t("admin.sources.stats.topVolumeSub", {
                            count: sourceAnalysis.topVolumeSource.registeredCount,
                            share: sourceAnalysis.topVolumeSource.sharePct,
                          })
                        : undefined
                    }
                    icon={TrendingUp}
                  />
                  <Stat
                    title={t("admin.sources.stats.bestRetentionTitle")}
                    value={
                      sourceAnalysis.bestRetentionSource
                        ? dateLocale === "en"
                          ? sourceAnalysis.bestRetentionSource.nameEn
                          : sourceAnalysis.bestRetentionSource.nameAr
                        : "—"
                    }
                    subtitle={
                      sourceAnalysis.bestRetentionSource
                        ? t("admin.kpis.rateDetail", {
                            rate: sourceAnalysis.bestRetentionSource.retentionRate.ratePct,
                            numerator: sourceAnalysis.bestRetentionSource.retentionRate.numerator,
                            denominator: sourceAnalysis.bestRetentionSource.retentionRate.denominator,
                          })
                        : t("admin.sources.stats.noMaturedRetention")
                    }
                    delta={
                      sourceAnalysis.bestRetentionSource &&
                      !sourceAnalysis.bestRetentionSource.hasSufficientRetentionSample
                        ? { value: t("admin.sources.insufficientSample"), tone: "neutral" }
                        : undefined
                    }
                    icon={ShieldCheck}
                  />
                  <Stat
                    title={t("admin.sources.stats.totalLeadsTitle")}
                    value={sourceAnalysis.totalRegistered}
                    subtitle={t("admin.sources.stats.totalLeadsSub", {
                      count: sourceAnalysis.sources.length,
                    })}
                    icon={Share2}
                  />
                </section>

                <Card data-testid="sources-analysis-card">
                  <CardHeader>
                    <div className="flex items-center gap-2">
                      <Share2 className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
                      <CardTitle>{t("admin.sources.title")}</CardTitle>
                    </div>
                    <CardDescription>{t("admin.sources.subtitle")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table
                      data={sourceAnalysis.sources}
                      columns={sourceColumns}
                      getRowKey={(row) => row.sourceId}
                      caption={t("admin.sources.caption")}
                      emptyTitle={t("admin.sources.emptyTitle")}
                      emptyDescription={t("admin.sources.emptyDescription")}
                    />
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* Tab 4: Recruiters x Job Families Heatmap */}
          <TabsContent value="heatmap" className="flex min-w-0 flex-col gap-6">
            {heatmap.rows.length === 0 || heatmap.columns.length === 0 ? (
              <EmptyState
                icon={LayoutGrid}
                title={t("admin.heatmap.emptyTitle")}
                description={t("admin.heatmap.emptyDescription")}
              />
            ) : (
              <Card data-testid="recruiter-family-heatmap-card">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <LayoutGrid className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
                    <CardTitle>{t("admin.heatmap.title")}</CardTitle>
                  </div>
                  <CardDescription>
                    {t("admin.heatmap.subtitle", { minSample: heatmap.minSample })}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex min-w-0 flex-col gap-4">
                  {/* Heatmap Scale Legend */}
                  <div
                    role="region"
                    aria-label={t("admin.heatmap.legendLabel")}
                    data-testid="heatmap-legend"
                    className="flex min-w-0 flex-wrap items-center gap-2"
                  >
                    {HEATMAP_SCALE.steps.map((step) => (
                      <span
                        key={step.id}
                        className={cn(
                          "border-border/60 inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium tabular-nums",
                          step.bgClass,
                          step.textClass,
                        )}
                      >
                        {t("admin.heatmap.legendRange", {
                          label: t(`admin.heatmap.steps.${step.id}`),
                          min: step.minScore,
                          max: step.maxScore,
                        })}
                      </span>
                    ))}
                    <span
                      className={cn(
                        "border-border/60 inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium tabular-nums",
                        HEATMAP_SCALE.insufficientData.className,
                      )}
                    >
                      {t("admin.heatmap.legendInsufficient", {
                        minSample: heatmap.minSample,
                      })}
                    </span>
                  </div>

                  {/* Accessible Heatmap Grid */}
                  <div className="border-border bg-surface shadow-card overflow-x-auto rounded-lg border">
                    <table
                      role="grid"
                      aria-label={t("admin.heatmap.gridLabel")}
                      className="w-full border-collapse text-start text-sm"
                    >
                      <thead className="bg-surface-subtle border-border border-b">
                        <tr>
                          <th
                            scope="col"
                            className="bg-surface-subtle border-border text-text-muted sticky start-0 z-20 border-e px-4 py-3 text-start text-xs font-semibold whitespace-nowrap"
                          >
                            {t("admin.heatmap.recruiterColumn")}
                          </th>
                          {heatmap.columns.map((column) => (
                            <th
                              key={column.familyId}
                              scope="col"
                              className="text-text-muted px-3 py-3 text-center text-xs font-semibold whitespace-nowrap"
                            >
                              {dateLocale === "en" ? column.nameEn : column.nameAr}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-border bg-surface divide-y">
                        {heatmap.rows.map((row) => (
                          <tr key={row.recruiterId}>
                            <th
                              scope="row"
                              className="bg-surface border-border sticky start-0 z-10 border-e px-4 py-2 text-start font-semibold whitespace-nowrap"
                            >
                              <Link
                                href={`/profile/${row.recruiterId}`}
                                className="text-brand-700 hover:text-brand-600 focus-visible:outline-brand-600 inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
                              >
                                {row.displayName}
                              </Link>
                            </th>
                            {row.cells.map((cell) => {
                              const isSufficient =
                                cell.hasSufficientSample &&
                                cell.score !== null &&
                                cell.scaleStep !== null;
                              return (
                                <td key={cell.familyId} className="p-2 text-center align-middle">
                                  <div
                                    data-heatmap-cell={`${cell.recruiterId}:${cell.familyId}`}
                                    data-insufficient={isSufficient ? "false" : "true"}
                                    data-scale-step={
                                      isSufficient && cell.scaleStep
                                        ? cell.scaleStep.id
                                        : "insufficient"
                                    }
                                    className={cn(
                                      "border-border/60 inline-flex min-h-11 min-w-28 items-center justify-center rounded-md border px-3 py-2 text-xs font-semibold whitespace-nowrap tabular-nums",
                                      isSufficient && cell.scaleStep
                                        ? cn(cell.scaleStep.bgClass, cell.scaleStep.textClass)
                                        : HEATMAP_SCALE.insufficientData.className,
                                    )}
                                  >
                                    {isSufficient && cell.score !== null
                                      ? t("admin.heatmap.cellValue", {
                                          score: cell.score,
                                          count: cell.sampleCount,
                                        })
                                      : t("admin.heatmap.cellInsufficient", {
                                          count: cell.sampleCount,
                                        })}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

          <ExportReportsPanel canViewPhones={canViewPhones} filters={filters} />
        </>
      )}
    </div>
  );
}
