"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarCheck,
  Crown,
  FileCheck2,
  Info,
  PhoneCall,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  RankRow,
  Stat,
} from "@/components/ui";
import { getBadgesForRecruiter, type MonthlyBadgeAward, type MonthlyBadgeId } from "@/lib/scoring";
import { cn } from "@/lib/utils";
import {
  LEADERBOARD_PERIODS,
  type LeaderboardEntry,
  type LeaderboardPeriod,
  type LeaderboardTeamSummary,
} from "./leaderboard-helpers";

export interface LeaderboardViewProps {
  period: LeaderboardPeriod;
  entries: LeaderboardEntry[];
  currentUserEntry: LeaderboardEntry | null;
  badges: MonthlyBadgeAward[];
  summary: LeaderboardTeamSummary;
  isTop3Filtered: boolean;
  totalTeamCount: number;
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

function renderEntrySummary(
  entry: LeaderboardEntry,
  t: ReturnType<typeof useTranslations<"analytics">>,
) {
  return (
    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
      <span>{t("leaderboard.counts.registered", { count: entry.counts.registered })}</span>
      <span aria-hidden="true">·</span>
      <span>{t("leaderboard.counts.interviews", { count: entry.counts.interviewsAttended })}</span>
      <span aria-hidden="true">·</span>
      <span>{t("leaderboard.counts.contracts", { count: entry.counts.contracts })}</span>
      <span aria-hidden="true">·</span>
      <span>{t("leaderboard.counts.retained", { count: entry.counts.retained30d })}</span>
    </span>
  );
}

function LeaderboardRankItem({
  entry,
  t,
}: {
  entry: LeaderboardEntry;
  t: ReturnType<typeof useTranslations<"analytics">>;
}) {
  const row = (
    <RankRow
      rank={entry.rank}
      name={entry.displayName}
      avatarSrc={entry.avatarUrl}
      score={entry.score ?? "—"}
      scoreLabel={
        entry.score !== null ? t("leaderboard.scoreUnit") : t("leaderboard.noScoreYet")
      }
      provisional={entry.score !== null ? entry.isProvisional : false}
      provisionalLabel={t("leaderboard.provisionalLabel")}
      isCurrentUser={entry.isCurrentUser}
      youLabel={t("leaderboard.youLabel")}
      summary={renderEntrySummary(entry, t)}
      className={
        entry.canViewProfile
          ? "hover:bg-surface-subtle cursor-pointer transition-colors duration-150"
          : undefined
      }
    />
  );

  if (entry.canViewProfile) {
    return (
      <Link
        href={`/profile/${entry.recruiterId}`}
        aria-label={t("leaderboard.viewProfileLabel", { name: entry.displayName })}
        className="focus-visible:outline-brand-600 block min-h-11 min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {row}
      </Link>
    );
  }

  return row;
}

export function LeaderboardView({
  period,
  entries,
  currentUserEntry,
  badges,
  summary,
  isTop3Filtered,
  totalTeamCount,
  loadError = false,
}: LeaderboardViewProps) {
  const t = useTranslations("analytics");

  const ownBadges = React.useMemo(
    () => (currentUserEntry ? getBadgesForRecruiter(badges, currentUserEntry.recruiterId) : []),
    [badges, currentUserEntry],
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="bg-brand-100 text-brand-700 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg">
            <Trophy className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-text text-xl leading-snug font-semibold sm:text-2xl">
              {t("leaderboard.title")}
            </h1>
            <p className="text-text-muted text-sm leading-relaxed">{t("leaderboard.subtitle")}</p>
          </div>
        </div>

        <nav
          aria-label={t("leaderboard.periodLabel")}
          className="border-border bg-surface-subtle inline-flex max-w-full min-w-0 flex-nowrap items-center gap-1 self-start overflow-x-auto rounded-lg border p-1 sm:self-auto"
        >
          {LEADERBOARD_PERIODS.map((item) => {
            const active = period === item;
            return (
              <Link
                key={item}
                href={`/leaderboard?period=${item}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-md px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150",
                  "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                  active
                    ? "bg-surface text-brand-700 shadow-card"
                    : "text-text-muted hover:bg-surface/70 hover:text-text",
                )}
              >
                {t(`leaderboard.periods.${item}`)}
              </Link>
            );
          })}
        </nav>
      </div>

      {loadError ? (
        <EmptyState
          icon={AlertCircle}
          title={t("leaderboard.errorTitle")}
          description={t("leaderboard.errorDescription")}
          action={
            <Button asChild variant="secondary">
              <Link href={`/leaderboard?period=${period}`}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>{t("leaderboard.retry")}</span>
              </Link>
            </Button>
          }
        />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title={t("leaderboard.emptyTitle")}
          description={t("leaderboard.emptyDescription")}
        />
      ) : (
        <>
          <section
            aria-label={t("leaderboard.rankingTitle")}
            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
          >
            <Stat
              title={t("leaderboard.summary.teamCount")}
              value={summary.teamCount}
              subtitle={t("leaderboard.summary.teamCountSub")}
              icon={Users}
            />
            <Stat
              title={t("leaderboard.summary.totalRegistered")}
              value={summary.totalRegistered}
              icon={UserPlus}
            />
            <Stat
              title={t("leaderboard.summary.totalInterviews")}
              value={summary.totalInterviewsAttended}
              icon={CalendarCheck}
            />
            <Stat
              title={t("leaderboard.summary.totalContracts")}
              value={summary.totalContracts}
              subtitle={t("leaderboard.counts.retained", { count: summary.totalRetained30d })}
              icon={FileCheck2}
            />
          </section>

          {currentUserEntry && (
            <section
              aria-label={t("leaderboard.yourStandingTitle")}
              data-testid="pinned-own-row"
              className="flex min-w-0 flex-col gap-3"
            >
              <Card className="border-brand-100 bg-brand-50/40">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base">{t("leaderboard.yourStandingTitle")}</CardTitle>
                    <Badge variant="brand" className="tabular-nums">
                      {t("leaderboard.yourRankBadge", {
                        rank: currentUserEntry.rank,
                        total: totalTeamCount,
                      })}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <LeaderboardRankItem entry={currentUserEntry} t={t} />
                  {ownBadges.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      {ownBadges.map((badge) => {
                        const BadgeIcon = BADGE_ICON_MAP[badge.badgeId];
                        return (
                          <Badge key={`${badge.badgeId}-${badge.recruiterId}`} variant="accent">
                            <BadgeIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t(`badges.items.${badge.badgeId}.title`)}</span>
                          </Badge>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </section>
          )}

          <Card>
            <CardHeader>
              <CardTitle>{t("badges.sectionTitle")}</CardTitle>
              <CardDescription>{t("badges.sectionSubtitle")}</CardDescription>
            </CardHeader>
            <CardContent>
              {badges.length === 0 ? (
                <p className="text-text-muted text-sm leading-relaxed">
                  {t("badges.emptyPeriod")}
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
                          <span className="text-text-muted truncate text-xs font-medium">
                            {t(`badges.items.${award.badgeId}.title`)}
                          </span>
                          <span className="text-text truncate text-sm font-semibold">
                            {award.displayName}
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

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>{t("leaderboard.rankingTitle")}</CardTitle>
                <Badge variant="neutral" className="tabular-nums">
                  {t("leaderboard.rankingCount", { count: totalTeamCount })}
                </Badge>
              </div>
              {isTop3Filtered && totalTeamCount > 3 && (
                <div className="border-info-bg bg-info-bg/50 text-info mt-1 flex items-center gap-2 rounded-md border px-3 py-2 text-xs leading-relaxed">
                  <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {t("leaderboard.top3Notice", {
                      shown: entries.length,
                      total: totalTeamCount,
                    })}
                  </span>
                </div>
              )}
            </CardHeader>
            <CardContent>
              <ol className="flex min-w-0 flex-col gap-3">
                {entries.map((entry, index) => {
                  const previousEntry = index > 0 ? entries[index - 1] : null;
                  const showGapDivider =
                    isTop3Filtered &&
                    previousEntry !== null &&
                    previousEntry !== undefined &&
                    entry.rank - previousEntry.rank > 1;

                  return (
                    <li key={entry.recruiterId} className="flex min-w-0 flex-col gap-3">
                      {showGapDivider && (
                        <div
                          aria-hidden="true"
                          className="border-border-strong my-1 border-t border-dashed"
                        />
                      )}
                      <LeaderboardRankItem entry={entry} t={t} />
                    </li>
                  );
                })}
              </ol>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
