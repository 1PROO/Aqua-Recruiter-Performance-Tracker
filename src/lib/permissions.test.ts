import { describe, expect, it } from "vitest";
import {
  canAccessAdmin,
  canAccessAudit,
  canAccessPath,
  canManageRole,
  canMutate,
  canViewPhoneNumbers,
  getHomeRouteForRole,
  isAdmin,
  isDeveloper,
  isReadOnlyRole,
  isRecruiter,
  isValidRole,
  isViewer,
  syntheticEmailForUsername,
  USER_ROLES,
  type UserRole,
} from "./permissions";

describe("permissions", () => {
  it("exposes all 4 supported user roles", () => {
    expect(USER_ROLES).toEqual(["developer", "admin", "viewer", "recruiter"]);
  });

  it("identifies each role accurately", () => {
    expect(isDeveloper("developer")).toBe(true);
    expect(isDeveloper("admin")).toBe(false);
    expect(isDeveloper("viewer")).toBe(false);
    expect(isDeveloper("recruiter")).toBe(false);

    expect(isAdmin("admin")).toBe(true);
    expect(isAdmin("developer")).toBe(false);
    expect(isAdmin("viewer")).toBe(false);
    expect(isAdmin("recruiter")).toBe(false);

    expect(isViewer("viewer")).toBe(true);
    expect(isViewer("developer")).toBe(false);
    expect(isViewer("admin")).toBe(false);
    expect(isViewer("recruiter")).toBe(false);

    expect(isRecruiter("recruiter")).toBe(true);
    expect(isRecruiter("developer")).toBe(false);
    expect(isRecruiter("admin")).toBe(false);
    expect(isRecruiter("viewer")).toBe(false);
  });

  it("handles null, undefined, and unknown roles safely", () => {
    expect(isValidRole("developer")).toBe(true);
    expect(isValidRole("admin")).toBe(true);
    expect(isValidRole("viewer")).toBe(true);
    expect(isValidRole("recruiter")).toBe(true);
    expect(isValidRole("manager")).toBe(false);
    expect(isValidRole(null)).toBe(false);
    expect(isValidRole(undefined)).toBe(false);

    expect(isDeveloper(null)).toBe(false);
    expect(isAdmin(null)).toBe(false);
    expect(isViewer(undefined)).toBe(false);
    expect(isRecruiter(null)).toBe(false);
    expect(canMutate(null)).toBe(false);
    expect(canMutate(undefined)).toBe(false);
    expect(canViewPhoneNumbers(null)).toBe(false);
    expect(canViewPhoneNumbers(undefined)).toBe(false);
    expect(canViewPhoneNumbers("unknown" as UserRole)).toBe(false);
    expect(canAccessAdmin(null)).toBe(false);
    expect(canAccessAudit(null)).toBe(false);
    expect(canManageRole(null, "recruiter")).toBe(false);
    expect(canManageRole("developer", null)).toBe(false);
  });

  it("enforces mutation, phone visibility, admin, audit, and role-management rules", () => {
    expect(canMutate("developer")).toBe(true);
    expect(canMutate("admin")).toBe(true);
    expect(canMutate("recruiter")).toBe(true);
    expect(canMutate("viewer")).toBe(false);

    expect(canViewPhoneNumbers("developer")).toBe(true);
    expect(canViewPhoneNumbers("admin")).toBe(true);
    expect(canViewPhoneNumbers("recruiter")).toBe(true);
    expect(canViewPhoneNumbers("viewer")).toBe(false);

    expect(canAccessAdmin("developer")).toBe(true);
    expect(canAccessAdmin("admin")).toBe(true);
    expect(canAccessAdmin("recruiter")).toBe(false);
    expect(canAccessAdmin("viewer")).toBe(false);

    expect(canAccessAudit("developer")).toBe(true);
    expect(canAccessAudit("admin")).toBe(false);
    expect(canAccessAudit("recruiter")).toBe(false);
    expect(canAccessAudit("viewer")).toBe(false);

    expect(canManageRole("developer", "developer")).toBe(true);
    expect(canManageRole("developer", "admin")).toBe(true);
    expect(canManageRole("developer", "viewer")).toBe(true);
    expect(canManageRole("developer", "recruiter")).toBe(true);

    expect(canManageRole("admin", "recruiter")).toBe(true);
    expect(canManageRole("admin", "viewer")).toBe(true);
    expect(canManageRole("admin", "admin")).toBe(false);
    expect(canManageRole("admin", "developer")).toBe(false);

    expect(canManageRole("recruiter", "recruiter")).toBe(false);
    expect(canManageRole("viewer", "viewer")).toBe(false);
  });

  it("returns the correct home route per role", () => {
    expect(getHomeRouteForRole("developer")).toBe("/admin/pending");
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
    expect(isReadOnlyRole("developer")).toBe(false);
    expect(isReadOnlyRole("admin")).toBe(false);
    expect(isReadOnlyRole("recruiter")).toBe(false);
    expect(isReadOnlyRole(null)).toBe(false);
    expect(isReadOnlyRole(undefined)).toBe(false);
  });

  describe("canAccessPath", () => {
    it("allows developer across all authenticated routes including /admin/audit and /preferences", () => {
      const paths = [
        "/",
        "/preferences",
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
        expect(canAccessPath("developer", path)).toBe(true);
      }
    });

    it("allows admin across authenticated routes and /preferences, but restricts /admin/audit", () => {
      const allowed = [
        "/",
        "/preferences",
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
        "/api/reports/export",
      ];
      for (const path of allowed) {
        expect(canAccessPath("admin", path)).toBe(true);
      }

      expect(canAccessPath("admin", "/admin/audit")).toBe(false);
      expect(canAccessPath("admin", "/admin/audit/details")).toBe(false);
    });

    it("restricts viewer strictly to read-only routes + /preferences and blocks /home and admin mutation routes", () => {
      const allowed = [
        "/",
        "/preferences",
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

    it("restricts recruiter to recruiter & team views + /preferences and blocks all /admin routes", () => {
      const allowed = [
        "/",
        "/preferences",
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
