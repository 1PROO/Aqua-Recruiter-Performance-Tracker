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

const ADMIN_BASE_NAV_ITEMS: readonly NavItem[] = [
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
    primaryMobile: false,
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
];

const AUDIT_NAV_ITEM: NavItem = {
  id: "admin-audit",
  href: "/admin/audit",
  labelKey: "adminAudit",
  icon: "scrollText",
  primaryMobile: false,
};

/**
 * Returns the role-filtered navigation items for the desktop sidebar,
 * mobile bottom tab bar (max 4 `primaryMobile` items + More drawer button),
 * and mobile drawer.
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
          primaryMobile: false,
        },
      ];

    case "admin":
      return [...ADMIN_BASE_NAV_ITEMS];

    case "developer":
      return [...ADMIN_BASE_NAV_ITEMS, AUDIT_NAV_ITEM];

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
          primaryMobile: false,
        },
      ];
  }
}

/** Returns up to 4 primary mobile tab items (the 5th slot is the "More" drawer trigger). */
export function getMobilePrimaryTabs(items: NavItem[]): NavItem[] {
  return items.filter((item) => item.primaryMobile).slice(0, 4);
}

/** Returns true when `pathname` matches a nav item's href or nested child route. */
export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
