"use client";

import * as React from "react";
import Link from "next/link";
import { Award, Briefcase, Sparkles, Users } from "lucide-react";
import { useTranslations } from "next-intl";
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
  ProgressBar,
  type BadgeProps,
} from "@/components/ui";
import {
  DEFAULT_RECOMMENDATION_LIMIT,
  getTopRecruiterRecommendations,
  type RecommendationReasonCode,
  type RecruiterRecommendation,
} from "@/lib/scoring";
import { cn } from "@/lib/utils";

export interface RecruiterRecommendationCardProps {
  /** Localized job family title shown in the card header when provided. */
  familyTitle?: string;
  /** Pre-sorted recruiter recommendations from `recommendRecruitersForFamily`. */
  recommendations: RecruiterRecommendation[];
  /** Maximum number of suggested recruiters to display (defaults to 3). */
  maxItems?: number;
  /** Compact layout for side drawers or tight creation sheets. */
  compact?: boolean;
  /** Optional action route shown inside the empty state CTA. */
  emptyActionHref?: string;
  className?: string;
}

const REASON_BADGE_VARIANT: Record<RecommendationReasonCode, BadgeProps["variant"]> = {
  strong_specialist: "accent",
  balanced_fit: "brand",
  low_workload_fallback: "neutral",
};

function getRankCircleClass(rank: number): string {
  if (rank === 1) {
    return "bg-accent-100 text-accent-700 border-accent-500/30";
  }
  if (rank === 2) {
    return "bg-brand-100 text-brand-700 border-brand-400/30";
  }
  return "bg-surface-subtle text-text-muted border-border";
}

/**
 * Displays top recommended recruiters for a job family with score, explicit sample size,
 * active pipeline workload, and localized recommendation reason pills.
 */
export function RecruiterRecommendationCard({
  familyTitle,
  recommendations,
  maxItems = DEFAULT_RECOMMENDATION_LIMIT,
  compact = false,
  emptyActionHref,
  className,
}: RecruiterRecommendationCardProps) {
  const t = useTranslations("analytics.recommendations");
  const visibleRecommendations = React.useMemo(
    () => getTopRecruiterRecommendations(recommendations, maxItems),
    [recommendations, maxItems],
  );

  const resolvedTitle = familyTitle
    ? t("titleWithFamily", { family: familyTitle })
    : t("title");

  return (
    <Card
      className={cn("min-w-0", className)}
      data-testid="recruiter-recommendation-card"
      data-compact={compact ? "true" : "false"}
    >
      <CardHeader className={cn(compact ? "p-3.5 pb-2.5 sm:p-4 sm:pb-3" : "pb-3")}>
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            className={cn(
              "bg-brand-100 text-brand-700 inline-flex shrink-0 items-center justify-center rounded-lg",
              compact ? "h-9 w-9" : "h-10 w-10",
            )}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5 text-start">
            <CardTitle className={cn(compact ? "text-sm sm:text-base" : "text-base")}>
              {resolvedTitle}
            </CardTitle>
            {!compact && <CardDescription>{t("subtitle")}</CardDescription>}
          </div>
        </div>
      </CardHeader>

      <CardContent className={cn("flex min-w-0 flex-col gap-3", compact && "p-3.5 pt-0 sm:p-4 sm:pt-0")}>
        {visibleRecommendations.length === 0 ? (
          <EmptyState
            icon={Users}
            title={t("emptyTitle")}
            description={t("emptyDescription")}
            className={cn(compact && "px-4 py-6")}
            action={
              emptyActionHref ? (
                <Button asChild variant="secondary" className="min-h-11">
                  <Link href={emptyActionHref}>{t("emptyAction")}</Link>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ol className="flex min-w-0 flex-col gap-2.5">
            {visibleRecommendations.map((item) => {
              const reasonVariant = REASON_BADGE_VARIANT[item.reasonCode];
              const progressTone =
                item.reasonCode === "strong_specialist"
                  ? "accent"
                  : item.hasSufficientSample
                    ? "brand"
                    : "warning";

              return (
                <li
                  key={item.recruiterId}
                  data-recommendation-recruiter={item.recruiterId}
                  data-reason-code={item.reasonCode}
                  className={cn(
                    "border-border bg-surface-subtle/35 flex min-w-0 flex-col gap-2.5 rounded-lg border text-start",
                    compact ? "p-3" : "p-3.5",
                  )}
                >
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span
                        aria-label={t("rankLabel", { rank: item.rank })}
                        className={cn(
                          "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold tabular-nums",
                          getRankCircleClass(item.rank),
                        )}
                      >
                        {item.rank}
                      </span>

                      <Avatar
                        src={item.avatarUrl}
                        alt={item.displayName}
                        name={item.displayName}
                        size={compact ? "sm" : "md"}
                      />

                      <div className="flex min-w-0 flex-1 flex-col">
                        <Link
                          href={`/profile/${item.recruiterId}`}
                          aria-label={t("viewProfile", { name: item.displayName })}
                          className="text-brand-700 hover:text-brand-600 focus-visible:outline-brand-600 inline-flex min-h-11 max-w-full items-center truncate text-sm font-semibold underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          <span className="truncate">{item.displayName}</span>
                        </Link>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant={reasonVariant}>
                        {item.reasonCode === "strong_specialist" && (
                          <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{t(`reasons.${item.reasonCode}`)}</span>
                      </Badge>
                    </div>
                  </div>

                  <div className="flex min-w-0 flex-col gap-1.5">
                    <div className="flex min-w-0 items-center justify-between gap-2 text-xs">
                      <span className="text-text-muted font-medium">{t("scoreLabel")}</span>
                      <span className="text-text font-bold tabular-nums">
                        {t("scoreOf100", { score: item.recommendationScore })}
                      </span>
                    </div>

                    <ProgressBar
                      value={item.recommendationScore}
                      max={100}
                      size="sm"
                      tone={progressTone}
                      ariaLabel={`${item.displayName} - ${t("scoreOf100", {
                        score: item.recommendationScore,
                      })}`}
                    />
                  </div>

                  <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs tabular-nums">
                    <Badge variant={item.hasSufficientSample ? "neutral" : "warning"}>
                      {item.hasSufficientSample
                        ? t("sampleCount", { count: item.familySampleCount })
                        : t("insufficientSample", { count: item.familySampleCount })}
                    </Badge>

                    <Badge variant="neutral">
                      <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t("workloadLabel", { count: item.activeWorkloadCount })}</span>
                    </Badge>

                    {!compact && item.familyScore !== null && (
                      <span className="text-text-muted font-medium">
                        {t("familyScoreLabel", { score: item.familyScore })}
                      </span>
                    )}

                    {!compact && item.familyScore === null && item.overallScore !== null && (
                      <span className="text-text-muted font-medium">
                        {t("overallScoreLabel", { score: item.overallScore })}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
