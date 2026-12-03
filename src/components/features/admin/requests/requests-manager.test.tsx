import * as React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import adminAr from "../../../../../messages/admin.ar.json";
import commonAr from "../../../../../messages/common.ar.json";
import uiAr from "../../../../../messages/ui.ar.json";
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

afterEach(() => {
  cleanup();
});

const messages = {
  ...commonAr,
  ...uiAr,
  ...adminAr,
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

function renderManager(requests: AdminHiringRequestItem[] = sampleRequests, loadError = false) {
  return render(
    <NextIntlClientProvider locale="ar" messages={messages}>
      <RequestsManager initialRequests={requests} jobs={sampleJobs} loadError={loadError} />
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
});
