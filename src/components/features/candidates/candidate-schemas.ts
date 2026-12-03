import { z } from "zod";
import { normalizeEgyptPhone, normalizePhoneDigits } from "@/lib/phone";
import { CANDIDATE_STAGES, type CandidateStage } from "@/lib/theme/theme";
import type { Enums } from "@/types/database.types";

export const FULL_NAME_MAX_LENGTH = 120;
export const CANDIDATES_DEFAULT_PAGE_SIZE = 20;
export const CANDIDATES_MAX_PAGE_SIZE = 50;

export const KANBAN_PIPELINE_STAGES = [
  "new",
  "contacted",
  "interested",
  "interview_scheduled",
  "interview_attended",
  "sent_to_manager",
  "accepted",
  "contract_signed",
  "training_attended",
  "working",
  "retained_30d",
] as const satisfies readonly CandidateStage[];

export type KanbanPipelineStage = (typeof KANBAN_PIPELINE_STAGES)[number];

export const KANBAN_TERMINAL_STAGES = [
  "not_interested",
  "unreachable",
  "wrong_number",
  "no_show",
  "rejected",
  "did_not_start",
  "left_before_30d",
] as const satisfies readonly CandidateStage[];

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

export const searchCandidatesSchema = z.object({
  stage: z.union([z.literal("all"), z.enum(CANDIDATE_STAGES)]).default("all"),
  requestId: z.union([z.literal("all"), z.string().trim().uuid()]).default("all"),
  sourceId: z.union([z.literal("all"), z.string().trim().uuid()]).default("all"),
  query: z.string().trim().max(120).default(""),
  page: z.number().int().min(1).default(1),
  pageSize: z
    .number()
    .int()
    .min(1)
    .max(CANDIDATES_MAX_PAGE_SIZE)
    .default(CANDIDATES_DEFAULT_PAGE_SIZE),
});

export type SearchCandidatesInput = z.input<typeof searchCandidatesSchema>;
export type SearchCandidatesParsed = z.output<typeof searchCandidatesSchema>;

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

export interface CandidateFilterRequestOption {
  id: string;
  jobTitleAr: string;
  jobTitleEn: string;
  department: string;
  status: Enums<"request_status">;
}

export interface CandidateFilterSourceOption {
  id: string;
  nameAr: string;
  nameEn: string;
  isActive: boolean;
}

export interface CandidateListItem {
  id: string;
  fullName: string | null;
  stage: CandidateStage;
  stageChangedAt: string;
  createdAt: string;
  requestId: string;
  sourceId: string;
  jobTitleAr: string;
  jobTitleEn: string;
  department: string;
  sourceNameAr: string;
  sourceNameEn: string;
  ownerId: string;
  ownerName: string | null;
  /** Formatted national or masked phone for authorized roles; strictly null for viewer. */
  phoneDisplay: string | null;
}

export interface SearchCandidatesResult {
  status: "ok" | "unauthorized" | "error";
  items: CandidateListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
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

/**
 * Strips PostgREST `.or()` filter syntax characters from free-text search terms.
 */
export function sanitizePostgrestSearchTerm(raw: string): string {
  return normalizePhoneDigits(raw)
    .replace(/[,()*%\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Builds a safe PostgREST `.or(...)` expression for candidate search.
 * When `allowPhone` is false (e.g. `viewer` role), only `full_name` is searched.
 */
export function buildCandidateSearchFilter(query: string, allowPhone: boolean): string | null {
  const safeTerm = sanitizePostgrestSearchTerm(query);
  if (!safeTerm) {
    return null;
  }

  const clauses = [`full_name.ilike.%${safeTerm}%`];

  if (allowPhone) {
    const digitsOnly = normalizePhoneDigits(query).replace(/\D/g, "");
    if (digitsOnly.length > 0) {
      clauses.push(`phone_raw.ilike.%${digitsOnly}%`);
      clauses.push(`phone_e164.ilike.%${digitsOnly}%`);

      if (digitsOnly.startsWith("0020") && digitsOnly.length > 4) {
        clauses.push(`phone_e164.ilike.%+${digitsOnly.slice(2)}%`);
      } else if (digitsOnly.startsWith("0") && digitsOnly.length > 1) {
        clauses.push(`phone_e164.ilike.%+20${digitsOnly.slice(1)}%`);
      }
    }
  }

  return clauses.join(",");
}

export interface KanbanStageBuckets {
  columns: Record<KanbanPipelineStage, CandidateListItem[]>;
  terminal: CandidateListItem[];
}

function isPipelineStage(stage: CandidateStage): stage is KanbanPipelineStage {
  return (KANBAN_PIPELINE_STAGES as readonly CandidateStage[]).includes(stage);
}

/**
 * Groups candidate list items into ordered Kanban pipeline stage columns plus a
 * terminal negative-outcomes bucket.
 */
export function groupCandidatesForKanban(items: readonly CandidateListItem[]): KanbanStageBuckets {
  const columns: Record<KanbanPipelineStage, CandidateListItem[]> = {
    new: [],
    contacted: [],
    interested: [],
    interview_scheduled: [],
    interview_attended: [],
    sent_to_manager: [],
    accepted: [],
    contract_signed: [],
    training_attended: [],
    working: [],
    retained_30d: [],
  };
  const terminal: CandidateListItem[] = [];

  for (const item of items) {
    if (isPipelineStage(item.stage)) {
      columns[item.stage].push(item);
    } else {
      terminal.push(item);
    }
  }

  return { columns, terminal };
}
