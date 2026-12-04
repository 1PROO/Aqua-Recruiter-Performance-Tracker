"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Briefcase,
  Calendar,
  CalendarCheck,
  ChevronLeft,
  Crown,
  FileCheck2,
  Info,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  FunnelChart,
  ProgressBar,
  Stat,
  TrendChart,
  type FunnelStep,
  type ProgressBarProps,
  type TrendPoint,
} from "@/components/ui";
import { formatCairoDate, type DateLocale } from "@/lib/dates";
import type { MonthlyBadgeAward, MonthlyBadgeId } from "@/lib/scoring";
import { cn } from "@/lib/utils";
import type { Database } from "@/types/database.types";
import { LEADERBOARD_PERIODS } from "./leaderboard-helpers";
import {
  formatCairoMonthLabel,
  type BuildRecruiterProfileResult,
  type ProfileHeaderSummary,
  type RecruiterQuickLink,
} from "./profile-helpers";

export interface RecruiterProfileViewProps {
  data: BuildRecruiterProfileResult | null;
  nonRecruiterProfile?: ProfileHeaderSummary | null;
  activeRecruiters?: readonly RecruiterQuickLink[];
  loadError?: boolean;
}

const BADGE_ICON_MAP: Record<MonthlyBadgeId, LucideIcon> = {
  top_scorer: Crown,
  top_interviews: CalendarCheck,
  best_retention: ShieldCheck,
  most_improved: TrendingUp,
  call_champion: PhoneCall,
};

const BADGE_TONE_CLASSES: Record<MonthlyBadgeId, string> = {
  top_scorer: "bg-warning-bg text-warning",
  top_interviews: "bg-brand-100 text-brand-700",
  best_retention: "bg-accent-100 text-accent-700",
  most_improved: "bg-success-bg text-success",
  call_champion: "bg-info-bg text-info",
};

const ROLE_BADGE_VARIANT: Record<
  Database["public"]["Enums"]["user_role"],
  "brand" | "info" | "accent" | "neutral"
> = {
  admin: "brand",
  viewer: "info",
  recruiter: "accent",
  developer: "neutral",
};

function resolveScoreProgressTone(score: number): NonNullable<ProgressBarProps["tone"]> {
  if (score >= 85) return "success";
  if (score >= 70) return "accent";
  if (score >= 55) return "brand";
  if (score >= 40) return "warning";
  return "danger";
}

function formatBadgeMetric(
  award: MonthlyBadgeAward,
  t: ReturnType<typeof useTranslations<"analytics">>,
): string {
  switch (award.badgeId) {
    case "top_scorer":
      return t("badges.items.top_scorer.metric", {
        value: award.metricValue,
        denominator: award.denominator ?? 100,
      });
    case "top_interviews":
      if (award.denominator && award.denominator > 0) {
        return t("badges.items.top_interviews.metricWithTotal", {
          value: award.metricValue,
          denominator: award.denominator,
        });
      }
      return t("badges.items.top_interviews.metric", { value: award.metricValue });
    case "best_retention":
      return t("badges.items.best_retention.metric", {
        value: award.metricValue,
        denominator: award.denominator ?? 0,
      });
    case "most_improved":
      return t("badges.items.most_improved.metric", { value: award.metricValue });
    case "call_champion":
      return t("badges.items.call_champion.metric", { value: award.metricValue });
  }
}

