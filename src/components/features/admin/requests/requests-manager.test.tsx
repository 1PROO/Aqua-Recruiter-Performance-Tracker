import * as React from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import adminAr from "../../../../../messages/admin.ar.json";
import analyticsAr from "../../../../../messages/analytics.ar.json";
import commonAr from "../../../../../messages/common.ar.json";
import uiAr from "../../../../../messages/ui.ar.json";
import type { RecruiterRecommendation } from "@/lib/scoring";
import type { AdminHiringRequestItem, AdminRequestJobOption } from "./request-schemas";
import { RequestsManager } from "./requests-manager";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/app/(app)/admin/requests/actions", () => ({
  createHiringRequestAction: vi.fn(),
  updateHiringRequestAction: vi.fn(),
  changeHiringRequestStatusAction: vi.fn(),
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

const messages = {
  ...commonAr,
  ...uiAr,
  ...adminAr,
  ...analyticsAr,
};

const sampleJobs: AdminRequestJobOption[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    title_ar: "فني صيانة",
    title_en: "Maintenance Technician",
    decision_track: "recruiter",
    volume_type: "bulk",
    level: "employee",
    is_active: true,
    job_families: {
      id: "aaaa1111-1111-4111-8111-111111111111",
      name_ar: "الصيانة والتركيبات",
      name_en: "Maintenance & Installation",
    },
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    title_ar: "محاسب",
    title_en: "Accountant",
    decision_track: "manager",
    volume_type: "single",
    level: "employee",
    is_active: true,
    job_families: {
      id: "bbbb2222-2222-4222-8222-222222222222",
      name_ar: "التحصيل والمالية",
      name_en: "Collection & Finance",
    },
  },
];

const sampleRequests: AdminHiringRequestItem[] = [
  {
    id: "req-1",
    job_id: sampleJobs[0]!.id,
    department: "الصيانة الميدانية",
    headcount: 10,
    priority: "urgent",
    target_date: "2026-12-30",
    status: "open",
    notes: "خبرة في فلاتر المياه",
    created_by: "admin-1",
    closed_at: null,
    created_at: "2026-12-01T08:00:00Z",
    job: sampleJobs[0]!,
    hiredCount: 4,
    activePipelineCount: 7,
  },
  {
    id: "req-2",
    job_id: sampleJobs[1]!.id,
    department: "الحسابات",
    headcount: 2,
    priority: "normal",
    target_date: null,
    status: "closed",
    notes: null,
    created_by: "admin-1",
    closed_at: "2026-12-03T10:00:00Z",
    created_at: "2026-11-15T08:00:00Z",
    job: sampleJobs[1]!,
    hiredCount: 2,
    activePipelineCount: 0,
  },
];

const sampleRecommendationsByFamily: Record<string, RecruiterRecommendation[]> = {
  "aaaa1111-1111-4111-8111-111111111111": [
    {
      rank: 1,
      recruiterId: "rec-1",
      displayName: "سارة محمود",
      avatarUrl: null,
      familyId: "aaaa1111-1111-4111-8111-111111111111",
      recommendationScore: 88,
      familyScore: 86,
      familySampleCount: 14,
      hasSufficientSample: true,
      isProvisional: false,
      minSample: 5,
      overallScore: 84,
      overallSampleCount: 22,
      activeWorkloadCount: 4,
      reasonCode: "strong_specialist",
    },
    {
      rank: 2,
      recruiterId: "rec-2",
      displayName: "كريم عادل",
      avatarUrl: null,
      familyId: "aaaa1111-1111-4111-8111-111111111111",
      recommendationScore: 71,
      familyScore: 69,
      familySampleCount: 3,
      hasSufficientSample: false,
      isProvisional: true,
      minSample: 5,
      overallScore: 73,
      overallSampleCount: 11,
      activeWorkloadCount: 2,
      reasonCode: "balanced_fit",
    },
  ],
  "bbbb2222-2222-4222-8222-222222222222": [
    {
      rank: 1,
      recruiterId: "rec-3",
      displayName: "ندى حسن",
      avatarUrl: null,
      familyId: "bbbb2222-2222-4222-8222-222222222222",
      recommendationScore: 91,
      familyScore: 90,
      familySampleCount: 9,
      hasSufficientSample: true,
      isProvisional: false,
      minSample: 5,
      overallScore: 85,
      overallSampleCount: 16,
      activeWorkloadCount: 1,
      reasonCode: "strong_specialist",
    },
  ],
};

function renderManager(
  requests: AdminHiringRequestItem[] = sampleRequests,
  loadError = false,
  recommendationsByFamily?: Record<string, RecruiterRecommendation[]>,
) {
  return render(
    <NextIntlClientProvider locale="ar" messages={messages}>
      <RequestsManager
        initialRequests={requests}
        jobs={sampleJobs}
        recommendationsByFamily={recommendationsByFamily}
        loadError={loadError}
      />
    </NextIntlClientProvider>,
  );
}

