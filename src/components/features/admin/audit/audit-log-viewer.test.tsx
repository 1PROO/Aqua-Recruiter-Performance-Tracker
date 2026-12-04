import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import adminAr from "../../../../../messages/admin.ar.json";
import commonAr from "../../../../../messages/common.ar.json";
import uiAr from "../../../../../messages/ui.ar.json";
import { fetchAuditLogsAction } from "@/app/(app)/admin/audit/actions";
import { AuditLogViewer } from "./audit-log-viewer";
import type { AuditActorOption, AuditLogEntry } from "./audit-schemas";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/app/(app)/admin/audit/actions", () => ({
  fetchAuditLogsAction: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const messages = {
  ...commonAr,
  ...uiAr,
  ...adminAr,
};

const sampleActors: AuditActorOption[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    display_name: "أحمد محمد",
    username: "ahmed",
    role: "admin",
  },
];

const sampleEntries: AuditLogEntry[] = [
  {
    id: "audit-1",
    action: "request.create",
    entity: "hiring_requests",
    entity_id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
    actor_id: "11111111-1111-4111-8111-111111111111",
    actor: {
      display_name: "أحمد محمد",
      username: "ahmed",
      role: "admin",
    },
    before: null,
    after: {
      department: "الصيانة",
      headcount: 5,
      phone_e164: "+201012345678",
    },
    created_at: "2026-12-03T12:00:00Z",
  },
  {
    id: "audit-2",
    action: "user.reset_pin",
    entity: "profiles",
    entity_id: "22222222-3333-4444-8555-666666666666",
    actor_id: "33333333-3333-4333-8333-333333333333",
    actor: {
      display_name: "عمر المطور",
      username: "omar.dev",
      role: "developer",
    },
    before: null,
    after: { username: "sara", pin_reset: true },
    created_at: "2026-12-03T10:00:00Z",
  },
  {
    id: "audit-3",
    action: "user.update",
    entity: "profiles",
    entity_id: "44444444-4444-4444-8444-444444444444",
    actor_id: null,
    actor: null,
    before: null,
    after: { username: "sara", role: "recruiter" },
    created_at: "2026-12-03T09:00:00Z",
  },
];

function renderViewer(
  entries: AuditLogEntry[] = sampleEntries,
  totalCount = entries.length,
  loadError = false,
) {
  return render(
    <NextIntlClientProvider locale="ar" messages={messages}>
      <AuditLogViewer
        initialItems={entries}
        initialTotalCount={totalCount}
        actors={sampleActors}
        loadError={loadError}
      />
    </NextIntlClientProvider>,
  );
}

describe("AuditLogViewer", () => {
  it("renders audit entries in Arabic and opens details Drawer with redacted phones", () => {
    renderViewer();

    expect(screen.getByRole("heading", { name: "سجل المراجعة" })).toBeTruthy();
    expect(screen.getAllByText("فتح طلب توظيف").length).toBeGreaterThan(0);
    expect(screen.getAllByText("مطوّر النظام").length).toBeGreaterThan(0);
    expect(screen.getAllByText("النظام").length).toBeGreaterThan(0);

    const detailButtons = screen.getAllByRole("button", { name: "عرض التفاصيل" });
    fireEvent.click(detailButtons[0]!);

    expect(screen.getByRole("heading", { name: "تفاصيل سجل المراجعة" })).toBeTruthy();
    expect(screen.getByText(/"department": "الصيانة"/)).toBeTruthy();
    expect(screen.queryByText(/01012345678/)).toBeNull();
    expect(screen.getByText(/\[REDACTED\]/)).toBeTruthy();
  });

  it("triggers paginated fetch on Next button click", async () => {
    vi.mocked(fetchAuditLogsAction).mockResolvedValue({
      ok: true,
      items: [sampleEntries[1]!],
      totalCount: 30,
      page: 2,
      pageSize: 25,
    });

    renderViewer(sampleEntries, 30);

    expect(screen.getByText("صفحة 1 من 2")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "التالي" }));

    await waitFor(() => {
      expect(fetchAuditLogsAction).toHaveBeenCalledWith({
        entity: "all",
        action: "",
        actorId: "all",
        page: 2,
      });
    });

    expect(screen.getByText("صفحة 2 من 2")).toBeTruthy();
  });

  it("renders empty state and load error alert", () => {
    renderViewer([], 0, false);
    expect(screen.getByText("لا توجد سجلات مراجعة بعد")).toBeTruthy();

    cleanup();
    renderViewer([], 0, true);
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText("تعذر تحميل سجل المراجعة")).toBeTruthy();
  });
});
