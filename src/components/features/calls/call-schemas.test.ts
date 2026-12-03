import { describe, expect, it } from "vitest";
import {
  CALL_NOTE_MAX_LENGTH,
  cairoDateInputToIso,
  getCairoFollowupPresetIso,
  getCairoTodayInputValue,
  logCallSchema,
  recruiterTransitionSchema,
  resolveAutoTransitionStage,
  updateCandidateNameSchema,
} from "./call-schemas";

const VALID_CANDIDATE_ID = "11111111-1111-4111-8111-111111111111";

describe("call-schemas", () => {
  it("validates logCallSchema inputs and rejects oversized notes or invalid UUIDs", () => {
    const ok = logCallSchema.safeParse({
      candidateId: VALID_CANDIDATE_ID,
      outcome: "answered_interested",
      note: "  المرشح جاهز للمقابلة  ",
      nextFollowupAt: "2026-12-04T10:00:00.000Z",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.note).toBe("المرشح جاهز للمقابلة");
    }

    const blankNote = logCallSchema.safeParse({
      candidateId: VALID_CANDIDATE_ID,
      outcome: "no_answer",
      note: "   ",
      nextFollowupAt: null,
    });
    expect(blankNote.success).toBe(true);
    if (blankNote.success) {
      expect(blankNote.data.note).toBeUndefined();
      expect(blankNote.data.nextFollowupAt).toBeUndefined();
    }

    const badNote = logCallSchema.safeParse({
      candidateId: VALID_CANDIDATE_ID,
      outcome: "busy",
      note: "أ".repeat(CALL_NOTE_MAX_LENGTH + 1),
    });
    expect(badNote.success).toBe(false);

    const badId = logCallSchema.safeParse({
      candidateId: "not-a-uuid",
      outcome: "busy",
    });
    expect(badId.success).toBe(false);
  });

  it("validates recruiterTransitionSchema and updateCandidateNameSchema", () => {
    expect(
      recruiterTransitionSchema.safeParse({
        candidateId: VALID_CANDIDATE_ID,
        toStage: "interested",
      }).success,
    ).toBe(true);

    expect(
      recruiterTransitionSchema.safeParse({
        candidateId: VALID_CANDIDATE_ID,
        toStage: "contract_signed",
      }).success,
    ).toBe(false);

    const clearedName = updateCandidateNameSchema.safeParse({
      candidateId: VALID_CANDIDATE_ID,
      fullName: "   ",
    });
    expect(clearedName.success).toBe(true);
    if (clearedName.success) {
      expect(clearedName.data.fullName).toBeNull();
    }
  });

  it("computes auto-transitions cleanly for every call outcome and stage", () => {
    expect(resolveAutoTransitionStage("answered_interested", "new")).toBe("interested");
    expect(resolveAutoTransitionStage("answered_interested", "contacted")).toBe("interested");
    expect(resolveAutoTransitionStage("answered_interested", "interested")).toBeNull();
    expect(resolveAutoTransitionStage("answered_interested", "interview_scheduled")).toBeNull();
    expect(resolveAutoTransitionStage("answered_interested", "working")).toBeNull();

    expect(resolveAutoTransitionStage("answered_not_interested", "contacted")).toBe(
      "not_interested",
    );
    expect(resolveAutoTransitionStage("answered_not_interested", "not_interested")).toBeNull();

    expect(resolveAutoTransitionStage("wrong_number", "new")).toBe("wrong_number");
    expect(resolveAutoTransitionStage("wrong_number", "wrong_number")).toBeNull();

    expect(resolveAutoTransitionStage("no_answer", "new")).toBe("contacted");
    expect(resolveAutoTransitionStage("call_back_later", "new")).toBe("contacted");
    expect(resolveAutoTransitionStage("busy", "new")).toBe("contacted");
    expect(resolveAutoTransitionStage("no_answer", "contacted")).toBeNull();
    expect(resolveAutoTransitionStage("busy", "interested")).toBeNull();
  });

  it("computes Cairo-anchored follow-up ISO timestamps accurately", () => {
    // 2026-12-03 22:30 UTC is 2026-12-04 00:30 in Africa/Cairo (UTC+2)
    const lateUtc = new Date("2026-12-03T22:30:00.000Z");
    expect(getCairoTodayInputValue(lateUtc)).toBe("2026-12-04");
    expect(getCairoFollowupPresetIso("today", lateUtc)).toBe("2026-12-04T10:00:00.000Z");
    expect(getCairoFollowupPresetIso("tomorrow", lateUtc)).toBe("2026-12-05T10:00:00.000Z");
    expect(getCairoFollowupPresetIso("in_3_days", lateUtc)).toBe("2026-12-07T10:00:00.000Z");

    expect(cairoDateInputToIso("2026-12-10")).toBe("2026-12-10T10:00:00.000Z");
    expect(cairoDateInputToIso("invalid")).toBeNull();
  });
});
