import * as React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { Users } from "lucide-react";
import { afterEach, describe, expect, it, vi } from "vitest";
import arMessages from "../../../messages/ui.ar.json";
import enMessages from "../../../messages/ui.en.json";
import { CANDIDATE_STAGES } from "@/lib/theme/theme";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  EmptyState,
  PhoneInput,
  PinInput,
  StageChip,
} from "./index";

afterEach(() => {
  cleanup();
});

function renderWithIntl(ui: React.ReactElement, locale: "ar" | "en" = "ar") {
  const messages = locale === "ar" ? arMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe("UI primitives batch 1", () => {
  describe("Button", () => {
    it("renders children and fires onClick when enabled", () => {
      const handleClick = vi.fn();
      render(<Button onClick={handleClick}>حفظ</Button>);

      const btn = screen.getByRole("button", { name: "حفظ" });
      expect(btn.hasAttribute("disabled")).toBe(false);
      fireEvent.click(btn);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it("disables interaction and shows spinner when loading", () => {
      const handleClick = vi.fn();
      render(
        <Button loading onClick={handleClick}>
          جاري الحفظ
        </Button>,
      );

      const btn = screen.getByRole("button", { name: "جاري الحفظ" });
      expect(btn.hasAttribute("disabled")).toBe(true);
      expect(btn.getAttribute("aria-busy")).toBe("true");
      expect(btn.querySelector("svg")).not.toBeNull();
      fireEvent.click(btn);
      expect(handleClick).not.toHaveBeenCalled();
    });

    it("disables interaction when disabled prop is set", () => {
      const handleClick = vi.fn();
      render(
        <Button disabled onClick={handleClick}>
          إلغاء
        </Button>,
      );

      const btn = screen.getByRole("button", { name: "إلغاء" });
      expect(btn.hasAttribute("disabled")).toBe(true);
      fireEvent.click(btn);
      expect(handleClick).not.toHaveBeenCalled();
    });
  });

  describe("PhoneInput", () => {
    it("converts Arabic-Indic digits and normalizes Egyptian mobile to E.164 on blur", () => {
      const handleChange = vi.fn();
      const handleNormalized = vi.fn();

      renderWithIntl(
        <PhoneInput
          label="رقم الموبايل"
          onChange={handleChange}
          onNormalizedChange={handleNormalized}
        />,
      );

      expect(screen.getByText("+20")).toBeTruthy();

      const input = screen.getByLabelText("رقم الموبايل") as HTMLInputElement;
      expect(input.getAttribute("dir")).toBe("ltr");

      fireEvent.change(input, { target: { value: "٠١٠١٢٣٤٥٦٧٨" } });
      expect(input.value).toBe("01012345678");
      expect(handleChange).toHaveBeenLastCalledWith("01012345678");

      fireEvent.blur(input);
      expect(input.value).toBe("+201012345678");
      expect(handleChange).toHaveBeenLastCalledWith("+201012345678");
      expect(handleNormalized).toHaveBeenLastCalledWith({
        raw: "01012345678",
        e164: "+201012345678",
        isValid: true,
      });
    });

    it("normalizes Eastern Arabic digits and reports invalid numbers on blur", () => {
      const handleNormalized = vi.fn();

      renderWithIntl(<PhoneInput label="Mobile" onNormalizedChange={handleNormalized} />, "en");

      const input = screen.getByLabelText("Mobile") as HTMLInputElement;
      fireEvent.change(input, { target: { value: "۰۱۲۳" } });
      expect(input.value).toBe("0123");

      fireEvent.blur(input);
      expect(handleNormalized).toHaveBeenLastCalledWith({
        raw: "0123",
        e164: null,
        isValid: false,
      });
    });
  });

  describe("PinInput", () => {
    it("sanitizes pasted 6-digit Arabic-Indic PIN and toggles visibility", () => {
      const handleChange = vi.fn();
      renderWithIntl(<PinInput label="رمز الدخول" onChange={handleChange} />);

      const input = screen.getByLabelText("رمز الدخول") as HTMLInputElement;
      expect(input.type).toBe("password");
      expect(input.getAttribute("inputmode")).toBe("numeric");
      expect(input.getAttribute("pattern")).toBe("[0-9]*");
      expect(input.maxLength).toBe(6);

      fireEvent.paste(input, {
        clipboardData: {
          getData: () => "١٢-٣٤٥٦٧٨",
        },
      });
      expect(input.value).toBe("123456");
      expect(handleChange).toHaveBeenLastCalledWith("123456");

      const toggleBtn = screen.getByRole("button", { name: arMessages.ui.showPin });
      fireEvent.click(toggleBtn);
      expect(input.type).toBe("text");
      expect(screen.getByRole("button", { name: arMessages.ui.hidePin })).toBeTruthy();
    });

    it("supports alphanumeric passwords and Arabic-Indic digit normalization when allowAlphanumeric is true", () => {
      const handleChange = vi.fn();
      renderWithIntl(
        <PinInput label="كلمة المرور" allowAlphanumeric onChange={handleChange} />,
      );

      const input = screen.getByLabelText("كلمة المرور") as HTMLInputElement;
      expect(input.getAttribute("inputmode")).toBe("text");
      expect(input.hasAttribute("pattern")).toBe(false);
      expect(input.maxLength).toBe(72);

      fireEvent.change(input, { target: { value: "Admin@12345" } });
      expect(input.value).toBe("Admin@12345");
      expect(handleChange).toHaveBeenLastCalledWith("Admin@12345");

      fireEvent.paste(input, {
        clipboardData: {
          getData: () => "Admin@١٢٣٤٥",
        },
      });
      expect(input.value).toBe("Admin@12345");
      expect(handleChange).toHaveBeenLastCalledWith("Admin@12345");
    });
  });

  describe("StageChip", () => {
    it("renders localized Arabic text and a decorative icon for all 18 stages", () => {
      renderWithIntl(
        <div>
          {CANDIDATE_STAGES.map((stage) => (
            <StageChip key={stage} stage={stage} />
          ))}
        </div>,
        "ar",
      );

      for (const stage of CANDIDATE_STAGES) {
        const expectedLabel = arMessages.ui.stages[stage];
        const labelEl = screen.getByText(expectedLabel);
        const chip = labelEl.closest('[data-slot="stage-chip"]');
        expect(chip).not.toBeNull();
        expect(chip?.getAttribute("data-stage")).toBe(stage);
        const svg = chip?.querySelector("svg");
        expect(svg).not.toBeNull();
        expect(svg?.getAttribute("aria-hidden")).toBe("true");
      }
    });

    it("renders English stage labels when locale is en", () => {
      renderWithIntl(<StageChip stage="retained_30d" />, "en");
      expect(screen.getByText(enMessages.ui.stages.retained_30d)).toBeTruthy();
    });
  });

  describe("EmptyState", () => {
    it("renders guidance, decorative icon, and optional primary CTA button", () => {
      const onAction = vi.fn();
      renderWithIntl(
        <EmptyState
          icon={Users}
          title="لا يوجد مرشحون"
          description="ابدأ بإضافة أول مرشح على هذا الطلب."
          actionLabel="إضافة مرشح"
          onAction={onAction}
        />,
      );

      expect(screen.getByText("لا يوجد مرشحون")).toBeTruthy();
      expect(screen.getByText("ابدأ بإضافة أول مرشح على هذا الطلب.")).toBeTruthy();

      const container = screen.getByText("لا يوجد مرشحون").closest('[data-slot="empty-state"]');
      const icon = container?.querySelector("svg");
      expect(icon?.getAttribute("aria-hidden")).toBe("true");

      const cta = screen.getByRole("button", { name: "إضافة مرشح" });
      fireEvent.click(cta);
      expect(onAction).toHaveBeenCalledTimes(1);
    });
  });

  describe("Dialog & Drawer", () => {
    it("renders localized close button label on open Dialog", () => {
      renderWithIntl(
        <Dialog open>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>تأكيد الإجراء</DialogTitle>
              <DialogDescription>تفاصيل التأكيد</DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>,
      );

      expect(screen.getByRole("button", { name: arMessages.ui.close })).toBeTruthy();
    });

    it("renders localized close button label on open Drawer", () => {
      renderWithIntl(
        <Drawer open>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>تسجيل مكالمة</DrawerTitle>
              <DrawerDescription>اختر نتيجة المكالمة</DrawerDescription>
            </DrawerHeader>
          </DrawerContent>
        </Drawer>,
      );

      expect(screen.getByRole("button", { name: arMessages.ui.close })).toBeTruthy();
    });
  });
});
