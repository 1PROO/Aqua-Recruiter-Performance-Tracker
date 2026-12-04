import { describe, expect, it } from "vitest";
import {
  bulkConfirmPendingSchema,
  cairoDateToOccurredAtIso,
  computeCairoDaysElapsed,
  confirmPendingSchema,
  getActionsForItem,
  getCompatibleBulkActions,
  getPendingTabForStage,
  getTodayCairoDateString,
  groupPendingCandidates,
  isTransitionCompatible,
  type RawPendingCandidateRow,
  type RawPendingEmploymentRow,
} from "./pending-schemas";

const VALID_CANDIDATE_1 = "11111111-1111-4111-8111-111111111111";
const VALID_CANDIDATE_2 = "22222222-2222-4222-8222-222222222222";

describe("admin pending schemas and helpers", () => {
  it("validates confirmPendingSchema and converts Cairo YYYY-MM-DD to UTC ISO", () => {
    const res = confirmPendingSchema.safeParse({
      candidateId: VALID_CANDIDATE_1,
      toStage: "accepted",
      occurredAt: "2026-12-03",
      paperRef: "  ورقة #12  ",
      note: "   ",
      trainingNotAttended: false,
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.candidateId).toBe(VALID_CANDIDATE_1);
      expect(res.data.toStage).toBe("accepted");
      expect(res.data.occurredAt).toBe(cairoDateToOccurredAtIso("2026-12-03"));
      expect(res.data.occurredAt).toBe("2026-12-03T10:00:00.000Z");
      expect(res.data.paperRef).toBe("ورقة #12");
      expect(res.data.note).toBeUndefined();
      expect(res.data.trainingNotAttended).toBe(false);
    }
  });

  it("omits optional fields as undefined (never null) and rejects invalid dates/combinations", () => {
    const omitted = confirmPendingSchema.safeParse({
      candidateId: VALID_CANDIDATE_1,
      toStage: "contract_signed",
      occurredAt: null,
      paperRef: "",
      note: null,
    });

    expect(omitted.success).toBe(true);
    if (omitted.success) {
      expect(omitted.data.occurredAt).toBeUndefined();
      expect(omitted.data.paperRef).toBeUndefined();
      expect(omitted.data.note).toBeUndefined();
    }

    const badDate = confirmPendingSchema.safeParse({
      candidateId: VALID_CANDIDATE_1,
      toStage: "accepted",
      occurredAt: "2026-02-30",
    });
    expect(badDate.success).toBe(false);
    if (!badDate.success) {
      expect(badDate.error.issues[0]?.message).toBe("occurredAtInvalid");
    }

    const badMetadataStage = confirmPendingSchema.safeParse({
      candidateId: VALID_CANDIDATE_1,
      toStage: "working",
      trainingNotAttended: true,
    });
    expect(badMetadataStage.success).toBe(false);
    if (!badMetadataStage.success) {
      expect(badMetadataStage.error.issues[0]?.message).toBe("toStageInvalid");
    }
  });

  it("validates and deduplicates bulkConfirmPendingSchema candidateIds", () => {
    const res = bulkConfirmPendingSchema.safeParse({
      candidateIds: [VALID_CANDIDATE_1, VALID_CANDIDATE_2, VALID_CANDIDATE_1],
      toStage: "working",
      occurredAt: "2026-12-03",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.candidateIds).toEqual([VALID_CANDIDATE_1, VALID_CANDIDATE_2]);
    }

    const emptyRes = bulkConfirmPendingSchema.safeParse({
      candidateIds: [],
      toStage: "working",
    });
    expect(emptyRes.success).toBe(false);
    if (!emptyRes.success) {
      expect(emptyRes.error.issues[0]?.message).toBe("candidateIdsInvalid");
    }
  });

  it("computes Cairo today date string and Cairo elapsed waiting days accurately", () => {
    // 2026-12-03T22:30:00Z is 2026-12-04T00:30:00+02:00 in Africa/Cairo
    const cairoMidnightPast = new Date("2026-12-03T22:30:00Z");
    expect(getTodayCairoDateString(cairoMidnightPast)).toBe("2026-12-04");

    // 2026-12-01T21:59:00Z is 2026-12-01T23:59:00+02:00 in Africa/Cairo (3 calendar days before Dec 4)
    expect(computeCairoDaysElapsed("2026-12-01T21:59:00Z", cairoMidnightPast)).toBe(3);

    // Same Cairo day => 0
    expect(computeCairoDaysElapsed("2026-12-03T22:05:00Z", cairoMidnightPast)).toBe(0);
  });

  it("checks transition compatibility and computes compatible bulk actions per tab", () => {
    expect(isTransitionCompatible("sent_to_manager", "accepted")).toBe(true);
    expect(isTransitionCompatible("sent_to_manager", "contract_signed")).toBe(false);
    expect(isTransitionCompatible("contract_signed", "did_not_start", true)).toBe(true);
    expect(isTransitionCompatible("training_attended", "did_not_start", true)).toBe(false);
    expect(isTransitionCompatible("training_attended", "did_not_start", false)).toBe(true);

    expect(
      getActionsForItem("awaiting_training", "contract_signed").map((a) => a.key),
    ).toEqual(["training_attended", "training_not_attended", "work_started"]);

    expect(
      getActionsForItem("awaiting_work_start", "training_attended").map((a) => a.key),
    ).toEqual(["work_started", "did_not_start"]);

    expect(getPendingTabForStage("accepted")).toBe("awaiting_contract");
    expect(getPendingTabForStage("contract_signed")).toBe("awaiting_training");
    expect(getPendingTabForStage("training_attended")).toBe("awaiting_work_start");
    expect(getPendingTabForStage("working")).toBeNull();

    const bulkTraining = getCompatibleBulkActions("awaiting_training", [
      { stage: "contract_signed" },
      { stage: "contract_signed" },
    ]);
    expect(bulkTraining.map((a) => a.key)).toEqual([
      "training_attended",
      "training_not_attended",
      "work_started",
    ]);
  });

  it("groups candidates into the 5 pending tabs and filters retention_due by due timestamp", () => {
    const now = new Date("2026-12-04T10:00:00Z");
    const rows: RawPendingCandidateRow[] = [
      {
        id: "c1",
        full_name: "أحمد علي",
        stage: "sent_to_manager",
        stage_changed_at: "2026-12-02T10:00:00Z",
        created_at: "2026-12-01T10:00:00Z",
        request_id: "r1",
        owner_id: "u1",
        jobTitleAr: "محاسب",
        jobTitleEn: "Accountant",
        department: "المالية",
        ownerName: "سارة",
      },
      {
        id: "c2",
        full_name: null,
        stage: "accepted",
        stage_changed_at: "2026-12-03T10:00:00Z",
        created_at: "2026-12-01T10:00:00Z",
        request_id: "r1",
        owner_id: "u1",
        jobTitleAr: "فني صيانة",
        jobTitleEn: "Technician",
        department: "الصيانة",
        ownerName: "سارة",
      },
      {
        id: "c3",
        full_name: "محمود حسن",
        stage: "contract_signed",
        stage_changed_at: "2026-12-01T10:00:00Z",
        created_at: "2026-11-28T10:00:00Z",
        request_id: "r1",
        owner_id: "u1",
        jobTitleAr: "فني صيانة",
        jobTitleEn: "Technician",
        department: "الصيانة",
        ownerName: "سارة",
      },
      {
        id: "c3b",
        full_name: "حسام فتحي",
        stage: "training_attended",
        stage_changed_at: "2026-12-02T10:00:00Z",
        created_at: "2026-11-28T10:00:00Z",
        request_id: "r1",
        owner_id: "u1",
        jobTitleAr: "فني صيانة",
        jobTitleEn: "Technician",
        department: "الصيانة",
        ownerName: "سارة",
      },
      {
        id: "c4",
        full_name: "كريم طارق",
        stage: "working",
        stage_changed_at: "2026-11-01T10:00:00Z",
        created_at: "2026-10-25T10:00:00Z",
        request_id: "r1",
        owner_id: "u1",
        jobTitleAr: "مندوب تحصيل",
        jobTitleEn: "Collector",
        department: "التحصيل",
        ownerName: "سارة",
      },
      {
        id: "c5",
        full_name: "يوسف عادل",
        stage: "working",
        stage_changed_at: "2026-11-20T10:00:00Z",
        created_at: "2026-11-15T10:00:00Z",
        request_id: "r1",
        owner_id: "u1",
        jobTitleAr: "مندوب تحصيل",
        jobTitleEn: "Collector",
        department: "التحصيل",
        ownerName: "سارة",
      },
    ];

    const employments = new Map<string, RawPendingEmploymentRow>([
      [
        "c3",
        {
          candidate_id: "c3",
          contract_signed_at: "2026-12-01T10:00:00Z",
          training_status: "pending",
          training_at: null,
          work_started_at: null,
          retention_due_at: null,
          retention_status: "pending",
        },
      ],
      [
        "c3b",
        {
          candidate_id: "c3b",
          contract_signed_at: "2026-11-30T10:00:00Z",
          training_status: "attended",
          training_at: "2026-12-02T10:00:00Z",
          work_started_at: null,
          retention_due_at: null,
          retention_status: "pending",
        },
      ],
      [
        "c4",
        {
          candidate_id: "c4",
          contract_signed_at: "2026-10-28T10:00:00Z",
          training_status: "attended",
          training_at: "2026-10-30T10:00:00Z",
          work_started_at: "2026-11-01T10:00:00Z",
          retention_due_at: "2026-12-01T10:00:00Z",
          retention_status: "pending",
        },
      ],
      [
        "c5",
        {
          candidate_id: "c5",
          contract_signed_at: "2026-11-18T10:00:00Z",
          training_status: "attended",
          training_at: "2026-11-19T10:00:00Z",
          work_started_at: "2026-11-20T10:00:00Z",
          retention_due_at: "2026-12-20T10:00:00Z",
          retention_status: "pending",
        },
      ],
    ]);

    const grouped = groupPendingCandidates(rows, employments, now);
    expect(grouped.awaiting_manager.map((i) => i.id)).toEqual(["c1"]);
    expect(grouped.awaiting_contract.map((i) => i.id)).toEqual(["c2"]);
    expect(grouped.awaiting_training.map((i) => i.id)).toEqual(["c3"]);
    expect(grouped.awaiting_work_start.map((i) => i.id)).toEqual(["c3b"]);
    expect(grouped.retention_due.map((i) => i.id)).toEqual(["c4"]);
    expect(grouped.retention_due[0]?.waitingDays).toBe(3);
  });
});
