export const USER_ROLES = ["admin", "viewer", "recruiter"] as const;

export type UserRole = (typeof USER_ROLES)[number];

const SYNTHETIC_EMAIL_DOMAIN = "aqua-tracker.internal";

/** Returns true when a value is a recognized application role. */
export function isValidRole(role: unknown): role is UserRole {
  return typeof role === "string" && (USER_ROLES as readonly string[]).includes(role);
}

export function isAdmin(role: UserRole | null | undefined): boolean {
  return role === "admin";
}

export function isViewer(role: UserRole | null | undefined): boolean {
  return role === "viewer";
}

export function isRecruiter(role: UserRole | null | undefined): boolean {
  return role === "recruiter";
}

/** Returns true when the role has strictly read-only permissions across the app. */
export function isReadOnlyRole(role: UserRole | null | undefined): boolean {
  return role === "viewer";
}

/** Viewers are strictly read-only; unauthenticated/unknown roles cannot mutate. */
export function canMutate(role: UserRole | null | undefined): boolean {
  return role === "admin" || role === "recruiter";
}

/**
 * Candidate phone numbers are personal data and must never be exposed to
 * the viewer role or unauthenticated callers.
 */
export function canViewPhoneNumbers(role: UserRole | null | undefined): boolean {
  if (!isValidRole(role)) {
    return false;
  }

  return role !== "viewer";
}

export function canAccessAdmin(role: UserRole | null | undefined): boolean {
  return role === "admin";
}

const VIEWER_ALLOWED_PREFIXES = [
  "/leaderboard",
  "/requests",
  "/candidates",
  "/profile",
  "/admin/analytics",
  "/api/reports/export",
] as const;

const RECRUITER_ALLOWED_PREFIXES = [
  "/home",
  "/candidates",
  "/requests",
  "/leaderboard",
  "/profile",
] as const;

function normalizePathname(pathname: string): string | null {
  const withoutQuery = pathname.split(/[?#]/, 1)[0]?.trim() ?? "";
  if (!withoutQuery.startsWith("/")) {
    return null;
  }
  if (withoutQuery.length > 1 && withoutQuery.endsWith("/")) {
    return withoutQuery.slice(0, -1);
  }
  return withoutQuery;
}

function matchesRoutePrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * Enforces role-level route access across authenticated app paths.
 * - admin: all authenticated routes
 * - viewer: strictly read-only routes (excludes /home and admin mutation routes)
 * - recruiter: recruiter & team routes (excludes all /admin routes)
 */
export function canAccessPath(role: UserRole | null | undefined, pathname: string): boolean {
  if (!isValidRole(role)) {
    return false;
  }

  const normalized = normalizePathname(pathname);
  if (!normalized) {
    return false;
  }

  if (role === "admin") {
    return true;
  }

  if (normalized === "/") {
    return true;
  }

  if (role === "viewer") {
    return VIEWER_ALLOWED_PREFIXES.some((prefix) => matchesRoutePrefix(normalized, prefix));
  }

  return RECRUITER_ALLOWED_PREFIXES.some((prefix) => matchesRoutePrefix(normalized, prefix));
}

/** Returns the default landing route for each authenticated role. */
export function getHomeRouteForRole(role: UserRole | null | undefined): string {
  switch (role) {
    case "admin":
      return "/admin/pending";
    case "viewer":
      return "/leaderboard";
    case "recruiter":
      return "/home";
    default:
      return "/login";
  }
}

/**
 * Builds the internal Supabase Auth synthetic email for a username.
 * Throws if the normalized username is empty.
 */
export function syntheticEmailForUsername(username: string): string {
  const normalized = username.trim().toLowerCase();
  if (!normalized) {
    throw new Error("Username cannot be empty");
  }
  return `${normalized}@${SYNTHETIC_EMAIL_DOMAIN}`;
}
