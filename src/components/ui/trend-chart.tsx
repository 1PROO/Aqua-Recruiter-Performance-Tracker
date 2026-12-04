"use client";

import * as React from "react";
import { TrendingUp } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { THEME_COLORS } from "@/lib/theme/theme";
import { cn } from "@/lib/utils";
import { EmptyState } from "./empty-state";
import { Skeleton } from "./skeleton";

export interface TrendPoint {
  /** Axis date key or label. */
  date: string;
  /** Optional formatted label for display in axis and screen-reader summary. */
  label?: string;
  /** Primary numeric metric value. */
  value: number;
  /** Optional secondary comparison series value. */
  secondaryValue?: number;
}

export interface TrendChartProps {
  /** Time-series points ordered chronologically. */
  data: readonly TrendPoint[];
  /** Primary series legend/tooltip label. */
  seriesLabel?: string;
  /** Optional secondary series label (renders second line/area when provided). */
  secondarySeriesLabel?: string;
  /** Optional chart heading. */
  title?: string;
  /** Chart style variant. */
  variant?: "area" | "line";
  /** Optional unit suffix appended to tooltip & summary values (e.g. "%"). */
  valueSuffix?: string;
  /** Loading skeleton state. */
  loading?: boolean;
  /** Empty state title override. */
  emptyTitle?: string;
  /** Empty state guidance override. */
  emptyDescription?: string;
  /** Additional container classes. */
  className?: string;
}

interface TrendTooltipPayloadItem {
  dataKey?: string | number;
  value?: number;
  name?: string;
  payload?: TrendPoint;
}

