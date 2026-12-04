"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import {
  canActorManageRole,
  createUserSchema,
  resetUserPinSchema,
  toggleUserActiveSchema,
  updateUserSchema,
  type AdminUserProfile,
  type AssignableRole,
} from "@/components/features/admin/recruiters/user-schemas";
import { syntheticEmailForUsername } from "@/lib/permissions";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";

type AdminTranslator = Awaited<ReturnType<typeof getTranslations<"admin.recruiters">>>;

type AdminContext =
  | {
      ok: true;
      userId: string;
      actorRole: "admin" | "developer";
      adminClient: ReturnType<typeof createAdminClient>;
    }
  | {
      ok: false;
      error: string;
    };

export type CreateUserActionResult =
  | { ok: true; profile: AdminUserProfile }
  | {
      ok: false;
      error: string;
      fieldErrors?: Partial<Record<"username" | "displayName" | "role" | "pin", string>>;
    };

export type UpdateUserActionResult =
  | { ok: true; profile: AdminUserProfile }
  | {
      ok: false;
      error: string;
      fieldErrors?: Partial<Record<"displayName" | "role", string>>;
    };

export type ToggleUserActiveActionResult =
  { ok: true; profile: AdminUserProfile } | { ok: false; error: string };

export type ResetUserPinActionResult =
  | { ok: true }
  | {
      ok: false;
      error: string;
      fieldErrors?: { pin?: string };
    };

async function requireActiveAdmin(t: AdminTranslator): Promise<AdminContext> {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: false, error: t("errors.serviceUnavailable") };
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

    if (
      profileError ||
      !profile ||
      !profile.is_active ||
      (profile.role !== "admin" && profile.role !== "developer")
    ) {
      return { ok: false, error: t("errors.unauthorized") };
    }

    return {
      ok: true,
      userId: user.id,
      actorRole: profile.role,
      adminClient: createAdminClient(),
    };
  } catch {
    return { ok: false, error: t("errors.serviceUnavailable") };
  }
}

function isDuplicateAuthError(message: string | undefined): boolean {
  if (!message) {
    return false;
  }
  const normalized = message.toLowerCase();
  return (
    normalized.includes("already") ||
    normalized.includes("exists") ||
    normalized.includes("duplicate")
  );
}

/**
 * Creates a new user account (recruiter, viewer, or admin) with synthetic email auth,
 * inserts the matching `profiles` row, rolls back auth on failure, and writes an audit entry.
 */
export async function createUserAccountAction(input: {
  username: string;
  displayName: string;
  role: AssignableRole;
  pin: string;
}): Promise<CreateUserActionResult> {
  const t = await getTranslations("admin.recruiters");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<"username" | "displayName" | "role" | "pin", string>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "username" && !fieldErrors.username) {
        fieldErrors.username = t("validation.usernameInvalid");
      } else if (field === "displayName" && !fieldErrors.displayName) {
        fieldErrors.displayName = t("validation.displayNameInvalid");
      } else if (field === "role" && !fieldErrors.role) {
        fieldErrors.role = t("validation.roleInvalid");
      } else if (field === "pin" && !fieldErrors.pin) {
        fieldErrors.pin = t("validation.pinInvalid");
      }
    }
    return {
      ok: false,
      error: t("validation.summaryTitle"),
      fieldErrors,
    };
  }

  const { username, displayName, role, pin } = parsed.data;
  if (!canActorManageRole(admin.actorRole, role)) {
    return {
      ok: false,
      error: t("errors.unauthorized"),
      fieldErrors: { role: t("errors.unauthorized") },
    };
  }

  const { adminClient, userId: actorId } = admin;

  const { data: existingUsername } = await adminClient
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();

  if (existingUsername) {
    return {
      ok: false,
      error: t("errors.usernameTaken"),
      fieldErrors: { username: t("errors.usernameTaken") },
    };
  }

  const { data: createdAuth, error: authCreateError } = await adminClient.auth.admin.createUser({
    email: syntheticEmailForUsername(username),
    password: pin,
    email_confirm: true,
    user_metadata: {
      display_name: displayName,
      role,
    },
  });

  if (authCreateError || !createdAuth.user) {
    if (isDuplicateAuthError(authCreateError?.message)) {
      return {
        ok: false,
        error: t("errors.usernameTaken"),
        fieldErrors: { username: t("errors.usernameTaken") },
      };
    }
    return { ok: false, error: t("errors.createFailed") };
  }

  const { data: insertedProfile, error: profileInsertError } = await adminClient
    .from("profiles")
    .insert({
      id: createdAuth.user.id,
      username,
      display_name: displayName,
      role,
      is_active: true,
    })
    .select("id, username, display_name, role, avatar_url, is_active, created_at")
    .single();

  if (profileInsertError || !insertedProfile) {
    try {
      await adminClient.auth.admin.deleteUser(createdAuth.user.id);
    } catch {
      // Best-effort rollback of orphaned auth user.
    }

    if (profileInsertError?.code === "23505") {
      return {
        ok: false,
        error: t("errors.usernameTaken"),
        fieldErrors: { username: t("errors.usernameTaken") },
      };
    }

    return { ok: false, error: t("errors.createFailed") };
  }

  await adminClient.from("audit_log").insert({
    actor_id: actorId,
    action: "user.create",
    entity: "profiles",
    entity_id: insertedProfile.id,
    before: null,
    after: {
      id: insertedProfile.id,
      username: insertedProfile.username,
      display_name: insertedProfile.display_name,
      role: insertedProfile.role,
      is_active: insertedProfile.is_active,
    },
  });

  revalidatePath("/admin/recruiters");
  return { ok: true, profile: insertedProfile };
}

