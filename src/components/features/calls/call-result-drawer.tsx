"use client";

import * as React from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  PhoneForwarded,
  PhoneMissed,
  PhoneOff,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { logCallAction } from "@/app/(app)/candidates/[id]/actions";
import {
  Button,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  Input,
  Label,
  Textarea,
  toast,
} from "@/components/ui";
import type { CandidateStage } from "@/lib/theme/theme";
import { cn } from "@/lib/utils";
import {
  CALL_NOTE_MAX_LENGTH,
  CALL_OUTCOMES,
  cairoDateInputToIso,
  getCairoFollowupPresetIso,
  getCairoTodayInputValue,
  logCallSchema,
  type CallOutcome,
  type FollowupPreset,
} from "./call-schemas";

export interface CallResultDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateId: string;
  candidateDisplayName?: string;
  onSuccess?: (nextStage: CandidateStage | null) => void;
}

const OUTCOME_ICONS: Record<CallOutcome, LucideIcon> = {
  answered_interested: CheckCircle2,
  answered_not_interested: XCircle,
  no_answer: PhoneMissed,
  wrong_number: PhoneOff,
  call_back_later: PhoneForwarded,
  busy: Clock,
};

const FOLLOWUP_PRESETS: readonly FollowupPreset[] = [
  "today",
  "tomorrow",
  "in_3_days",
  "none",
  "custom",
] as const;

/**
 * Thumb-friendly bottom sheet / desktop drawer for logging a call outcome,
 * optional notes, and Cairo-anchored follow-up date.
 */
