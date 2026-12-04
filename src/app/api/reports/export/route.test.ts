import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CSV_UTF8_BOM } from "@/components/features/admin/export/csv-export";

const { createClientMock, isSupabaseConfiguredMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  isSupabaseConfiguredMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/supabase/middleware", () => ({
  isSupabaseConfigured: isSupabaseConfiguredMock,
}));

import { GET } from "./route";

interface MockTableQueryLog {
  table: string;
  columns: string;
}

interface MockDbFixture {
  user: { id: string } | null;
  profile: { id: string; role: string; is_active: boolean } | null;
  tables?: Record<string, unknown[]>;
}

const RECRUITER_ID = "11111111-1111-4111-8111-111111111111";
const FAMILY_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const JOB_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const SOURCE_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const REQUEST_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const CANDIDATE_ID = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";

function createMockSupabase(fixture: MockDbFixture) {
  const queries: MockTableQueryLog[] = [];
  const defaultTables: Record<string, unknown[]> = {
    profiles: [
      { id: RECRUITER_ID, display_name: "سارة محمود", role: "recruiter", is_active: true },
    ],
    job_families: [
      { id: FAMILY_ID, name_ar: "الصيانة", name_en: "Maintenance", sort_order: 1 },
    ],
    jobs: [
      { id: JOB_ID, title_ar: "فني صيانة", title_en: "Maintenance Tech", family_id: FAMILY_ID },
    ],
    sources: [
      { id: SOURCE_ID, name_ar: "فيسبوك", name_en: "Facebook", is_active: true },
    ],
    hiring_requests: [
      { id: REQUEST_ID, department: "الصيانة" },
    ],
    settings: [],
    behavior_ratings: [],
    v_recruiter_funnel: [
      {
        recruiter_id: RECRUITER_ID,
        family_id: FAMILY_ID,
        decision_track: "recruiter",
        volume_type: "bulk",
        period_date: "2026-12-05",
        registered_count: 6,
        calls_count: 20,
        answered_calls_count: 15,
        interviews_scheduled_count: 5,
        interviews_attended_count: 4,
        no_show_count: 1,
        sent_to_manager_count: 0,
        accepted_count: 3,
        rejected_count: 1,
        contracts_signed_count: 2,
        training_attended_count: 2,
        work_started_count: 2,
        did_not_start_count: 0,
        retained_30d_count: 1,
        left_before_30d_count: 0,
        retention_matured_count: 1,
        speed_days_sum: 4,
        speed_sample_count: 2,
      },
    ],
    v_candidates_safe: [
      {
        id: CANDIDATE_ID,
        full_name: "أحمد حسن",
        stage: "accepted",
        owner_id: RECRUITER_ID,
        job_id: JOB_ID,
        source_id: SOURCE_ID,
        request_id: REQUEST_ID,
        created_at: "2026-12-05T10:00:00.000Z",
        stage_changed_at: "2026-12-07T12:00:00.000Z",
      },
    ],
    candidates: [
      {
        id: CANDIDATE_ID,
        full_name: "أحمد حسن",
        phone_e164: "+201012345678",
        phone_raw: "01012345678",
        stage: "accepted",
        owner_id: RECRUITER_ID,
        job_id: JOB_ID,
        source_id: SOURCE_ID,
        request_id: REQUEST_ID,
        created_at: "2026-12-05T10:00:00.000Z",
        stage_changed_at: "2026-12-07T12:00:00.000Z",
      },
    ],
    candidate_events: [
      {
        candidate_id: CANDIDATE_ID,
        event_type: "registered",
        to_stage: "new",
        occurred_at: "2026-12-05T10:00:00.000Z",
      },
    ],
    v_call_logs_safe: [
      {
        candidate_id: CANDIDATE_ID,
        outcome: "answered_interested",
        called_at: "2026-12-05T11:00:00.000Z",
      },
    ],
    employments: [],
    ...fixture.tables,
  };

  const client = {
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: fixture.user },
        error: null,
      })),
    },
    from: vi.fn((table: string) => ({
      select: vi.fn((columns: string) => {
        queries.push({ table, columns });
        const rows = defaultTables[table] ?? [];

        const builder = {
          eq: vi.fn(() => ({
            maybeSingle: vi.fn(async () => ({
              data: table === "profiles" ? fixture.profile : (rows[0] ?? null),
              error: null,
            })),
          })),
          order: vi.fn(async () => ({
            data: rows,
            error: null,
          })),
          then: (resolve: (val: { data: unknown[]; error: null }) => void) =>
            Promise.resolve({ data: rows, error: null }).then(resolve),
        };

        return builder;
      }),
    })),
  };

  return { client, queries };
}

function makeRequest(query = "report=candidates&preset=all_time"): NextRequest {
  return new NextRequest(`https://aqua.test/api/reports/export?${query}`);
}

async function readCsvBodyWithBom(response: Response): Promise<string> {
  const bytes = new Uint8Array(await response.arrayBuffer());
  expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
  return new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes);
}

