import { redirect } from "next/navigation";
import { BehaviorRatingsManager } from "@/components/features/admin/recruiters/behavior-ratings-manager";
import {
  getCairoMonthKey,
  getRecentCairoMonths,
  RECENT_MONTHS_COUNT,
  resolveMonthParam,
} from "@/components/features/admin/recruiters/behavior-schemas";
import { canAccessAdmin, getHomeRouteForRole } from "@/lib/permissions";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface AdminBehaviorRatingsPageProps {
  searchParams: Promise<{
    month?: string | string[];
  }>;
}

export default async function AdminBehaviorRatingsPage({
  searchParams,
}: AdminBehaviorRatingsPageProps) {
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

  const resolvedSearchParams = await searchParams;
  const now = new Date();
  const currentMonthKey = getCairoMonthKey(now);
  const { monthKey, monthDate } = resolveMonthParam(resolvedSearchParams.month, now);
  const monthOptions = getRecentCairoMonths(RECENT_MONTHS_COUNT, now, monthKey);

  const [recruitersResult, ratingsResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url")
      .eq("role", "recruiter")
      .eq("is_active", true)
      .order("display_name", { ascending: true }),
    supabase
      .from("behavior_ratings")
      .select("id, recruiter_id, month, score, note, rated_by, created_at")
      .eq("month", monthDate),
  ]);

  const loadError = Boolean(recruitersResult.error || ratingsResult.error);

  return (
    <BehaviorRatingsManager
      monthKey={monthKey}
      monthDate={monthDate}
      currentMonthKey={currentMonthKey}
      monthOptions={monthOptions}
      recruiters={recruitersResult.data ?? []}
      initialRatings={ratingsResult.data ?? []}
      loadError={loadError}
    />
  );
}
