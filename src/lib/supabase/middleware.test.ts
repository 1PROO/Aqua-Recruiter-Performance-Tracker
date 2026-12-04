import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { UserRole } from "@/lib/permissions";

type CookieSetter = (
  cookies: Array<{ name: string; value: string; options?: Record<string, unknown> }>,
) => void;

const { createServerClientMock, getUserMock, signOutMock, maybeSingleMock, eqMock, selectMock } =
  vi.hoisted(() => {
    const maybeSingleMock = vi.fn();
    const eqMock = vi.fn(() => ({ maybeSingle: maybeSingleMock }));
    const selectMock = vi.fn(() => ({ eq: eqMock }));
    const fromMock = vi.fn(() => ({ select: selectMock }));
    const getUserMock = vi.fn();
    const signOutMock = vi.fn();
    const createServerClientMock = vi.fn(
      (...args: [string, string, { cookies?: { setAll?: CookieSetter } }?]) => {
        void args;
        return {
          auth: {
            getUser: getUserMock,
            signOut: signOutMock,
          },
          from: fromMock,
        };
      },
    );

    return {
      createServerClientMock,
      getUserMock,
      signOutMock,
      maybeSingleMock,
      eqMock,
      selectMock,
    };
  });

vi.mock("@supabase/ssr", () => ({
  createServerClient: createServerClientMock,
}));

import { isValidSupabaseConfig, updateSession } from "./middleware";

function makeRequest(pathname: string): NextRequest {
  return new NextRequest(`https://aqua.test${pathname}`);
}