describe("GET /api/reports/export", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T10:00:00.000Z"));
    isSupabaseConfiguredMock.mockReturnValue(true);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns 503 when Supabase is not configured", async () => {
    isSupabaseConfiguredMock.mockReturnValue(false);
    const res = await GET(makeRequest());
    expect(res.status).toBe(503);
  });

  it("returns 401 when unauthenticated", async () => {
    const { client } = createMockSupabase({ user: null, profile: null });
    createClientMock.mockResolvedValue(client);

    const res = await GET(makeRequest());
    expect(res.status).toBe(401);
  });

  it("returns 403 for recruiter role and inactive users", async () => {
    const recruiterMock = createMockSupabase({
      user: { id: RECRUITER_ID },
      profile: { id: RECRUITER_ID, role: "recruiter", is_active: true },
    });
    createClientMock.mockResolvedValue(recruiterMock.client);
    const recruiterRes = await GET(makeRequest());
    expect(recruiterRes.status).toBe(403);

    const inactiveMock = createMockSupabase({
      user: { id: "admin-1" },
      profile: { id: "admin-1", role: "admin", is_active: false },
    });
    createClientMock.mockResolvedValue(inactiveMock.client);
    const inactiveRes = await GET(makeRequest());
    expect(inactiveRes.status).toBe(403);
  });

  it("returns 400 when report parameter is invalid or missing", async () => {
    const { client } = createMockSupabase({
      user: { id: "admin-1" },
      profile: { id: "admin-1", role: "admin", is_active: true },
    });
    createClientMock.mockResolvedValue(client);

    const res = await GET(makeRequest("report=unknown"));
    expect(res.status).toBe(400);
  });

  it("queries v_candidates_safe ONLY and omits all phone headers and values for viewer", async () => {
    const { client, queries } = createMockSupabase({
      user: { id: "viewer-1" },
      profile: { id: "viewer-1", role: "viewer", is_active: true },
    });
    createClientMock.mockResolvedValue(client);

    const res = await GET(makeRequest("report=candidates&preset=all_time&locale=ar"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("content-disposition")).toBe(
      'attachment; filename="aqua-candidates-2026-12-10.csv"',
    );
    expect(res.headers.get("cache-control")).toBe("no-store");

    // Viewer must NEVER touch candidates table or phone_* columns
    expect(queries.some((q) => q.table === "candidates")).toBe(false);
    expect(queries.some((q) => q.table === "v_candidates_safe")).toBe(true);
    for (const q of queries) {
      expect(q.columns).not.toContain("phone_e164");
      expect(q.columns).not.toContain("phone_raw");
    }

    const body = await readCsvBodyWithBom(res);
    expect(body.startsWith(CSV_UTF8_BOM)).toBe(true);
    expect(body).not.toContain("رقم الهاتف");
    expect(body).not.toContain("Phone");
    expect(body).not.toContain("01012345678");
    expect(body).not.toContain("+201012345678");
    expect(body).toContain("أحمد حسن");
  });

  it("queries candidates and includes formatted national phone for admin", async () => {
    const { client, queries } = createMockSupabase({
      user: { id: "admin-1" },
      profile: { id: "admin-1", role: "admin", is_active: true },
    });
    createClientMock.mockResolvedValue(client);

    const res = await GET(makeRequest("report=candidates&preset=all_time&locale=ar"));
    expect(res.status).toBe(200);
    expect(queries.some((q) => q.table === "candidates")).toBe(true);

    const body = await readCsvBodyWithBom(res);
    expect(body.startsWith(CSV_UTF8_BOM)).toBe(true);
    expect(body).toContain("رقم الهاتف");
    expect(body).toContain("010 12345678");
  });

  it("exports phone-free funnel and sources CSVs for viewer and admin", async () => {
    const { client, queries } = createMockSupabase({
      user: { id: "viewer-1" },
      profile: { id: "viewer-1", role: "viewer", is_active: true },
    });
    createClientMock.mockResolvedValue(client);

    const funnelRes = await GET(makeRequest("report=funnel&preset=all_time&locale=en"));
    expect(funnelRes.status).toBe(200);
    expect(funnelRes.headers.get("content-disposition")).toBe(
      'attachment; filename="aqua-funnel-2026-12-10.csv"',
    );
    const funnelBody = await readCsvBodyWithBom(funnelRes);
    expect(funnelBody.startsWith(CSV_UTF8_BOM)).toBe(true);
    expect(funnelBody).toContain("Recruiter,Score,Score Status");
    expect(funnelBody).toContain("سارة محمود");
    expect(funnelBody).not.toContain("01012345678");

    const sourcesRes = await GET(makeRequest("report=sources&preset=all_time&locale=en"));
    expect(sourcesRes.status).toBe(200);
    expect(sourcesRes.headers.get("content-disposition")).toBe(
      'attachment; filename="aqua-sources-2026-12-10.csv"',
    );
    const sourcesBody = await readCsvBodyWithBom(sourcesRes);
    expect(sourcesBody.startsWith(CSV_UTF8_BOM)).toBe(true);
    expect(sourcesBody).toContain("Facebook,Active,1,1,1,100");
    expect(sourcesBody).not.toContain("01012345678");
    expect(queries.some((q) => q.table === "candidates")).toBe(false);
  });
});
