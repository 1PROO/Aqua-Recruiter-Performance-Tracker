"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, AlertTriangle, ArrowRight, UserPlus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { registerCandidateAction } from "@/app/(app)/candidates/actions";
import {
  Button,
  type ButtonProps,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  Input,
  Label,
  PhoneInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  toast,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  FULL_NAME_MAX_LENGTH,
  quickAddCandidateSchema,
  type QuickAddRequestOption,
  type QuickAddSourceOption,
  type RegisterCandidateFieldErrors,
} from "./candidate-schemas";

export interface QuickAddCandidateDrawerProps {
  /** Controls whether the bottom sheet / dialog is open. */
  open: boolean;
  /** Callback fired when open state changes. */
  onOpenChange: (open: boolean) => void;
  /** Optional hiring request ID to preselect when opened from a request page. */
  defaultRequestId?: string;
  /** Open hiring requests available for registration. */
  requests: QuickAddRequestOption[];
  /** Active candidate sources available for selection. */
  sources: QuickAddSourceOption[];
  /** Optional callback fired after a candidate is successfully registered. */
  onSuccess?: (candidateId: string) => void;
}

type BannerAlertState = {
  kind: "duplicate_claimed" | "duplicate_own" | "error";
  message: string;
  candidateId?: string;
} | null;

function resolveInitialRequestId(
  defaultRequestId: string | undefined,
  requests: QuickAddRequestOption[],
): string {
  if (!defaultRequestId) {
    return "";
  }
  return requests.some((req) => req.id === defaultRequestId) ? defaultRequestId : "";
}

/**
 * Thumb-friendly mobile bottom sheet and desktop drawer for registering a
 * candidate in under 20 seconds.
 */
