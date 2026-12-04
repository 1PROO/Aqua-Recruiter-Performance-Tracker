import type { UserRole } from "@/lib/permissions";

export type NavIconKey =
  | "home"
  | "users"
  | "briefcase"
  | "trophy"
  | "user"
  | "clock"
  | "userCog"
  | "barChart"
  | "settings"
  | "scrollText";

export type NavLabelKey =
  | "home"
  | "candidates"
  | "requests"
  | "leaderboard"
  | "profile"
  | "adminPending"
  | "adminRequests"
  | "adminRecruiters"
  | "adminAnalytics"
  | "adminSettings"
  | "adminAudit";

export interface NavItem {
  id: string;
  href: string;
  labelKey: NavLabelKey;
  icon: NavIconKey;
  primaryMobile: boolean;
}

/**
 * Returns the role-filtered navigation items for the desktop sidebar,
 * mobile bottom tab bar (max 5 `primaryMobile` items), and mobile drawer.
 */
export function getNavItemsForRole(role: UserRole, userId: string): NavItem[] {
  switch (role) {
    case "recruiter":
      return [
        { id: "home", href: "/home", labelKey: "home", icon: "home", primaryMobile: true },
        {
          id: "candidates",
          href: "/candidates",
          labelKey: "candidates",
          icon: "users",
          primaryMobile: true,
        },
        {
          id: "requests",
          href: "/requests",
          labelKey: "requests",
          icon: "briefcase",
          primaryMobile: true,
        },
        {
          id: "leaderboard",
          href: "/leaderboard",
          labelKey: "leaderboard",
          icon: "trophy",
          primaryMobile: true,
        },
        {
          id: "profile",
          href: `/profile/${userId}`,
          labelKey: "profile",
          icon: "user",
          primaryMobile: true,
        },
      ];

    case "admin":
      return [
        {
          id: "admin-pending",
          href: "/admin/pending",
          labelKey: "adminPending",
          icon: "clock",
          primaryMobile: true,
        },
        {
          id: "admin-requests",
          href: "/admin/requests",
          labelKey: "adminRequests",
          icon: "briefcase",
          primaryMobile: true,
        },
        {
          id: "admin-recruiters",
          href: "/admin/recruiters",
          labelKey: "adminRecruiters",
          icon: "userCog",
          primaryMobile: true,
        },
        {
          id: "candidates",
          href: "/candidates",
          labelKey: "candidates",
          icon: "users",
          primaryMobile: true,
        },
        {
          id: "leaderboard",
          href: "/leaderboard",
          labelKey: "leaderboard",
          icon: "trophy",
          primaryMobile: true,
        },
        {
          id: "admin-analytics",
          href: "/admin/analytics",
          labelKey: "adminAnalytics",
          icon: "barChart",
          primaryMobile: false,
        },
        {
          id: "admin-settings",
          href: "/admin/settings",
          labelKey: "adminSettings",
          icon: "settings",
          primaryMobile: false,
        },
        {
          id: "admin-audit",
          href: "/admin/audit",
          labelKey: "adminAudit",
          icon: "scrollText",
          primaryMobile: false,
        },
      ];

    case "viewer":
      return [
        {
          id: "leaderboard",
          href: "/leaderboard",
          labelKey: "leaderboard",
          icon: "trophy",
          primaryMobile: true,
        },
        {
          id: "requests",
          href: "/requests",
          labelKey: "requests",
          icon: "briefcase",
          primaryMobile: true,
        },
        {
          id: "candidates",
          href: "/candidates",
          labelKey: "candidates",
          icon: "users",
          primaryMobile: true,
        },
        {
          id: "admin-analytics",
          href: "/admin/analytics",
          labelKey: "adminAnalytics",
          icon: "barChart",
          primaryMobile: true,
        },
        {
          id: "profile",
          href: `/profile/${userId}`,
          labelKey: "profile",
          icon: "user",
          primaryMobile: true,
        },
      ];
  }
}

/** Returns up to 5 primary mobile tab items for the sticky bottom tab bar. */
export function getMobilePrimaryTabs(items: NavItem[]): NavItem[] {
  return items.filter((item) => item.primaryMobile).slice(0, 5);
}

/** Returns true when `pathname` matches a nav item's href or nested child route. */
export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
