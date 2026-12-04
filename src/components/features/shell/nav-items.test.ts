import { describe, expect, it } from "vitest";
import { getMobilePrimaryTabs, getNavItemsForRole, isNavItemActive } from "./nav-items";

describe("shell role-based navigation", () => {
  const userId = "user-123";

  it("returns the 5 recruiter routes and fits all in mobile primary tabs", () => {
    const items = getNavItemsForRole("recruiter", userId);
    expect(items.map((item) => item.href)).toEqual([
      "/home",
      "/candidates",
      "/requests",
      "/leaderboard",
      "/profile/user-123",
    ]);
    expect(getMobilePrimaryTabs(items)).toHaveLength(5);
    expect(items.some((item) => item.href.startsWith("/admin"))).toBe(false);
  });

  it("returns all 8 admin routes with max 5 primary mobile tabs", () => {
    const items = getNavItemsForRole("admin", userId);
    expect(items.map((item) => item.href)).toEqual([
      "/admin/pending",
      "/admin/requests",
      "/admin/recruiters",
      "/candidates",
      "/leaderboard",
      "/admin/analytics",
      "/admin/settings",
      "/admin/audit",
    ]);
    const mobileTabs = getMobilePrimaryTabs(items);
    expect(mobileTabs).toHaveLength(5);
    expect(mobileTabs.map((item) => item.href)).not.toContain("/admin/settings");
  });

  it("returns strictly read-only routes for viewer and excludes /home and admin mutation routes", () => {
    const items = getNavItemsForRole("viewer", userId);
    const hrefs = items.map((item) => item.href);

    expect(hrefs).toEqual([
      "/leaderboard",
      "/requests",
      "/candidates",
      "/admin/analytics",
      "/profile/user-123",
    ]);
    expect(hrefs).not.toContain("/home");
    expect(hrefs).not.toContain("/admin/pending");
    expect(hrefs).not.toContain("/admin/requests");
    expect(hrefs).not.toContain("/admin/recruiters");
    expect(hrefs).not.toContain("/admin/settings");
    expect(hrefs).not.toContain("/admin/audit");
    expect(getMobilePrimaryTabs(items).length).toBeLessThanOrEqual(5);
    expect(getMobilePrimaryTabs(items)).toHaveLength(5);
  });

  it("matches active routes cleanly without cross-prefix collisions", () => {
    expect(isNavItemActive("/home", "/home")).toBe(true);
    expect(isNavItemActive("/candidates/abc", "/candidates")).toBe(true);
    expect(isNavItemActive("/admin/requests", "/requests")).toBe(false);
    expect(isNavItemActive("/admin/requests/123", "/admin/requests")).toBe(true);
  });
});
