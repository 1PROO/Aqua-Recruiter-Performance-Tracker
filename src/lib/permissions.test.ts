import { describe, expect, it } from "vitest";
import {
  canAccessAdmin,
  canAccessPath,
  canMutate,
  canViewPhoneNumbers,
  getHomeRouteForRole,
  isAdmin,
  isReadOnlyRole,
  isRecruiter,
  isValidRole,
  isViewer,
  syntheticEmailForUsername,
  type UserRole,
} from "./permissions";

describe("permissions", () => {
  it("identifies each role accurately", () => {
    expect(isAdmin("admin")).toBe(true);
    expect(isAdmin("viewer")).toBe(false);
    expect(isAdmin("recruiter")).toBe(false);

    expect(isViewer("viewer")).toBe(true);
    expect(isViewer("admin")).toBe(false);
    expect(isViewer("recruiter")).toBe(false);

    expect(isRecruiter("recruiter")).toBe(true);
    expect(isRecruiter("admin")).toBe(false);
    expect(isRecruiter("viewer")).toBe(false);
  });

  it("handles null, undefined, and unknown roles safely", () => {
    expect(isValidRole("admin")).toBe(true);
    expect(isValidRole("viewer")).toBe(true);
    expect(isValidRole("recruiter")).toBe(true);
    expect(isValidRole("manager")).toBe(false);
    expect(isValidRole(null)).toBe(false);
    expect(isValidRole(undefined)).toBe(false);

    expect(isAdmin(null)).toBe(false);
    expect(isViewer(undefined)).toBe(false);
    expect(isRecruiter(null)).toBe(false);
    expect(canMutate(null)).toBe(false);
    expect(canMutate(undefined)).toBe(false);
    expect(canViewPhoneNumbers(null)).toBe(false);
    expect(canViewPhoneNumbers(undefined)).toBe(false);
    expect(canViewPhoneNumbers("unknown" as UserRole)).toBe(false);
    expect(canAccessAdmin(null)).toBe(false);
  });

  it("enforces mutation, phone visibility, and admin access rules per role", () => {
    expect(canMutate("admin")).toBe(true);
    expect(canMutate("recruiter")).toBe(true);
    expect(canMutate("viewer")).toBe(false);

    expect(canViewPhoneNumbers("admin")).toBe(true);
    expect(canViewPhoneNumbers("recruiter")).toBe(true);
    expect(canViewPhoneNumbers("viewer")).toBe(false);

    expect(canAccessAdmin("admin")).toBe(true);
    expect(canAccessAdmin("recruiter")).toBe(false);
    expect(canAccessAdmin("viewer")).toBe(false);
  });

  it("returns the correct home route per role", () => {
    expect(getHomeRouteForRole("admin")).toBe("/admin/pending");
    expect(getHomeRouteForRole("viewer")).toBe("/leaderboard");
    expect(getHomeRouteForRole("recruiter")).toBe("/home");
    expect(getHomeRouteForRole(null)).toBe("/login");
    expect(getHomeRouteForRole(undefined)).toBe("/login");
  });

  it("normalizes usernames to synthetic internal emails", () => {
    expect(syntheticEmailForUsername("Ahmed")).toBe("ahmed@aqua-tracker.internal");
    expect(syntheticEmailForUsername("  Sara.Hassan  ")).toBe("sara.hassan@aqua-tracker.internal");
    expect(syntheticEmailForUsername("user_01")).toBe("user_01@aqua-tracker.internal");
    expect(() => syntheticEmailForUsername("")).toThrow();
    expect(() => syntheticEmailForUsername("   ")).toThrow();
  });

  it("identifies read-only role accurately", () => {
    expect(isReadOnlyRole("viewer")).toBe(true);
    expect(isReadOnlyRole("admin")).toBe(false);
    expect(isReadOnlyRole("recruiter")).toBe(false);
    expect(isReadOnlyRole(null)).toBe(false);
    expect(isReadOnlyRole(undefined)).toBe(false);
  });

  describe("canAccessPath", () => {
    it("allows admin across all authenticated routes", () => {
      const paths = [
        "/",
        "/home",
        "/candidates",
        "/candidates/123",
        "/requests",
        "/requests/456",
        "/leaderboard",
        "/profile/u1",
        "/admin/pending",
        "/admin/requests",
        "/admin/recruiters",
        "/admin/analytics",
        "/admin/settings",
        "/admin/audit",
        "/api/reports/export",
      ];
      for (const path of paths) {
        expect(canAccessPath("admin", path)).toBe(true);
      }
    });

    it("restricts viewer strictly to read-only routes and blocks /home and admin mutation routes", () => {
      const allowed = [
        "/",
        "/leaderboard",
        "/requests",
        "/requests/req-1",
        "/candidates",
        "/candidates/cand-1",
        "/profile",
        "/profile/u1",
        "/admin/analytics",
        "/admin/analytics/overview",
        "/candidates/",
        "/api/reports/export",
      ];
      for (const path of allowed) {
        expect(canAccessPath("viewer", path)).toBe(true);
      }

      const blocked = [
        "/home",
        "/home/summary",
        "/admin",
        "/admin/pending",
        "/admin/requests",
        "/admin/recruiters",
        "/admin/settings",
        "/admin/audit",
        "/admin/unknown",
        "/admin/analytics-fake",
        "/unknown",
      ];
      for (const path of blocked) {
        expect(canAccessPath("viewer", path)).toBe(false);
      }
    });

    it("restricts recruiter to recruiter & team views and blocks all /admin routes", () => {
      const allowed = [
        "/",
        "/home",
        "/candidates",
        "/candidates/cand-1",
        "/requests",
        "/requests/req-1",
        "/leaderboard",
        "/profile",
        "/profile/u1",
      ];
      for (const path of allowed) {
        expect(canAccessPath("recruiter", path)).toBe(true);
      }

      const blocked = [
        "/admin",
        "/admin/pending",
        "/admin/requests",
        "/admin/recruiters",
        "/admin/analytics",
        "/admin/settings",
        "/admin/audit",
        "/api/reports/export",
        "/unknown",
      ];
      for (const path of blocked) {
        expect(canAccessPath("recruiter", path)).toBe(false);
      }
    });

    it("denies access for null, undefined, invalid roles, and malformed paths", () => {
      expect(canAccessPath(null, "/leaderboard")).toBe(false);
      expect(canAccessPath(undefined, "/home")).toBe(false);
      expect(canAccessPath("manager" as UserRole, "/leaderboard")).toBe(false);
      expect(canAccessPath("admin", "")).toBe(false);
      expect(canAccessPath("viewer", "candidates")).toBe(false);
    });
  });
});
