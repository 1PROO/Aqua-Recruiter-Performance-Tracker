"use server";

import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import {
  getLockoutWindowStartIso,
  isLockoutExceeded,
  loginSchema,
} from "@/components/features/auth/login-schema";
import { getHomeRouteForRole, syntheticEmailForUsername } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

export type SignInState = {
  error?: string;
  fieldErrors?: {
    username?: string;
    pin?: string;
  };
} | null;

/**
 * Authenticates a user by username + password or numeric PIN using synthetic internal emails,
 * enforcing a 5-failure / 15-minute lockout before calling Supabase Auth.
 */
export async function signInAction(
  _prevState: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const t = await getTranslations("auth");

  const rawUsername = formData.get("username");
  const rawPin = formData.get("pin");

  const parsed = loginSchema.safeParse({
    username: typeof rawUsername === "string" ? rawUsername : "",
    pin: typeof rawPin === "string" ? rawPin : "",
  });

  if (!parsed.success) {
    const fieldErrors: { username?: string; pin?: string } = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "username" && !fieldErrors.username) {
        fieldErrors.username = t("usernameRequired");
      }
      if (field === "pin" && !fieldErrors.pin) {
        fieldErrors.pin = t("pinInvalid");
      }
    }
    return { fieldErrors };
  }

  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { error: t("serviceUnavailable") };
  }

  const normalizedUsername = parsed.data.username.trim().toLowerCase();
  let destination: string | null = null;

  try {
    const adminClient = createAdminClient();
    const { count, error: countError } = await adminClient
      .from("login_attempts")
      .select("id", { count: "exact", head: true })
      .eq("username", normalizedUsername)
      .eq("success", false)
      .gte("attempted_at", getLockoutWindowStartIso());

    if (countError) {
      return { error: t("serviceUnavailable") };
    }

    if (isLockoutExceeded(count)) {
      return { error: t("accountLocked") };
    }

    const supabase = await createClient();
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: syntheticEmailForUsername(normalizedUsername),
      password: parsed.data.pin,
    });

    const authSucceeded = !signInError && Boolean(signInData.user);

    await adminClient.from("login_attempts").insert({
      username: normalizedUsername,
      success: authSucceeded,
    });

    if (!authSucceeded || !signInData.user) {
      return { error: t("invalidCredentials") };
    }

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("role, is_active")
      .eq("id", signInData.user.id)
      .maybeSingle();

    if (profileError || !profile || !profile.is_active) {
      await supabase.auth.signOut();
      return { error: t("accountInactive") };
    }

    destination = getHomeRouteForRole(profile.role);
  } catch {
    return { error: t("serviceUnavailable") };
  }

  redirect(destination);
}

/** Signs out the current user and returns to `/login`. */
export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
