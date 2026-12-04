import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import adminAr from "../../../../../messages/admin.ar.json";
import commonAr from "../../../../../messages/common.ar.json";
import uiAr from "../../../../../messages/ui.ar.json";
import {
  createJobFamilyAction,
  saveOperationalTargetsAction,
  saveTargetsRulesAction,
  saveWeightsAction,
  toggleJobActiveAction,
  toggleSourceActiveAction,
  updateJobFamilyAction,
  upsertJobAction,
  upsertSourceAction,
} from "@/app/(app)/admin/settings/actions";
import { SettingsManager } from "./settings-manager";
import {
  DEFAULT_SYSTEM_SETTINGS,
  type JobCatalogItem,
  type JobFamilyItem,
  type SourceCatalogItem,
} from "./settings-schemas";

const mockRefresh = vi.fn();

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
}));

vi.mock("@/app/(app)/admin/settings/actions", () => ({
  saveOperationalTargetsAction: vi.fn(),
  saveWeightsAction: vi.fn(),
  saveTargetsRulesAction: vi.fn(),
  createJobFamilyAction: vi.fn(),
  updateJobFamilyAction: vi.fn(),
  upsertJobAction: vi.fn(),
  toggleJobActiveAction: vi.fn(),
  upsertSourceAction: vi.fn(),
  toggleSourceActiveAction: vi.fn(),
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

const FAMILY_1_ID = "11111111-1111-4111-8111-111111111111";
const FAMILY_2_ID = "22222222-2222-4222-8222-222222222222";
const JOB_1_ID = "33333333-3333-4333-8333-333333333333";
const SOURCE_1_ID = "44444444-4444-4444-8444-444444444444";

const sampleFamilies: JobFamilyItem[] = [
  {
    id: FAMILY_2_ID,
    name_ar: "التحصيل والمالية",
    name_en: "Collection & Finance",
    sort_order: 2,
    created_at: "2026-12-01T00:00:00Z",
  },
  {
    id: FAMILY_1_ID,
    name_ar: "الصيانة والتركيبات",
    name_en: "Maintenance & Installation",
    sort_order: 1,
    created_at: "2026-12-01T00:00:00Z",
  },
];

const sampleJobs: JobCatalogItem[] = [
  {
    id: JOB_1_ID,
    title_ar: "فني صيانة",
    title_en: "Maintenance Technician",
    family_id: FAMILY_1_ID,
    level: "employee",
    decision_track: "recruiter",
    volume_type: "bulk",
    is_active: true,
    created_at: "2026-12-01T00:00:00Z",
  },
];

const sampleSources: SourceCatalogItem[] = [
  {
    id: SOURCE_1_ID,
    name_ar: "لينكدإن",
    name_en: "LinkedIn",
    is_active: true,
    created_at: "2026-12-01T00:00:00Z",
  },
];

function activateTab(name: string | RegExp) {
  const trigger = screen.getByRole("tab", { name });
  fireEvent.mouseDown(trigger, { button: 0 });
  fireEvent.click(trigger);
}

function renderSettings(
  overrides: Partial<React.ComponentProps<typeof SettingsManager>> = {},
) {
  return render(
    <NextIntlClientProvider locale="ar" messages={messages}>
      <SettingsManager
        initialSettings={DEFAULT_SYSTEM_SETTINGS}
        initialFamilies={sampleFamilies}
        initialJobs={sampleJobs}
        initialSources={sampleSources}
        {...overrides}
      />
    </NextIntlClientProvider>,
  );
}

describe("SettingsManager", () => {
  it("shows 3 operational tabs and /preferences link for admin while hiding formula weights & advanced thresholds", async () => {
    vi.mocked(saveOperationalTargetsAction).mockResolvedValue({
      ok: true,
      monthly_leads: 75,
      monthly_calls: 180,
      claim_window_days: 14,
    });

    renderSettings({ isDeveloper: false });

    expect(screen.getByRole("heading", { name: "إعدادات النظام والأداء" })).toBeTruthy();
    expect(screen.getByText("المظهر واللغة")).toBeTruthy();
    expect(screen.getByRole("link", { name: /فتح التفضيلات/ }).getAttribute("href")).toBe(
      "/preferences",
    );

    // Only 3 tabs visible to admin
    expect(screen.getAllByRole("tab")).toHaveLength(3);
    expect(screen.queryByRole("tab", { name: "أوزان ومعادلة التقييم" })).toBeNull();
    expect(screen.queryByLabelText(/أقل عدد مرشحين للتقييم/)).toBeNull();
    expect(screen.queryByLabelText(/فترة متابعة الاستبقاء/)).toBeNull();

    const leadsInput = screen.getByLabelText(/هدف المرشحين الشهري/) as HTMLInputElement;
    fireEvent.change(leadsInput, { target: { value: "٧٥" } });
    expect(leadsInput.value).toBe("75");

    fireEvent.click(screen.getByRole("button", { name: "حفظ الإعدادات" }));

    await waitFor(() => {
      expect(saveOperationalTargetsAction).toHaveBeenCalledWith({
        monthly_leads: 75,
        monthly_calls: 180,
        claim_window_days: 14,
      });
    });
  });

  it("renders 4th developer tab with live weight sums and advanced rules", async () => {
    vi.mocked(saveWeightsAction).mockResolvedValue({
      ok: true,
      bulk: DEFAULT_SYSTEM_SETTINGS.score_weights_bulk,
      single: DEFAULT_SYSTEM_SETTINGS.score_weights_single,
    });
    vi.mocked(saveTargetsRulesAction).mockResolvedValue({
      ok: true,
      score_targets: {
        monthly_leads: 60,
        monthly_calls: 180,
        speed_days_single: 14,
      },
      min_sample: 5,
      claim_window_days: 14,
      retention_days: 30,
      leaderboard_mode: "full",
    });

    renderSettings({ isDeveloper: true });
    expect(screen.getAllByRole("tab")).toHaveLength(4);
    activateTab("أوزان ومعادلة التقييم");

    expect(screen.getByTestId("bulk-weights-total").textContent).toContain("100%");
    expect(screen.getByTestId("single-weights-total").textContent).toContain("100%");

    // Change volume weight with Arabic-Indic digits so sum becomes 105 (invalid)
    const volumeInput = document.getElementById("weight-bulk-volume") as HTMLInputElement;
    fireEvent.change(volumeInput, { target: { value: "٢٠" } });
    expect(volumeInput.value).toBe("20");
    expect(screen.getByTestId("bulk-weights-total").textContent).toContain("105%");

    fireEvent.click(screen.getByRole("button", { name: "حفظ الأوزان" }));
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(saveWeightsAction).not.toHaveBeenCalled();

    // Restore to 15 -> total returns to 100 and submits cleanly
    fireEvent.change(volumeInput, { target: { value: "15" } });
    expect(screen.getByTestId("bulk-weights-total").textContent).toContain("100%");

    fireEvent.click(screen.getByRole("button", { name: "حفظ الأوزان" }));

    await waitFor(() => {
      expect(saveWeightsAction).toHaveBeenCalledWith({
        bulk: DEFAULT_SYSTEM_SETTINGS.score_weights_bulk,
        single: DEFAULT_SYSTEM_SETTINGS.score_weights_single,
      });
    });

    const speedInput = screen.getByLabelText(/الهدف الزمني للتعيين الفردي/) as HTMLInputElement;
    fireEvent.change(speedInput, { target: { value: "١٤" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ قواعد الاحتساب" }));

    await waitFor(() => {
      expect(saveTargetsRulesAction).toHaveBeenCalledWith({
        score_targets: {
          monthly_leads: 60,
          monthly_calls: 180,
          speed_days_single: 14,
        },
        min_sample: 5,
        claim_window_days: 14,
        retention_days: 30,
        leaderboard_mode: "full",
      });
    });
  });

  it("manages job families, jobs catalog, and active toggles on Tab 3", async () => {
    vi.mocked(createJobFamilyAction).mockResolvedValue({
      ok: true,
      family: {
        id: "55555555-5555-4555-8555-555555555555",
        name_ar: "التشغيل",
        name_en: "Operations",
        sort_order: 3,
        created_at: "2026-12-04T00:00:00Z",
      },
    });
    vi.mocked(updateJobFamilyAction).mockResolvedValue({
      ok: true,
      family: {
        ...sampleFamilies[1]!,
        name_ar: "الصيانة الميدانية",
      },
    });
    vi.mocked(upsertJobAction).mockResolvedValue({
      ok: true,
      job: {
        ...sampleJobs[0]!,
        title_ar: "فني صيانة أول",
      },
    });
    vi.mocked(toggleJobActiveAction).mockResolvedValue({
      ok: true,
      job: {
        ...sampleJobs[0]!,
        is_active: false,
      },
    });

    renderSettings();
    activateTab("العائلات والوظائف");

    // Sorted families and job badges visible
    expect(screen.getAllByText("الصيانة والتركيبات").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("فني صيانة")).toBeTruthy();
    expect(screen.getByText("مسار أخصائي التوظيف")).toBeTruthy();
    expect(screen.getByText("توظيف جماعي")).toBeTruthy();

    // Add family drawer
    fireEvent.click(screen.getByRole("button", { name: "إضافة عائلة" }));
    fireEvent.change(screen.getByLabelText(/الاسم بالعربية/), {
      target: { value: "التشغيل" },
    });
    fireEvent.change(screen.getByLabelText(/الاسم بالإنجليزية/), {
      target: { value: "Operations" },
    });
    fireEvent.click(screen.getByRole("button", { name: "إضافة العائلة" }));

    await waitFor(() => {
      expect(createJobFamilyAction).toHaveBeenCalledWith({
        name_ar: "التشغيل",
        name_en: "Operations",
        sort_order: 3,
      });
    });

    // Edit job drawer
    fireEvent.click(screen.getByRole("button", { name: /تعديل فني صيانة/ }));
    fireEvent.change(screen.getByLabelText(/المسمى بالعربية/), {
      target: { value: "فني صيانة أول" },
    });
    fireEvent.click(screen.getByRole("button", { name: "حفظ التعديلات" }));

    await waitFor(() => {
      expect(upsertJobAction).toHaveBeenCalledWith({
        id: JOB_1_ID,
        title_ar: "فني صيانة أول",
        title_en: "Maintenance Technician",
        family_id: FAMILY_1_ID,
        level: "employee",
        decision_track: "recruiter",
        volume_type: "bulk",
        is_active: true,
      });
    });

    // Toggle job active
    const jobSwitch = screen.getByRole("switch", {
      name: /تغيير حالة تفعيل وظيفة فني صيانة/,
    });
    fireEvent.click(jobSwitch);

    await waitFor(() => {
      expect(toggleJobActiveAction).toHaveBeenCalledWith({
        id: JOB_1_ID,
        is_active: false,
      });
    });
  });

  it("manages candidate sources and active toggles on Tab 4", async () => {
    vi.mocked(upsertSourceAction).mockResolvedValue({
      ok: true,
      source: {
        id: "66666666-6666-4666-8666-666666666666",
        name_ar: "تيك توك",
        name_en: "TikTok",
        is_active: true,
        created_at: "2026-12-04T00:00:00Z",
      },
    });
    vi.mocked(toggleSourceActiveAction).mockResolvedValue({
      ok: true,
      source: {
        ...sampleSources[0]!,
        is_active: false,
      },
    });

    renderSettings();
    activateTab("مصادر المرشحين");

    expect(screen.getByText("لينكدإن")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "إضافة مصدر" }));
    fireEvent.change(screen.getByLabelText(/الاسم بالعربية/), {
      target: { value: "تيك توك" },
    });
    fireEvent.change(screen.getByLabelText(/الاسم بالإنجليزية/), {
      target: { value: "TikTok" },
    });
    fireEvent.click(screen.getByRole("button", { name: "إضافة المصدر" }));

    await waitFor(() => {
      expect(upsertSourceAction).toHaveBeenCalledWith({
        name_ar: "تيك توك",
        name_en: "TikTok",
        is_active: true,
      });
    });

    const sourceSwitch = screen.getByRole("switch", {
      name: /تغيير حالة تفعيل مصدر لينكدإن/,
    });
    fireEvent.click(sourceSwitch);

    await waitFor(() => {
      expect(toggleSourceActiveAction).toHaveBeenCalledWith({
        id: SOURCE_1_ID,
        is_active: false,
      });
    });
  });

  it("renders load error alert and empty states when catalog/sources are empty", () => {
    renderSettings({
      initialFamilies: [],
      initialJobs: [],
      initialSources: [],
      loadError: true,
    });

    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText("تعذر تحميل إعدادات النظام")).toBeTruthy();

    activateTab("العائلات والوظائف");
    expect(screen.getByText("لا توجد عائلات وظائف بعد")).toBeTruthy();
    expect(screen.getByText("لا توجد وظائف مسجلة بعد")).toBeTruthy();

    activateTab("مصادر المرشحين");
    expect(screen.getByText("لا توجد مصادر مسجلة بعد")).toBeTruthy();
  });
});
