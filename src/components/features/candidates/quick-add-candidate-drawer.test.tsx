import * as React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import candidatesAr from "../../../../messages/candidates.ar.json";
import candidatesEn from "../../../../messages/candidates.en.json";
import uiAr from "../../../../messages/ui.ar.json";
import uiEn from "../../../../messages/ui.en.json";
import type { QuickAddRequestOption, QuickAddSourceOption } from "./candidate-schemas";
import { QuickAddCandidateButton, QuickAddCandidateDrawer } from "./quick-add-candidate-drawer";

const { mockRegisterCandidateAction, mockToastSuccess } = vi.hoisted(() => ({
  mockRegisterCandidateAction: vi.fn(),
  mockToastSuccess: vi.fn(),
}));

vi.mock("@/app/(app)/candidates/actions", () => ({
  registerCandidateAction: mockRegisterCandidateAction,
}));

vi.mock("@/components/ui", async () => {
  const actual = await vi.importActual<typeof import("@/components/ui")>("@/components/ui");
  return {
    ...actual,
    toast: {
      ...actual.toast,
      success: mockToastSuccess,
    },
  };
});

beforeAll(() => {
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {};
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
});

beforeEach(() => {
  mockRegisterCandidateAction.mockReset();
  mockToastSuccess.mockReset();
});

afterEach(() => {
  cleanup();
});

const REQUESTS: QuickAddRequestOption[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    jobTitleAr: "فني صيانة",
    jobTitleEn: "Maintenance Technician",
    department: "الصيانة",
    priority: "high",
  },
  {
    id: "11111111-1111-4111-8111-111111111112",
    jobTitleAr: "كول سنتر",
    jobTitleEn: "Call Center",
    department: "خدمة العملاء",
    priority: "normal",
  },
];

const SOURCES: QuickAddSourceOption[] = [
  {
    id: "22222222-2222-4222-8222-222222222222",
    nameAr: "فيسبوك",
    nameEn: "Facebook",
  },
  {
    id: "22222222-2222-4222-8222-222222222223",
    nameAr: "لينكدإن",
    nameEn: "LinkedIn",
  },
];