function TrendTooltipContent({
  active,
  payload,
  seriesLabel,
  secondarySeriesLabel,
  valueSuffix = "",
}: {
  active?: boolean;
  payload?: readonly TrendTooltipPayloadItem[];
  seriesLabel: string;
  secondarySeriesLabel: string;
  valueSuffix?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="border-border bg-surface text-text shadow-popover rounded-md border p-2.5 text-start text-xs">
      <p className="font-semibold">{point.label ?? point.date}</p>
      <p className="text-text-muted mt-1 tabular-nums">
        {seriesLabel}:{" "}
        <span className="text-brand-700 font-semibold">
          {point.value}
          {valueSuffix}
        </span>
      </p>
      {point.secondaryValue !== undefined && (
        <p className="text-text-muted mt-0.5 tabular-nums">
          {secondarySeriesLabel}:{" "}
          <span className="text-accent-700 font-semibold">
            {point.secondaryValue}
            {valueSuffix}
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
 * Time-series trend visualization using Recharts (dir="ltr" SVG axes)
 * paired with RTL-safe tooltips, text legend, and accessible screen-reader data table.
 */
export function TrendChart({
  data,
  seriesLabel,
  secondarySeriesLabel,
  title,
  variant = "area",
  valueSuffix = "",
  loading = false,
  emptyTitle,
  emptyDescription,
  className,
}: TrendChartProps) {
  const t = useTranslations("ui");
  const gradientId = React.useId().replace(/:/g, "");
  const canMeasureResize = React.useSyncExternalStore(
    emptySubscribe,
    getCanMeasureResize,
    getServerCanMeasureResize,
  );

  if (loading) {
    return (
      <div
        data-slot="trend-chart"
        aria-busy="true"
        className={cn(
          "border-border bg-surface shadow-card flex min-w-0 flex-col gap-3 rounded-lg border p-4 sm:p-5",
          className,
        )}
      >
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-60 w-full" />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div data-slot="trend-chart" className={cn("min-w-0", className)}>
        <EmptyState
          icon={TrendingUp}
          title={emptyTitle ?? t("batch2.trend.emptyTitle")}
          description={emptyDescription}
        />
      </div>
    );
  }

  const resolvedSeriesLabel = seriesLabel ?? t("batch2.trend.value");
  const resolvedSecondaryLabel = secondarySeriesLabel ?? t("batch2.trend.secondaryValue");
  const hasSecondary = data.some((point) => point.secondaryValue !== undefined);
  const chartData = data.map((point) => ({
    ...point,
    axisLabel: point.label ?? point.date,
  }));

  return (
    <section
      data-slot="trend-chart"
      aria-label={title ?? t("batch2.trend.summaryLabel")}
      className={cn(
        "border-border bg-surface text-text shadow-card flex min-w-0 flex-col gap-3 rounded-lg border p-4 sm:p-5",
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        {title && <h3 className="text-text text-base font-semibold sm:text-lg">{title}</h3>}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-text-muted inline-flex items-center gap-1.5">
            <span className="bg-brand-600 h-2.5 w-2.5 rounded-full" aria-hidden="true" />
            <span>{resolvedSeriesLabel}</span>
          </span>
          {hasSecondary && (
            <span className="text-text-muted inline-flex items-center gap-1.5">
              <span className="bg-accent-600 h-2.5 w-2.5 rounded-full" aria-hidden="true" />
              <span>{resolvedSecondaryLabel}</span>
            </span>
          )}
        </div>
      </div>

      {canMeasureResize && (
        <div dir="ltr" className="h-60 w-full min-w-0" aria-hidden="true">
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 480, height: 240 }}
          >
            {variant === "line" ? (
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={THEME_COLORS.border} vertical={false} />
                <XAxis
                  dataKey="axisLabel"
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
                  content={
                    <TrendTooltipContent
                      seriesLabel={resolvedSeriesLabel}
                      secondarySeriesLabel={resolvedSecondaryLabel}
                      valueSuffix={valueSuffix}
                    />
                  }
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  name={resolvedSeriesLabel}
                  stroke={THEME_COLORS.brand600}
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: THEME_COLORS.brand600 }}
                  activeDot={{ r: 5, fill: THEME_COLORS.brand700 }}
                />
                {hasSecondary && (
                  <Line
                    type="monotone"
                    dataKey="secondaryValue"
                    name={resolvedSecondaryLabel}
                    stroke={THEME_COLORS.accent600}
                    strokeWidth={2}
                    dot={{ r: 3, fill: THEME_COLORS.accent600 }}
                  />
                )}
              </LineChart>
            ) : (
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={THEME_COLORS.brand400} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={THEME_COLORS.brand100} stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={THEME_COLORS.border} vertical={false} />
                <XAxis
                  dataKey="axisLabel"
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
                  content={
                    <TrendTooltipContent
                      seriesLabel={resolvedSeriesLabel}
                      secondarySeriesLabel={resolvedSecondaryLabel}
                      valueSuffix={valueSuffix}
                    />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  name={resolvedSeriesLabel}
                  stroke={THEME_COLORS.brand600}
                  strokeWidth={2.5}
                  fill={`url(#${gradientId})`}
                />
                {hasSecondary && (
                  <Area
                    type="monotone"
                    dataKey="secondaryValue"
                    name={resolvedSecondaryLabel}
                    stroke={THEME_COLORS.accent600}
                    strokeWidth={2}
                    fill={THEME_COLORS.accent100}
                    fillOpacity={0.35}
                  />
                )}
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      )}

      {/* Accessible data summary fallback for screen readers & keyboard-only environments */}
      <table data-slot="trend-summary" className="sr-only">
        <caption>{title ?? t("batch2.trend.summaryLabel")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("batch2.trend.date")}</th>
            <th scope="col">{resolvedSeriesLabel}</th>
            {hasSecondary && <th scope="col">{resolvedSecondaryLabel}</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((point) => (
            <tr key={point.date}>
              <td>{point.label ?? point.date}</td>
              <td className="tabular-nums">
                {point.value}
                {valueSuffix}
              </td>
              {hasSecondary && (
                <td className="tabular-nums">
                  {point.secondaryValue !== undefined
                    ? `${point.secondaryValue}${valueSuffix}`
                    : "—"}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
