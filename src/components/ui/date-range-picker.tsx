"use client";

import * as React from "react";
import { endOfDay } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { Calendar } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  APP_TIMEZONE,
  getCairoMonthStart,
  getCairoWeekStart,
  toCairoStartOfDayUtc,
} from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Label } from "./label";

export const DATE_RANGE_PRESETS = [
  "today",
  "this_week",
  "this_month",
  "last_month",
  "all_time",
  "custom",
] as const;

export type DateRangePreset = (typeof DATE_RANGE_PRESETS)[number];

export interface DateRangeValue {
  preset: DateRangePreset;
  /** Inclusive UTC start instant, or null for all_time. */
  from: Date | null;
  /** Inclusive UTC end instant, or null for all_time. */
  to: Date | null;
}

/** Returns the UTC Date corresponding to 23:59:59.999 in Africa/Cairo for the given instant's day. */
export function toCairoEndOfDayUtc(input: Date = new Date()): Date {
  const zoned = toZonedTime(input, APP_TIMEZONE);
  return fromZonedTime(endOfDay(zoned), APP_TIMEZONE);
}

/** Formats a UTC Date as YYYY-MM-DD in Africa/Cairo for HTML <input type="date">. */
export function formatCairoDateInput(date: Date | null): string {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Parses an HTML date input string (YYYY-MM-DD) as start or end of that Cairo calendar day in UTC. */
export function parseCairoDateInput(dateString: string, bound: "start" | "end"): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return null;
  const suffix = bound === "start" ? "T00:00:00" : "T23:59:59.999";
  const parsed = fromZonedTime(`${dateString}${suffix}`, APP_TIMEZONE);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Computes UTC boundaries in Africa/Cairo (Saturday week start) for a preset. */
export function resolveDateRangePreset(
  preset: DateRangePreset,
  now: Date = new Date(),
  currentRange?: Pick<DateRangeValue, "from" | "to">,
): DateRangeValue {
  switch (preset) {
    case "today":
      return {
        preset,
        from: toCairoStartOfDayUtc(now),
        to: toCairoEndOfDayUtc(now),
      };
    case "this_week":
      return {
        preset,
        from: getCairoWeekStart(now),
        to: toCairoEndOfDayUtc(now),
      };
    case "this_month":
      return {
        preset,
        from: getCairoMonthStart(now),
        to: toCairoEndOfDayUtc(now),
      };
    case "last_month": {
      const thisMonthStart = getCairoMonthStart(now);
      const lastMonthLastMs = new Date(thisMonthStart.getTime() - 1);
      return {
        preset,
        from: getCairoMonthStart(lastMonthLastMs),
        to: toCairoEndOfDayUtc(lastMonthLastMs),
      };
    }
    case "all_time":
      return {
        preset,
        from: null,
        to: null,
      };
    case "custom":
      return {
        preset,
        from: currentRange?.from ?? toCairoStartOfDayUtc(now),
        to: currentRange?.to ?? toCairoEndOfDayUtc(now),
      };
  }
}

export interface DateRangePickerProps {
  /** Controlled date range value. */
  value: DateRangeValue;
  /** Change callback invoked with updated preset and Africa/Cairo UTC bounds. */
  onChange: (next: DateRangeValue) => void;
  /** Optional group label override. */
  label?: string;
  /** Optional preset label overrides. */
  presetLabels?: Partial<Record<DateRangePreset, string>>;
  /** Optional "from" input label override. */
  fromLabel?: string;
  /** Optional "to" input label override. */
  toLabel?: string;
  /** Reference instant used for relative preset calculations (defaults to current time). */
  now?: Date;
  /** Disable all preset buttons and custom inputs. */
  disabled?: boolean;
  /** Additional container classes. */
  className?: string;
}

/**
 * Africa/Cairo date range picker with Saturday-start business week presets
 * and accessible custom date inputs.
 */
export function DateRangePicker({
  value,
  onChange,
  label,
  presetLabels,
  fromLabel,
  toLabel,
  now,
  disabled = false,
  className,
}: DateRangePickerProps) {
  const t = useTranslations("ui");
  const fromId = React.useId();
  const toId = React.useId();
  const errorId = React.useId();

  const [invalidDraft, setInvalidDraft] = React.useState<{
    from: string;
    to: string;
    error: string;
  } | null>(null);

  const fromInputValue = invalidDraft ? invalidDraft.from : formatCairoDateInput(value.from);
  const toInputValue = invalidDraft ? invalidDraft.to : formatCairoDateInput(value.to);
  const rangeError = invalidDraft?.error ?? null;

  function handlePresetClick(preset: DateRangePreset) {
    if (disabled) return;
    setInvalidDraft(null);
    const next = resolveDateRangePreset(preset, now ?? new Date(), value);
    onChange(next);
  }

  function handleCustomDateChange(nextFromStr: string, nextToStr: string) {
    const parsedFrom = parseCairoDateInput(nextFromStr, "start");
    const parsedTo = parseCairoDateInput(nextToStr, "end");

    if (parsedFrom && parsedTo && parsedFrom.getTime() > parsedTo.getTime()) {
      setInvalidDraft({
        from: nextFromStr,
        to: nextToStr,
        error: t("batch2.dateRange.invalidRange"),
      });
      return;
    }

    setInvalidDraft(null);
    onChange({
      preset: "custom",
      from: parsedFrom,
      to: parsedTo,
    });
  }

  return (
    <div
      data-slot="date-range-picker"
      role="group"
      aria-label={label ?? t("batch2.dateRange.label")}
      className={cn("flex min-w-0 flex-col gap-3", className)}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {DATE_RANGE_PRESETS.map((preset) => {
          const active = value.preset === preset;
          const presetLabel = presetLabels?.[preset] ?? t(`batch2.dateRange.presets.${preset}`);
          return (
            <button
              key={preset}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => handlePresetClick(preset)}
              className={cn(
                "inline-flex min-h-11 min-w-11 cursor-pointer items-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 select-none",
                "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                "disabled:pointer-events-none disabled:opacity-50",
                active
                  ? "border-brand-600 bg-brand-600 text-white shadow-card"
                  : "border-border-strong bg-surface text-text hover:bg-surface-subtle",
              )}
            >
              {preset === "custom" && <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />}
              <span>{presetLabel}</span>
            </button>
          );
        })}
      </div>

      {value.preset === "custom" && (
        <div className="border-border bg-surface shadow-card flex min-w-0 flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-end">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Label htmlFor={fromId}>{fromLabel ?? t("batch2.dateRange.from")}</Label>
            <input
              id={fromId}
              type="date"
              dir="ltr"
              disabled={disabled}
              value={fromInputValue}
              aria-invalid={rangeError ? true : undefined}
              aria-describedby={rangeError ? errorId : undefined}
              onChange={(event) => handleCustomDateChange(event.target.value, toInputValue)}
              className="border-border-strong bg-surface text-text shadow-card hover:border-brand-500 focus-visible:outline-brand-600 min-h-11 w-full min-w-0 rounded-md border px-3 py-2 text-start text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Label htmlFor={toId}>{toLabel ?? t("batch2.dateRange.to")}</Label>
            <input
              id={toId}
              type="date"
              dir="ltr"
              disabled={disabled}
              value={toInputValue}
              aria-invalid={rangeError ? true : undefined}
              aria-describedby={rangeError ? errorId : undefined}
              onChange={(event) => handleCustomDateChange(fromInputValue, event.target.value)}
              className="border-border-strong bg-surface text-text shadow-card hover:border-brand-500 focus-visible:outline-brand-600 min-h-11 w-full min-w-0 rounded-md border px-3 py-2 text-start text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
        </div>
      )}

      {rangeError && (
        <p id={errorId} role="alert" className="text-danger text-xs font-medium">
          {rangeError}
        </p>
      )}
    </div>
  );
}
