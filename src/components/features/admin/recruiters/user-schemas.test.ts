import { describe, expect, it } from "vitest";
import {
  createUserSchema,
  normalizePinDigits,
  resetUserPinSchema,
  sortProfilesByStatusAndDate,
  toggleUserActiveSchema,
  type AdminUserProfile,
} from "./user-schemas";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("admin user schemas", () => {
  it("normalizes Arabic-Indic and Eastern Arabic PIN digits", () => {
    expect(normalizePinDigits("١٢٣٤٥٦")).toBe("123456");
    expect(normalizePinDigits("۱۲۳۴۵۶")).toBe("123456");
    expect(normalizePinDigits("12٣4۵6")).toBe("123456");
  });

  it("validates and normalizes createUserSchema inputs", () => {
    const result = createUserSchema.safeParse({
      username: "  Sara.Mahmoud_1 ",
      displayName: "  سارة محمود  ",
      role: "recruiter",
      pin: " ١٢٣٤٥٦ ",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        username: "sara.mahmoud_1",
        displayName: "سارة محمود",
        role: "recruiter",
        pin: "123456",
      });
    }
  });

  it("accepts all three roles and longer numeric PINs", () => {
    for (const role of ["recruiter", "viewer", "admin"] as const) {
      const result = createUserSchema.safeParse({
        username: "user-01",
        displayName: "Test User",
        role,
        pin: "12345678",
      });
      expect(result.success).toBe(true);
    }
  });

  it("rejects invalid usernames, display names, roles, and PINs", () => {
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

    for (const badPin of ["", "12345", "12345a", "abcdef"]) {
      const res = createUserSchema.safeParse({
        username: "sara.m",
        displayName: "سارة محمود",
        role: "recruiter",
        pin: badPin,
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0]?.message).toBe("pinInvalid");
      }
    }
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

  it("validates resetUserPinSchema with Arabic numeral normalization", () => {
    const res = resetUserPinSchema.safeParse({ userId: VALID_UUID, pin: "٩٨٧٦٥٤" });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.pin).toBe("987654");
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
