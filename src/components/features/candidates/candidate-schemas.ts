import { z } from "zod";
import { normalizeEgyptPhone, normalizePhoneDigits } from "@/lib/phone";
import type { Enums } from "@/types/database.types";

export const FULL_NAME_MAX_LENGTH = 120;

export const quickAddCandidateSchema = z.object({
  requestId: z.string().trim().uuid("requestRequired"),
  sourceId: z.string().trim().uuid("sourceRequired"),
  phoneRaw: z
    .string()
    .transform((val) => normalizePhoneDigits(val).trim())
    .superRefine((val, ctx) => {
      const normalized = normalizeEgyptPhone(val);
      if (!normalized.valid) {
        ctx.addIssue({
          code: "custom",
          message: normalized.error === "empty" ? "phoneRequired" : "phoneInvalid",
        });
      }
    }),
  fullName: z
    .string()
    .trim()
    .max(FULL_NAME_MAX_LENGTH, "fullNameTooLong")
    .nullish()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export type QuickAddCandidateInput = z.input<typeof quickAddCandidateSchema>;
export type QuickAddCandidateParsed = z.output<typeof quickAddCandidateSchema>;

export interface QuickAddRequestOption {
  id: string;
  jobTitleAr: string;
  jobTitleEn: string;
  department: string;
  priority: Enums<"request_priority">;
}

export interface QuickAddSourceOption {
  id: string;
  nameAr: string;
  nameEn: string;
}

export type QuickAddRpcResult =
  | { status: "ok"; candidateId: string }
  | { status: "duplicate_claimed" }
  | { status: "duplicate_own"; candidateId: string }
  | { status: "request_not_open" }
  | { status: "source_inactive" }
  | { status: "error" };

export type RegisterCandidateFieldErrors = {
  phoneRaw?: string;
  requestId?: string;
  sourceId?: string;
  fullName?: string;
};

export type RegisterCandidateResult =
  | { status: "ok"; candidateId: string }
  | { status: "validation_error"; fieldErrors: RegisterCandidateFieldErrors }
  | { status: "duplicate_claimed"; message: string }
  | { status: "duplicate_own"; candidateId: string; message: string }
  | { status: "request_not_open"; message: string }
  | { status: "source_inactive"; message: string }
  | { status: "unauthorized"; message: string }
  | { status: "error"; message: string };

/**
 * Parses raw JSON returned by the `register_candidate` Supabase RPC into a
 * strict discriminated union without exposing sensitive data.
 */
export function parseQuickAddResult(payload: unknown): QuickAddRpcResult {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return { status: "error" };
  }

  const record = payload as Record<string, unknown>;

  if (record.ok === true) {
    if (typeof record.candidate_id === "string" && record.candidate_id.trim().length > 0) {
      return { status: "ok", candidateId: record.candidate_id.trim() };
    }
    return { status: "error" };
  }

  if (record.ok === false) {
    switch (record.code) {
      case "duplicate_claimed":
        return { status: "duplicate_claimed" };
      case "duplicate_own":
        if (typeof record.candidate_id === "string" && record.candidate_id.trim().length > 0) {
          return { status: "duplicate_own", candidateId: record.candidate_id.trim() };
        }
        return { status: "error" };
      case "request_not_open":
        return { status: "request_not_open" };
      case "source_inactive":
        return { status: "source_inactive" };
      default:
        return { status: "error" };
    }
  }

  return { status: "error" };
}