export function CallResultDrawer({
  open,
  onOpenChange,
  candidateId,
  candidateDisplayName,
  onSuccess,
}: CallResultDrawerProps) {
  const t = useTranslations("candidates");

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{t("calls.drawerTitle")}</DrawerTitle>
          <DrawerDescription>
            {candidateDisplayName
              ? `${candidateDisplayName} — ${t("calls.drawerDescription")}`
              : t("calls.drawerDescription")}
          </DrawerDescription>
        </DrawerHeader>

        {open && (
          <CallResultForm
            key={candidateId}
            candidateId={candidateId}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DrawerContent>
    </Drawer>
  );
}

interface CallResultFormProps {
  candidateId: string;
  onClose: () => void;
  onSuccess?: (nextStage: CandidateStage | null) => void;
}

function CallResultForm({ candidateId, onClose, onSuccess }: CallResultFormProps) {
  const t = useTranslations("candidates");
  const tUi = useTranslations("ui");

  const [outcome, setOutcome] = React.useState<CallOutcome | null>(null);
  const [note, setNote] = React.useState("");
  const [followupPreset, setFollowupPreset] = React.useState<FollowupPreset>("none");
  const [customDate, setCustomDate] = React.useState(() => getCairoTodayInputValue());
  const [outcomeError, setOutcomeError] = React.useState<string | undefined>();
  const [noteError, setNoteError] = React.useState<string | undefined>();
  const [bannerError, setBannerError] = React.useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  function resolveNextFollowupIso(): string | undefined {
    if (followupPreset === "none") {
      return undefined;
    }
    if (followupPreset === "custom") {
      return cairoDateInputToIso(customDate) ?? undefined;
    }
    return getCairoFollowupPresetIso(followupPreset);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setBannerError(undefined);

    if (!outcome) {
      setOutcomeError(t("calls.outcomeRequired"));
      return;
    }

    if (note.trim().length > CALL_NOTE_MAX_LENGTH) {
      setNoteError(t("calls.noteTooLong"));
      return;
    }

    const nextFollowupAt = resolveNextFollowupIso();
    const parsed = logCallSchema.safeParse({
      candidateId,
      outcome,
      note,
      nextFollowupAt,
    });

    if (!parsed.success) {
      setBannerError(t("calls.errorToast"));
      return;
    }

    setOutcomeError(undefined);
    setNoteError(undefined);
    setIsSubmitting(true);

    void logCallAction({
      candidateId: parsed.data.candidateId,
      outcome: parsed.data.outcome,
      note: parsed.data.note,
      nextFollowupAt: parsed.data.nextFollowupAt,
    })
      .then((result) => {
        if (result.status === "ok") {
          toast.success(t("calls.successToast"));
          onClose();
          onSuccess?.(result.nextStage ?? null);
          return;
        }
        setBannerError(result.message);
      })
      .catch(() => {
        setBannerError(t("calls.errorToast"));
      })
      .finally(() => {
        setIsSubmitting(false);
      });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-w-0 flex-col gap-4">
      {bannerError && (
        <div
          role="alert"
          className="border-danger/30 bg-danger-bg text-danger flex items-start gap-2 rounded-md border px-3 py-2.5 text-start text-sm font-medium"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="min-w-0 leading-relaxed">{bannerError}</p>
        </div>
      )}

      <div className="flex min-w-0 flex-col gap-2">
        <Label required>{t("calls.outcomeLabel")}</Label>
        <div
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
          role="group"
          aria-label={t("calls.outcomeLabel")}
        >
          {CALL_OUTCOMES.map((key) => {
            const Icon = OUTCOME_ICONS[key];
            const selected = outcome === key;
            const isNegative = key === "answered_not_interested" || key === "wrong_number";

            return (
              <button
                key={key}
                type="button"
                disabled={isSubmitting}
                aria-pressed={selected}
                onClick={() => {
                  setOutcome(key);
                  setOutcomeError(undefined);
                  setBannerError(undefined);
                }}
                className={cn(
                  "flex min-h-12 w-full cursor-pointer items-center justify-start gap-2.5 rounded-md border px-3 py-2.5 text-start text-sm font-medium transition-colors duration-150",
                  "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                  selected
                    ? isNegative
                      ? "border-danger bg-danger-bg text-danger"
                      : "border-brand-600 bg-brand-100 text-brand-700"
                    : "border-border-strong bg-surface text-text hover:bg-surface-subtle",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 leading-snug">{t(`calls.outcomes.${key}`)}</span>
              </button>
            );
          })}
        </div>
        {outcomeError && (
          <p role="alert" className="text-danger text-xs leading-relaxed font-medium">
            {outcomeError}
          </p>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <Label>{t("calls.followupLabel")}</Label>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("calls.followupLabel")}>
          {FOLLOWUP_PRESETS.map((preset) => {
            const active = followupPreset === preset;
            return (
              <button
                key={preset}
                type="button"
                disabled={isSubmitting}
                aria-pressed={active}
                onClick={() => setFollowupPreset(preset)}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors duration-150",
                  "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                  active
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-border-strong bg-surface text-text hover:bg-surface-subtle",
                )}
              >
                {preset === "custom" && <Calendar className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{t(`calls.followupPresets.${preset}`)}</span>
              </button>
            );
          })}
        </div>

        {followupPreset === "custom" && (
          <Input
            type="date"
            label={t("calls.customDateLabel")}
            value={customDate}
            onChange={(event) => setCustomDate(event.target.value)}
            disabled={isSubmitting}
            dir="ltr"
            className="text-start tabular-nums"
          />
        )}
      </div>

      <Textarea
        name="note"
        label={t("calls.noteLabel")}
        placeholder={t("calls.notePlaceholder")}
        value={note}
        onChange={(event) => {
          setNote(event.target.value);
          if (noteError) {
            setNoteError(undefined);
          }
        }}
        disabled={isSubmitting}
        error={noteError}
      />

      <DrawerFooter>
        <Button
          type="button"
          variant="secondary"
          disabled={isSubmitting}
          onClick={onClose}
          className="min-h-11 w-full sm:w-auto"
        >
          {tUi("cancel")}
        </Button>
        <Button
          type="submit"
          variant="primary"
          loading={isSubmitting}
          disabled={isSubmitting}
          className="min-h-11 w-full sm:w-auto"
        >
          <span>{isSubmitting ? t("calls.submitting") : t("calls.submit")}</span>
        </Button>
      </DrawerFooter>
    </form>
  );
}
