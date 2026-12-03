import { describe, expect, it, vi } from "vitest";
import { normalizeEgyptPhone } from "@/lib/phone";
import {
  buildCandidateSearchFilter,
  CANDIDATES_DEFAULT_PAGE_SIZE,
  CANDIDATES_MAX_PAGE_SIZE,
  FULL_NAME_MAX_LENGTH,
  groupCandidatesForKanban,
  parseQuickAddResult,
  quickAddCandidateSchema,
  sanitizePostgrestSearchTerm,
  searchCandidatesSchema,
  type CandidateListItem,
} from "./candidate-schemas";

const VALID_REQUEST_ID = "11111111-1111-4111-8111-111111111111";
const VALID_SOURCE_ID = "22222222-2222-4222-8222-222222222222";
const VALID_CANDIDATE_ID = "33333333-3333-4333-8333-333333333333";

describe("quickAddCandidateSchema", () => {
  it("accepts valid Egyptian mobile formats and normalizes Arabic/Eastern digits without logging", () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const samples = [
      { raw: "01012345678", expectedRaw: "01012345678", expectedE164: "+201012345678" },
      { raw: "+201112345678", expectedRaw: "+201112345678", expectedE164: "+201112345678" },
      { raw: "00201212345678", expectedRaw: "00201212345678", expectedE164: "+201212345678" },
      { raw: "(015) 5555-5555", expectedRaw: "(015) 5555-5555", expectedE164: "+201555555555" },
      { raw: "٠١٠١٢٣٤٥٦٧٨", expectedRaw: "01012345678", expectedE164: "+201012345678" },
      {
        raw: "\u200F+٢٠ ١١ ١٢٣٤ ٥٦٧٨",
        expectedRaw: "+20 11 1234 5678",
        expectedE164: "+201112345678",
      },
      { raw: "۰۱۰۱۲۳۴۵۶۷۸", expectedRaw: "01012345678", expectedE164: "+201012345678" },
    ];

    for (const sample of samples) {
      const parsed = quickAddCandidateSchema.safeParse({
        requestId: VALID_REQUEST_ID,
        sourceId: VALID_SOURCE_ID,
        phoneRaw: sample.raw,
        fullName: "   محمد علي   ",
      });

      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.phoneRaw).toBe(sample.expectedRaw);
        expect(parsed.data.fullName).toBe("محمد علي");
        const normalized = normalizeEgyptPhone(parsed.data.phoneRaw);
        expect(normalized).toMatchObject({ valid: true, e164: sample.expectedE164 });
      }
    }

    expect(logSpy).not.toHaveBeenCalled();
    expect(infoSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();

    vi.restoreAllMocks();
  });

  it("rejects empty or invalid Egyptian phones without logging", () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const emptyRes = quickAddCandidateSchema.safeParse({
      requestId: VALID_REQUEST_ID,
      sourceId: VALID_SOURCE_ID,
      phoneRaw: "   \u200F  ",
    });
    expect(emptyRes.success).toBe(false);
    if (!emptyRes.success) {
      expect(emptyRes.error.issues[0]?.message).toBe("phoneRequired");
    }

    for (const badPhone of [
      "12345",
      "0101234",
      "010123456789",
      "01012345678abc",
      "01012345678+",
      "+20101234567890",
      "not-a-phone",
    ]) {
      const res = quickAddCandidateSchema.safeParse({
        requestId: VALID_REQUEST_ID,
        sourceId: VALID_SOURCE_ID,
        phoneRaw: badPhone,
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0]?.message).toBe("phoneInvalid");
      }
    }

    expect(logSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();

    vi.restoreAllMocks();
  });

  it("validates UUIDs and optional fullName length up to 120 characters", () => {
    const badIds = quickAddCandidateSchema.safeParse({
      requestId: "not-a-uuid",
      sourceId: "",
      phoneRaw: "01012345678",
    });
    expect(badIds.success).toBe(false);
    if (!badIds.success) {
      const messages = badIds.error.issues.map((issue) => issue.message);
      expect(messages).toContain("requestRequired");
      expect(messages).toContain("sourceRequired");
    }

    const blankName = quickAddCandidateSchema.safeParse({
      requestId: VALID_REQUEST_ID,
      sourceId: VALID_SOURCE_ID,
      phoneRaw: "01012345678",
      fullName: "   ",
    });
    expect(blankName.success).toBe(true);
    if (blankName.success) {
      expect(blankName.data.fullName).toBeUndefined();
    }

    const exactMaxName = quickAddCandidateSchema.safeParse({
      requestId: VALID_REQUEST_ID,
      sourceId: VALID_SOURCE_ID,
      phoneRaw: "01012345678",
      fullName: "أ".repeat(FULL_NAME_MAX_LENGTH),
    });
    expect(exactMaxName.success).toBe(true);

    const tooLongName = quickAddCandidateSchema.safeParse({
      requestId: VALID_REQUEST_ID,
      sourceId: VALID_SOURCE_ID,
      phoneRaw: "01012345678",
      fullName: "أ".repeat(FULL_NAME_MAX_LENGTH + 1),
    });
    expect(tooLongName.success).toBe(false);
    if (!tooLongName.success) {
      expect(tooLongName.error.issues[0]?.message).toBe("fullNameTooLong");
    }
  });
});

