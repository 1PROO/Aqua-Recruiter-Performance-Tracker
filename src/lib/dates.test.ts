import { describe, expect, it } from "vitest";
import {
  APP_TIMEZONE,
  computeRetentionDueAt,
  formatCairoDate,
  formatCairoDateTime,
  getCairoMonthStart,
  getCairoWeekStart,
  toCairoStartOfDayUtc,
} from "./dates";

describe("dates utilities (Africa/Cairo)", () => {
  it("defaults APP_TIMEZONE to Africa/Cairo", () => {
    expect(APP_TIMEZONE).toBe("Africa/Cairo");
  });

  it("formats dates and datetimes with Western 0-9 digits in Cairo timezone", () => {
    // 2026-01-15T22:30:00Z is 2026-01-16 00:30 in Cairo (UTC+2)
    const winterBoundary = "2026-01-15T22:30:00.000Z";
    const arDate = formatCairoDate(winterBoundary, "ar");
    const enDate = formatCairoDate(winterBoundary, "en");
    const arDateTime = formatCairoDateTime(winterBoundary, "ar");
    const enDateTime = formatCairoDateTime(winterBoundary, "en");

    expect(arDate).toContain("16");
    expect(arDate).toContain("2026");
    expect(arDate).not.toMatch(/[\u0660-\u0669\u06F0-\u06F9]/);

    expect(enDate).toBe("Jan 16, 2026");
    expect(arDateTime).toContain("12:30");
    expect(arDateTime).not.toMatch(/[\u0660-\u0669\u06F0-\u06F9]/);
    expect(enDateTime).toBe("Jan 16, 2026, 12:30 AM");
  });

  it("handles Cairo UTC+2 (winter) vs UTC+3 (summer DST) transitions", () => {
    // Winter (UTC+2): 2026-01-15 00:00 Cairo = 2026-01-14T22:00:00Z
    expect(toCairoStartOfDayUtc("2026-01-15T12:00:00.000Z").toISOString()).toBe(
      "2026-01-14T22:00:00.000Z",
    );

    // Summer DST (UTC+3): 2026-07-15 00:00 Cairo = 2026-07-14T21:00:00Z
    expect(toCairoStartOfDayUtc("2026-07-15T12:00:00.000Z").toISOString()).toBe(
      "2026-07-14T21:00:00.000Z",
    );

    // Boundary just after Cairo midnight in summer (21:30Z = 00:30 Cairo next day)
    expect(toCairoStartOfDayUtc("2026-07-15T21:30:00.000Z").toISOString()).toBe(
      "2026-07-15T21:00:00.000Z",
    );

    // Spring forward day (2026-04-24 in Cairo jumps from 2026-04-23 23:59:59 UTC+2 to 2026-04-24 01:00:00 UTC+3)
    expect(toCairoStartOfDayUtc("2026-04-24T12:00:00.000Z").toISOString()).toBe(
      "2026-04-23T22:00:00.000Z",
    );

    // Fall-back day (2026-10-30 00:00 Cairo UTC+2 = 2026-10-29T22:00:00Z)
    expect(toCairoStartOfDayUtc("2026-10-30T08:00:00.000Z").toISOString()).toBe(
      "2026-10-29T22:00:00.000Z",
    );
  });

  it("calculates week start on Saturday in Cairo timezone", () => {
    // 2026-01-16 is Friday in Cairo (2026-01-15T22:30Z -> 2026-01-16 00:30 Cairo)
    // Preceding Saturday is 2026-01-10 00:00 Cairo = 2026-01-09T22:00:00Z
    expect(getCairoWeekStart("2026-01-15T22:30:00.000Z").toISOString()).toBe(
      "2026-01-09T22:00:00.000Z",
    );

    // On Saturday itself (2026-01-10 05:00 Cairo = 2026-01-10T03:00Z), week start is 2026-01-10 00:00 Cairo
    expect(getCairoWeekStart("2026-01-10T03:00:00.000Z").toISOString()).toBe(
      "2026-01-09T22:00:00.000Z",
    );

    // Summer Saturday (2026-07-18 00:00 Cairo UTC+3 = 2026-07-17T21:00:00Z)
    expect(getCairoWeekStart("2026-07-20T12:00:00.000Z").toISOString()).toBe(
      "2026-07-17T21:00:00.000Z",
    );
  });

  it("calculates month start in Cairo timezone", () => {
    // 2026-01-01 00:30 Cairo = 2025-12-31T22:30:00Z (winter UTC+2)
    expect(getCairoMonthStart("2025-12-31T22:30:00.000Z").toISOString()).toBe(
      "2025-12-31T22:00:00.000Z",
    );

    // 2026-07-15 in Cairo (summer UTC+3) -> 2026-07-01 00:00 Cairo = 2026-06-30T21:00:00Z
    expect(getCairoMonthStart("2026-07-15T10:00:00.000Z").toISOString()).toBe(
      "2026-06-30T21:00:00.000Z",
    );
  });

  it("computes 30-day retention due date across DST transitions", () => {
    // Same offset (winter -> winter): 2026-01-01 00:00 Cairo + 30 days = 2026-01-31 00:00 Cairo
    expect(computeRetentionDueAt("2025-12-31T22:00:00.000Z").toISOString()).toBe(
      "2026-01-30T22:00:00.000Z",
    );

    // Across spring-forward DST (UTC+2 -> UTC+3):
    // 2026-04-10 00:00 Cairo (2026-04-09T22:00Z) + 30 calendar days = 2026-05-10 00:00 Cairo (2026-05-09T21:00Z)
    expect(computeRetentionDueAt("2026-04-09T22:00:00.000Z").toISOString()).toBe(
      "2026-05-09T21:00:00.000Z",
    );

    // Custom retention days parameter
    expect(computeRetentionDueAt("2026-01-01T10:00:00.000Z", 14).toISOString()).toBe(
      "2026-01-15T10:00:00.000Z",
    );
  });

  it("throws on invalid dates", () => {
    expect(() => formatCairoDate("not-a-date")).toThrow();
    expect(() => computeRetentionDueAt(Number.NaN)).toThrow();
  });
});
