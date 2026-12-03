import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import candidatesAr from "../../../../messages/candidates.ar.json";
import uiAr from "../../../../messages/ui.ar.json";
import { CandidateDetail } from "./candidate-detail";
import { buildCandidateTimeline, type CandidateDetailData } from "./candidate-detail-types";

const {
  mockLogCallAction,
  mockRecruiterTransitionAction,
  mockUpdateCandidateNameAction,
  mockRouterRefresh,
  mockToastSuccess,
} = vi.hoisted(() => ({
  mockLogCallAction: vi.fn(),
  mockRecruiterTransitionAction: vi.fn(),
  mockUpdateCandidateNameAction: vi.fn(),
  mockRouterRefresh: vi.fn(),
  mockToastSuccess: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRouterRefresh }),
}));

vi.mock("@/app/(app)/candidates/[id]/actions", () => ({
  logCallAction: mockLogCallAction,
  recruiterTransitionAction: mockRecruiterTransitionAction,
  updateCandidateNameAction: mockUpdateCandidateNameAction,
}));

vi.mock("@/components/ui", async () => {
  const actual = await vi.importActual<typeof import("@/components/ui")>("@/components/ui");
  return {
    ...actual,
    toast: {
      ...actual.toast,
      success: mockToastSuccess,
      error: vi.fn(),
    },
  };
});

beforeEach(() => {
  mockLogCallAction.mockReset();
  mockRecruiterTransitionAction.mockReset();
  mockUpdateCandidateNameAction.mockReset();
  mockRouterRefresh.mockReset();
  mockToastSuccess.mockReset();
});

afterEach(() => {
  cleanup();
});

const SAMPLE_CANDIDATE: CandidateDetailData = {
  id: "33333333-3333-4333-8333-333333333333",
  fullName: "محمود إبراهيم",
  stage: "contacted",
  stageChangedAt: "2026-12-03T12:00:00.000Z",
  createdAt: "2026-12-02T10:00:00.000Z",
  requestId: "11111111-1111-4111-8111-111111111111",
  department: "المبيعات",
  jobTitleAr: "تلي سيلز",
  jobTitleEn: "Tele Sales",
  familyNameAr: "الكول سنتر والمبيعات",
  familyNameEn: "Call Center & Sales",
  decisionTrack: "manager",
  volumeType: "bulk",
  sourceNameAr: "فيسبوك",
  sourceNameEn: "Facebook",
  ownerId: "u1",
  ownerName: "سارة محمود",
  phoneE164: "+201012345678",
  phoneDisplay: "010 1234 5678",
  callLogs: [
    {
      id: "call-1",
      outcome: "no_answer",
      note: "لم يرد في المرة الأولى",
      calledAt: "2026-12-03T11:00:00.000Z",
      nextFollowupAt: "2026-12-04T10:00:00.000Z",
      recruiterName: "سارة محمود",
    },
  ],
  events: [
    {
      id: "ev-2",
      eventType: "stage_changed",
      fromStage: "new",
      toStage: "contacted",
      occurredAt: "2026-12-03T12:00:00.000Z",
      recordedAt: "2026-12-03T12:00:00.000Z",
      paperRef: "P-104",
      note: "بدء المتابعة",
      actorName: "سارة محمود",
    },
    {
      id: "ev-1",
      eventType: "registered",
      fromStage: null,
      toStage: "new",
      occurredAt: "2026-12-02T10:00:00.000Z",
      recordedAt: "2026-12-02T10:00:00.000Z",
      paperRef: null,
      note: null,
      actorName: "سارة محمود",
    },
  ],
  interviews: [],
  employment: null,
};

function renderDetail(props: Partial<React.ComponentProps<typeof CandidateDetail>> = {}) {
  return render(
    <NextIntlClientProvider locale="ar" messages={{ ...uiAr, ...candidatesAr }}>
      <CandidateDetail
        candidate={SAMPLE_CANDIDATE}
        canMutate
        canViewPhones
        showOwner={false}
        {...props}
      />
    </NextIntlClientProvider>,
  );
}

