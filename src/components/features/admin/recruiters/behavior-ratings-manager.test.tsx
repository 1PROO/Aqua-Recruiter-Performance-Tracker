import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import adminAr from "../../../../../messages/admin.ar.json";
import commonAr from "../../../../../messages/common.ar.json";
import uiAr from "../../../../../messages/ui.ar.json";
import { upsertBehaviorRatingAction } from "@/app/(app)/admin/recruiters/behavior/actions";
import { BehaviorRatingsManager } from "./behavior-ratings-manager";
import type { BehaviorRatingRecord, RecruiterBehaviorProfile } from "./behavior-schemas";

const mockPush = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}));

vi.mock("@/app/(app)/admin/recruiters/behavior/actions", () => ({
  upsertBehaviorRatingAction: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const messages = {
  ...commonAr,
  ...uiAr,
  ...adminAr,
};

const sampleRecruiters: RecruiterBehaviorProfile[] = [
  {
    id: "22222222-2222-4222-8222-222222222222",
    username: "sara.r",
    display_name: "سارة محمود",
    avatar_url: null,
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    username: "omar.h",
    display_name: "عمر حسن",
    avatar_url: null,
  },
];

const sampleRatings: BehaviorRatingRecord[] = [
  {
    id: "44444444-4444-4444-8444-444444444444",
    recruiter_id: "22222222-2222-4222-8222-222222222222",
    month: "2026-12-01",
    score: 92,
    note: "التزام ممتاز ومتابعة سريعة مع المرشحين",
    rated_by: "11111111-1111-4111-8111-111111111111",
    created_at: "2026-12-04T10:00:00Z",
  },
];

function renderManager(
  overrides: Partial<React.ComponentProps<typeof BehaviorRatingsManager>> = {},
) {
  return render(
    <NextIntlClientProvider locale="ar" messages={messages}>
      <BehaviorRatingsManager
        monthKey="2026-12"
        monthDate="2026-12-01"
        currentMonthKey="2026-12"
        monthOptions={["2026-12", "2026-11", "2026-10"]}
        recruiters={sampleRecruiters}
        initialRatings={sampleRatings}
        loadError={false}
        {...overrides}
      />
    </NextIntlClientProvider>,
  );
}

describe("BehaviorRatingsManager", () => {
  it("renders active recruiters with rated score/note/date and unrated badge", () => {
    renderManager();

    expect(screen.getByRole("heading", { name: "تقييم السلوك الشهري" })).toBeTruthy();
    const backLink = screen.getByRole("link", { name: "العودة إلى فريق التوظيف" });
    expect(backLink.getAttribute("href")).toBe("/admin/recruiters");

    expect(screen.getByText("سارة محمود")).toBeTruthy();
    expect(screen.getByText("92 / 100")).toBeTruthy();
    expect(screen.getByText("التزام ممتاز ومتابعة سريعة مع المرشحين")).toBeTruthy();
    expect(screen.getByText(/تاريخ التقييم:/)).toBeTruthy();

    expect(screen.getByText("عمر حسن")).toBeTruthy();
    expect(screen.getByText("لم يُقيَّم بعد")).toBeTruthy();
  });

  it("navigates between months and disables next month button on current month", () => {
    renderManager();

    const prevButton = screen.getByRole("button", { name: "الشهر السابق" });
    const nextButton = screen.getByRole("button", { name: "الشهر التالي" });
    expect((nextButton as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(prevButton);
    expect(mockPush).toHaveBeenCalledWith("/admin/recruiters/behavior?month=2026-11");
  });

  it("validates score and submits Arabic-Indic digits via upsertBehaviorRatingAction", async () => {
    vi.mocked(upsertBehaviorRatingAction).mockResolvedValueOnce({
      ok: true,
      rating: {
        id: "55555555-5555-4555-8555-555555555555",
        recruiter_id: "33333333-3333-4333-8333-333333333333",
        month: "2026-12-01",
        score: 88,
        note: "تعاون جيد مع الفريق",
        rated_by: "11111111-1111-4111-8111-111111111111",
        created_at: "2026-12-04T12:00:00Z",
      },
    });

    renderManager();

    fireEvent.click(screen.getByRole("button", { name: "تقييم سلوك عمر حسن" }));
    expect(screen.getByRole("heading", { name: "إضافة تقييم سلوك شهري" })).toBeTruthy();

    // Empty score triggers validation error summary
    fireEvent.click(screen.getByRole("button", { name: "حفظ التقييم" }));
    expect(screen.getByText("يرجى مراجعة الحقول التالية:")).toBeTruthy();
    expect(upsertBehaviorRatingAction).not.toHaveBeenCalled();

    // Enter Arabic-Indic digits + note and submit
    fireEvent.change(screen.getByLabelText(/درجة السلوك/), { target: { value: "٨٨" } });
    fireEvent.change(screen.getByLabelText(/ملاحظات التقييم/), {
      target: { value: "تعاون جيد مع الفريق" },
    });

    fireEvent.click(screen.getByRole("button", { name: "حفظ التقييم" }));

    await waitFor(() => {
      expect(upsertBehaviorRatingAction).toHaveBeenCalledWith({
        recruiterId: "33333333-3333-4333-8333-333333333333",
        month: "2026-12-01",
        score: 88,
        note: "تعاون جيد مع الفريق",
      });
    });

    await waitFor(() => {
      expect(screen.getByText("88 / 100")).toBeTruthy();
      expect(screen.getByText("تعاون جيد مع الفريق")).toBeTruthy();
    });
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("prefills edit drawer and displays server action error", async () => {
    vi.mocked(upsertBehaviorRatingAction).mockResolvedValueOnce({
      ok: false,
      error: "تعذر حفظ تقييم السلوك، يرجى المحاولة مرة أخرى",
    });

    renderManager();

    fireEvent.click(screen.getByRole("button", { name: "تعديل تقييم سلوك سارة محمود" }));
    expect(screen.getByRole("heading", { name: "تعديل تقييم السلوك الشهري" })).toBeTruthy();

    const scoreInput = screen.getByLabelText(/درجة السلوك/) as HTMLInputElement;
    expect(scoreInput.value).toBe("92");

    fireEvent.change(scoreInput, { target: { value: "95" } });
    fireEvent.click(screen.getByRole("button", { name: "تحديث التقييم" }));

    await waitFor(() => {
      expect(screen.getByText("تعذر حفظ تقييم السلوك، يرجى المحاولة مرة أخرى")).toBeTruthy();
    });
  });

  it("renders empty state when no active recruiters and error alert when loadError is true", () => {
    renderManager({ recruiters: [], initialRatings: [], loadError: false });
    expect(screen.getByText("لا يوجد أخصائيو توظيف نشطون")).toBeTruthy();
    expect(screen.getByRole("link", { name: "الذهاب إلى إدارة الفريق" })).toBeTruthy();

    cleanup();
    renderManager({ recruiters: [], initialRatings: [], loadError: true });
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText("تعذر تحميل بيانات تقييم السلوك")).toBeTruthy();
  });
});