function ProfileIdentityBlock({
  profile,
  dateLocale,
  t,
}: {
  profile: ProfileHeaderSummary;
  dateLocale: DateLocale;
  t: ReturnType<typeof useTranslations<"analytics">>;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3.5 sm:gap-4">
      <Avatar
        size="lg"
        src={profile.avatarUrl}
        alt={profile.displayName}
        name={profile.displayName}
        className="h-14 w-14 text-lg"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h1 className="text-text truncate text-xl leading-snug font-semibold sm:text-2xl">
            {profile.displayName}
          </h1>
          <Badge variant={ROLE_BADGE_VARIANT[profile.role]}>
            {t(`profile.roles.${profile.role}`)}
          </Badge>
          {!profile.isActive && (
            <Badge variant="neutral">{t("profile.inactiveBadge")}</Badge>
          )}
        </div>

        <div className="text-text-muted flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
          <span dir="ltr" className="font-medium tabular-nums">
            @{profile.username}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {t("profile.joinedAt", {
                date: formatCairoDate(profile.createdAt, dateLocale),
              })}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

export function RecruiterProfileView({
  data,
  nonRecruiterProfile = null,
  activeRecruiters = [],
  loadError = false,
}: RecruiterProfileViewProps) {
  const t = useTranslations("analytics");
  const rawLocale = useLocale();
  const dateLocale: DateLocale = rawLocale === "en" ? "en" : "ar";

  if (loadError) {
    return (
      <div className="flex min-w-0 flex-col gap-6">
        <EmptyState
          icon={AlertCircle}
          title={t("profile.errorTitle")}
          description={t("profile.errorDescription")}
          action={
            <Button asChild variant="secondary">
              <Link href="/leaderboard">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>{t("profile.retry")}</span>
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  if (nonRecruiterProfile) {
    return (
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/leaderboard" className="min-h-11">
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              <span>{t("profile.backToLeaderboard")}</span>
            </Link>
          </Button>
        </div>

        <Card>
          <CardContent className="flex flex-col gap-4 p-4 sm:p-6">
            <ProfileIdentityBlock
              profile={nonRecruiterProfile}
              dateLocale={dateLocale}
              t={t}
            />
            <div className="border-info-bg bg-info-bg/40 text-info flex items-start gap-2.5 rounded-lg border p-3 text-sm leading-relaxed">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t("profile.switcher.nonRecruiterNotice")}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Users className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
              <CardTitle>{t("profile.switcher.title")}</CardTitle>
            </div>
            <CardDescription>{t("profile.switcher.subtitle")}</CardDescription>
          </CardHeader>
          <CardContent>
            {activeRecruiters.length === 0 ? (
              <EmptyState
                icon={Users}
                title={t("profile.switcher.emptyTitle")}
                description={t("profile.switcher.emptyDescription")}
              />
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activeRecruiters.map((recruiter) => (
                  <li key={recruiter.id} className="min-w-0">
                    <Link
                      href={`/profile/${recruiter.id}`}
                      className="border-border bg-surface hover:bg-surface-subtle focus-visible:outline-brand-600 flex min-h-11 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-lg border p-3 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          size="md"
                          src={recruiter.avatarUrl}
                          alt={recruiter.displayName}
                          name={recruiter.displayName}
                        />
                        <div className="flex min-w-0 flex-col">
                          <span className="text-text truncate text-sm font-semibold">
                            {recruiter.displayName}
                          </span>
                          <span
                            dir="ltr"
                            className="text-text-muted truncate text-xs tabular-nums"
                          >
                            @{recruiter.username}
                          </span>
                        </div>
                      </div>
                      <span className="text-brand-600 inline-flex shrink-0 items-center gap-1 text-xs font-medium">
                        <span>{t("profile.switcher.openProfile")}</span>
                        <ChevronLeft className="h-4 w-4 ltr:rotate-180" aria-hidden="true" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data) {
    return (
      <EmptyState
        icon={UserCheck}
        title={t("profile.errorTitle")}
        description={t("profile.errorDescription")}
      />
    );
  }

  const {
    profile,
    period,
    overallScore,
    isProvisional,
    sampleCount,
    behaviorCard,
    kpis,
    funnel,
    trend,
    jobFamilies,
    badges,
  } = data;

  const funnelSteps: FunnelStep[] = funnel
    ? [
        { id: "registered", label: t("profile.funnel.steps.registered"), count: funnel.registered },
        {
          id: "interview_scheduled",
          label: t("profile.funnel.steps.interview_scheduled"),
          count: funnel.interview_scheduled,
        },
        {
          id: "interview_attended",
          label: t("profile.funnel.steps.interview_attended"),
          count: funnel.interview_attended,
        },
        { id: "accepted", label: t("profile.funnel.steps.accepted"), count: funnel.accepted },
        {
          id: "contract_signed",
          label: t("profile.funnel.steps.contract_signed"),
          count: funnel.contract_signed,
        },
        { id: "working", label: t("profile.funnel.steps.working"), count: funnel.working },
        {
          id: "retained_30d",
          label: t("profile.funnel.steps.retained_30d"),
          count: funnel.retained_30d,
        },
      ]
    : [];

  const trendPoints: TrendPoint[] = trend.map((point) => ({
    date: point.monthKey,
    label: formatCairoMonthLabel(point.monthKey, dateLocale),
    value: point.score,
    secondaryValue: point.hiresCount,
  }));

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Navigation + Period Selector */}
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button asChild variant="ghost" size="sm" className="self-start">
          <Link href={`/leaderboard?period=${period}`} className="min-h-11">
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t("profile.backToLeaderboard")}</span>
          </Link>
        </Button>

        <nav
          aria-label={t("profile.periodLabel")}
          className="border-border bg-surface-subtle inline-flex max-w-full min-w-0 flex-nowrap items-center gap-1 self-start overflow-x-auto rounded-lg border p-1 sm:self-auto"
        >
          {LEADERBOARD_PERIODS.map((item) => {
            const active = period === item;
            return (
              <Link
                key={item}
                href={`/profile/${profile.id}?period=${item}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-md px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150",
                  "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                  active
                    ? "bg-surface text-brand-700 shadow-card"
                    : "text-text-muted hover:bg-surface/70 hover:text-text",
                )}
              >
                {t(`profile.periods.${item}`)}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Header Card + Overall Score + Current Month Behavior Rating Card */}
      <Card>
        <CardContent className="flex flex-col gap-5 p-4 sm:p-6">
          <div className="flex min-w-0 flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <ProfileIdentityBlock profile={profile} dateLocale={dateLocale} t={t} />

            <div className="border-border bg-surface-subtle/60 flex min-w-0 flex-col gap-1.5 rounded-lg border p-4 sm:min-w-56">
              <div className="flex items-center justify-between gap-2">
                <span className="text-text-muted text-xs font-medium">
                  {t("profile.overallScore")}
                </span>
                {overallScore !== null && isProvisional && (
                  <Badge variant="warning">{t("profile.provisionalBadge")}</Badge>
                )}
              </div>

              {overallScore !== null ? (
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-text text-3xl leading-none font-bold">
                    {overallScore}
                  </span>
                  <span className="text-text-muted text-sm font-medium">
                    / 100 {t("profile.scoreUnit")}
                  </span>
                </div>
              ) : (
                <span className="text-text-muted text-base font-semibold">
                  {t("profile.noScoreYet")}
                </span>
              )}

              <span className="text-text-muted text-xs tabular-nums">
                {t("profile.sampleSize", { count: sampleCount })}
              </span>
            </div>
          </div>

          {behaviorCard && (
            <div
              data-testid="behavior-rating-card"
              className="border-brand-100 bg-brand-50/50 flex min-w-0 flex-col gap-2 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Award className="text-brand-600 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="text-text text-sm font-semibold">
                    {t("profile.behaviorCard.title")}
                  </span>
                  <Badge variant="brand" className="tabular-nums">
                    {formatCairoMonthLabel(behaviorCard.monthKey, dateLocale)}
                  </Badge>
                </div>
                <p className="text-text-muted text-sm leading-relaxed">
                  {behaviorCard.note ? behaviorCard.note : t("profile.behaviorCard.noNote")}
                </p>
              </div>

              <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
                <span className="text-brand-700 text-xl font-bold tabular-nums">
                  {t("profile.behaviorCard.scoreValue", { score: behaviorCard.score })}
                </span>
                <span className="text-text-muted text-xs tabular-nums">
                  {t("profile.behaviorCard.ratedAt", {
                    date: formatCairoDate(behaviorCard.ratedAt, dateLocale),
                  })}
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* KPI Stat Grid (always showing N% · num / den) */}
      <section
        aria-label={t("profile.kpis.sectionLabel")}
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Stat
          title={t("profile.kpis.calls")}
          value={kpis.callsCount}
          subtitle={t("profile.kpis.rateFormat", {
            label: t("profile.kpis.reachRate"),
            rate: kpis.reachRate.ratePct,
            numerator: kpis.reachRate.numerator,
            denominator: kpis.reachRate.denominator,
          })}
          icon={PhoneCall}
        />
        <Stat
          title={t("profile.kpis.interviewsAttended")}
          value={kpis.interviewsAttendedCount}
          subtitle={t("profile.kpis.rateFormat", {
            label: t("profile.kpis.showRate"),
            rate: kpis.showRate.ratePct,
            numerator: kpis.showRate.numerator,
            denominator: kpis.showRate.denominator,
          })}
          icon={CalendarCheck}
        />
        <Stat
          title={t("profile.kpis.contractsSigned")}
          value={kpis.contractsSignedCount}
          subtitle={t("profile.kpis.rateFormat", {
            label: t("profile.kpis.contractRate"),
            rate: kpis.contractRate.ratePct,
            numerator: kpis.contractRate.numerator,
            denominator: kpis.contractRate.denominator,
          })}
          icon={FileCheck2}
        />
        <Stat
          title={t("profile.kpis.retained30d")}
          value={kpis.retained30dCount}
          subtitle={t("profile.kpis.rateFormat", {
            label: t("profile.kpis.retentionRate"),
            rate: kpis.retentionRate.ratePct,
            numerator: kpis.retentionRate.numerator,
            denominator: kpis.retentionRate.denominator,
          })}
          delta={
            kpis.retentionPending
              ? { value: t("profile.kpis.retentionPending"), tone: "neutral" }
              : undefined
          }
          icon={ShieldCheck}
        />
      </section>

      {/* FunnelChart + 6-Month TrendChart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <FunnelChart
          title={t("profile.funnel.title")}
          steps={funnelSteps}
          emptyTitle={t("profile.funnel.emptyTitle")}
          emptyDescription={t("profile.funnel.emptyDescription")}
        />
        <TrendChart
          title={t("profile.trend.title")}
          data={trendPoints}
          seriesLabel={t("profile.trend.scoreSeries")}
          secondarySeriesLabel={t("profile.trend.hiresSeries")}
          variant="area"
          emptyTitle={t("profile.trend.emptyTitle")}
          emptyDescription={t("profile.trend.emptyDescription")}
        />
      </div>

      {/* Strongest Job Families + Monthly Badges */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card data-testid="job-families-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Briefcase className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
              <CardTitle>{t("profile.families.title")}</CardTitle>
            </div>
            <CardDescription>{t("profile.families.subtitle")}</CardDescription>
          </CardHeader>
          <CardContent>
            {jobFamilies.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title={t("profile.families.emptyTitle")}
                description={t("profile.families.emptyDescription")}
              />
            ) : (
              <ul className="flex min-w-0 flex-col gap-3.5">
                {jobFamilies.map((family) => {
                  const familyName = dateLocale === "en" ? family.nameEn : family.nameAr;

                  if (family.hasSufficientSample && family.score !== null) {
                    return (
                      <li
                        key={family.familyId}
                        data-family-id={family.familyId}
                        className="border-border bg-surface-subtle/40 rounded-lg border p-3"
                      >
                        <ProgressBar
                          label={familyName}
                          value={family.score}
                          max={100}
                          tone={resolveScoreProgressTone(family.score)}
                          showValue
                          valueText={t("profile.families.scoreValue", {
                            score: family.score,
                            count: family.sampleCount,
                          })}
                        />
                      </li>
                    );
                  }

                  return (
                    <li
                      key={family.familyId}
                      data-family-id={family.familyId}
                      className="border-border bg-surface-subtle/40 flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
                    >
                      <span className="text-text min-w-0 truncate text-sm font-medium">
                        {familyName}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge variant="neutral">{t("profile.families.insufficientData")}</Badge>
                        <span className="text-text-muted text-xs font-medium tabular-nums">
                          {t("profile.families.sampleCount", { count: family.sampleCount })}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card data-testid="monthly-badges-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Award className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
              <CardTitle>{t("profile.badges.title")}</CardTitle>
            </div>
            <CardDescription>{t("profile.badges.subtitle")}</CardDescription>
          </CardHeader>
          <CardContent>
            {badges.length === 0 ? (
              <EmptyState
                icon={Award}
                title={t("profile.badges.emptyTitle")}
                description={t("profile.badges.emptyDescription")}
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {badges.map((award) => {
                  const Icon = BADGE_ICON_MAP[award.badgeId];
                  return (
                    <div
                      key={`${award.badgeId}-${award.recruiterId}`}
                      data-badge-id={award.badgeId}
                      className="border-border bg-surface-subtle/60 flex min-w-0 items-center gap-3 rounded-lg border p-3"
                    >
                      <span
                        className={cn(
                          "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                          BADGE_TONE_CLASSES[award.badgeId],
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="text-text truncate text-sm font-semibold">
                          {t(`badges.items.${award.badgeId}.title`)}
                        </span>
                        <span className="text-brand-700 text-xs font-medium tabular-nums">
                          {formatBadgeMetric(award, t)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