describe("RequestsManager", () => {
  it("renders hiring requests with track/volume badges and X / Y headcount progress", () => {
    renderManager();

    expect(screen.getByRole("heading", { name: "إدارة طلبات التوظيف" })).toBeTruthy();
    expect(screen.getByText("فني صيانة")).toBeTruthy();
    expect(screen.getByText("محاسب")).toBeTruthy();
    expect(screen.getByText("4 / 10")).toBeTruthy();
    expect(screen.getByText("40%")).toBeTruthy();
    expect(screen.getByText("2 / 2")).toBeTruthy();
    expect(screen.getByText("100%")).toBeTruthy();
    expect(screen.getByText("مسار أخصائي التوظيف")).toBeTruthy();
    expect(screen.getByText("مسار مدير القسم")).toBeTruthy();
  });

  it("filters requests by status tabs and search query", () => {
    renderManager();

    const closedTab = screen.getByRole("button", { name: /مغلق/ });
    fireEvent.click(closedTab);

    expect(screen.queryByText("فني صيانة")).toBeNull();
    expect(screen.getByText("محاسب")).toBeTruthy();

    const allTab = screen.getByRole("button", { name: /الكل/ });
    fireEvent.click(allTab);

    const searchInput = screen.getByLabelText("بحث في الطلبات");
    fireEvent.change(searchInput, { target: { value: "غير موجود" } });
    expect(screen.getByText("لا توجد طلبات مطابقة")).toBeTruthy();

    fireEvent.click(screen.getAllByRole("button", { name: "مسح التصفية" })[0]!);
    expect(screen.getByText("فني صيانة")).toBeTruthy();
  });

  it("opens create/edit drawers and cancel confirmation dialog", () => {
    renderManager();

    fireEvent.click(screen.getByRole("button", { name: "فتح طلب توظيف" }));
    expect(screen.getByRole("heading", { name: "فتح طلب توظيف جديد" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "فتح الطلب" }));
    expect(screen.getByText("يرجى مراجعة الحقول التالية:")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "إلغاء" }));

    const editButtons = screen.getAllByRole("button", { name: "تعديل" });
    fireEvent.click(editButtons[0]!);
    expect(screen.getByRole("heading", { name: "تعديل طلب التوظيف" })).toBeTruthy();
    expect((screen.getByLabelText(/القسم/) as HTMLInputElement).value).toBe("الصيانة الميدانية");
    fireEvent.click(screen.getByRole("button", { name: "إلغاء" }));

    fireEvent.click(screen.getByRole("button", { name: "إلغاء الطلب" }));
    expect(screen.getByRole("heading", { name: "تأكيد إلغاء طلب التوظيف" })).toBeTruthy();
  });

  it("renders empty state and load error alert", () => {
    renderManager([], false);
    expect(screen.getByText("لا توجد طلبات توظيف بعد")).toBeTruthy();

    cleanup();
    renderManager([], true);
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText("تعذر تحميل طلبات التوظيف")).toBeTruthy();
  });

  it("displays recommended recruiters inside the Drawer when selecting or editing a job", () => {
    renderManager(sampleRequests, false, sampleRecommendationsByFamily);

    fireEvent.click(screen.getByRole("button", { name: "فتح طلب توظيف" }));

    const drawerRecommendations = screen.getByTestId("drawer-job-recommendations");
    expect(
      within(drawerRecommendations).getByText(
        "أخصائيو التوظيف المقترحون · الصيانة والتركيبات",
      ),
    ).toBeTruthy();
    expect(within(drawerRecommendations).getByText("سارة محمود")).toBeTruthy();
    expect(within(drawerRecommendations).getByText("14 مرشح")).toBeTruthy();
    expect(within(drawerRecommendations).getByText("مرشحون نشطون: 4")).toBeTruthy();
    expect(within(drawerRecommendations).getByText("كريم عادل")).toBeTruthy();
    expect(within(drawerRecommendations).getByText("تقييم أولي (3 مرشح)")).toBeTruthy();

    // Switch selected job in the Radix Select to Accountant (Collection & Finance family)
    const jobTrigger = document.getElementById("request-job");
    expect(jobTrigger).toBeTruthy();
    fireEvent.keyDown(jobTrigger!, { key: "ArrowDown" });
    const accountantOption = screen.getByRole("option", { name: /محاسب/ });
    fireEvent.click(accountantOption);

    const updatedDrawerRecommendations = screen.getByTestId("drawer-job-recommendations");
    expect(
      within(updatedDrawerRecommendations).getByText(
        "أخصائيو التوظيف المقترحون · التحصيل والمالية",
      ),
    ).toBeTruthy();
    expect(within(updatedDrawerRecommendations).getByText("ندى حسن")).toBeTruthy();
    expect(within(updatedDrawerRecommendations).getByText("9 مرشح")).toBeTruthy();
    expect(within(updatedDrawerRecommendations).getByText("مرشحون نشطون: 1")).toBeTruthy();
    expect(within(updatedDrawerRecommendations).queryByText("سارة محمود")).toBeNull();
  });

  it("allows expanding and collapsing recommendations on open request cards", () => {
    renderManager(sampleRequests, false, sampleRecommendationsByFamily);

    // Only open request (req-1) gets the recommendation trigger, not closed request (req-2)
    const toggleButtons = screen.getAllByRole("button", {
      name: /عرض أخصائيي التوظيف المقترحين/,
    });
    expect(toggleButtons).toHaveLength(1);
    expect(toggleButtons[0]!.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByTestId("recruiter-recommendation-card")).toBeNull();

    fireEvent.click(toggleButtons[0]!);
    expect(toggleButtons[0]!.getAttribute("aria-expanded")).toBe("true");

    const card = screen.getByTestId("recruiter-recommendation-card");
    expect(within(card).getByText("أخصائيو التوظيف المقترحون · الصيانة والتركيبات")).toBeTruthy();
    expect(within(card).getByText("14 مرشح")).toBeTruthy();
    expect(within(card).getByText("مرشحون نشطون: 4")).toBeTruthy();

    fireEvent.click(toggleButtons[0]!);
    expect(toggleButtons[0]!.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByTestId("recruiter-recommendation-card")).toBeNull();
  });
});
