import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import candidatesAr from "../../../../messages/candidates.ar.json";
import uiAr from "../../../../messages/ui.ar.json";
import type { CandidateInterviewItem } from "./candidate-detail-types";
import { InterviewPanel } from "./interview-panel";

const {
  mockScheduleInterviewAction,
  mockRecordInterviewAttendanceAction,
  mockRecordRecruiterDecisionAction,
  mockSendToManagerAction,
  mockRouterRefresh,
  mockToastSuccess,
} = vi.hoisted(() => ({
  mockScheduleInterviewAction: vi.fn(),
  mockRecordInterviewAttendanceAction: vi.fn(),
  mockRecordRecruiterDecisionAction: vi.fn(),
  mockSendToManagerAction: vi.fn(),
  mockRouterRefresh: vi.fn(),
  mockToastSuccess: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRouterRefresh }),
}));

vi.mock("@/app/(app)/candidates/[id]/actions", () => ({
  scheduleInterviewAction: mockScheduleInterviewAction,
  recordInterviewAttendanceAction: mockRecordInterviewAttendanceAction,
  recordRecruiterDecisionAction: mockRecordRecruiterDecisionAction,
  sendToManagerAction: mockSendToManagerAction,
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
  mockScheduleInterviewAction.mockReset();
  mockRecordInterviewAttendanceAction.mockReset();
  mockRecordRecruiterDecisionAction.mockReset();
  mockSendToManagerAction.mockReset();
  mockRouterRefresh.mockReset();
  mockToastSuccess.mockReset();
});

afterEach(() => {
  cleanup();
});

const SAMPLE_INTERVIEW: CandidateInterviewItem = {
  id: "22222222-2222-4222-8222-222222222222",
  scheduledAt: "2026-12-05T09:00:00.000Z",
  interviewerType: "recruiter",
  managerName: null,
  attended: null,
  decision: "pending",
  decisionAt: null,
};

function renderPanel(props: Partial<React.ComponentProps<typeof InterviewPanel>> = {}) {
  return render(
    <NextIntlClientProvider locale="ar" messages={{ ...uiAr, ...candidatesAr }}>
      <InterviewPanel
        candidateId="11111111-1111-4111-8111-111111111111"
        candidateDisplayName="محمد علي"
        stage="interested"
        decisionTrack="recruiter"
        latestInterview={null}
        canMutate
        isAdminUser={false}
        {...props}
      />
    </NextIntlClientProvider>,
  );
}

describe("InterviewPanel", () => {
  it("opens schedule drawer with manager name for manager-track and submits scheduleInterviewAction", async () => {
    mockScheduleInterviewAction.mockResolvedValue({
      status: "ok",
      nextStage: "interview_scheduled",
    });

    renderPanel({ decisionTrack: "manager", stage: "interested" });

    fireEvent.click(
      screen.getByRole("button", { name: candidatesAr.candidates.interviews.scheduleButton }),
    );

    const dateInput = screen.getByLabelText(/موعد المقابلة/);
    fireEvent.change(dateInput, { target: { value: "2026-12-06T12:00" } });

    const managerInput = screen.getByLabelText(candidatesAr.candidates.interviews.managerNameLabel);
    fireEvent.change(managerInput, { target: { value: "م. طارق" } });

    fireEvent.click(
      screen.getByRole("button", { name: candidatesAr.candidates.interviews.submitSchedule }),
    );

    await waitFor(() => {
      expect(mockScheduleInterviewAction).toHaveBeenCalledWith({
        candidateId: "11111111-1111-4111-8111-111111111111",
        scheduledAt: "2026-12-06T10:00:00.000Z",
        managerName: "م. طارق",
        note: "",
      });
    });
    expect(mockToastSuccess).toHaveBeenCalledWith(
      candidatesAr.candidates.interviews.scheduleSuccess,
    );
  });

  it("records attendance on recruiter-track when interview is scheduled", async () => {
    mockRecordInterviewAttendanceAction.mockResolvedValue({
      status: "ok",
      nextStage: "interview_attended",
    });

    renderPanel({
      decisionTrack: "recruiter",
      stage: "interview_scheduled",
      latestInterview: SAMPLE_INTERVIEW,
    });

    fireEvent.click(
      screen.getByRole("button", { name: candidatesAr.candidates.interviews.markAttended }),
    );

    await waitFor(() => {
      expect(mockRecordInterviewAttendanceAction).toHaveBeenCalledWith({
        candidateId: "11111111-1111-4111-8111-111111111111",
        interviewId: SAMPLE_INTERVIEW.id,
        attended: true,
      });
    });
  });

  it("shows recruiter accept/reject controls when interview_attended on recruiter-track", async () => {
    mockRecordRecruiterDecisionAction.mockResolvedValue({
      status: "ok",
      nextStage: "accepted",
    });

    renderPanel({
      decisionTrack: "recruiter",
      stage: "interview_attended",
      latestInterview: { ...SAMPLE_INTERVIEW, attended: true },
    });

    fireEvent.change(screen.getByLabelText(candidatesAr.candidates.interviews.decisionNoteLabel), {
      target: { value: "خبرة مناسبة" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: candidatesAr.candidates.interviews.acceptButton }),
    );

    await waitFor(() => {
      expect(mockRecordRecruiterDecisionAction).toHaveBeenCalledWith({
        candidateId: "11111111-1111-4111-8111-111111111111",
        decision: "accepted",
        note: "خبرة مناسبة",
      });
    });
  });

  it("handles send-to-manager and awaiting-manager status on manager-track, and hides actions for viewer", async () => {
    mockSendToManagerAction.mockResolvedValue({
      status: "ok",
      nextStage: "sent_to_manager",
    });

    const { rerender } = renderPanel({
      decisionTrack: "manager",
      stage: "interested",
    });

    fireEvent.click(
      screen.getByRole("button", { name: candidatesAr.candidates.interviews.sendToManagerButton }),
    );

    await waitFor(() => {
      expect(mockSendToManagerAction).toHaveBeenCalledWith({
        candidateId: "11111111-1111-4111-8111-111111111111",
        note: "",
      });
    });

    rerender(
      <NextIntlClientProvider locale="ar" messages={{ ...uiAr, ...candidatesAr }}>
        <InterviewPanel
          candidateId="11111111-1111-4111-8111-111111111111"
          candidateDisplayName="محمد علي"
          stage="sent_to_manager"
          decisionTrack="manager"
          latestInterview={null}
          canMutate={false}
          isAdminUser={false}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText(candidatesAr.candidates.interviews.awaitingManagerBanner)).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: candidatesAr.candidates.interviews.scheduleButton }),
    ).toBeNull();
  });
});
