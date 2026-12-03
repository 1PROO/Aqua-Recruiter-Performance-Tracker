import { describe, expect, it } from "vitest";
import {
  cairoDateTimeLocalToIso,
  canRecordAttendance,
  canRecordRecruiterDecision,
  canScheduleInterview,
  canSendToManager,
  getDefaultCairoDateTimeLocal,
  INTERVIEW_NOTE_MAX_LENGTH,
  MANAGER_NAME_MAX_LENGTH,
  recordInterviewAttendanceSchema,
  recordRecruiterDecisionSchema,
  scheduleInterviewSchema,
  sendToManagerSchema,
} from "./interview-schemas";

const VALID_CANDIDATE_ID = "11111111-1111-4111-8111-111111111111";
const VALID_INTERVIEW_ID = "22222222-2222-4222-8222-222222222222";

describe("interview-schemas", () => {
  it("validates scheduleInterviewSchema and normalizes optional fields", () => {
    const ok = scheduleInterviewSchema.safeParse({
      candidateId: VALID_CANDIDATE_ID,
      scheduledAt: "2026-12-05T09:00:00.000Z",
      managerName: "  م. طارق  ",
      note: "  المقابلة في الفرع الرئيسي  ",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.managerName).toBe("م. طارق");
      expect(ok.data.note).toBe("المقابلة في الفرع الرئيسي");
    }

    const tooLongManager = scheduleInterviewSchema.safeParse({
      candidateId: VALID_CANDIDATE_ID,
      scheduledAt: "2026-12-05T09:00:00.000Z",
      managerName: "أ".repeat(MANAGER_NAME_MAX_LENGTH + 1),
    });
    expect(tooLongManager.success).toBe(false);

    const tooLongNote = scheduleInterviewSchema.safeParse({
      candidateId: VALID_CANDIDATE_ID,
      scheduledAt: "2026-12-05T09:00:00.000Z",
      note: "أ".repeat(INTERVIEW_NOTE_MAX_LENGTH + 1),
    });
    expect(tooLongNote.success).toBe(false);
  });

  it("validates attendance, recruiter decision, and send-to-manager schemas", () => {
    expect(
      recordInterviewAttendanceSchema.safeParse({
        candidateId: VALID_CANDIDATE_ID,
        interviewId: VALID_INTERVIEW_ID,
        attended: true,
      }).success,
    ).toBe(true);

    expect(
      recordRecruiterDecisionSchema.safeParse({
        candidateId: VALID_CANDIDATE_ID,
        decision: "accepted",
      }).success,
    ).toBe(true);

    expect(
      recordRecruiterDecisionSchema.safeParse({
        candidateId: VALID_CANDIDATE_ID,
        decision: "pending",
      }).success,
    ).toBe(false);

    expect(
      sendToManagerSchema.safeParse({
        candidateId: VALID_CANDIDATE_ID,
        note: "مرشح ممتاز",
      }).success,
    ).toBe(true);
  });

  it("computes stage/track visibility guards accurately", () => {
    expect(canScheduleInterview("interested")).toBe(true);
    expect(canScheduleInterview("accepted")).toBe(false);
    expect(canScheduleInterview("rejected")).toBe(false);

    expect(canRecordAttendance("interview_scheduled", "recruiter", false)).toBe(true);
    expect(canRecordAttendance("interview_scheduled", "manager", false)).toBe(false);
    expect(canRecordAttendance("interview_scheduled", "manager", true)).toBe(true);

    expect(canRecordRecruiterDecision("interview_attended", "recruiter", false)).toBe(true);
    expect(canRecordRecruiterDecision("interview_attended", "manager", false)).toBe(false);
    expect(canRecordRecruiterDecision("interview_attended", "manager", true)).toBe(true);

    expect(canSendToManager("interested", "manager")).toBe(true);
    expect(canSendToManager("interview_attended", "manager")).toBe(true);
    expect(canSendToManager("sent_to_manager", "manager")).toBe(false);
    expect(canSendToManager("interested", "recruiter")).toBe(false);
  });

  it("converts Cairo datetime-local inputs to UTC ISO strings", () => {
    // 2026-12-03 22:30 UTC is 2026-12-04 00:30 Cairo time; tomorrow is 2026-12-05
    const lateUtc = new Date("2026-12-03T22:30:00.000Z");
    expect(getDefaultCairoDateTimeLocal(lateUtc)).toBe("2026-12-05T11:00");
    expect(cairoDateTimeLocalToIso("2026-12-05T11:00")).toBe("2026-12-05T09:00:00.000Z");
    expect(cairoDateTimeLocalToIso("invalid")).toBeNull();
  });
});
