import * as React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { UserRole } from "@/lib/permissions";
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

function renderShell(role: UserRole) {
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
  it("renders recruiter navigation in Arabic, highlights active route, and provides preferences link", () => {
    renderShell("recruiter");
    expect(screen.getByText("أحمد علي")).toBeTruthy();
    expect(screen.getByText("أخصائي توظيف")).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "الرئيسية" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "المرشحون" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: commonAr.common.nav.preferences }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: "قائمة الانتظار" })).toBeNull();
    expect(screen.queryByText(commonAr.common.viewerReadOnlyBadge)).toBeNull();

    // Mobile top header should not render LocaleSwitcher or top hamburger button
    expect(screen.queryByRole("button", { name: /تغيير اللغة/i })).toBeNull();
    expect(screen.queryByRole("button", { name: commonAr.common.openMenu })).toBeNull();
  });

  it("renders viewer read-only navigation, shows read-only badge, and uses 4 primary tabs + More button", () => {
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
    expect(mobileNav.querySelectorAll("a").length).toBe(4);
    expect(mobileNav.querySelectorAll("button").length).toBe(1);
    expect(screen.getByRole("button", { name: commonAr.common.more })).toBeTruthy();
  });

  it("renders admin navigation without audit log and opens drawer via More button", () => {
    renderShell("admin");
    expect(screen.getByText("مدير النظام")).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "قائمة الانتظار" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "الإعدادات" }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: "سجل المراجعة" })).toBeNull();
    expect(screen.queryByText(commonAr.common.viewerReadOnlyBadge)).toBeNull();

    const mobileNav = screen.getByRole("navigation", { name: "التنقل الرئيسي" });
    expect(mobileNav.querySelectorAll("a").length).toBe(4);

    const moreButton = screen.getByRole("button", { name: commonAr.common.more });
    fireEvent.click(moreButton);
    expect(screen.getByRole("navigation", { name: commonAr.common.menuTitle })).toBeTruthy();
  });

  it("renders developer navigation including audit log", () => {
    renderShell("developer");
    expect(screen.getByText("المطور")).toBeTruthy();
    expect(screen.getAllByRole("link", { name: "سجل المراجعة" }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: commonAr.common.nav.preferences }).length).toBeGreaterThan(0);
  });
});