/**
 * Updates a user's display name and role while enforcing role hierarchy
 * (`admin` may only manage `recruiter` and `viewer`; `developer` may manage all).
 */
export async function updateUserAccountAction(input: {
  userId: string;
  displayName: string;
  role: AssignableRole;
}): Promise<UpdateUserActionResult> {
  const t = await getTranslations("admin.recruiters");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = updateUserSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<"displayName" | "role", string>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "displayName" && !fieldErrors.displayName) {
        fieldErrors.displayName = t("validation.displayNameInvalid");
      } else if (field === "role" && !fieldErrors.role) {
        fieldErrors.role = t("validation.roleInvalid");
      }
    }
    return {
      ok: false,
      error: t("validation.summaryTitle"),
      fieldErrors,
    };
  }

  const { userId, displayName, role } = parsed.data;
  if (!canActorManageRole(admin.actorRole, role)) {
    return {
      ok: false,
      error: t("errors.unauthorized"),
      fieldErrors: { role: t("errors.unauthorized") },
    };
  }

  const { adminClient, userId: actorId } = admin;

  const { data: existingProfile, error: fetchError } = await adminClient
    .from("profiles")
    .select("id, username, display_name, role")
    .eq("id", userId)
    .maybeSingle();

  if (fetchError || !existingProfile) {
    return { ok: false, error: t("errors.userNotFound") };
  }

  if (!canActorManageRole(admin.actorRole, existingProfile.role)) {
    return { ok: false, error: t("errors.unauthorized") };
  }

  if (!canActorManageRole(admin.actorRole, existingProfile.role)) {
    return { ok: false, error: t("errors.unauthorized") };
  }

  if (userId === actorId && role !== existingProfile.role) {
    return {
      ok: false,
      error: t("errors.cannotChangeOwnRole"),
      fieldErrors: { role: t("errors.cannotChangeOwnRole") },
    };
  }

  const { data: updatedProfile, error: updateError } = await adminClient
    .from("profiles")
    .update({ display_name: displayName, role })
    .eq("id", userId)
    .select("id, username, display_name, role, avatar_url, is_active, created_at")
    .single();

  if (updateError || !updatedProfile) {
    return { ok: false, error: t("errors.updateFailed") };
  }

  await adminClient.auth.admin.updateUserById(userId, {
    user_metadata: {
      display_name: displayName,
      role,
    },
  });

  await adminClient.from("audit_log").insert({
    actor_id: actorId,
    action: "user.update",
    entity: "profiles",
    entity_id: updatedProfile.id,
    before: {
      username: existingProfile.username,
      display_name: existingProfile.display_name,
      role: existingProfile.role,
    },
    after: {
      username: updatedProfile.username,
      display_name: updatedProfile.display_name,
      role: updatedProfile.role,
    },
  });

  revalidatePath("/admin/recruiters");
  return { ok: true, profile: updatedProfile };
}

