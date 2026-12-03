"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import {
  buildCandidateSearchFilter,
  CANDIDATES_DEFAULT_PAGE_SIZE,
  parseQuickAddResult,
  quickAddCandidateSchema,
  searchCandidatesSchema,
  type CandidateFilterRequestOption,
  type CandidateFilterSourceOption,
  type CandidateListItem,
  type QuickAddCandidateInput,
  type QuickAddRequestOption,
  type QuickAddSourceOption,
  type RegisterCandidateFieldErrors,
  type RegisterCandidateResult,
  type SearchCandidatesInput,
  type SearchCandidatesResult,
} from "@/components/features/candidates/candidate-schemas";
import { canMutate, canViewPhoneNumbers, isValidRole } from "@/lib/permissions";
import { maskPhone, normalizeEgyptPhone } from "@/lib/phone";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";
import type { CandidateStage } from "@/lib/theme/theme";

function extractInput(input: QuickAddCandidateInput | FormData): QuickAddCandidateInput {
  if (input instanceof FormData) {
    const requestId = input.get("requestId");
    const sourceId = input.get("sourceId");
    const phoneRaw = input.get("phoneRaw");
    const fullName = input.get("fullName");

    return {
      requestId: typeof requestId === "string" ? requestId : "",
      sourceId: typeof sourceId === "string" ? sourceId : "",
      phoneRaw: typeof phoneRaw === "string" ? phoneRaw : "",
      fullName: typeof fullName === "string" ? fullName : undefined,
    };
  }

  return input;
}

/**
 * Registers a candidate atomically via the `register_candidate` Supabase RPC.
 * Enforces active recruiter/admin authorization, Zod validation, and E.164 phone
 * normalization without ever logging phone numbers.
 */
export async function registerCandidateAction(
  input: QuickAddCandidateInput | FormData,
): Promise<RegisterCandidateResult> {
  const t = await getTranslations("candidates");

  if (!isSupabaseConfigured()) {
    return { status: "error", message: t("errors.serviceUnavailable") };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { status: "unauthorized", message: t("errors.unauthorized") };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.is_active || !canMutate(profile.role)) {
    return { status: "unauthorized", message: t("errors.unauthorized") };
  }

  const parsed = quickAddCandidateSchema.safeParse(extractInput(input));

  if (!parsed.success) {
    const fieldErrors: RegisterCandidateFieldErrors = {};

    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "requestId" && !fieldErrors.requestId) {
        fieldErrors.requestId = t("errors.requestRequired");
      } else if (field === "sourceId" && !fieldErrors.sourceId) {
        fieldErrors.sourceId = t("errors.sourceRequired");
      } else if (field === "phoneRaw" && !fieldErrors.phoneRaw) {
        fieldErrors.phoneRaw =
          issue.message === "phoneRequired" ? t("errors.phoneRequired") : t("errors.phoneInvalid");
      } else if (field === "fullName" && !fieldErrors.fullName) {
        fieldErrors.fullName = t("errors.fullNameTooLong");
      }
    }

    return { status: "validation_error", fieldErrors };
  }

  const normalizedPhone = normalizeEgyptPhone(parsed.data.phoneRaw);
  if (!normalizedPhone.valid) {
    return {
      status: "validation_error",
      fieldErrors: {
        phoneRaw:
          normalizedPhone.error === "empty" ? t("errors.phoneRequired") : t("errors.phoneInvalid"),
      },
    };
  }

  const { data: rpcPayload, error: rpcError } = await supabase.rpc("register_candidate", {
    p_request_id: parsed.data.requestId,
    p_phone_e164: normalizedPhone.e164,
    p_phone_raw: parsed.data.phoneRaw,
    p_source_id: parsed.data.sourceId,
    p_full_name: parsed.data.fullName ?? undefined,
  });

  if (rpcError) {
    if (rpcError.code === "42501") {
      return { status: "unauthorized", message: t("errors.unauthorized") };
    }
    return { status: "error", message: t("errors.unexpected") };
  }

  const rpcResult = parseQuickAddResult(rpcPayload);

  switch (rpcResult.status) {
    case "ok":
      revalidatePath("/candidates");
      revalidatePath("/home");
      revalidatePath("/requests");
      return { status: "ok", candidateId: rpcResult.candidateId };
    case "duplicate_claimed":
      return { status: "duplicate_claimed", message: t("errors.duplicateClaimed") };
    case "duplicate_own":
      return {
        status: "duplicate_own",
        candidateId: rpcResult.candidateId,
        message: t("errors.duplicateOwn"),
      };
    case "request_not_open":
      return { status: "request_not_open", message: t("errors.requestNotOpen") };
    case "source_inactive":
      return { status: "source_inactive", message: t("errors.sourceInactive") };
    default:
      return { status: "error", message: t("errors.unexpected") };
  }
}

