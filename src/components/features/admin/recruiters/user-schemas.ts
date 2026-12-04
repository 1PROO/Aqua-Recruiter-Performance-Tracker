import { z } from "zod";
import type { Tables } from "@/types/database.types";

export const ASSIGNABLE_ROLES = ["recruiter", "viewer", "admin", "developer"] as const;
export const ADMIN_ASSIGNABLE_ROLES = ["recruiter", "viewer"] as const;

export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export const USERNAME_REGEX = /^[a-z0-9._-]{3,32}$/;
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 72;

export type AdminUserProfile = Pick<
  Tables<"profiles">,
  "id" | "username" | "display_name" | "role" | "avatar_url" | "is_active" | "created_at"
>;

/** Converts Arabic-Indic (٠-٩) and Eastern Arabic (۰-۹) digits to Western ASCII 0-9. */
export function normalizePinDigits(raw: string): string {
  return raw
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
}

/** Checks whether an actor role is permitted to manage a target role. */
export function canActorManageRole(
  actorRole: AssignableRole,
  targetRole: AssignableRole,
): boolean {
  if (actorRole === "developer") {
    return true;
  }
  if (actorRole === "admin") {
    return targetRole === "recruiter" || targetRole === "viewer";
  }
  return false;
}

const passwordSchema = z
  .string()
  .transform((val) => normalizePinDigits(val).trim())
  .pipe(
    z
      .string()
      .min(PASSWORD_MIN_LENGTH, "pinInvalid")
      .max(PASSWORD_MAX_LENGTH, "pinInvalid"),
  );

export const createUserSchema = z.object({
  username: z.string().trim().toLowerCase().regex(USERNAME_REGEX, "usernameInvalid"),
  displayName: z.string().trim().min(2, "displayNameInvalid").max(80, "displayNameInvalid"),
  role: z.enum(ASSIGNABLE_ROLES, { message: "roleInvalid" }),
  pin: passwordSchema,
});

export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  userId: z.string().uuid("userIdInvalid"),
  displayName: z.string().trim().min(2, "displayNameInvalid").max(80, "displayNameInvalid"),
  role: z.enum(ASSIGNABLE_ROLES, { message: "roleInvalid" }),
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export const toggleUserActiveSchema = z.object({
  userId: z.string().uuid("userIdInvalid"),
  isActive: z.boolean(),
});

export type ToggleUserActiveInput = z.infer<typeof toggleUserActiveSchema>;

export const resetUserPinSchema = z.object({
  userId: z.string().uuid("userIdInvalid"),
  pin: passwordSchema,
});

export type ResetUserPinInput = z.infer<typeof resetUserPinSchema>;

/** Sorts user profiles with active accounts first, then newest created_at descending. */
export function sortProfilesByStatusAndDate(
  profiles: readonly AdminUserProfile[],
): AdminUserProfile[] {
  return [...profiles].sort((a, b) => {
    if (a.is_active !== b.is_active) {
      return a.is_active ? -1 : 1;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}