/**
 * Activates or deactivates a user profile. Prevents an admin from deactivating
 * their own currently authenticated account.
 */
export async function toggleUserActiveAction(input: {
  userId: string;
  isActive: boolean;
}): Promise<ToggleUserActiveActionResult> {
  const t = await getTranslations("admin.recruiters");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = toggleUserActiveSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: t("validation.userIdInvalid") };
  }

  const { userId, isActive } = parsed.data;
  if (userId === admin.userId && !isActive) {
    return { ok: false, error: t("errors.cannotDeactivateSelf") };
  }

  const { adminClient, userId: actorId } = admin;

  const { data: existingProfile, error: fetchError } = await adminClient
    .from("profiles")
    .select("id, username, display_name, role, is_active")
    .eq("id", userId)
    .maybeSingle();

  if (fetchError || !existingProfile) {
    return { ok: false, error: t("errors.userNotFound") };
  }

  if (!canActorManageRole(admin.actorRole, existingProfile.role)) {
    return { ok: false, error: t("errors.unauthorized") };
  }

  const { data: updatedProfile, error: updateError } = await adminClient
    .from("profiles")
    .update({ is_active: isActive })
    .eq("id", userId)
    .select("id, username, display_name, role, avatar_url, is_active, created_at")
    .single();

  if (updateError || !updatedProfile) {
    return { ok: false, error: t("errors.toggleFailed") };
  }

  await adminClient.from("audit_log").insert({
    actor_id: actorId,
    action: "user.toggle_active",
    entity: "profiles",
    entity_id: updatedProfile.id,
    before: {
      username: existingProfile.username,
      is_active: existingProfile.is_active,
    },
    after: {
      username: updatedProfile.username,
      is_active: updatedProfile.is_active,
    },
  });

  revalidatePath("/admin/recruiters");
  return { ok: true, profile: updatedProfile };
}

/**
 * Resets a user's PIN (Supabase Auth password) via service-role admin API and
 * records a sanitized audit entry without storing the PIN.
 */
export async function resetUserPinAction(input: {
  userId: string;
  pin: string;
}): Promise<ResetUserPinActionResult> {
  const t = await getTranslations("admin.recruiters");
  const admin = await requireActiveAdmin(t);

  if (!admin.ok) {
    return { ok: false, error: admin.error };
  }

  const parsed = resetUserPinSchema.safeParse(input);
  if (!parsed.success) {
    const pinIssue = parsed.error.issues.find((issue) => issue.path[0] === "pin");
    if (pinIssue) {
      return {
        ok: false,
        error: t("validation.pinInvalid"),
        fieldErrors: { pin: t("validation.pinInvalid") },
      };
    }
    return { ok: false, error: t("validation.userIdInvalid") };
  }

  const { userId, pin } = parsed.data;
  const { adminClient, userId: actorId } = admin;

  const { data: targetProfile, error: fetchError } = await adminClient
    .from("profiles")
    .select("id, username, role")
    .eq("id", userId)
    .maybeSingle();

  if (fetchError || !targetProfile) {
    return { ok: false, error: t("errors.userNotFound") };
  }

  if (!canActorManageRole(admin.actorRole, targetProfile.role)) {
    return { ok: false, error: t("errors.unauthorized") };
  }

  const { error: resetError } = await adminClient.auth.admin.updateUserById(userId, {
    password: pin,
  });

  if (resetError) {
    return { ok: false, error: t("errors.resetPinFailed") };
  }

  await adminClient.from("audit_log").insert({
    actor_id: actorId,
    action: "user.reset_pin",
    entity: "profiles",
    entity_id: targetProfile.id,
    before: null,
    after: {
      username: targetProfile.username,
      pin_reset: true,
    },
  });

  revalidatePath("/admin/recruiters");
  return { ok: true };
}
