"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import {
  parseQuickAddResult,
  quickAddCandidateSchema,
  type QuickAddCandidateInput,
  type QuickAddRequestOption,
  type QuickAddSourceOption,
  type RegisterCandidateFieldErrors,
  type RegisterCandidateResult,
} from "@/components/features/candidates/candidate-schemas";
import { canMutate } from "@/lib/permissions";
import { normalizeEgyptPhone } from "@/lib/phone";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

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
