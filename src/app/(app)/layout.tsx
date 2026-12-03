import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/features/shell/app-shell";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AuthenticatedAppLayout({ children }: { children: ReactNode }) {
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
    .select("id, username, display_name, role, avatar_url, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !profile.is_active) {
    redirect("/login");
  }

  return (
    <AppShell
      user={{
        id: profile.id,
        username: profile.username,
        display_name: profile.display_name,
        role: profile.role,
        avatar_url: profile.avatar_url,
      }}
    >
      {children}
    </AppShell>
  );
}
