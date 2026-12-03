"use server";

import { getTranslations } from "next-intl/server";
import {
  AUDIT_PAGE_SIZE,
  escapeIlikePattern,
  fetchAuditLogsSchema,
  redactSensitiveAuditPayload,
  type AuditLogEntry,
  type FetchAuditLogsInput,
} from "@/components/features/admin/audit/audit-schemas";
import { canAccessAdmin } from "@/lib/permissions";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

export type FetchAuditLogsResult =
  | {
      ok: true;
      items: AuditLogEntry[];
      totalCount: number;
      page: number;
      pageSize: number;
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Queries paginated audit log records for active admins with entity, action,
 * and actor filters while redacting any sensitive phone/PIN fields.
 */
export async function fetchAuditLogsAction(
  input: FetchAuditLogsInput,
): Promise<FetchAuditLogsResult> {
  const t = await getTranslations("admin.audit");

  if (!isSupabaseConfigured()) {
    return { ok: false, error: t("errors.serviceUnavailable") };
  }

  const parsed = fetchAuditLogsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: t("errors.fetchFailed") };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { ok: false, error: t("errors.unauthorized") };
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, role, is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile || !profile.is_active || !canAccessAdmin(profile.role)) {
      return { ok: false, error: t("errors.unauthorized") };
    }

    const { entity, action, actorId, page } = parsed.data;
    const from = (page - 1) * AUDIT_PAGE_SIZE;
    const to = from + AUDIT_PAGE_SIZE - 1;

    let query = supabase
      .from("audit_log")
      .select(
        "id, action, entity, entity_id, actor_id, before, after, created_at, profiles!audit_log_actor_id_fkey(display_name, username, role)",
        { count: "exact" },
      );

    if (entity !== "all") {
      query = query.eq("entity", entity);
    }

    if (actorId !== "all") {
      query = query.eq("actor_id", actorId);
    }

    const escapedAction = escapeIlikePattern(action);
    if (escapedAction.length > 0) {
      query = query.ilike("action", `%${escapedAction}%`);
    }

    const { data, count, error } = await query
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) {
      return { ok: false, error: t("errors.fetchFailed") };
    }

    const items: AuditLogEntry[] = (data ?? []).map((row) => ({
      id: row.id,
      action: row.action,
      entity: row.entity,
      entity_id: row.entity_id,
      actor_id: row.actor_id,
      actor: row.profiles,
      before: redactSensitiveAuditPayload(row.before),
      after: redactSensitiveAuditPayload(row.after),
      created_at: row.created_at,
    }));

    return {
      ok: true,
      items,
      totalCount: count ?? items.length,
      page,
      pageSize: AUDIT_PAGE_SIZE,
    };
  } catch {
    return { ok: false, error: t("errors.fetchFailed") };
  }
}