describe("supabase middleware route guards", () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";
    signOutMock.mockResolvedValue({ error: null });
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalKey;
  });

  it("validates Supabase config helper cleanly", () => {
    expect(isValidSupabaseConfig("https://example.supabase.co", "anon-key")).toBe(true);
    expect(isValidSupabaseConfig("https://placeholder.supabase.co", "anon-key")).toBe(false);
    expect(isValidSupabaseConfig("https://example.supabase.co", "placeholder")).toBe(false);
    expect(isValidSupabaseConfig(undefined, "anon-key")).toBe(false);
  });

  it("redirects unauthenticated users to /login on protected routes", async () => {
    getUserMock.mockResolvedValue({ data: { user: null } });

    const response = await updateSession(makeRequest("/leaderboard"));

    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location") ?? "").pathname).toBe("/login");
    expect(selectMock).not.toHaveBeenCalled();
  });

  it("allows unauthenticated users on /login without redirecting", async () => {
    getUserMock.mockResolvedValue({ data: { user: null } });

    const response = await updateSession(makeRequest("/login"));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("signs out and redirects inactive users to /login while preserving cookies", async () => {
    createServerClientMock.mockImplementationOnce((_url, _key, options) => {
      const setAll = options?.cookies?.setAll;
      return {
        auth: {
          getUser: vi.fn(async () => {
            setAll?.([{ name: "sb-refresh", value: "refreshed" }]);
            return { data: { user: { id: "user-1" } } };
          }),
          signOut: signOutMock.mockImplementation(async () => {
            setAll?.([{ name: "sb-refresh", value: "" }]);
            return { error: null };
          }),
        },
        from: vi.fn(() => ({
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: vi.fn(async () => ({
                data: { role: "recruiter" satisfies UserRole, is_active: false },
                error: null,
              })),
            })),
          })),
        })),
      };
    });

    const response = await updateSession(makeRequest("/home"));

    expect(signOutMock).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location") ?? "").pathname).toBe("/login");
    expect(response.cookies.get("sb-refresh")).toBeDefined();
  });

  it("signs out and redirects to /login when profile is missing", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-missing" } } });
    maybeSingleMock.mockResolvedValue({ data: null, error: null });

    const response = await updateSession(makeRequest("/leaderboard"));

    expect(signOutMock).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location") ?? "").pathname).toBe("/login");
  });

  it("handles profileError gracefully without crashing or redirecting", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } } });
    maybeSingleMock.mockResolvedValue({ data: null, error: { message: "transient error" } });

    const response = await updateSession(makeRequest("/leaderboard"));

    expect(signOutMock).not.toHaveBeenCalled();
    expect(response.status).toBe(200);
  });

  it("redirects viewer away from /admin/pending and /home to /leaderboard", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "viewer-1" } } });
    maybeSingleMock.mockResolvedValue({
      data: { role: "viewer" satisfies UserRole, is_active: true },
      error: null,
    });

    const pendingRes = await updateSession(makeRequest("/admin/pending"));
    expect(pendingRes.status).toBe(307);
    expect(new URL(pendingRes.headers.get("location") ?? "").pathname).toBe("/leaderboard");

    const homeRes = await updateSession(makeRequest("/home"));
    expect(homeRes.status).toBe(307);
    expect(new URL(homeRes.headers.get("location") ?? "").pathname).toBe("/leaderboard");
  });

  it("allows viewer on read-only routes including /candidates and /admin/analytics", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "viewer-1" } } });
    maybeSingleMock.mockResolvedValue({
      data: { role: "viewer" satisfies UserRole, is_active: true },
      error: null,
    });

    const candidatesRes = await updateSession(makeRequest("/candidates"));
    expect(candidatesRes.status).toBe(200);

    const analyticsRes = await updateSession(makeRequest("/admin/analytics"));
    expect(analyticsRes.status).toBe(200);
  });

  it("redirects recruiter away from /admin/requests to /home", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "rec-1" } } });
    maybeSingleMock.mockResolvedValue({
      data: { role: "recruiter" satisfies UserRole, is_active: true },
      error: null,
    });

    const response = await updateSession(makeRequest("/admin/requests"));

    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location") ?? "").pathname).toBe("/home");
    expect(eqMock).toHaveBeenCalledWith("id", "rec-1");
  });

  it("allows admin on /admin/pending and redirects admin away from /admin/audit to /admin/pending", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "admin-1" } } });
    maybeSingleMock.mockResolvedValue({
      data: { role: "admin" satisfies UserRole, is_active: true },
      error: null,
    });

    const response = await updateSession(makeRequest("/admin/pending"));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();

    const auditResponse = await updateSession(makeRequest("/admin/audit"));
    expect(auditResponse.status).toBe(307);
    expect(new URL(auditResponse.headers.get("location") ?? "").pathname).toBe("/admin/pending");
  });

  it("allows developer on /admin/audit, /admin/pending, /home, and /preferences", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "dev-1" } } });
    maybeSingleMock.mockResolvedValue({
      data: { role: "developer" satisfies UserRole, is_active: true },
      error: null,
    });

    for (const path of ["/admin/audit", "/admin/pending", "/home", "/preferences"]) {
      const response = await updateSession(makeRequest(path));
      expect(response.status).toBe(200);
      expect(response.headers.get("location")).toBeNull();
    }
  });

  it("allows all active roles on /preferences", async () => {
    const roles: UserRole[] = ["developer", "admin", "viewer", "recruiter"];
    for (const role of roles) {
      getUserMock.mockResolvedValue({ data: { user: { id: `user-${role}` } } });
      maybeSingleMock.mockResolvedValueOnce({
        data: { role, is_active: true },
        error: null,
      });

      const response = await updateSession(makeRequest("/preferences"));
      expect(response.status).toBe(200);
      expect(response.headers.get("location")).toBeNull();
    }
  });

  it("returns 401 JSON for unauthenticated requests to /api/reports/export", async () => {
    getUserMock.mockResolvedValue({ data: { user: null } });

    const response = await updateSession(makeRequest("/api/reports/export?report=funnel"));

    expect(response.status).toBe(401);
    expect(response.headers.get("location")).toBeNull();
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("allows viewer and admin on /api/reports/export without redirect", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "viewer-1" } } });
    maybeSingleMock.mockResolvedValueOnce({
      data: { role: "viewer" satisfies UserRole, is_active: true },
      error: null,
    });

    const viewerRes = await updateSession(makeRequest("/api/reports/export?report=funnel"));
    expect(viewerRes.status).toBe(200);
    expect(viewerRes.headers.get("location")).toBeNull();

    getUserMock.mockResolvedValue({ data: { user: { id: "admin-1" } } });
    maybeSingleMock.mockResolvedValueOnce({
      data: { role: "admin" satisfies UserRole, is_active: true },
      error: null,
    });

    const adminRes = await updateSession(makeRequest("/api/reports/export?report=funnel"));
    expect(adminRes.status).toBe(200);
    expect(adminRes.headers.get("location")).toBeNull();
  });

  it("returns 403 JSON for recruiter requests to /api/reports/export", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "rec-1" } } });
    maybeSingleMock.mockResolvedValue({
      data: { role: "recruiter" satisfies UserRole, is_active: true },
      error: null,
    });

    const response = await updateSession(makeRequest("/api/reports/export?report=funnel"));

    expect(response.status).toBe(403);
    expect(response.headers.get("location")).toBeNull();
    await expect(response.json()).resolves.toEqual({ error: "Forbidden" });
  });

  it("returns 401 JSON and signs out inactive users on /api/reports/export", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "inactive-1" } } });
    maybeSingleMock.mockResolvedValue({
      data: { role: "viewer" satisfies UserRole, is_active: false },
      error: null,
    });

    const response = await updateSession(makeRequest("/api/reports/export"));

    expect(signOutMock).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(401);
    expect(response.headers.get("location")).toBeNull();
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });
});
