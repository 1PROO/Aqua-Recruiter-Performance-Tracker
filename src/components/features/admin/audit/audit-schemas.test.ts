import { describe, expect, it } from "vitest";
import {
  AUDIT_PAGE_SIZE,
  escapeIlikePattern,
  fetchAuditLogsSchema,
  formatAuditJson,
  formatEntityIdPreview,
  redactSensitiveAuditPayload,
} from "./audit-schemas";

describe("admin audit schemas and redaction helpers", () => {
  it("validates fetchAuditLogsSchema defaults and filters", () => {
    const defaults = fetchAuditLogsSchema.safeParse({});
    expect(defaults.success).toBe(true);
    if (defaults.success) {
      expect(defaults.data).toEqual({
        entity: "all",
        action: "",
        actorId: "all",
        page: 1,
      });
    }

    const valid = fetchAuditLogsSchema.safeParse({
      entity: "hiring_requests",
      action: "request.",
      actorId: "11111111-1111-4111-8111-111111111111",
      page: 3,
    });
    expect(valid.success).toBe(true);

    expect(fetchAuditLogsSchema.safeParse({ actorId: "not-a-uuid" }).success).toBe(false);
    expect(fetchAuditLogsSchema.safeParse({ page: 0 }).success).toBe(false);
    expect(AUDIT_PAGE_SIZE).toBe(25);
  });

  it("masks phone_e164, phone_raw, PINs, and inline phone numbers recursively", () => {
    const payload = {
      id: "cand-1",
      phone_e164: "+201012345678",
      phone_raw: "01012345678",
      pin: "123456",
      nested: {
        note: "Call back 01234567890 or +201555555555",
        phones: [{ phone: "01112345678" }],
      },
      stage: "contacted",
    };

    const redacted = redactSensitiveAuditPayload(payload);
    expect(redacted).toEqual({
      id: "cand-1",
      phone_e164: "[REDACTED]",
      phone_raw: "[REDACTED]",
      pin: "[REDACTED]",
      nested: {
        note: "Call back [REDACTED] or [REDACTED]",
        phones: [{ phone: "[REDACTED]" }],
      },
      stage: "contacted",
    });

    const formatted = formatAuditJson(payload);
    expect(formatted).not.toContain("01012345678");
    expect(formatted).not.toContain("01234567890");
    expect(formatted).not.toContain("+201555555555");
    expect(formatted).not.toContain("123456");
    expect(formatAuditJson(null)).toBe("");
  });

  it("formats entity ID previews and escapes ILIKE wildcards", () => {
    expect(formatEntityIdPreview("11111111-2222-4333-8444-555555555555")).toBe("11111111");
    expect(formatEntityIdPreview(null)).toBe("—");
    expect(escapeIlikePattern("  100%_test\\  ")).toBe("100\\%\\_test\\\\");
  });
});
