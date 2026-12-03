import { describe, expect, it } from "vitest";
import {
  buildTelHref,
  buildWhatsAppHref,
  maskPhone,
  normalizeEgyptPhone,
  normalizePhoneDigits,
} from "./phone";

describe("phone utilities", () => {
  it("converts Arabic-Indic and Eastern Arabic digits to ASCII", () => {
    expect(normalizePhoneDigits("٠١٠١٢٣٤٥٦٧٨")).toBe("01012345678");
    expect(normalizePhoneDigits("۰۱۰۱۲۳۴۵۶۷۸")).toBe("01012345678");
    expect(normalizePhoneDigits("\u200F+٢٠ ١٠-١٢٣٤-٥٦٧٨")).toBe("+20 10-1234-5678");
  });

  it("normalizes Egyptian mobile numbers in local and international formats", () => {
    expect(normalizeEgyptPhone("01012345678")).toEqual({
      valid: true,
      e164: "+201012345678",
      national: "010 12345678",
    });

    expect(normalizeEgyptPhone("+201112345678")).toEqual({
      valid: true,
      e164: "+201112345678",
      national: "011 12345678",
    });

    expect(normalizeEgyptPhone("00201212345678")).toEqual({
      valid: true,
      e164: "+201212345678",
      national: "012 12345678",
    });

    expect(normalizeEgyptPhone("015 5555 5555")).toEqual({
      valid: true,
      e164: "+201555555555",
      national: "015 55555555",
    });

    expect(normalizeEgyptPhone("010-1234-5678")).toEqual({
      valid: true,
      e164: "+201012345678",
      national: "010 12345678",
    });

    expect(normalizeEgyptPhone("(010) 1234-5678")).toEqual({
      valid: true,
      e164: "+201012345678",
      national: "010 12345678",
    });
  });

  it("normalizes Egyptian numbers written with Arabic-Indic and Eastern Arabic digits", () => {
    expect(normalizeEgyptPhone("٠١٠١٢٣٤٥٦٧٨")).toEqual({
      valid: true,
      e164: "+201012345678",
      national: "010 12345678",
    });

    expect(normalizeEgyptPhone("+٢٠ ١١ ١٢٣٤ ٥٦٧٨")).toEqual({
      valid: true,
      e164: "+201112345678",
      national: "011 12345678",
    });

    expect(normalizeEgyptPhone("۰۰۲۰۱۲۱۲۳۴۵۶۷۸")).toEqual({
      valid: true,
      e164: "+201212345678",
      national: "012 12345678",
    });
  });

  it("returns empty or invalid errors appropriately", () => {
    expect(normalizeEgyptPhone("")).toEqual({ valid: false, error: "empty" });
    expect(normalizeEgyptPhone("   \u200F  ")).toEqual({ valid: false, error: "empty" });

    expect(normalizeEgyptPhone("12345")).toEqual({ valid: false, error: "invalid" });
    expect(normalizeEgyptPhone("01012345678abc")).toEqual({ valid: false, error: "invalid" });
    expect(normalizeEgyptPhone("01012345678+")).toEqual({ valid: false, error: "invalid" });
    expect(normalizeEgyptPhone("not-a-phone")).toEqual({ valid: false, error: "invalid" });
    expect(normalizeEgyptPhone("+20101234567890")).toEqual({ valid: false, error: "invalid" });
  });

  it("builds tel and WhatsApp hrefs", () => {
    expect(buildTelHref("+201012345678")).toBe("tel:+201012345678");
    expect(buildWhatsAppHref("+201012345678")).toBe("https://wa.me/201012345678");
  });

  it("masks phone numbers without exposing middle digits", () => {
    const masked = maskPhone("+201012345678");
    expect(masked).toBe("+201*******78");
    expect(masked).not.toContain("123456");
    expect(maskPhone("")).toBe("");
    expect(maskPhone("1234")).toBe("****");
    expect(maskPhone("+20123")).toBe("+2**23");
  });
});
