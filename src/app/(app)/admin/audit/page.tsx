import { redirect } from "next/navigation";
import {
  AUDIT_PAGE_SIZE,
  redactSensitiveAuditPayload,
  type AuditActorOption,
  type AuditLogEntry,
} from "@/components/features/admin/audit/audit-schemas";
import { AuditLogViewer } from "@/components/features/admin/audit/audit-log-viewer";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function resolveNonDeveloperRedirect(role: string): string {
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

export default async function AdminAuditPage() {
  if (!isSupabaseConfigured()) {
    redirect("/login");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !profile.is_active) {
    redirect("/login");
  }

  if (profile.role !== "developer") {
    redirect(resolveNonDeveloperRedirect(profile.role));
  }

  const [auditResult, actorsResult] = await Promise.all([
    supabase
      .from("audit_log")
      .select(
        "id, action, entity, entity_id, actor_id, before, after, created_at, profiles!audit_log_actor_id_fkey(display_name, username, role)",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(0, AUDIT_PAGE_SIZE - 1),
    supabase
      .from("profiles")
      .select("id, display_name, username, role")
      .order("display_name", { ascending: true }),
  ]);

  const initialItems: AuditLogEntry[] = (auditResult.data ?? []).map((row) => ({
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

  const actors: AuditActorOption[] = actorsResult.data ?? [];
  const totalCount = auditResult.count ?? initialItems.length;
  const loadError = Boolean(auditResult.error);

  return (
    <AuditLogViewer
      initialItems={initialItems}
      initialTotalCount={totalCount}
      actors={actors}
      loadError={loadError}
    />
  );
}
