import { redirect } from "next/navigation";
import {
  parseSettingsRows,
  sortJobFamilies,
  type JobCatalogItem,
  type JobFamilyItem,
  type SourceCatalogItem,
} from "@/components/features/admin/settings/settings-schemas";
import { SettingsManager } from "@/components/features/admin/settings/settings-manager";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function resolveNonAdminRedirect(role: string): string {
  switch (role) {
    case "viewer":
      return "/leaderboard";
    case "recruiter":
      return "/home";
    default:
      return "/login";
  }
}

export default async function AdminSettingsPage() {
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

  if (profile.role !== "admin" && profile.role !== "developer") {
    redirect(resolveNonAdminRedirect(profile.role));
  }

  const isDeveloper = profile.role === "developer";

  const [settingsResult, familiesResult, jobsResult, sourcesResult] = await Promise.all([
    supabase.from("settings").select("key, value"),
    supabase
      .from("job_families")
      .select("id, name_ar, name_en, sort_order, created_at")
      .order("sort_order", { ascending: true })
      .order("name_ar", { ascending: true }),
    supabase
      .from("jobs")
      .select(
        "id, title_ar, title_en, family_id, level, decision_track, volume_type, is_active, created_at",
      )
      .order("title_ar", { ascending: true }),
    supabase
      .from("sources")
      .select("id, name_ar, name_en, is_active, created_at")
      .order("name_ar", { ascending: true }),
  ]);

  const initialSettings = parseSettingsRows(settingsResult.data ?? []);
  const initialFamilies: JobFamilyItem[] = sortJobFamilies(familiesResult.data ?? []);
  const initialJobs: JobCatalogItem[] = jobsResult.data ?? [];
  const initialSources: SourceCatalogItem[] = sourcesResult.data ?? [];

  const loadError = Boolean(
    settingsResult.error || familiesResult.error || jobsResult.error || sourcesResult.error,
  );

  return (
    <SettingsManager
      isDeveloper={isDeveloper}
      initialSettings={initialSettings}
      initialFamilies={initialFamilies}
      initialJobs={initialJobs}
      initialSources={initialSources}
      loadError={loadError}
    />
  );
}