/**
 * Fetches open hiring requests (with localized job titles) and active candidate
 * sources for the Quick-Add Candidate drawer.
 */
export async function fetchQuickAddOptions(): Promise<{
  requests: QuickAddRequestOption[];
  sources: QuickAddSourceOption[];
}> {
  if (!isSupabaseConfigured()) {
    return { requests: [], sources: [] };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { requests: [], sources: [] };
  }

  const [{ data: requestRows }, { data: sourceRows }] = await Promise.all([
    supabase
      .from("hiring_requests")
      .select("id, department, priority, jobs(title_ar, title_en)")
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("sources")
      .select("id, name_ar, name_en")
      .eq("is_active", true)
      .order("name_ar", { ascending: true })
      .limit(50),
  ]);

  const requests: QuickAddRequestOption[] = (requestRows ?? []).map((row) => {
    const jobRecord = Array.isArray(row.jobs) ? row.jobs[0] : row.jobs;
    return {
      id: row.id,
      jobTitleAr: jobRecord?.title_ar ?? "",
      jobTitleEn: jobRecord?.title_en ?? "",
      department: row.department,
      priority: row.priority,
    };
  });

  const sources: QuickAddSourceOption[] = (sourceRows ?? []).map((row) => ({
    id: row.id,
    nameAr: row.name_ar,
    nameEn: row.name_en,
  }));

  return { requests, sources };
}

type CandidateRelationJob = { title_ar: string; title_en: string } | null;
type CandidateRelationSource = { name_ar: string; name_en: string } | null;
type CandidateRelationRequest = { department: string } | null;
type CandidateRelationOwner = { display_name: string } | null;

interface RawCandidateJoinRow {
  id: string;
  full_name: string | null;
  stage: CandidateStage;
  stage_changed_at: string;
  created_at: string;
  request_id: string;
  source_id: string;
  owner_id: string;
  phone_e164?: string | null;
  jobs: CandidateRelationJob | CandidateRelationJob[];
  sources: CandidateRelationSource | CandidateRelationSource[];
  hiring_requests: CandidateRelationRequest | CandidateRelationRequest[];
  profiles: CandidateRelationOwner | CandidateRelationOwner[];
}

