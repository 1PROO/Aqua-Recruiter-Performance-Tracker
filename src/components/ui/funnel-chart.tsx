"use client";

import * as React from "react";
import { AlertTriangle, BarChart3 } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { THEME_COLORS } from "@/lib/theme/theme";
import { cn } from "@/lib/utils";
import { Badge } from "./badge";
import { EmptyState } from "./empty-state";
import { Skeleton } from "./skeleton";

export interface FunnelStep {
  /** Stable identifier for the stage. */
  id: string;
  /** Localized display label for the stage. */
  label: string;
  /** Raw candidate count at this stage. */
  count: number;
}

export interface FunnelChartProps {
  /** Ordered pipeline funnel stages from entry to outcome. */
  steps: readonly FunnelStep[];
  /** Optional heading displayed above the chart. */
  title?: string;
  /** Loading skeleton state. */
  loading?: boolean;
  /** Empty state title override. */
  emptyTitle?: string;
  /** Empty state guidance override. */
  emptyDescription?: string;
  /** Sharpest drop-off badge text override. */
  sharpestDropLabel?: string;
  /** Additional container classes. */
  className?: string;
}

interface ComputedFunnelStep extends FunnelStep {
  conversionRate: number | null;
  prevCount: number | null;
  dropPercent: number;
  isSharpestDrop: boolean;
  proportionOfStart: number;
}

function computeFunnelMetrics(steps: readonly FunnelStep[]): ComputedFunnelStep[] {
  if (steps.length === 0) return [];

  const firstCount = steps[0]?.count ?? 0;
  let maxDropPct = 0;
  let maxDropCount = 0;
  let sharpestIndex = -1;

  const draft = steps.map((step, index) => {
    const prev = index > 0 ? steps[index - 1] : undefined;
    const prevCount = prev ? prev.count : null;
    let conversionRate: number | null = null;
    let dropPercent = 0;

    if (prevCount !== null && prevCount > 0) {
      conversionRate = Math.round((step.count / prevCount) * 100);
      const dropCount = Math.max(0, prevCount - step.count);
      dropPercent = Math.round((dropCount / prevCount) * 100);
      if (dropPercent > maxDropPct || (dropPercent === maxDropPct && dropCount > maxDropCount)) {
        maxDropPct = dropPercent;
        maxDropCount = dropCount;
        sharpestIndex = index;
      }
    }

    const proportionOfStart =
      firstCount > 0 ? Math.min(100, Math.max(0, Math.round((step.count / firstCount) * 100))) : 0;

    return {
      ...step,
      conversionRate,
      prevCount,
      dropPercent,
      isSharpestDrop: false,
      proportionOfStart,
    };
  });

  if (sharpestIndex > 0 && maxDropPct > 0 && draft[sharpestIndex]) {
    draft[sharpestIndex]!.isSharpestDrop = true;
  }

  return draft;
}

interface FunnelTooltipPayloadItem {
  payload?: ComputedFunnelStep;
}

function FunnelTooltipContent({
  active,
  payload,
  ofLabel,
  countLabel,
  conversionLabel,
}: {
  active?: boolean;
  payload?: readonly FunnelTooltipPayloadItem[];
  ofLabel: string;
  countLabel: string;
  conversionLabel: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="border-border bg-surface text-text shadow-popover rounded-md border p-2.5 text-start text-xs">
      <p className="font-semibold">{item.label}</p>
      <p className="text-text-muted mt-1 tabular-nums">
        {countLabel}: <span className="text-text font-semibold">{item.count}</span>
      </p>
      {item.conversionRate !== null && item.prevCount !== null && (
        <p className="text-text-muted mt-0.5 tabular-nums">
          {conversionLabel}:{" "}
          <span className="text-text font-semibold">
            {item.conversionRate}% · {item.count} {ofLabel} {item.prevCount}
          </span>
        </p>
      )}
    </div>
  );
}

const emptySubscribe = () => () => {};
const getCanMeasureResize = () => typeof ResizeObserver !== "undefined";
const getServerCanMeasureResize = () => false;

/**
 * Sequential pipeline funnel visualization pairing a Recharts BarChart (dir="ltr" SVG axes)
 * with an accessible breakdown list showing raw counts, denominator conversion %, and sharpest drop-off badge.
 */
