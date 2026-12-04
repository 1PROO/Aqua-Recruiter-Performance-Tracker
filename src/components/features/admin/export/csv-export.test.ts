import { describe, expect, it } from "vitest";
import {
  buildCandidatesCsv,
  buildFunnelCsv,
  buildSourcesCsv,
  CSV_UTF8_BOM,
  sanitizeCsvCell,
} from "./csv-export";

describe("csv-export helper", () => {
  describe("sanitizeCsvCell", () => {
    it("neutralizes raw and trimmed formula injection payloads", () => {
      expect(sanitizeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
      expect(sanitizeCsvCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
      expect(sanitizeCsvCell("-1+1")).toBe("'-1+1");
      expect(sanitizeCsvCell("@SUM")).toBe("'@SUM");
      expect(sanitizeCsvCell("@SUM(1,2)")).toBe("\"'@SUM(1,2)\"");
      expect(sanitizeCsvCell("\t=1+1")).toBe("'\t=1+1");
      expect(sanitizeCsvCell("\r=1+1")).toBe("\"'\r=1+1\"");
      expect(sanitizeCsvCell("   =HYPERLINK(\"https://evil.test\")")).toBe(
        "\"'   =HYPERLINK(\"\"https://evil.test\"\")\"",
      );
      expect(sanitizeCsvCell("  +123")).toBe("'  +123");
      expect(sanitizeCsvCell("  -cmd")).toBe("'  -cmd");
      expect(sanitizeCsvCell("  @test")).toBe("'  @test");
    });

    it("escapes RFC 4180 quotes, commas, and newlines", () => {
      expect(sanitizeCsvCell('Ahmed "El-Masry"')).toBe('"Ahmed ""El-Masry"""');
      expect(sanitizeCsvCell("Cairo, Egypt")).toBe('"Cairo, Egypt"');
      expect(sanitizeCsvCell("Line 1\nLine 2")).toBe('"Line 1\nLine 2"');
      expect(sanitizeCsvCell("Line 1\r\nLine 2")).toBe('"Line 1\r\nLine 2"');
      expect(sanitizeCsvCell(null)).toBe("");
      expect(sanitizeCsvCell(undefined)).toBe("");
      expect(sanitizeCsvCell(42)).toBe("42");
    });
  });

  describe("buildFunnelCsv", () => {
    it("prepends UTF-8 BOM, formats bilingual headers, and escapes formulas", () => {
      const csvAr = buildFunnelCsv({
        locale: "ar",
        rows: [
          {
            recruiterName: "=سارة محمود",
            score: 88,
            isProvisional: false,
            hasSufficientSample: true,
            sampleCount: 14,
            registeredCount: 14,
            callsCount: 40,
            answeredCallsCount: 30,
            reachRatePct: 75,
            interviewsScheduledCount: 10,
            interviewsAttendedCount: 8,
            showRatePct: 80,
            contractsSignedCount: 5,
            retained30dCount: 4,
            retentionMaturedCount: 5,
            periodStart: "2026-12-01T00:00:00.000Z",
            periodEnd: "2026-12-15T21:59:59.000Z",
          },
        ],
      });

      expect(csvAr.startsWith(CSV_UTF8_BOM)).toBe(true);
      const lines = csvAr.slice(1).split("\r\n");
      expect(lines[0]).toContain("أخصائي التوظيف");
      expect(lines[0]).toContain("نسبة الوصول (%)");
      expect(lines[1]).toContain("'=سارة محمود");
      expect(lines[1]).toContain("مكتمل");

      const csvEn = buildFunnelCsv({
        locale: "en",
        rows: [
          {
            recruiterName: "Sara Mahmoud",
            score: null,
            isProvisional: true,
            hasSufficientSample: false,
            sampleCount: 2,
            registeredCount: 2,
            callsCount: 5,
            answeredCallsCount: 3,
            reachRatePct: 60,
            interviewsScheduledCount: 1,
            interviewsAttendedCount: 1,
            showRatePct: 100,
            contractsSignedCount: 0,
            retained30dCount: 0,
            retentionMaturedCount: 0,
            periodStart: "2026-12-01T00:00:00.000Z",
            periodEnd: "2026-12-15T21:59:59.000Z",
          },
        ],
      });

      expect(csvEn.startsWith(CSV_UTF8_BOM)).toBe(true);
      expect(csvEn).toContain("Recruiter,Score,Score Status");
      expect(csvEn).toContain("Insufficient data");
      expect(csvEn).toContain("Dec 1, 2026");
    });
  });

  describe("buildSourcesCsv", () => {
    it("renders source metrics with UTF-8 BOM and Cairo dates", () => {
      const csv = buildSourcesCsv({
        locale: "en",
        rows: [
          {
            sourceName: "LinkedIn, EG",
            isActive: true,
            registeredCount: 20,
            callsCount: 50,
            answeredCallsCount: 40,
            reachRatePct: 80,
            interviewsScheduledCount: 12,
            interviewsAttendedCount: 10,
            showRatePct: 83,
            acceptedCount: 7,
            contractsSignedCount: 6,
            contractRatePct: 86,
            workStartedCount: 5,
            retained30dCount: 4,
            retentionMaturedCount: 5,
            retentionRatePct: 80,
            lastActivityAt: "2026-12-10T10:00:00.000Z",
          },
        ],
      });

      expect(csv.startsWith(CSV_UTF8_BOM)).toBe(true);
      expect(csv).toContain("Source,Status,Registered");
      expect(csv).toContain('"LinkedIn, EG",Active,20,50,40,80');
      expect(csv).toContain("Dec 10, 2026");
    });
  });

  describe("buildCandidatesCsv", () => {
    const sampleRows = [
      {
        id: "cand-1",
        fullName: "أحمد علي",
        phone: "010 12345678",
        stage: "accepted",
        jobTitle: "فني صيانة",
        familyName: "الصيانة والتركيبات",
        sourceName: "فيسبوك",
        recruiterName: "سارة محمود",
        department: "الصيانة",
        createdAt: "2026-12-05T10:00:00.000Z",
        stageChangedAt: "2026-12-08T14:30:00.000Z",
      },
    ];

    it("strictly omits phone header and phone cells when includePhone is false (viewer)", () => {
      const csvAr = buildCandidatesCsv({
        rows: sampleRows,
        includePhone: false,
        locale: "ar",
      });

      expect(csvAr.startsWith(CSV_UTF8_BOM)).toBe(true);
      const lines = csvAr.slice(1).split("\r\n");
      expect(lines[0]).not.toContain("رقم الهاتف");
      expect(lines[0]).not.toContain("Phone");
      expect(csvAr).not.toContain("010 12345678");
      expect(csvAr).not.toContain("01012345678");
      expect(lines[1]).toContain("أحمد علي");
      expect(lines[1]).toContain("مقبول");

      const csvEn = buildCandidatesCsv({
        rows: sampleRows,
        includePhone: false,
        locale: "en",
      });
      expect(csvEn).not.toContain("Phone");
      expect(csvEn).not.toContain("010 12345678");
    });

    it("includes phone header and formatted phone cell when includePhone is true (admin)", () => {
      const csv = buildCandidatesCsv({
        rows: sampleRows,
        includePhone: true,
        locale: "ar",
      });

      expect(csv.startsWith(CSV_UTF8_BOM)).toBe(true);
      const lines = csv.slice(1).split("\r\n");
      expect(lines[0]).toContain("رقم الهاتف");
      expect(lines[1]).toContain("010 12345678");
      expect(lines[1]?.split(",").length).toBe(lines[0]?.split(",").length);
    });
  });
});