function unwrapSingle<T>(value: T | T[] | null | undefined): T | null {
  if (!value) {
    return null;
  }
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function formatAuthorizedPhone(
  phoneE164: string | null | undefined,
  allowPhone: boolean,
): string | null {
  if (!allowPhone || !phoneE164) {
    return null;
  }
  const normalized = normalizeEgyptPhone(phoneE164);
  return normalized.valid ? normalized.national : maskPhone(phoneE164);
}

function mapCandidateRow(row: RawCandidateJoinRow, allowPhone: boolean): CandidateListItem {
  const job = unwrapSingle(row.jobs);
  const source = unwrapSingle(row.sources);
  const request = unwrapSingle(row.hiring_requests);
  const owner = unwrapSingle(row.profiles);

  return {
    id: row.id,
    fullName: row.full_name,
    stage: row.stage,
    stageChangedAt: row.stage_changed_at,
    createdAt: row.created_at,
    requestId: row.request_id,
    sourceId: row.source_id,
    jobTitleAr: job?.title_ar ?? "",
    jobTitleEn: job?.title_en ?? "",
    department: request?.department ?? "",
    sourceNameAr: source?.name_ar ?? "",
    sourceNameEn: source?.name_en ?? "",
    ownerId: row.owner_id,
    ownerName: owner?.display_name ?? null,
    phoneDisplay: formatAuthorizedPhone(row.phone_e164, allowPhone),
  };
}

/**
 * Searches and paginates candidates on the server. Enforces role-based phone
 * privacy: `viewer` queries `v_candidates_safe` (no phone columns, name-only
 * search) while `recruiter`/`admin` query `candidates` under RLS.
 * Never logs phone numbers or search terms.
 */
export async function searchCandidatesAction(
  input: Partial<SearchCandidatesInput> = {},
): Promise<SearchCandidatesResult> {
  const emptyError = (
    status: "unauthorized" | "error",
    page = 1,
    pageSize = CANDIDATES_DEFAULT_PAGE_SIZE,
  ): SearchCandidatesResult => ({
    status,
    items: [],
    totalCount: 0,
    page,
    pageSize,
    totalPages: 0,
  });

  if (!isSupabaseConfigured()) {
    return emptyError("error");
  }

  const parsed = searchCandidatesSchema.safeParse(input);
  if (!parsed.success) {
    return emptyError("error");
  }

  const { stage, requestId, sourceId, query, page, pageSize } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return emptyError("unauthorized", page, pageSize);
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.is_active || !isValidRole(profile.role)) {
    return emptyError("unauthorized", page, pageSize);
  }

  const allowPhone = canViewPhoneNumbers(profile.role);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const orFilter = buildCandidateSearchFilter(query, allowPhone);

  if (!allowPhone) {
    let safeQuery = supabase
      .from("v_candidates_safe")
      .select(
        "id, full_name, stage, stage_changed_at, created_at, request_id, source_id, owner_id, jobs(title_ar, title_en), sources(name_ar, name_en), hiring_requests(department), profiles!candidates_owner_id_fkey(display_name)",
        { count: "exact" },
      );

    if (stage !== "all") {
      safeQuery = safeQuery.eq("stage", stage);
    }
    if (requestId !== "all") {
      safeQuery = safeQuery.eq("request_id", requestId);
    }
    if (sourceId !== "all") {
      safeQuery = safeQuery.eq("source_id", sourceId);
    }
    if (orFilter) {
      safeQuery = safeQuery.or(orFilter);
    }

    const { data, count, error } = await safeQuery
      .order("stage_changed_at", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) {
      return emptyError("error", page, pageSize);
    }

    const totalCount = count ?? 0;
    const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / pageSize);
    const rows = (data ?? []) as unknown as RawCandidateJoinRow[];

    return {
      status: "ok",
      items: rows.map((row) => mapCandidateRow(row, false)),
      totalCount,
      page,
      pageSize,
      totalPages,
    };
  }

  let candidateQuery = supabase
    .from("candidates")
    .select(
      "id, full_name, phone_e164, stage, stage_changed_at, created_at, request_id, source_id, owner_id, jobs(title_ar, title_en), sources(name_ar, name_en), hiring_requests(department), profiles!candidates_owner_id_fkey(display_name)",
      { count: "exact" },
    );

  if (stage !== "all") {
    candidateQuery = candidateQuery.eq("stage", stage);
  }
  if (requestId !== "all") {
    candidateQuery = candidateQuery.eq("request_id", requestId);
  }
  if (sourceId !== "all") {
    candidateQuery = candidateQuery.eq("source_id", sourceId);
  }
  if (orFilter) {
    candidateQuery = candidateQuery.or(orFilter);
  }

  const { data, count, error } = await candidateQuery
    .order("stage_changed_at", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    return emptyError("error", page, pageSize);
  }

  const totalCount = count ?? 0;
  const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / pageSize);
  const rows = (data ?? []) as unknown as RawCandidateJoinRow[];

  return {
    status: "ok",
    items: rows.map((row) => mapCandidateRow(row, true)),
    totalCount,
    page,
    pageSize,
    totalPages,
  };
}

/**
 * Fetches hiring requests and sources visible to the current user for filter
 * dropdowns on `/candidates`.
 */
export async function fetchCandidateFilterOptions(): Promise<{
  requests: CandidateFilterRequestOption[];
  sources: CandidateFilterSourceOption[];
}> {
  if (!isSupabaseConfigured()) {
    return { requests: [], sources: [] };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { requests: [], sources: [] };
  }

  const [{ data: requestRows }, { data: sourceRows }] = await Promise.all([
    supabase
      .from("hiring_requests")
      .select("id, department, status, jobs(title_ar, title_en)")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("sources")
      .select("id, name_ar, name_en, is_active")
      .order("name_ar", { ascending: true })
      .limit(100),
  ]);

  const requests: CandidateFilterRequestOption[] = (requestRows ?? []).map((row) => {
    const jobRecord = Array.isArray(row.jobs) ? row.jobs[0] : row.jobs;
    return {
      id: row.id,
      jobTitleAr: jobRecord?.title_ar ?? "",
      jobTitleEn: jobRecord?.title_en ?? "",
      department: row.department,
      status: row.status,
    };
  });

  const sources: CandidateFilterSourceOption[] = (sourceRows ?? []).map((row) => ({
    id: row.id,
    nameAr: row.name_ar,
    nameEn: row.name_en,
    isActive: row.is_active,
  }));

  return { requests, sources };
}
