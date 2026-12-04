import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import adminAr from "../../../../../messages/admin.ar.json";
import commonAr from "../../../../../messages/common.ar.json";
import uiAr from "../../../../../messages/ui.ar.json";
import {
  bulkConfirmPendingAction,
  confirmPendingAction,
} from "@/app/(app)/admin/pending/actions";
import { PendingQueueView } from "./pending-queue-view";
import type { GroupedPendingQueue } from "./pending-schemas";

const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
}));

vi.mock("@/app/(app)/admin/pending/actions", () => ({
  confirmPendingAction: vi.fn(),
  bulkConfirmPendingAction: vi.fn(),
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

const sampleQueue: GroupedPendingQueue = {
  awaiting_manager: [
    {
      id: "11111111-1111-4111-8111-111111111111",
      fullName: "أحمد سمير",
      stage: "sent_to_manager",
      stageChangedAt: "2026-12-01T10:00:00Z",
      createdAt: "2026-11-29T10:00:00Z",
      requestId: "req-1",
      jobTitleAr: "محاسب",
      jobTitleEn: "Accountant",
      department: "المالية",
      ownerId: "rec-1",
      ownerName: "سارة محمود",
      waitingDays: 3,
      employment: null,
    },
  ],
  awaiting_contract: [
    {
      id: "22222222-2222-4222-8222-222222222222",
      fullName: null,
      stage: "accepted",
      stageChangedAt: "2026-12-02T10:00:00Z",
      createdAt: "2026-11-30T10:00:00Z",
      requestId: "req-2",
      jobTitleAr: "فني صيانة",
      jobTitleEn: "Maintenance Technician",
      department: "الصيانة",
      ownerId: "rec-2",
      ownerName: "كريم طارق",
      waitingDays: 2,
      employment: null,
    },
  ],
  awaiting_training: [
    {
      id: "33333333-3333-4333-8333-333333333333",
      fullName: "محمود عادل",
      stage: "contract_signed",
      stageChangedAt: "2026-12-01T10:00:00Z",
      createdAt: "2026-11-28T10:00:00Z",
      requestId: "req-2",
      jobTitleAr: "فني صيانة",
      jobTitleEn: "Maintenance Technician",
      department: "الصيانة",
      ownerId: "rec-2",
      ownerName: "كريم طارق",
      waitingDays: 3,
      employment: {
        contractSignedAt: "2026-12-01T10:00:00Z",
        trainingStatus: "pending",
        trainingAt: null,
        workStartedAt: null,
        retentionDueAt: null,
        retentionStatus: "pending",
      },
    },
  ],
  awaiting_work_start: [
    {
      id: "44444444-4444-4444-8444-444444444444",
      fullName: "يوسف حسن",
      stage: "training_attended",
      stageChangedAt: "2026-12-02T10:00:00Z",
      createdAt: "2026-11-27T10:00:00Z",
      requestId: "req-2",
      jobTitleAr: "فني صيانة",
      jobTitleEn: "Maintenance Technician",
      department: "الصيانة",
      ownerId: "rec-2",
      ownerName: "كريم طارق",
      waitingDays: 2,
      employment: {
        contractSignedAt: "2026-12-01T10:00:00Z",
        trainingStatus: "attended",
        trainingAt: "2026-12-02T10:00:00Z",
        workStartedAt: null,
        retentionDueAt: null,
        retentionStatus: "pending",
      },
    },
  ],
  retention_due: [
    {
      id: "55555555-5555-4555-8555-555555555555",
      fullName: "مصطفى نبيل",
      stage: "working",
      stageChangedAt: "2026-11-01T10:00:00Z",
      createdAt: "2026-10-25T10:00:00Z",
      requestId: "req-3",
      jobTitleAr: "مندوب تحصيل",
      jobTitleEn: "Collector",
      department: "التحصيل",
      ownerId: "rec-1",
      ownerName: "سارة محمود",
      waitingDays: 3,
      employment: {
        contractSignedAt: "2026-10-28T10:00:00Z",
        trainingStatus: "attended",
        trainingAt: "2026-10-30T10:00:00Z",
        workStartedAt: "2026-11-01T10:00:00Z",
        retentionDueAt: "2026-12-01T10:00:00Z",
        retentionStatus: "pending",
      },
    },
  ],
};

function renderQueue(queue: GroupedPendingQueue = sampleQueue, loadError = false) {
  return render(
    <NextIntlClientProvider locale="ar" messages={messages}>
      <PendingQueueView
        initialQueue={queue}
        defaultOccurredAt="2026-12-04"
        loadError={loadError}
      />
    </NextIntlClientProvider>,
  );
}

describe("PendingQueueView", () => {
  it("renders 5 grouped tabs, candidate details without phones, and switches tabs", () => {
    renderQueue();

    expect(screen.getByRole("heading", { name: "قائمة الانتظار والتأكيدات" })).toBeTruthy();
    expect(screen.getByText("أحمد سمير")).toBeTruthy();
    expect(screen.getByText(/محاسب/)).toBeTruthy();
    expect(screen.getByText(/المسؤول: سارة محمود/)).toBeTruthy();
    expect(screen.getByText("في الانتظار 3 يوم")).toBeTruthy();

    // Switch to awaiting_contract tab (shows fallback name for null fullName)
    fireEvent.click(screen.getByRole("tab", { name: /بانتظار العقد/ }));
    expect(screen.getByText("مرشح بدون اسم")).toBeTruthy();

    // Switch to awaiting_training tab
    fireEvent.click(screen.getByRole("tab", { name: /بانتظار التدريب/ }));
    expect(screen.getByText("محمود عادل")).toBeTruthy();

    // Switch to awaiting_work_start tab
    fireEvent.click(screen.getByRole("tab", { name: /بدء العمل/ }));
    expect(screen.getByText("يوسف حسن")).toBeTruthy();

    // Switch to retention_due tab
    fireEvent.click(screen.getByRole("tab", { name: /استحقاق 30 يوم/ }));
    expect(screen.getByText("مصطفى نبيل")).toBeTruthy();
    expect(screen.getByText("متأخر 3 يوم")).toBeTruthy();
  });

  it("opens single confirmation Drawer, moves confirmed item to downstream tab, and refreshes", async () => {
    vi.mocked(confirmPendingAction).mockResolvedValue({
      ok: true,
      candidateId: "11111111-1111-4111-8111-111111111111",
      toStage: "accepted",
    });

    renderQueue();

    fireEvent.click(screen.getByRole("button", { name: "تأكيد قبول المدير" }));

    expect(screen.getByRole("heading", { name: "تأكيد قبول المدير" })).toBeTruthy();
    const dateInput = screen.getByLabelText(/تاريخ الحدث الفعلي/) as HTMLInputElement;
    expect(dateInput.value).toBe("2026-12-04");

    fireEvent.change(screen.getByLabelText(/رقم ورقة قرار المدير/), {
      target: { value: "ورقة #55" },
    });
    fireEvent.change(screen.getByLabelText(/ملاحظات/), {
      target: { value: "موافقة مباشرة" },
    });

    fireEvent.click(screen.getByRole("button", { name: "تأكيد وحفظ" }));

    await waitFor(() => {
      expect(confirmPendingAction).toHaveBeenCalledWith({
        candidateId: "11111111-1111-4111-8111-111111111111",
        toStage: "accepted",
        occurredAt: "2026-12-04",
        paperRef: "ورقة #55",
        note: "موافقة مباشرة",
        trainingNotAttended: false,
      });
    });

    // Removed from awaiting_manager tab
    await waitFor(() => {
      expect(screen.queryByText("أحمد سمير")).toBeNull();
    });
    expect(mockRefresh).toHaveBeenCalled();

    // Immediately available in awaiting_contract tab with updated stage
    fireEvent.click(screen.getByRole("tab", { name: /بانتظار العقد/ }));
    expect(screen.getByText("أحمد سمير")).toBeTruthy();
  });

  it("supports multi-select and bulk confirmation in awaiting_training tab and moves to awaiting_work_start", async () => {
    vi.mocked(bulkConfirmPendingAction).mockResolvedValue({
      ok: true,
      confirmedIds: ["33333333-3333-4333-8333-333333333333"],
      failedIds: [],
      toStage: "training_attended",
    });

    renderQueue();

    fireEvent.click(screen.getByRole("tab", { name: /بانتظار التدريب/ }));

    fireEvent.click(screen.getByLabelText("تحديد الكل (1)"));
    expect(screen.getByText("تم تحديد 1")).toBeTruthy();

    const bulkRegion = screen.getByRole("region", { name: "تم تحديد 1" });
    const bulkTrainingButton = bulkRegion.querySelector("button");
    expect(bulkTrainingButton?.textContent).toContain("تأكيد حضور التدريب");
    fireEvent.click(bulkTrainingButton!);

    expect(screen.getByRole("heading", { name: "تأكيد جماعي: تأكيد حضور التدريب" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "تأكيد (1)" }));

    await waitFor(() => {
      expect(bulkConfirmPendingAction).toHaveBeenCalledWith({
        candidateIds: ["33333333-3333-4333-8333-333333333333"],
        toStage: "training_attended",
        occurredAt: "2026-12-04",
        paperRef: undefined,
        note: undefined,
        trainingNotAttended: false,
      });
    });

    // Immediately moved to awaiting_work_start tab
    fireEvent.click(screen.getByRole("tab", { name: /بدء العمل/ }));
    expect(screen.getByText("محمود عادل")).toBeTruthy();
  });

  it("renders empty state and load error alert", () => {
    const emptyQueue: GroupedPendingQueue = {
      awaiting_manager: [],
      awaiting_contract: [],
      awaiting_training: [],
      awaiting_work_start: [],
      retention_due: [],
    };

    renderQueue(emptyQueue, false);
    expect(screen.getByText("لا يوجد مرشحون بانتظار قرار المدير")).toBeTruthy();

    cleanup();
    renderQueue(emptyQueue, true);
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText("تعذر تحميل قائمة الانتظار")).toBeTruthy();
  });
});
