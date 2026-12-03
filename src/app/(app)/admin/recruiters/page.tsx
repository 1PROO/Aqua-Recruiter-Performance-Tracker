import { redirect } from "next/navigation";
import { RecruitersManager } from "@/components/features/admin/recruiters/recruiters-manager";
import { canAccessAdmin, getHomeRouteForRole } from "@/lib/permissions";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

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

  if (!canAccessAdmin(profile.role)) {
    redirect(getHomeRouteForRole(profile?.role));
  }

  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id, username, display_name, role, avatar_url, is_active, created_at")
    .order("is_active", { ascending: false })
    .order("created_at", { ascending: false });

  return (
    <RecruitersManager
      currentUserId={user.id}
      initialProfiles={profiles ?? []}
      loadError={Boolean(profilesError)}
    />
  );
}
