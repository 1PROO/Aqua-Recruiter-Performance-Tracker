import * as React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import candidatesAr from "../../../../messages/candidates.ar.json";
import uiAr from "../../../../messages/ui.ar.json";
import type { QuickAddRequestOption, QuickAddSourceOption } from "./candidate-schemas";
import {
  aggregateRequestCounts,
  filterHiringRequests,
  sortRequestsByPriorityAndDate,
  type OpenRequestItem,
  type RequestCandidateItem,
} from "./home-requests-helpers";
import { OpenRequestsView } from "./open-requests-view";
import { RequestDetailView } from "./request-detail-view";

const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
}));

vi.mock("@/app/(app)/candidates/actions", () => ({
  registerCandidateAction: vi.fn(),
}));

beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {};
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
});

afterEach(() => {
  cleanup();
});

const REQUESTS: OpenRequestItem[] = [
  {
    id: "req-normal-old",
    department: "خدمة العملاء",
    headcount: 5,
    priority: "normal",
    targetDate: "2026-12-20",
    status: "open",
    notes: "شيفت صباحي",
    createdAt: "2026-12-01T10:00:00Z",
    closedAt: null,
    job: {
      id: "job-1",
      titleAr: "كول سنتر",
      titleEn: "Call Center",
      decisionTrack: "manager",
      volumeType: "single",
      level: "employee",
      familyNameAr: "خدمة العملاء والمبيعات",
      familyNameEn: "Call Center & Sales",
    },
    hiredCount: 2,
    activePipelineCount: 4,
  },
  {
    id: "req-urgent",
    department: "الصيانة",
    headcount: 10,
    priority: "urgent",
    targetDate: "2026-12-10",
    status: "open",
    notes: "مطلوب فوراً",
    createdAt: "2026-12-02T10:00:00Z",
    closedAt: null,
    job: {
      id: "job-2",
      titleAr: "فني صيانة",
      titleEn: "Maintenance Technician",
      decisionTrack: "recruiter",
      volumeType: "bulk",
      level: "employee",
      familyNameAr: "الصيانة والتركيبات",
      familyNameEn: "Maintenance & Installation",
    },
    hiredCount: 3,
    activePipelineCount: 7,
  },
  {
    id: "req-closed",
    department: "المالية",
    headcount: 2,
    priority: "high",
    targetDate: null,
    status: "closed",
    notes: null,
    createdAt: "2026-12-03T10:00:00Z",
    closedAt: "2026-12-04T10:00:00Z",
    job: {
      id: "job-3",
      titleAr: "محاسب",
      titleEn: "Accountant",
      decisionTrack: "manager",
      volumeType: "single",
      level: "employee",
      familyNameAr: "التحصيل والمالية",
      familyNameEn: "Collection & Finance",
    },
    hiredCount: 2,
    activePipelineCount: 0,
  },
];