describe("CandidateDetail & buildCandidateTimeline", () => {
  it("merges call logs and events chronologically newest first", () => {
    const timeline = buildCandidateTimeline(SAMPLE_CANDIDATE.callLogs, SAMPLE_CANDIDATE.events);
    expect(timeline.map((item) => item.id)).toEqual(["event-ev-2", "call-call-1", "event-ev-1"]);
  });

  it("renders recruiter actions (Call, WhatsApp, Log Call Result), timeline, and logs call via drawer", async () => {
    mockLogCallAction.mockResolvedValue({ status: "ok", nextStage: "interested" });

    renderDetail();

    expect(screen.getByText("محمود إبراهيم")).toBeTruthy();
    expect(screen.getByText("010 1234 5678")).toBeTruthy();
    expect(screen.getByText(candidatesAr.candidates.detail.tracks.manager)).toBeTruthy();
    expect(screen.getByText(/P-104/)).toBeTruthy();

    const callLink = screen.getByRole("link", {
      name: candidatesAr.candidates.detail.actions.call,
    });
    expect(callLink.getAttribute("href")).toBe("tel:+201012345678");

    const waLink = screen.getByRole("link", {
      name: candidatesAr.candidates.detail.actions.whatsapp,
    });
    expect(waLink.getAttribute("href")).toBe("https://wa.me/201012345678");

    fireEvent.click(
      screen.getByRole("button", { name: candidatesAr.candidates.detail.actions.logCall }),
    );

    expect(
      screen.getByRole("heading", { name: candidatesAr.candidates.calls.drawerTitle }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", {
        name: candidatesAr.candidates.calls.outcomes.answered_interested,
      }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: candidatesAr.candidates.calls.followupPresets.tomorrow,
      }),
    );
    fireEvent.change(screen.getByLabelText(candidatesAr.candidates.calls.noteLabel), {
      target: { value: "جاهز للمقابلة غداً" },
    });

    fireEvent.click(screen.getByRole("button", { name: candidatesAr.candidates.calls.submit }));

    await waitFor(() => {
      expect(mockLogCallAction).toHaveBeenCalledWith(
        expect.objectContaining({
          candidateId: SAMPLE_CANDIDATE.id,
          outcome: "answered_interested",
          note: "جاهز للمقابلة غداً",
        }),
      );
    });
    expect(mockToastSuccess).toHaveBeenCalledWith(candidatesAr.candidates.calls.successToast);
    expect(mockRouterRefresh).toHaveBeenCalled();
  });

  it("supports inline name update and quick stage transition", async () => {
    mockUpdateCandidateNameAction.mockResolvedValue({ status: "ok", fullName: "محمود حسن" });
    mockRecruiterTransitionAction.mockResolvedValue({ status: "ok", nextStage: "interested" });

    renderDetail();

    fireEvent.click(screen.getByRole("button", { name: candidatesAr.candidates.detail.editName }));
    const nameInput = screen.getByLabelText(candidatesAr.candidates.detail.namePlaceholder);
    fireEvent.change(nameInput, { target: { value: "محمود حسن" } });
    fireEvent.click(screen.getByRole("button", { name: candidatesAr.candidates.detail.saveName }));

    await waitFor(() => {
      expect(mockUpdateCandidateNameAction).toHaveBeenCalledWith({
        candidateId: SAMPLE_CANDIDATE.id,
        fullName: "محمود حسن",
      });
    });

    fireEvent.click(screen.getByRole("button", { name: uiAr.ui.stages.interested }));

    await waitFor(() => {
      expect(mockRecruiterTransitionAction).toHaveBeenCalledWith({
        candidateId: SAMPLE_CANDIDATE.id,
        toStage: "interested",
      });
    });
  });

  it("renders read-only view without phone numbers or mutation controls for viewer", () => {
    renderDetail({
      candidate: {
        ...SAMPLE_CANDIDATE,
        phoneE164: null,
        phoneDisplay: null,
        callLogs: [],
      },
      canMutate: false,
      canViewPhones: false,
      showOwner: true,
    });

    expect(screen.queryByText("010 1234 5678")).toBeNull();
    expect(
      screen.queryByRole("link", { name: candidatesAr.candidates.detail.actions.call }),
    ).toBeNull();
    expect(
      screen.queryByRole("link", { name: candidatesAr.candidates.detail.actions.whatsapp }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: candidatesAr.candidates.detail.actions.logCall }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: candidatesAr.candidates.detail.editName }),
    ).toBeNull();
    expect(screen.getAllByText("سارة محمود").length).toBeGreaterThan(0);
  });
});
