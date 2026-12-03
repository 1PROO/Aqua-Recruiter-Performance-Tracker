import { describe, expect, it } from "vitest";
import {
  getLockoutWindowStartIso,
  isLockoutExceeded,
  LOCKOUT_MAX_FAILURES,
  LOCKOUT_WINDOW_MINUTES,
  loginSchema,
} from "./login-schema";

describe("login schema and lockout helpers", () => {
  it("accepts valid username and 6+ digit PIN including Arabic-Indic digits", () => {
    const ascii = loginSchema.safeParse({ username: "  Ahmed  ", pin: "123456" });
    expect(ascii.success).toBe(true);
    if (ascii.success) {
      expect(ascii.data.username).toBe("Ahmed");
      expect(ascii.data.pin).toBe("123456");
    }

    const arabic = loginSchema.safeParse({ username: "sara", pin: "١٢٣٤٥٦" });
    expect(arabic.success).toBe(true);
    if (arabic.success) {
      expect(arabic.data.pin).toBe("123456");
    }
  });

  it("rejects empty usernames and invalid or short PINs", () => {
    const emptyUser = loginSchema.safeParse({ username: "   ", pin: "123456" });
    expect(emptyUser.success).toBe(false);
    if (!emptyUser.success) {
      expect(emptyUser.error.issues[0]?.message).toBe("usernameRequired");
    }

    for (const badPin of ["", "12345", "abcdef", "12345a"]) {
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
