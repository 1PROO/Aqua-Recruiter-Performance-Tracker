import * as React from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import candidatesAr from "../../../../messages/candidates.ar.json";
import uiAr from "../../../../messages/ui.ar.json";
import type {
  CandidateFilterRequestOption,
  CandidateFilterSourceOption,
  CandidateListItem,
  QuickAddRequestOption,
  QuickAddSourceOption,
  SearchCandidatesResult,
} from "./candidate-schemas";
import { CandidatesBrowser } from "./candidates-browser";

const { mockSearchCandidatesAction } = vi.hoisted(() => ({
  mockSearchCandidatesAction: vi.fn(),
}));

vi.mock("@/app/(app)/candidates/actions", () => ({
  searchCandidatesAction: mockSearchCandidatesAction,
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

beforeEach(() => {
  mockSearchCandidatesAction.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

const FILTER_REQUESTS: CandidateFilterRequestOption[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    jobTitleAr: "فني صيانة",
    jobTitleEn: "Maintenance Technician",
    department: "الصيانة",
    status: "open",
  },
];

const FILTER_SOURCES: CandidateFilterSourceOption[] = [
  {
    id: "22222222-2222-4222-8222-222222222222",
    nameAr: "فيسبوك",
    nameEn: "Facebook",
    isActive: true,
  },
];

const QUICK_ADD_REQUESTS: QuickAddRequestOption[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    jobTitleAr: "فني صيانة",
    jobTitleEn: "Maintenance Technician",
    department: "الصيانة",
    priority: "high",
  },
];

const QUICK_ADD_SOURCES: QuickAddSourceOption[] = [
  {
    id: "22222222-2222-4222-8222-222222222222",
    nameAr: "فيسبوك",
    nameEn: "Facebook",
  },
];

const SAMPLE_ITEMS: CandidateListItem[] = [
  {
    id: "c1",
    fullName: "أحمد حسن",
    stage: "interested",
    stageChangedAt: "2026-12-03T10:00:00Z",
    createdAt: "2026-12-03T09:00:00Z",
    requestId: FILTER_REQUESTS[0]!.id,
    sourceId: FILTER_SOURCES[0]!.id,
    jobTitleAr: "فني صيانة",
    jobTitleEn: "Maintenance Technician",
    department: "الصيانة",
    sourceNameAr: "فيسبوك",
    sourceNameEn: "Facebook",
    ownerId: "u1",
    ownerName: "سارة محمود",
    phoneDisplay: "010 1234 5678",
  },
  {
    id: "c2",
    fullName: null,
    stage: "no_show",
    stageChangedAt: "2026-12-02T10:00:00Z",
    createdAt: "2026-12-02T09:00:00Z",
    requestId: FILTER_REQUESTS[0]!.id,
    sourceId: FILTER_SOURCES[0]!.id,
    jobTitleAr: "فني صيانة",
    jobTitleEn: "Maintenance Technician",
    department: "الصيانة",
    sourceNameAr: "فيسبوك",
    sourceNameEn: "Facebook",
    ownerId: "u1",
    ownerName: "سارة محمود",
    phoneDisplay: "011 9876 5432",
  },
];

function makeResult(overrides: Partial<SearchCandidatesResult> = {}): SearchCandidatesResult {
  return {
    status: "ok",
    items: SAMPLE_ITEMS,
    totalCount: 2,
    page: 1,
    pageSize: 20,
    totalPages: 1,
    ...overrides,
  };
}

function renderBrowser(props: Partial<React.ComponentProps<typeof CandidatesBrowser>> = {}) {
  return render(
    <NextIntlClientProvider locale="ar" messages={{ ...uiAr, ...candidatesAr }}>
      <CandidatesBrowser
        initialResult={makeResult()}
        filterRequests={FILTER_REQUESTS}
        filterSources={FILTER_SOURCES}
        quickAddRequests={QUICK_ADD_REQUESTS}
        quickAddSources={QUICK_ADD_SOURCES}
        canMutate
        canViewPhones
        showOwner={false}
        {...props}
      />
    </NextIntlClientProvider>,
  );
}

describe("CandidatesBrowser", () => {
  it("renders list items, quick-add trigger, phones for recruiter, and toggles to Kanban with terminal bucket", () => {
    renderBrowser();

    expect(screen.getByText(candidatesAr.candidates.list.title)).toBeTruthy();
    expect(screen.getAllByText("أحمد حسن").length).toBeGreaterThan(0);
    expect(screen.getAllByText(candidatesAr.candidates.list.unnamed).length).toBeGreaterThan(0);
    expect(screen.getAllByText("010 1234 5678").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: candidatesAr.candidates.quickAdd.triggerButton }),
    ).toBeTruthy();

    const kanbanBtn = screen.getByRole("button", { name: candidatesAr.candidates.list.kanbanView });
    fireEvent.click(kanbanBtn);

    expect(document.querySelector('[data-slot="candidates-kanban"]')).not.toBeNull();
    const showTerminalBtn = screen.getByRole("button", { name: /عرض الحالات المنتهية/ });
    fireEvent.click(showTerminalBtn);
    expect(screen.getByText("حالات منتهية / مستبعدة")).toBeTruthy();
  });

  it("hides quick-add button, omits phone numbers, and uses name-only search for viewer role", () => {
    const viewerItems = SAMPLE_ITEMS.map((item) => ({ ...item, phoneDisplay: null }));
    renderBrowser({
      initialResult: makeResult({ items: viewerItems }),
      canMutate: false,
      canViewPhones: false,
      showOwner: true,
    });

    expect(
      screen.queryByRole("button", { name: candidatesAr.candidates.quickAdd.triggerButton }),
    ).toBeNull();
    expect(screen.queryByText("010 1234 5678")).toBeNull();
    expect(screen.queryByText(candidatesAr.candidates.list.columns.phone)).toBeNull();
    expect(
      screen.getByPlaceholderText(candidatesAr.candidates.list.searchNameOnlyPlaceholder),
    ).toBeTruthy();
    expect(screen.getAllByText("سارة محمود").length).toBeGreaterThan(0);
  });

  it("executes stage filter, debounced search without touching URL, and server pagination", async () => {
    mockSearchCandidatesAction.mockResolvedValue(
      makeResult({ page: 2, totalPages: 3, totalCount: 45 }),
    );

    renderBrowser({
      initialResult: makeResult({ page: 1, totalPages: 3, totalCount: 45 }),
    });

    const nextPageBtn = screen.getByRole("button", {
      name: candidatesAr.candidates.list.nextPage,
    });
    fireEvent.click(nextPageBtn);

    await waitFor(() => {
      expect(mockSearchCandidatesAction).toHaveBeenCalledWith({
        stage: "all",
        requestId: "all",
        sourceId: "all",
        query: "",
        page: 2,
        pageSize: 20,
      });
    });

    vi.useFakeTimers();
    const searchInput = screen.getByLabelText(candidatesAr.candidates.list.searchLabel);
    fireEvent.change(searchInput, { target: { value: "0101234" } });

    await act(async () => {
      vi.advanceTimersByTime(300);
    });

    expect(mockSearchCandidatesAction).toHaveBeenLastCalledWith({
      stage: "all",
      requestId: "all",
      sourceId: "all",
      query: "0101234",
      page: 1,
      pageSize: 20,
    });
    expect(window.location.search).toBe("");
  });

  it("renders empty state and error retry state cleanly", async () => {
    mockSearchCandidatesAction.mockResolvedValue(
      makeResult({ items: [], totalCount: 0, totalPages: 0 }),
    );

    const { rerender } = renderBrowser({
      initialResult: makeResult({ status: "error", items: [], totalCount: 0, totalPages: 0 }),
    });

    expect(screen.getByText(candidatesAr.candidates.list.loadError)).toBeTruthy();
    const retryBtn = screen.getByRole("button", { name: candidatesAr.candidates.list.retry });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(mockSearchCandidatesAction).toHaveBeenCalled();
    });

    rerender(
      <NextIntlClientProvider locale="ar" messages={{ ...uiAr, ...candidatesAr }}>
        <CandidatesBrowser
          initialResult={makeResult({ items: [], totalCount: 0, totalPages: 0 })}
          filterRequests={FILTER_REQUESTS}
          filterSources={FILTER_SOURCES}
          quickAddRequests={QUICK_ADD_REQUESTS}
          quickAddSources={QUICK_ADD_SOURCES}
          canMutate
          canViewPhones
          showOwner={false}
        />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText(candidatesAr.candidates.list.emptyTitle)).toBeTruthy();
  });
});
