import { redirect } from "next/navigation";
import { RecruitersManager } from "@/components/features/admin/recruiters/recruiters-manager";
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

export default async function AdminRecruitersPage() {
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

  let query = supabase
    .from("profiles")
    .select("id, username, display_name, role, avatar_url, is_active, created_at");

  if (!isDeveloper) {
    query = query.neq("role", "developer");
  }

  const { data: profiles, error: profilesError } = await query
    .order("is_active", { ascending: false })
    .order("created_at", { ascending: false });

  return (
    <RecruitersManager
      currentUserId={user.id}
      isDeveloper={isDeveloper}
      initialProfiles={profiles ?? []}
      loadError={Boolean(profilesError)}
    />
  );
}