const QUICK_ADD_REQUESTS: QuickAddRequestOption[] = [
  {
    id: "req-urgent",
    jobTitleAr: "فني صيانة",
    jobTitleEn: "Maintenance Technician",
    department: "الصيانة",
    priority: "urgent",
  },
  {
    id: "req-normal-old",
    jobTitleAr: "كول سنتر",
    jobTitleEn: "Call Center",
    department: "خدمة العملاء",
    priority: "normal",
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

describe("home-requests-helpers (C-01)", () => {
  it("sorts by priority urgent > high > normal > low then newest", () => {
    const sorted = sortRequestsByPriorityAndDate(REQUESTS);
    expect(sorted.map((r) => r.id)).toEqual(["req-urgent", "req-closed", "req-normal-old"]);
  });

  it("filters closed requests out by default and includes them when toggled", () => {
    const defaultList = filterHiringRequests(REQUESTS, {
      query: "",
      priority: "all",
      showClosed: false,
    });
    expect(defaultList.map((r) => r.id)).toEqual(["req-urgent", "req-normal-old"]);

    const withClosed = filterHiringRequests(REQUESTS, {
      query: "",
      priority: "all",
      showClosed: true,
    });
    expect(withClosed.map((r) => r.id)).toEqual(["req-urgent", "req-closed", "req-normal-old"]);
  });

  it("aggregates hired and active pipeline candidate counts per request", () => {
    const counts = aggregateRequestCounts([
      { request_id: "r1", stage: "new" },
      { request_id: "r1", stage: "accepted" },
      { request_id: "r1", stage: "contract_signed" },
      { request_id: "r1", stage: "working" },
      { request_id: "r1", stage: "rejected" },
    ]);
    expect(counts.r1).toEqual({ hiredCount: 2, activePipelineCount: 2 });
  });
});

describe("OpenRequestsView", () => {
  it("renders open requests sorted by priority with QuickAdd buttons for mutating roles", () => {
    renderWithIntl(
      <OpenRequestsView
        requests={REQUESTS}
        quickAddRequests={QUICK_ADD_REQUESTS}
        quickAddSources={QUICK_ADD_SOURCES}
        canMutate={true}
      />,
    );

    const titles = screen.getAllByRole("heading", { level: 3 }).map((el) => el.textContent);
    expect(titles).toEqual(["فني صيانة", "كول سنتر"]);
    expect(screen.queryByText("محاسب")).toBeNull();
    expect(screen.getByText("3 / 10")).toBeTruthy();

    const addButtons = screen.getAllByRole("button", {
      name: candidatesAr.candidates.quickAdd.triggerButton,
    });
    // 1 in header + 2 on open request cards
    expect(addButtons.length).toBe(3);
  });

  it("hides QuickAdd buttons for viewer role and toggles closed requests when switched", () => {
    renderWithIntl(
      <OpenRequestsView
        requests={REQUESTS}
        quickAddRequests={[]}
        quickAddSources={[]}
        canMutate={false}
      />,
    );

    expect(
      screen.queryByRole("button", { name: candidatesAr.candidates.quickAdd.triggerButton }),
    ).toBeNull();

    const toggle = screen.getByRole("switch", {
      name: candidatesAr.candidates.requests.showClosedToggle,
    });
    fireEvent.click(toggle);

    expect(screen.getByText("محاسب")).toBeTruthy();

    const searchInput = screen.getByLabelText(candidatesAr.candidates.requests.searchLabel);
    fireEvent.change(searchInput, { target: { value: "محاسب" } });

    expect(screen.getByText("محاسب")).toBeTruthy();
    expect(screen.queryByText("فني صيانة")).toBeNull();
  });
});

describe("RequestDetailView", () => {
  const CANDIDATES: RequestCandidateItem[] = [
    {
      id: "cand-1",
      fullName: "أحمد حسن",
      stage: "interview_scheduled",
      stageChangedAt: "2026-12-03T12:00:00Z",
      createdAt: "2026-12-02T12:00:00Z",
      sourceNameAr: "فيسبوك",
      sourceNameEn: "Facebook",
      ownerName: "سارة محمود",
      phoneDisplay: "0101 234 5678",
    },
  ];

  it("omits phone columns and values when canViewPhones is false (viewer)", () => {
    const safeCandidates: RequestCandidateItem[] = CANDIDATES.map((c) => ({
      ...c,
      phoneDisplay: null,
    }));

    renderWithIntl(
      <RequestDetailView
        request={REQUESTS[1]!}
        candidates={safeCandidates}
        quickAddRequests={[]}
        quickAddSources={[]}
        canMutate={false}
        canViewPhones={false}
        showOwner={true}
      />,
    );

    expect(screen.getAllByText("أحمد حسن").length).toBeGreaterThan(0);
    expect(screen.queryByText(candidatesAr.candidates.requests.detail.columns.phone)).toBeNull();
    expect(screen.queryByText("0101 234 5678")).toBeNull();
  });

  it("displays formatted phone when canViewPhones is true", () => {
    renderWithIntl(
      <RequestDetailView
        request={REQUESTS[1]!}
        candidates={CANDIDATES}
        quickAddRequests={QUICK_ADD_REQUESTS}
        quickAddSources={QUICK_ADD_SOURCES}
        canMutate={true}
        canViewPhones={true}
        showOwner={false}
      />,
    );

    expect(screen.getAllByText("0101 234 5678").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: candidatesAr.candidates.quickAdd.triggerButton }),
    ).toBeTruthy();
  });

  it("renders an accessible alert banner with Retry button when loadError is true", () => {
    mockRefresh.mockReset();

    renderWithIntl(
      <RequestDetailView
        request={REQUESTS[1]!}
        candidates={[]}
        quickAddRequests={QUICK_ADD_REQUESTS}
        quickAddSources={QUICK_ADD_SOURCES}
        canMutate={true}
        canViewPhones={true}
        showOwner={false}
        loadError={true}
      />,
    );

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain(candidatesAr.candidates.requests.detail.candidatesLoadError);

    const retryBtn = screen.getByRole("button", { name: uiAr.ui.retry });
    fireEvent.click(retryBtn);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });
});
