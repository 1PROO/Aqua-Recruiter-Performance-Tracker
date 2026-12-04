import { describe, expect, it } from "vitest";
import {
  getLockoutWindowStartIso,
  isLockoutExceeded,
  LOCKOUT_MAX_FAILURES,
  LOCKOUT_WINDOW_MINUTES,
  loginSchema,
  normalizePinDigits,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "./login-schema";

describe("login schema and lockout helpers", () => {
  it("normalizes only Arabic-Indic and Persian digits while preserving letters and symbols", () => {
    expect(normalizePinDigits("١٢٣٤٥٦")).toBe("123456");
    expect(normalizePinDigits("۱۲۳۴۵۶")).toBe("123456");
    expect(normalizePinDigits("Admin@١٢٣")).toBe("Admin@123");
    expect(normalizePinDigits("Pass#2026!")).toBe("Pass#2026!");
  });

  it("accepts valid username and 6-72 char alphanumeric password or numeric PIN", () => {
    const numericPin = loginSchema.safeParse({ username: "  Ahmed  ", pin: "123456" });
    expect(numericPin.success).toBe(true);
    if (numericPin.success) {
      expect(numericPin.data.username).toBe("Ahmed");
      expect(numericPin.data.pin).toBe("123456");
    }

    const arabicPin = loginSchema.safeParse({ username: "sara", pin: "١٢٣٤٥٦" });
    expect(arabicPin.success).toBe(true);
    if (arabicPin.success) {
      expect(arabicPin.data.pin).toBe("123456");
    }

    const alphanumericPassword = loginSchema.safeParse({
      username: "dev_lead",
      pin: "Admin@12345",
    });
    expect(alphanumericPassword.success).toBe(true);
    if (alphanumericPassword.success) {
      expect(alphanumericPassword.data.pin).toBe("Admin@12345");
    }

    const maxBoundary = loginSchema.safeParse({
      username: "dev_lead",
      pin: "a".repeat(PASSWORD_MAX_LENGTH),
    });
    expect(maxBoundary.success).toBe(true);
  });

  it("rejects empty usernames and passwords shorter than 6 or longer than 72 chars", () => {
    expect(PASSWORD_MIN_LENGTH).toBe(6);
    expect(PASSWORD_MAX_LENGTH).toBe(72);

    const emptyUser = loginSchema.safeParse({ username: "   ", pin: "123456" });
    expect(emptyUser.success).toBe(false);
    if (!emptyUser.success) {
      expect(emptyUser.error.issues[0]?.message).toBe("usernameRequired");
    }

    for (const badPin of ["", "     ", "12345", "abcde", "a".repeat(PASSWORD_MAX_LENGTH + 1)]) {
      const res = loginSchema.safeParse({ username: "ahmed", pin: badPin });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.error.issues[0]?.message).toBe("pinInvalid");
      }
    }
  });

  it("enforces 5-failure / 15-minute lockout threshold", () => {
    expect(LOCKOUT_MAX_FAILURES).toBe(5);
    expect(LOCKOUT_WINDOW_MINUTES).toBe(15);

    expect(isLockoutExceeded(null)).toBe(false);
    expect(isLockoutExceeded(undefined)).toBe(false);
    expect(isLockoutExceeded(0)).toBe(false);
    expect(isLockoutExceeded(4)).toBe(false);
    expect(isLockoutExceeded(5)).toBe(true);
    expect(isLockoutExceeded(8)).toBe(true);

    const now = Date.UTC(2026, 0, 15, 12, 30, 0);
    expect(getLockoutWindowStartIso(now)).toBe("2026-01-15T12:15:00.000Z");
  });
});
