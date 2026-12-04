import { describe, expect, it } from "vitest";
import {
  canActorManageRole,
  createUserSchema,
  normalizePinDigits,
  resetUserPinSchema,
  sortProfilesByStatusAndDate,
  toggleUserActiveSchema,
  updateUserSchema,
  type AdminUserProfile,
} from "./user-schemas";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("admin user schemas", () => {
  it("normalizes Arabic-Indic and Eastern Arabic digits while preserving letters and symbols", () => {
    expect(normalizePinDigits("١٢٣٤٥٦")).toBe("123456");
    expect(normalizePinDigits("۱۲۳۴۵۶")).toBe("123456");
    expect(normalizePinDigits("Aqua@١٢٣!")).toBe("Aqua@123!");
  });

  it("validates and normalizes createUserSchema inputs including alphanumeric passwords", () => {
    const result = createUserSchema.safeParse({
      username: "  Sara.Mahmoud_1 ",
      displayName: "  سارة محمود  ",
      role: "recruiter",
      pin: " Aqua@١٢٣ ",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        username: "sara.mahmoud_1",
        displayName: "سارة محمود",
        role: "recruiter",
        pin: "Aqua@123",
      });
    }
  });

  it("accepts all four roles and passwords from 6 to 72 characters", () => {
    for (const role of ["recruiter", "viewer", "admin", "developer"] as const) {
      const result = createUserSchema.safeParse({
        username: "user-01",
        displayName: "Test User",
        role,
        pin: "Pass!123",
      });
      expect(result.success).toBe(true);
    }

    const maxLen = createUserSchema.safeParse({
      username: "user-02",
      displayName: "Max Password",
      role: "developer",
      pin: "A".repeat(72),
    });
    expect(maxLen.success).toBe(true);
  });

  it("rejects invalid usernames, display names, roles, and passwords outside 6-72 chars", () => {
    const badUsername = createUserSchema.safeParse({
      username: "ab",
      displayName: "Valid Name",
      role: "recruiter",
      pin: "123456",
    });
    expect(badUsername.success).toBe(false);
    if (!badUsername.success) {
      expect(badUsername.error.issues[0]?.message).toBe("usernameInvalid");
    }

    const spacesUsername = createUserSchema.safeParse({
      username: "sara ali",
      displayName: "Valid Name",
      role: "recruiter",
      pin: "123456",
    });
    expect(spacesUsername.success).toBe(false);

    const shortName = createUserSchema.safeParse({
      username: "sara.m",
      displayName: "أ",
      role: "viewer",
      pin: "123456",
    });
    expect(shortName.success).toBe(false);
    if (!shortName.success) {
      expect(shortName.error.issues[0]?.message).toBe("displayNameInvalid");
    }

    const longName = createUserSchema.safeParse({
      username: "sara.m",
      displayName: "a".repeat(81),
      role: "viewer",
      pin: "123456",
    });
    expect(longName.success).toBe(false);

    const badRole = createUserSchema.safeParse({
      username: "sara.m",
      displayName: "سارة محمود",
      role: "manager",
      pin: "123456",
    });
    expect(badRole.success).toBe(false);
    if (!badRole.success) {
      expect(badRole.error.issues[0]?.message).toBe("roleInvalid");
    }

    for (const badPassword of ["", "12345", "     ", "A".repeat(73)]) {
      const res = createUserSchema.safeParse({
        username: "sara.m",
        displayName: "سارة محمود",
        role: "recruiter",
        pin: badPassword,
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0]?.message).toBe("pinInvalid");
      }
    }
  });

  it("validates updateUserSchema and role management hierarchy", () => {
    const valid = updateUserSchema.safeParse({
      userId: VALID_UUID,
      displayName: "أحمد علي",
      role: "admin",
    });
    expect(valid.success).toBe(true);

    expect(canActorManageRole("developer", "developer")).toBe(true);
    expect(canActorManageRole("developer", "admin")).toBe(true);
    expect(canActorManageRole("admin", "recruiter")).toBe(true);
    expect(canActorManageRole("admin", "viewer")).toBe(true);
    expect(canActorManageRole("admin", "admin")).toBe(false);
    expect(canActorManageRole("admin", "developer")).toBe(false);
  });

  it("validates toggleUserActiveSchema", () => {
    expect(toggleUserActiveSchema.safeParse({ userId: VALID_UUID, isActive: false }).success).toBe(
      true,
    );

    const badUuid = toggleUserActiveSchema.safeParse({ userId: "not-a-uuid", isActive: true });
    expect(badUuid.success).toBe(false);
    if (!badUuid.success) {
      expect(badUuid.error.issues[0]?.message).toBe("userIdInvalid");
    }
  });

  it("validates resetUserPinSchema with alphanumeric passwords and Arabic numeral normalization", () => {
    const res = resetUserPinSchema.safeParse({ userId: VALID_UUID, pin: "Aqua#٩٨٧" });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.pin).toBe("Aqua#987");
    }

    const badPin = resetUserPinSchema.safeParse({ userId: VALID_UUID, pin: "1234" });
    expect(badPin.success).toBe(false);
    if (!badPin.success) {
      expect(badPin.error.issues[0]?.message).toBe("pinInvalid");
    }
  });

  it("sorts active profiles first and newest created_at descending", () => {
    const profiles: AdminUserProfile[] = [
      {
        id: "1",
        username: "inactive_new",
        display_name: "Inactive New",
        role: "recruiter",
        avatar_url: null,
        is_active: false,
        created_at: "2026-12-03T12:00:00Z",
      },
      {
        id: "2",
        username: "active_old",
        display_name: "Active Old",
        role: "recruiter",
        avatar_url: null,
        is_active: true,
        created_at: "2026-12-01T12:00:00Z",
      },
      {
        id: "3",
        username: "active_new",
        display_name: "Active New",
        role: "viewer",
        avatar_url: null,
        is_active: true,
        created_at: "2026-12-02T12:00:00Z",
      },
    ];

    const sorted = sortProfilesByStatusAndDate(profiles);
    expect(sorted.map((p) => p.id)).toEqual(["3", "2", "1"]);
  });
});