export function QuickAddCandidateDrawer({
  open,
  onOpenChange,
  defaultRequestId,
  requests,
  sources,
  onSuccess,
}: QuickAddCandidateDrawerProps) {
  const t = useTranslations("candidates");

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{t("quickAdd.title")}</DrawerTitle>
          <DrawerDescription>{t("quickAdd.description")}</DrawerDescription>
        </DrawerHeader>
        {open && (
          <QuickAddCandidateForm
            key={defaultRequestId ?? "default"}
            defaultRequestId={defaultRequestId}
            requests={requests}
            sources={sources}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DrawerContent>
    </Drawer>
  );
}

interface QuickAddCandidateFormProps {
  defaultRequestId?: string;
  requests: QuickAddRequestOption[];
  sources: QuickAddSourceOption[];
  onClose: () => void;
  onSuccess?: (candidateId: string) => void;
}

function QuickAddCandidateForm({
  defaultRequestId,
  requests,
  sources,
  onClose,
  onSuccess,
}: QuickAddCandidateFormProps) {
  const t = useTranslations("candidates");
  const tUi = useTranslations("ui");
  const locale = useLocale();
  const isArabic = locale === "ar";

  const requestTriggerId = React.useId();
  const requestErrorId = `${requestTriggerId}-error`;
  const sourceTriggerId = React.useId();
  const sourceErrorId = `${sourceTriggerId}-error`;

  const [phoneRaw, setPhoneRaw] = React.useState("");
  const [requestId, setRequestId] = React.useState(() =>
    resolveInitialRequestId(defaultRequestId, requests),
  );
  const [sourceId, setSourceId] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<RegisterCandidateFieldErrors>({});
  const [bannerAlert, setBannerAlert] = React.useState<BannerAlertState>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const hasOpenRequests = requests.length > 0;
  const hasActiveSources = sources.length > 0;
  const canSubmitForm = hasOpenRequests && hasActiveSources;

  function clearFieldError(field: keyof RegisterCandidateFieldErrors) {
    setFieldErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting || !canSubmitForm) {
      return;
    }

    setBannerAlert(null);

    const parsed = quickAddCandidateSchema.safeParse({
      requestId,
      sourceId,
      phoneRaw,
      fullName,
    });

    if (!parsed.success) {
      const nextErrors: RegisterCandidateFieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "phoneRaw" && !nextErrors.phoneRaw) {
          nextErrors.phoneRaw =
            issue.message === "phoneRequired"
              ? t("errors.phoneRequired")
              : t("errors.phoneInvalid");
        } else if (field === "requestId" && !nextErrors.requestId) {
          nextErrors.requestId = t("errors.requestRequired");
        } else if (field === "sourceId" && !nextErrors.sourceId) {
          nextErrors.sourceId = t("errors.sourceRequired");
        } else if (field === "fullName" && !nextErrors.fullName) {
          nextErrors.fullName = t("errors.fullNameTooLong");
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    void registerCandidateAction({
      requestId: parsed.data.requestId,
      sourceId: parsed.data.sourceId,
      phoneRaw: parsed.data.phoneRaw,
      fullName: parsed.data.fullName,
    })
      .then((result) => {
        if (result.status === "ok") {
          toast.success(t("quickAdd.successToast"));
          onClose();
          onSuccess?.(result.candidateId);
          return;
        }

        if (result.status === "validation_error") {
          setFieldErrors(result.fieldErrors);
          return;
        }

        if (result.status === "duplicate_claimed") {
          setBannerAlert({
            kind: "duplicate_claimed",
            message: result.message,
          });
          return;
        }

        if (result.status === "duplicate_own") {
          setBannerAlert({
            kind: "duplicate_own",
            message: result.message,
            candidateId: result.candidateId,
          });
          return;
        }

        setBannerAlert({
          kind: "error",
          message: result.message,
        });
      })
      .catch(() => {
        setBannerAlert({
          kind: "error",
          message: t("errors.unexpected"),
        });
      })
      .finally(() => {
        setIsSubmitting(false);
      });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-w-0 flex-col gap-4">
      {bannerAlert && (
        <div
          role="alert"
          data-slot="quick-add-alert"
          data-kind={bannerAlert.kind}
          className={cn(
            "flex min-w-0 flex-col gap-2 rounded-md border px-3 py-2.5 text-start text-sm",
            bannerAlert.kind === "error"
              ? "border-danger/30 bg-danger-bg text-danger"
              : "border-warning/40 bg-warning-bg text-text",
          )}
        >
          <div className="flex items-start gap-2">
            {bannerAlert.kind === "error" ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="text-warning mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <p className="min-w-0 leading-relaxed font-medium">{bannerAlert.message}</p>
          </div>
          {bannerAlert.kind === "duplicate_own" && bannerAlert.candidateId && (
            <Link
              href={`/candidates/${bannerAlert.candidateId}`}
              onClick={onClose}
              className={cn(
                "border-border-strong bg-surface text-brand-700 hover:bg-brand-50 inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors duration-150",
                "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
              )}
            >
              <span>{t("quickAdd.viewOwnCandidate")}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}

      {(!hasOpenRequests || !hasActiveSources) && (
        <div
          role="status"
          className="border-warning/40 bg-warning-bg text-text flex items-start gap-2 rounded-md border px-3 py-2.5 text-start text-sm"
        >
          <AlertTriangle className="text-warning mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="flex min-w-0 flex-col gap-1 leading-relaxed">
            {!hasOpenRequests && <p>{t("quickAdd.noOpenRequests")}</p>}
            {!hasActiveSources && <p>{t("quickAdd.noActiveSources")}</p>}
          </div>
        </div>
      )}

      <PhoneInput
        name="phoneRaw"
        label={t("quickAdd.phoneLabel")}
        placeholder={t("quickAdd.phonePlaceholder")}
        value={phoneRaw}
        onChange={(value) => {
          setPhoneRaw(value);
          clearFieldError("phoneRaw");
          setBannerAlert(null);
        }}
        onNormalizedChange={(result) => {
          if (!result.isValid && result.raw.length > 0) {
            setFieldErrors((prev) => ({
              ...prev,
              phoneRaw: t("errors.phoneInvalid"),
            }));
          }
        }}
        required
        disabled={isSubmitting}
        error={fieldErrors.phoneRaw}
      />

      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor={requestTriggerId} required>
          {t("quickAdd.requestLabel")}
        </Label>
        <Select
          value={requestId}
          onValueChange={(value) => {
            setRequestId(value);
            clearFieldError("requestId");
            setBannerAlert(null);
          }}
          disabled={isSubmitting || !hasOpenRequests}
        >
          <SelectTrigger
            id={requestTriggerId}
            aria-invalid={fieldErrors.requestId ? true : undefined}
            aria-describedby={fieldErrors.requestId ? requestErrorId : undefined}
            className={cn(fieldErrors.requestId && "border-danger")}
          >
            <SelectValue placeholder={t("quickAdd.requestPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            {requests.map((req) => {
              const title = isArabic ? req.jobTitleAr : req.jobTitleEn;
              return (
                <SelectItem key={req.id} value={req.id}>
                  {`${title} — ${req.department}`}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        {fieldErrors.requestId && (
          <p
            id={requestErrorId}
            role="alert"
            className="text-danger text-xs leading-relaxed font-medium"
          >
            {fieldErrors.requestId}
          </p>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor={sourceTriggerId} required>
          {t("quickAdd.sourceLabel")}
        </Label>
        <Select
          value={sourceId}
          onValueChange={(value) => {
            setSourceId(value);
            clearFieldError("sourceId");
            setBannerAlert(null);
          }}
          disabled={isSubmitting || !hasActiveSources}
        >
          <SelectTrigger
            id={sourceTriggerId}
            aria-invalid={fieldErrors.sourceId ? true : undefined}
            aria-describedby={fieldErrors.sourceId ? sourceErrorId : undefined}
            className={cn(fieldErrors.sourceId && "border-danger")}
          >
            <SelectValue placeholder={t("quickAdd.sourcePlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            {sources.map((src) => (
              <SelectItem key={src.id} value={src.id}>
                {isArabic ? src.nameAr : src.nameEn}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {fieldErrors.sourceId && (
          <p
            id={sourceErrorId}
            role="alert"
            className="text-danger text-xs leading-relaxed font-medium"
          >
            {fieldErrors.sourceId}
          </p>
        )}
      </div>

      <Input
        name="fullName"
        label={t("quickAdd.fullNameLabel")}
        placeholder={t("quickAdd.fullNamePlaceholder")}
        helperText={t("quickAdd.fullNameHint")}
        value={fullName}
        onChange={(event) => {
          setFullName(event.target.value);
          clearFieldError("fullName");
        }}
        onBlur={() => {
          if (fullName.trim().length > FULL_NAME_MAX_LENGTH) {
            setFieldErrors((prev) => ({
              ...prev,
              fullName: t("errors.fullNameTooLong"),
            }));
          }
        }}
        disabled={isSubmitting}
        error={fieldErrors.fullName}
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
          disabled={isSubmitting || !canSubmitForm}
          className="min-h-11 w-full sm:w-auto"
        >
          {!isSubmitting && <UserPlus className="h-4 w-4" aria-hidden="true" />}
          <span>{isSubmitting ? t("quickAdd.submitting") : t("quickAdd.submit")}</span>
        </Button>
      </DrawerFooter>
    </form>
  );
}

export interface QuickAddCandidateButtonProps {
  /** Open hiring requests available for registration. */
  requests: QuickAddRequestOption[];
  /** Active candidate sources available for selection. */
  sources: QuickAddSourceOption[];
  /** Optional hiring request ID to preselect when opened. */
  defaultRequestId?: string;
  /** Optional callback fired after a candidate is successfully registered. */
  onSuccess?: (candidateId: string) => void;
  /** Optional custom button label; defaults to localized trigger label. */
  label?: string;
  /** Button visual variant (defaults to primary). */
  variant?: ButtonProps["variant"];
  /** Button size (defaults to default, 44px min height). */
  size?: ButtonProps["size"];
  /** Additional className for the trigger button. */
  className?: string;
  /** Disable opening the quick-add drawer. */
  disabled?: boolean;
}

/**
 * Reusable trigger button + QuickAddCandidateDrawer pair for Home, Requests,
 * and Candidates pages.
 */
export function QuickAddCandidateButton({
  requests,
  sources,
  defaultRequestId,
  onSuccess,
  label,
  variant = "primary",
  size = "default",
  className,
  disabled,
}: QuickAddCandidateButtonProps) {
  const t = useTranslations("candidates");
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={disabled}
        onClick={() => setOpen(true)}
        className={cn("min-h-11", className)}
      >
        <UserPlus className="h-4 w-4" aria-hidden="true" />
        <span>{label ?? t("quickAdd.triggerButton")}</span>
      </Button>
      <QuickAddCandidateDrawer
        open={open}
        onOpenChange={setOpen}
        defaultRequestId={defaultRequestId}
        requests={requests}
        sources={sources}
        onSuccess={onSuccess}
      />
    </>
  );
}
