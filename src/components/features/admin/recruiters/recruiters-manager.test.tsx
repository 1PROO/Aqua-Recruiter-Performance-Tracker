import * as React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import adminAr from "../../../../../messages/admin.ar.json";
import commonAr from "../../../../../messages/common.ar.json";
import uiAr from "../../../../../messages/ui.ar.json";
import { RecruitersManager } from "./recruiters-manager";
import type { AdminUserProfile } from "./user-schemas";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/app/(app)/admin/recruiters/actions", () => ({
  createUserAccountAction: vi.fn(),
  updateUserAccountAction: vi.fn(),
  toggleUserActiveAction: vi.fn(),
  resetUserPinAction: vi.fn(),
}));

afterEach(() => {
  cleanup();
});

const messages = {
  ...commonAr,
  ...uiAr,
  ...adminAr,
};

const sampleProfiles: AdminUserProfile[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    username: "ahmed.admin",
    display_name: "أحمد محمد",
    role: "admin",
    avatar_url: null,
    is_active: true,
    created_at: "2026-12-01T10:00:00Z",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    username: "sara.r",
    display_name: "سارة محمود",
    role: "recruiter",
    avatar_url: null,
    is_active: true,
    created_at: "2026-12-02T10:00:00Z",
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    username: "owner.view",
    display_name: "طارق حسن",
    role: "viewer",
    avatar_url: null,
    is_active: false,
    created_at: "2026-11-28T10:00:00Z",
  },
];

function renderManager(
  profiles: AdminUserProfile[] = sampleProfiles,
  loadError = false,
  isDeveloper = false,
) {
  return render(
    <NextIntlClientProvider locale="ar" messages={messages}>
      <RecruitersManager
        currentUserId="11111111-1111-4111-8111-111111111111"
        isDeveloper={isDeveloper}
        initialProfiles={profiles}
        loadError={loadError}
      />
    </NextIntlClientProvider>,
  );
}

describe("RecruitersManager", () => {
  it("renders profiles in Arabic, marks current admin, and disables self-deactivation", () => {
    renderManager();

    expect(screen.getByRole("heading", { name: "إدارة الفريق والحسابات" })).toBeTruthy();
    expect(screen.getAllByText("أحمد محمد").length).toBeGreaterThan(0);
    expect(screen.getAllByText("سارة محمود").length).toBeGreaterThan(0);
    expect(screen.getAllByText("طارق حسن").length).toBeGreaterThan(0);
    expect(screen.getAllByText("أنت").length).toBeGreaterThan(0);

    const selfSwitches = screen.getAllByRole("switch", { name: "تعطيل حساب أحمد محمد" });
    for (const toggle of selfSwitches) {
      expect((toggle as HTMLButtonElement).disabled).toBe(true);
    }

    const saraSwitches = screen.getAllByRole("switch", { name: "تعطيل حساب سارة محمود" });
    for (const toggle of saraSwitches) {
      expect((toggle as HTMLButtonElement).disabled).toBe(false);
    }
  });

  it("filters users by search query and shows filtered empty state", () => {
    renderManager();

    const searchInput = screen.getByLabelText("بحث عن مستخدم");
    fireEvent.change(searchInput, { target: { value: "sara.r" } });

    expect(screen.getAllByText("سارة محمود").length).toBeGreaterThan(0);
    expect(screen.queryByText("طارق حسن")).toBeNull();

    fireEvent.change(searchInput, { target: { value: "nonexistent" } });
    expect(screen.getByText("لا توجد نتائج مطابقة")).toBeTruthy();

    fireEvent.click(screen.getAllByRole("button", { name: "مسح التصفية" })[0]!);
    expect(screen.getAllByText("طارق حسن").length).toBeGreaterThan(0);
  });

  it("opens Create Account drawer and Reset Password drawer, enforcing admin vs developer hierarchy", () => {
    renderManager();

    // Admin sees Reset/Edit only for recruiter & viewer (2 profiles x 2 responsive views = 4 buttons)
    const resetButtonsAsAdmin = screen.getAllByRole("button", { name: "تغيير كلمة المرور" });
    expect(resetButtonsAsAdmin).toHaveLength(4);

    fireEvent.click(screen.getByRole("button", { name: "إضافة مستخدم" }));
    expect(screen.getByRole("heading", { name: "إنشاء حساب جديد" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "إنشاء الحساب" }));
    expect(screen.getByText("يرجى مراجعة الحقول التالية:")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "إلغاء" }));

    fireEvent.click(resetButtonsAsAdmin[0]!);
    expect(screen.getByRole("heading", { name: "إعادة تعيين كلمة المرور" })).toBeTruthy();

    cleanup();

    // Developer can manage all profiles including admin
    renderManager(sampleProfiles, false, true);
    const resetButtonsAsDev = screen.getAllByRole("button", { name: "تغيير كلمة المرور" });
    expect(resetButtonsAsDev).toHaveLength(6);
  });

  it("renders empty state when there are no users and error alert when loadError is true", () => {
    renderManager([], false);
    expect(screen.getByText("لا يوجد مستخدمون مسجلون بعد")).toBeTruthy();

    cleanup();
    renderManager([], true);
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText("تعذر تحميل قائمة المستخدمين")).toBeTruthy();
  });
});
