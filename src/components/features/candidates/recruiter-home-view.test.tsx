import * as React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import candidatesAr from "../../../../messages/candidates.ar.json";
import uiAr from "../../../../messages/ui.ar.json";
import type { QuickAddRequestOption, QuickAddSourceOption } from "./candidate-schemas";
import {
  computeCairoDayBounds,
  computeMonthlyInterviewAndConversionCounts,
  deduplicateAndSortFollowups,
  type RawFollowupRow,
} from "./home-requests-helpers";
import { RecruiterHomeView } from "./recruiter-home-view";

const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
}));

vi.mock("@/app/(app)/candidates/actions", () => ({
  registerCandidateAction: vi.fn(),
}));

afterEach(() => {
  cleanup();
});

const QUICK_ADD_REQUESTS: QuickAddRequestOption[] = [
  {
    id: "req-1",
    jobTitleAr: "فني صيانة",
    jobTitleEn: "Maintenance Technician",
    department: "الصيانة",
    priority: "urgent",
  },
];

const QUICK_ADD_SOURCES: QuickAddSourceOption[] = [
  {
    id: "src-1",
    nameAr: "فيسبوك",
    nameEn: "Facebook",
  },
];

function renderWithIntl(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale="ar" messages={{ ...uiAr, ...candidatesAr }}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe("home-requests-helpers (C-06)", () => {
  it("computes Cairo start-of-day and next-day bounds accurately", () => {
    // 2026-12-03 18:00 Cairo (UTC+2) = 2026-12-03T16:00:00Z
    const { todayStartUtc, tomorrowStartUtc } = computeCairoDayBounds(
      new Date("2026-12-03T16:00:00.000Z"),
    );

    expect(todayStartUtc.toISOString()).toBe("2026-12-02T22:00:00.000Z");
    expect(tomorrowStartUtc.toISOString()).toBe("2026-12-03T22:00:00.000Z");
  });

  it("counts distinct candidates per monthly interview and conversion bucket", () => {
    const counts = computeMonthlyInterviewAndConversionCounts([
      { candidate_id: "c1", to_stage: "interview_scheduled" },
      { candidate_id: "c1", to_stage: "interview_attended" },
      { candidate_id: "c1", to_stage: "accepted" },
      { candidate_id: "c1", to_stage: "contract_signed" },
      { candidate_id: "c2", to_stage: "interview_scheduled" },
      { candidate_id: "c3", to_stage: "working" },
    ]);

    expect(counts).toEqual({ interviewsCount: 2, conversionsCount: 2 });
  });

  it("deduplicates follow-ups keeping latest call, puts overdue first, then ascending time", () => {
    const todayStartUtc = new Date("2026-12-03T22:00:00.000Z");
    const rows: RawFollowupRow[] = [
      {
        id: "call-old-c1",
        candidateId: "c1",
        fullName: "أحمد علي",
        stage: "contacted",
        jobTitleAr: "فني صيانة",
        jobTitleEn: "Maintenance Technician",
        department: "الصيانة",
        calledAt: "2026-12-02T10:00:00Z",
        nextFollowupAt: "2026-12-03T10:00:00Z",
        outcome: "no_answer",
        note: "لم يرد في المرة الأولى",
        phoneE164: "+201012345678",
      },
      {
        id: "call-new-c1",
        candidateId: "c1",
        fullName: "أحمد علي",
        stage: "interested",
        jobTitleAr: "فني صيانة",
        jobTitleEn: "Maintenance Technician",
        department: "الصيانة",
        calledAt: "2026-12-03T12:00:00Z",
        nextFollowupAt: "2026-12-04T09:00:00Z", // Today
        outcome: "call_back_later",
        note: "طلب الاتصال صباحاً",
        phoneE164: "+201012345678",
      },
      {
        id: "call-c2",
        candidateId: "c2",
        fullName: "محمود سعيد",
        stage: "contacted",
        jobTitleAr: "مندوب تحصيل",
        jobTitleEn: "Collector",
        department: "التحصيل",
        calledAt: "2026-12-02T15:00:00Z",
        nextFollowupAt: "2026-12-03T14:00:00Z", // Overdue
        outcome: "busy",
        note: "كان مشغولاً",
        phoneE164: "+201122334455",
      },
    ];

    const sorted = deduplicateAndSortFollowups(rows, todayStartUtc, true);
    expect(sorted.map((item) => item.candidateId)).toEqual(["c2", "c1"]);
    expect(sorted[0]?.isOverdue).toBe(true);
    expect(sorted[1]?.isOverdue).toBe(false);
    expect(sorted[1]?.note).toBe("طلب الاتصال صباحاً");
  });
});

describe("RecruiterHomeView", () => {
  it("renders KPIs, overdue & today follow-ups, and Call/WhatsApp links", () => {
    const todayStartUtc = new Date("2026-12-03T22:00:00.000Z");
    const followups = deduplicateAndSortFollowups(
      [
        {
          id: "call-1",
          candidateId: "cand-overdue",
          fullName: "كريم عادل",
          stage: "contacted",
          jobTitleAr: "فني صيانة",
          jobTitleEn: "Maintenance Technician",
          department: "الصيانة",
          calledAt: "2026-12-02T12:00:00Z",
          nextFollowupAt: "2026-12-03T10:00:00Z",
          outcome: "no_answer",
          note: "إعادة المحاولة ظهراً",
          phoneE164: "+201012345678",
        },
        {
          id: "call-2",
          candidateId: "cand-today",
          fullName: "ياسر نبيل",
          stage: "interested",
          jobTitleAr: "كول سنتر",
          jobTitleEn: "Call Center",
          department: "خدمة العملاء",
          calledAt: "2026-12-03T20:00:00Z",
          nextFollowupAt: "2026-12-04T10:00:00Z",
          outcome: "call_back_later",
          note: null,
          phoneE164: "+201299887766",
        },
      ],
      todayStartUtc,
      true,
    );

    renderWithIntl(
      <RecruiterHomeView
        displayName="سارة محمود"
        kpis={{
          registeredCount: 18,
          callsCount: 42,
          interviewsCount: 9,
          conversionsCount: 4,
        }}
        followups={followups}
        quickAddRequests={QUICK_ADD_REQUESTS}
        quickAddSources={QUICK_ADD_SOURCES}
        canViewPhones={true}
      />,
    );

    expect(screen.getByText(/سارة محمود/)).toBeTruthy();
    expect(screen.getByText("18")).toBeTruthy();
    expect(screen.getByText("42")).toBeTruthy();
    expect(screen.getByText("9")).toBeTruthy();
    expect(screen.getByText("4")).toBeTruthy();

    expect(screen.getByText(candidatesAr.candidates.home.badges.overdue)).toBeTruthy();
    expect(screen.getByText(candidatesAr.candidates.home.badges.today)).toBeTruthy();
    expect(screen.getByText("إعادة المحاولة ظهراً")).toBeTruthy();

    const telLinks = screen.getAllByRole("link", { name: candidatesAr.candidates.home.actions.call });
    expect(telLinks[0]?.getAttribute("href")).toBe("tel:+201012345678");

    const waLinks = screen.getAllByRole("link", {
      name: candidatesAr.candidates.home.actions.whatsapp,
    });
    expect(waLinks[0]?.getAttribute("href")).toBe("https://wa.me/201012345678");
  });

  it("renders EmptyState when no follow-ups are due", () => {
    renderWithIntl(
      <RecruiterHomeView
        displayName="سارة محمود"
        kpis={{
          registeredCount: 0,
          callsCount: 0,
          interviewsCount: 0,
          conversionsCount: 0,
        }}
        followups={[]}
        quickAddRequests={QUICK_ADD_REQUESTS}
        quickAddSources={QUICK_ADD_SOURCES}
        canViewPhones={true}
      />,
    );

    expect(screen.getByText(candidatesAr.candidates.home.emptyFollowupsTitle)).toBeTruthy();
  });
});
