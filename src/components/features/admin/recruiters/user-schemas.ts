import { z } from "zod";
import type { Tables } from "@/types/database.types";

export const ASSIGNABLE_ROLES = ["recruiter", "viewer", "admin"] as const;

export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export const USERNAME_REGEX = /^[a-z0-9._-]{3,32}$/;
export const PIN_REGEX = /^\d{6,}$/;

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

export const createUserSchema = z.object({
  username: z.string().trim().toLowerCase().regex(USERNAME_REGEX, "usernameInvalid"),
  displayName: z.string().trim().min(2, "displayNameInvalid").max(80, "displayNameInvalid"),
  role: z.enum(ASSIGNABLE_ROLES, { message: "roleInvalid" }),
  pin: z
    .string()
    .transform((val) => normalizePinDigits(val).trim())
    .pipe(z.string().regex(PIN_REGEX, "pinInvalid")),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;

export const toggleUserActiveSchema = z.object({
  userId: z.string().uuid("userIdInvalid"),
  isActive: z.boolean(),
});

export type ToggleUserActiveInput = z.infer<typeof toggleUserActiveSchema>;

export const resetUserPinSchema = z.object({
  userId: z.string().uuid("userIdInvalid"),
  pin: z
    .string()
    .transform((val) => normalizePinDigits(val).trim())
    .pipe(z.string().regex(PIN_REGEX, "pinInvalid")),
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