describe("parseQuickAddResult", () => {
  it("maps all register_candidate RPC payload variants safely", () => {
    expect(parseQuickAddResult({ ok: true, candidate_id: VALID_CANDIDATE_ID })).toEqual({
      status: "ok",
      candidateId: VALID_CANDIDATE_ID,
    });

    expect(parseQuickAddResult({ ok: false, code: "duplicate_claimed" })).toEqual({
      status: "duplicate_claimed",
    });

    expect(
      parseQuickAddResult({
        ok: false,
        code: "duplicate_own",
        candidate_id: VALID_CANDIDATE_ID,
      }),
    ).toEqual({
      status: "duplicate_own",
      candidateId: VALID_CANDIDATE_ID,
    });

    expect(parseQuickAddResult({ ok: false, code: "request_not_open" })).toEqual({
      status: "request_not_open",
    });

    expect(parseQuickAddResult({ ok: false, code: "source_inactive" })).toEqual({
      status: "source_inactive",
    });
  });

  it("falls back to error for malformed or unknown payloads", () => {
    expect(parseQuickAddResult(null)).toEqual({ status: "error" });
    expect(parseQuickAddResult(undefined)).toEqual({ status: "error" });
    expect(parseQuickAddResult("bad")).toEqual({ status: "error" });
    expect(parseQuickAddResult([])).toEqual({ status: "error" });
    expect(parseQuickAddResult({ ok: true })).toEqual({ status: "error" });
    expect(parseQuickAddResult({ ok: false, code: "duplicate_own" })).toEqual({ status: "error" });
    expect(parseQuickAddResult({ ok: false, code: "unknown_code" })).toEqual({ status: "error" });
  });
});

describe("searchCandidatesSchema & helpers", () => {
  it("applies default pagination and caps pageSize at max limit", () => {
    const defaults = searchCandidatesSchema.safeParse({});
    expect(defaults.success).toBe(true);
    if (defaults.success) {
      expect(defaults.data).toEqual({
        stage: "all",
        requestId: "all",
        sourceId: "all",
        query: "",
        page: 1,
        pageSize: CANDIDATES_DEFAULT_PAGE_SIZE,
      });
    }

    const oversized = searchCandidatesSchema.safeParse({ pageSize: CANDIDATES_MAX_PAGE_SIZE + 10 });
    expect(oversized.success).toBe(false);
  });

  it("sanitizes PostgREST syntax characters and excludes phone clauses when allowPhone is false", () => {
    expect(sanitizePostgrestSearchTerm("أحمد,(test)*%")).toBe("أحمد test");

    const viewerFilter = buildCandidateSearchFilter("0101234", false);
    expect(viewerFilter).toBe("full_name.ilike.%0101234%");
    expect(viewerFilter).not.toContain("phone_");

    const recruiterFilter = buildCandidateSearchFilter("٠١٠١٢٣٤", true);
    expect(recruiterFilter).toContain("full_name.ilike.%0101234%");
    expect(recruiterFilter).toContain("phone_raw.ilike.%0101234%");
    expect(recruiterFilter).toContain("phone_e164.ilike.%0101234%");
    expect(recruiterFilter).toContain("phone_e164.ilike.%+20101234%");

    expect(buildCandidateSearchFilter("   ,() ", true)).toBeNull();
  });

  it("groups pipeline stages into Kanban columns and terminal outcomes separately", () => {
    const makeItem = (id: string, stage: CandidateListItem["stage"]): CandidateListItem => ({
      id,
      fullName: "مرشح",
      stage,
      stageChangedAt: "2026-12-03T10:00:00Z",
      createdAt: "2026-12-03T10:00:00Z",
      requestId: VALID_REQUEST_ID,
      sourceId: VALID_SOURCE_ID,
      jobTitleAr: "فني صيانة",
      jobTitleEn: "Maintenance Technician",
      department: "الصيانة",
      sourceNameAr: "فيسبوك",
      sourceNameEn: "Facebook",
      ownerId: "owner-1",
      ownerName: "سارة",
      phoneDisplay: null,
    });

    const grouped = groupCandidatesForKanban([
      makeItem("c1", "new"),
      makeItem("c2", "working"),
      makeItem("c3", "retained_30d"),
      makeItem("c4", "no_show"),
      makeItem("c5", "rejected"),
    ]);

    expect(grouped.columns.new).toHaveLength(1);
    expect(grouped.columns.working).toHaveLength(1);
    expect(grouped.columns.retained_30d).toHaveLength(1);
    expect(grouped.columns.interested).toHaveLength(0);
    expect(grouped.terminal.map((item) => item.id)).toEqual(["c4", "c5"]);
  });
});