export function FunnelChart({
  steps,
  title,
  loading = false,
  emptyTitle,
  emptyDescription,
  sharpestDropLabel,
  className,
}: FunnelChartProps) {
  const t = useTranslations("ui");
  const canMeasureResize = React.useSyncExternalStore(
    emptySubscribe,
    getCanMeasureResize,
    getServerCanMeasureResize,
  );

  if (loading) {
    return (
      <div
        data-slot="funnel-chart"
        aria-busy="true"
        className={cn(
          "border-border bg-surface shadow-card flex min-w-0 flex-col gap-4 rounded-lg border p-4 sm:p-5",
          className,
        )}
      >
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-56 w-full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    );
  }

  if (steps.length === 0) {
    return (
      <div data-slot="funnel-chart" className={cn("min-w-0", className)}>
        <EmptyState
          icon={BarChart3}
          title={emptyTitle ?? t("batch2.funnel.emptyTitle")}
          description={emptyDescription}
        />
      </div>
    );
  }

  const computed = computeFunnelMetrics(steps);
  const ofLabel = t("batch2.funnel.of");
  const countLabel = t("batch2.funnel.count");
  const conversionLabel = t("batch2.funnel.conversion");
  const resolvedDropLabel = sharpestDropLabel ?? t("batch2.funnel.sharpestDrop");

  return (
    <section
      data-slot="funnel-chart"
      aria-label={title ?? t("batch2.funnel.summaryLabel")}
      className={cn(
        "border-border bg-surface text-text shadow-card flex min-w-0 flex-col gap-4 rounded-lg border p-4 sm:p-5",
        className,
      )}
    >
      {title && <h3 className="text-text text-base font-semibold sm:text-lg">{title}</h3>}

      {canMeasureResize && (
        <div dir="ltr" className="h-60 w-full min-w-0" aria-hidden="true">
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 480, height: 240 }}
          >
            <BarChart data={computed} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={THEME_COLORS.border} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: THEME_COLORS.textMuted, fontSize: 12 }}
                axisLine={{ stroke: THEME_COLORS.border }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: THEME_COLORS.textMuted, fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={36}
              />
              <Tooltip
                cursor={{ fill: THEME_COLORS.brand50 }}
                content={
                  <FunnelTooltipContent
                    ofLabel={ofLabel}
                    countLabel={countLabel}
                    conversionLabel={conversionLabel}
                  />
                }
              />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={52}>
                {computed.map((step) => (
                  <Cell
                    key={step.id}
                    fill={step.isSharpestDrop ? THEME_COLORS.warning : THEME_COLORS.brand600}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Companion accessible sequential stage breakdown */}
      <ol
        data-slot="funnel-summary"
        aria-label={t("batch2.funnel.summaryLabel")}
        className="divide-border border-border flex min-w-0 flex-col divide-y rounded-lg border"
      >
        {computed.map((step) => {
          const ratioText =
            step.conversionRate !== null && step.prevCount !== null
              ? `${step.conversionRate}% · ${step.count} ${ofLabel} ${step.prevCount}`
              : null;

          return (
            <li
              key={step.id}
              data-stage-id={step.id}
              data-sharpest-drop={step.isSharpestDrop ? "true" : "false"}
              className={cn(
                "flex min-w-0 flex-col gap-2 p-3",
                step.isSharpestDrop && "bg-warning-bg/35",
              )}
            >
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="text-text text-sm font-semibold">{step.label}</span>
                  {step.isSharpestDrop && (
                    <Badge variant="warning">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{resolvedDropLabel}</span>
                    </Badge>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-3 text-xs tabular-nums">
                  {ratioText && <span className="text-text-muted">{ratioText}</span>}
                  <span className="text-text text-sm font-bold">{step.count}</span>
                </div>
              </div>

              <div
                aria-hidden="true"
                className="bg-surface-subtle border-border/50 h-2 w-full overflow-hidden rounded-full border"
              >
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-150",
                    step.isSharpestDrop ? "bg-warning" : "bg-brand-600",
                  )}
                  style={{ width: `${step.proportionOfStart}%` }}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
