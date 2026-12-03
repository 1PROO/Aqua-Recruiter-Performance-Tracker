import { z } from "zod";
import type { Enums, Json } from "@/types/database.types";

export const AUDIT_PAGE_SIZE = 25;

export const AUDIT_ENTITY_FILTERS = ["all", "candidates", "hiring_requests", "profiles"] as const;

export const KNOWN_AUDIT_ACTIONS = [
  "user.create",
  "user.toggle_active",
  "user.reset_pin",
  "request.create",
  "request.update",
  "request.status_change",
  "candidate.register",
  "candidate.transition",
] as const;

export const KNOWN_AUDIT_ENTITIES = [
  "candidates",
  "hiring_requests",
  "profiles",
  "interviews",
  "employments",
  "settings",
  "jobs",
  "job_families",
  "sources",
] as const;

export interface AuditActorOption {
  id: string;
  display_name: string;
  username: string;
  role: Enums<"user_role">;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  entity: string;
  entity_id: string | null;
  actor_id: string | null;
  actor: {
    display_name: string;
    username: string;
    role: Enums<"user_role">;
  } | null;
  before: Json | null;
  after: Json | null;
  created_at: string;
}

export const fetchAuditLogsSchema = z.object({
  entity: z.string().trim().max(64).default("all"),
  action: z.string().trim().max(80).default(""),
  actorId: z.union([z.literal("all"), z.string().uuid()]).default("all"),
  page: z.number().int().min(1).default(1),
});

export type FetchAuditLogsInput = z.input<typeof fetchAuditLogsSchema>;

const SENSITIVE_KEY_PATTERN = /^(phone(_e164|_raw)?|mobile|tel|pin|password(_hash)?)$/i;
const INLINE_PHONE_PATTERN = /(?:\+?20\s*1[0125]\d{8}|\b01[0125]\d{8}\b)/g;
const REDACTED_MARKER = "[REDACTED]";

function maskInlinePhones(text: string): string {
  return text.replace(INLINE_PHONE_PATTERN, REDACTED_MARKER);
}

/**
 * Recursively redacts `phone_e164`, `phone_raw`, PINs, and inline Egyptian phone
 * numbers from JSON audit payloads before rendering or returning from server actions.
 */
export function redactSensitiveAuditPayload(value: Json | null): Json | null {
  if (value === null) {
    return null;
  }

  if (typeof value === "string") {
    return maskInlinePhones(value);
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveAuditPayload(item));
  }

  const sanitized: { [key: string]: Json | undefined } = {};
  for (const [key, entry] of Object.entries(value)) {
    if (entry === undefined) {
      continue;
    }
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      sanitized[key] = entry === null ? null : REDACTED_MARKER;
    } else {
      sanitized[key] = redactSensitiveAuditPayload(entry);
    }
  }
  return sanitized;
}

/** Formats an audit JSON payload after redacting sensitive phone/PIN fields. */
export function formatAuditJson(value: Json | null): string {
  if (value === null) {
    return "";
  }
  const redacted = redactSensitiveAuditPayload(value);
  return JSON.stringify(redacted, null, 2);
}

/** Returns a short preview of an entity UUID for compact list/table rendering. */
export function formatEntityIdPreview(entityId: string | null): string {
  if (!entityId) {
    return "—";
  }
  return entityId.length > 8 ? entityId.slice(0, 8) : entityId;
}

/** Escapes LIKE wildcard characters for safe `.ilike()` prefix/substring filtering. */
export function escapeIlikePattern(raw: string): string {
  return raw.trim().replace(/[\\%_]/g, (ch) => `\\${ch}`);
}
