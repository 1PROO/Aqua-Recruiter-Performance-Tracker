"use client";

import * as React from "react";
import { Award, Crown, Medal } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Avatar } from "./avatar";
import { Badge } from "./badge";

export interface RankRowProps {
  /** 1-based rank position. */
  rank: number;
  /** Recruiter display name. */
  name: string;
  /** Optional avatar image URL. */
  avatarSrc?: string | null;
  /** Formatted or numeric leaderboard score (rendered tabular-nums). */
  score: number | string;
  /** Unit label next to the score (defaults to ui.batch2.rank.scoreUnit). */
  scoreLabel?: string;
  /** Show provisional badge when sample size is below threshold. */
  provisional?: boolean;
  /** Override provisional badge label. */
  provisionalLabel?: string;
  /** Key counts summary line (e.g. "12 تعيين · 45 مقابلة"). */
  summary?: React.ReactNode;
  /** Highlights and pins the current user's row with calm brand tint. */
  isCurrentUser?: boolean;
  /** Override "You" badge text. */
  youLabel?: string;
  /** Optional click handler (renders interactive button-like row). */
  onClick?: () => void;
  /** Additional container classes. */
  className?: string;
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span
        data-rank-medal="1"
        className="bg-warning-bg text-warning inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums"
      >
        <Crown className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">1</span>
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span
        data-rank-medal="2"
        className="bg-brand-100 text-brand-700 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums"
      >
        <Medal className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">2</span>
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span
        data-rank-medal="3"
        className="bg-accent-100 text-accent-700 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums"
      >
        <Award className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">3</span>
      </span>
    );
  }

  return (
    <span className="bg-surface-subtle text-text-muted inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums">
      {rank}
    </span>
  );
}

/**
 * Encouraging leaderboard row with calm top-3 medal accents, own-row brand-50 highlight,
 * and zero shaming/red styling on lower ranks.
 */
export function RankRow({
  rank,
  name,
  avatarSrc,
  score,
  scoreLabel,
  provisional = false,
  provisionalLabel,
  summary,
  isCurrentUser = false,
  youLabel,
  onClick,
  className,
}: RankRowProps) {
  const t = useTranslations("ui");
  const resolvedScoreLabel = scoreLabel ?? t("batch2.rank.scoreUnit");
  const resolvedProvisionalLabel = provisionalLabel ?? t("batch2.rank.provisional");
  const resolvedYouLabel = youLabel ?? t("batch2.rank.you");

  const sharedClasses = cn(
    "border-border bg-surface text-text shadow-card flex min-h-11 w-full min-w-0 items-center justify-between gap-3 rounded-lg border p-3 text-start sm:p-4",
    isCurrentUser && "border-brand-100 border-s-brand-600 bg-brand-50 border-s-4",
    onClick &&
      "hover:bg-surface-subtle focus-visible:outline-brand-600 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2",
    className,
  );

  const content = (
    <>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <RankBadge rank={rank} />
        <Avatar src={avatarSrc} alt={name} name={name} size="md" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="text-text truncate text-sm font-semibold sm:text-base">{name}</span>
            {isCurrentUser && <Badge variant="brand">{resolvedYouLabel}</Badge>}
            {provisional && <Badge variant="neutral">{resolvedProvisionalLabel}</Badge>}
          </div>
          {summary && (
            <div className="text-text-muted min-w-0 text-xs leading-normal tabular-nums">
              {summary}
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-0.5 text-end">
        <span className="text-text text-lg leading-tight font-bold tabular-nums sm:text-xl">
          {score}
        </span>
        <span className="text-text-muted text-xs">{resolvedScoreLabel}</span>
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        data-slot="rank-row"
        data-current-user={isCurrentUser ? "true" : "false"}
        data-rank={rank}
        className={sharedClasses}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      data-slot="rank-row"
      data-current-user={isCurrentUser ? "true" : "false"}
      data-rank={rank}
      className={sharedClasses}
    >
      {content}
    </div>
  );
}
