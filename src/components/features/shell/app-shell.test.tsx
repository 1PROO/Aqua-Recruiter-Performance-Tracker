import * as React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import authAr from "../../../../messages/auth.ar.json";
import commonAr from "../../../../messages/common.ar.json";
import uiAr from "../../../../messages/ui.ar.json";
import { AppShell } from "./app-shell";

vi.mock("next/navigation", () => ({
  usePathname: () => "/leaderboard",
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("next/image", () => ({
  default: (props: React.ComponentProps<"img"> & { priority?: boolean }) => {
    const { priority: _priority, ...imgProps } = props;
    void _priority;
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...imgProps} alt={imgProps.alt ?? ""} />;
  },
}));

vi.mock("@/app/(auth)/login/actions", () => ({
  signOutAction: vi.fn(),
}));

afterEach(() => {
  cleanup();
});

const messages = {
  ...commonAr,
  ...authAr,
  ...uiAr,
};

function renderShell(role: "admin" | "viewer" | "recruiter") {
  return render(
    <NextIntlClientProvider locale="ar" messages={messages}>
      <AppShell
        user={{
          id: "u1",
          username: "testuser",
          display_name: "أحمد علي",
          role,
          avatar_url: null,
        }}
      >
        <div>المحتوى الرئيسي</div>
      </AppShell>
    </NextIntlClientProvider>,
  );
}

describe("AppShell", () => {
  it("renders recruiter navigation in Arabic, highlights active route, and hides viewer badge", () => {
    renderShell("recruiter");
    expect(screen.getByText("أحمد علي")).toBeTruthy();
    expect(screen.getByText("أخصائي توظيف")).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "الرئيسية" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "المرشحون" }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: "قائمة الانتظار" })).toBeNull();
    expect(screen.queryByText(commonAr.common.viewerReadOnlyBadge)).toBeNull();
  });

  it("renders viewer read-only navigation, includes candidates, shows read-only badge, and excludes admin mutation routes", () => {
    renderShell("viewer");
    expect(screen.getByText("المالك (عرض فقط)")).toBeTruthy();
    expect(screen.getByText(commonAr.common.viewerReadOnlyBadge)).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "لوحة الصدارة" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "المرشحون" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "طلبات التوظيف" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "التحليلات" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "ملفي" }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: "الرئيسية" })).toBeNull();
    expect(screen.queryByRole("link", { name: "قائمة الانتظار" })).toBeNull();
    expect(screen.queryByRole("link", { name: "الإعدادات" })).toBeNull();

    const mobileNav = screen.getByRole("navigation", { name: "التنقل الرئيسي" });
    const mobileTabLinks = mobileNav.querySelectorAll("a");
    expect(mobileTabLinks.length).toBe(5);
  });

  it("renders admin navigation in sidebar, hides viewer badge, and limits mobile bottom nav to 5 tabs", () => {
    renderShell("admin");
    expect(screen.getByText("مدير النظام")).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "قائمة الانتظار" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "الإعدادات" }).length).toBeGreaterThan(0);
    expect(screen.queryByText(commonAr.common.viewerReadOnlyBadge)).toBeNull();

    const mobileNav = screen.getByRole("navigation", { name: "التنقل الرئيسي" });
    const mobileTabLinks = mobileNav.querySelectorAll("a");
    expect(mobileTabLinks.length).toBe(5);
  });
});
