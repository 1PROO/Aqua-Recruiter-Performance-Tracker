import { redirect } from "next/navigation";
import {
  fetchCandidateFilterOptions,
  fetchQuickAddOptions,
  searchCandidatesAction,
} from "@/app/(app)/candidates/actions";
import { CandidatesBrowser } from "@/components/features/candidates/candidates-browser";
import { canMutate, canViewPhoneNumbers, isAdmin } from "@/lib/permissions";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function CandidatesPage() {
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

  const allowMutate = canMutate(profile.role);
  const allowPhones = canViewPhoneNumbers(profile.role);
  const showOwner = isAdmin(profile.role) || !allowPhones;

  const [initialResult, filterOptions, quickAddOptions] = await Promise.all([
    searchCandidatesAction({ page: 1 }),
    fetchCandidateFilterOptions(),
    allowMutate ? fetchQuickAddOptions() : Promise.resolve({ requests: [], sources: [] }),
  ]);

  return (
    <CandidatesBrowser
      initialResult={initialResult}
      filterRequests={filterOptions.requests}
      filterSources={filterOptions.sources}
      quickAddRequests={quickAddOptions.requests}
      quickAddSources={quickAddOptions.sources}
      canMutate={allowMutate}
      canViewPhones={allowPhones}
      showOwner={showOwner}
    />
  );
}