function renderWithIntl(ui: React.ReactElement, locale: "ar" | "en" = "ar") {
  const messages = locale === "ar" ? { ...uiAr, ...candidatesAr } : { ...uiEn, ...candidatesEn };
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe("QuickAddCandidateDrawer & QuickAddCandidateButton", () => {
  it("opens the drawer from QuickAddCandidateButton and shows inline validation errors on empty submit", () => {
    renderWithIntl(<QuickAddCandidateButton requests={REQUESTS} sources={SOURCES} />);

    const trigger = screen.getByRole("button", {
      name: candidatesAr.candidates.quickAdd.triggerButton,
    });
    fireEvent.click(trigger);

    expect(screen.getByText(candidatesAr.candidates.quickAdd.title)).toBeTruthy();

    const submitBtn = screen.getByRole("button", { name: candidatesAr.candidates.quickAdd.submit });
    fireEvent.click(submitBtn);

    expect(screen.getByText(candidatesAr.candidates.errors.phoneRequired)).toBeTruthy();
    expect(screen.getByText(candidatesAr.candidates.errors.requestRequired)).toBeTruthy();
    expect(screen.getByText(candidatesAr.candidates.errors.sourceRequired)).toBeTruthy();
    expect(mockRegisterCandidateAction).not.toHaveBeenCalled();
  });

  it("validates invalid Egyptian phone number on blur", () => {
    renderWithIntl(
      <QuickAddCandidateDrawer open onOpenChange={vi.fn()} requests={REQUESTS} sources={SOURCES} />,
    );

    const phoneInput = screen.getByLabelText(/رقم الموبايل/);
    fireEvent.change(phoneInput, { target: { value: "1234" } });
    fireEvent.blur(phoneInput);

    expect(screen.getByText(candidatesAr.candidates.errors.phoneInvalid)).toBeTruthy();
  });

  it("submits valid candidate data with Arabic digits, closes drawer, shows toast, and triggers onSuccess", async () => {
    const onOpenChange = vi.fn();
    const onSuccess = vi.fn();
    mockRegisterCandidateAction.mockResolvedValue({
      status: "ok",
      candidateId: "33333333-3333-4333-8333-333333333333",
    });

    renderWithIntl(
      <QuickAddCandidateDrawer
        open
        onOpenChange={onOpenChange}
        defaultRequestId={REQUESTS[0]!.id}
        requests={REQUESTS}
        sources={SOURCES}
        onSuccess={onSuccess}
      />,
    );

    const phoneInput = screen.getByLabelText(/رقم الموبايل/);
    fireEvent.change(phoneInput, { target: { value: "٠١٠١٢٣٤٥٦٧٨" } });
    fireEvent.blur(phoneInput);

    const sourceTrigger = screen.getByLabelText(/مصدر المرشح/);
    fireEvent.click(sourceTrigger);
    fireEvent.click(screen.getByRole("option", { name: "فيسبوك" }));

    const fullNameInput = screen.getByLabelText(/الاسم بالكامل/);
    fireEvent.change(fullNameInput, { target: { value: "محمد أحمد" } });

    const submitBtn = screen.getByRole("button", { name: candidatesAr.candidates.quickAdd.submit });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockRegisterCandidateAction).toHaveBeenCalledWith({
        requestId: REQUESTS[0]!.id,
        sourceId: SOURCES[0]!.id,
        phoneRaw: "+201012345678",
        fullName: "محمد أحمد",
      });
    });

    expect(mockToastSuccess).toHaveBeenCalledWith(candidatesAr.candidates.quickAdd.successToast);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onSuccess).toHaveBeenCalledWith("33333333-3333-4333-8333-333333333333");
  });

  it("shows friendly conflict message on duplicate_claimed without leaking recruiter info", async () => {
    mockRegisterCandidateAction.mockResolvedValue({
      status: "duplicate_claimed",
      message: candidatesAr.candidates.errors.duplicateClaimed,
    });

    renderWithIntl(
      <QuickAddCandidateDrawer
        open
        onOpenChange={vi.fn()}
        defaultRequestId={REQUESTS[0]!.id}
        requests={REQUESTS}
        sources={SOURCES}
      />,
    );

    const phoneInput = screen.getByLabelText(/رقم الموبايل/);
    fireEvent.change(phoneInput, { target: { value: "01012345678" } });

    fireEvent.click(screen.getByLabelText(/مصدر المرشح/));
    fireEvent.click(screen.getByRole("option", { name: "فيسبوك" }));

    fireEvent.click(screen.getByRole("button", { name: candidatesAr.candidates.quickAdd.submit }));

    await waitFor(() => {
      expect(screen.getByText(candidatesAr.candidates.errors.duplicateClaimed)).toBeTruthy();
    });

    expect(
      screen.queryByRole("link", { name: candidatesAr.candidates.quickAdd.viewOwnCandidate }),
    ).toBeNull();
  });

  it("shows duplicate_own alert with a direct link to the existing candidate", async () => {
    const candidateId = "44444444-4444-4444-8444-444444444444";
    mockRegisterCandidateAction.mockResolvedValue({
      status: "duplicate_own",
      candidateId,
      message: candidatesAr.candidates.errors.duplicateOwn,
    });

    renderWithIntl(
      <QuickAddCandidateDrawer
        open
        onOpenChange={vi.fn()}
        defaultRequestId={REQUESTS[0]!.id}
        requests={REQUESTS}
        sources={SOURCES}
      />,
    );

    const phoneInput = screen.getByLabelText(/رقم الموبايل/);
    fireEvent.change(phoneInput, { target: { value: "01012345678" } });

    fireEvent.click(screen.getByLabelText(/مصدر المرشح/));
    fireEvent.click(screen.getByRole("option", { name: "لينكدإن" }));

    fireEvent.click(screen.getByRole("button", { name: candidatesAr.candidates.quickAdd.submit }));

    await waitFor(() => {
      expect(screen.getByText(candidatesAr.candidates.errors.duplicateOwn)).toBeTruthy();
    });

    const link = screen.getByRole("link", {
      name: candidatesAr.candidates.quickAdd.viewOwnCandidate,
    });
    expect(link.getAttribute("href")).toBe(`/candidates/${candidateId}`);
  });

  it("handles empty requests or sources and renders English copy when locale is en", () => {
    renderWithIntl(
      <QuickAddCandidateDrawer open onOpenChange={vi.fn()} requests={[]} sources={[]} />,
      "en",
    );

    expect(screen.getByText(candidatesEn.candidates.quickAdd.title)).toBeTruthy();
    expect(screen.getByText(candidatesEn.candidates.quickAdd.noOpenRequests)).toBeTruthy();
    expect(screen.getByText(candidatesEn.candidates.quickAdd.noActiveSources)).toBeTruthy();

    const submitBtn = screen.getByRole("button", { name: candidatesEn.candidates.quickAdd.submit });
    expect(submitBtn.hasAttribute("disabled")).toBe(true);
  });
});
