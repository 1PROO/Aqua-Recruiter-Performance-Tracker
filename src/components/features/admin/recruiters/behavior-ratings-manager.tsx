"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Pencil,
  RefreshCw,
  Star,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { upsertBehaviorRatingAction } from "@/app/(app)/admin/recruiters/behavior/actions";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  EmptyState,
  Input,
  Label,
  ProgressBar,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  toast,
} from "@/components/ui";
import { formatCairoDate } from "@/lib/dates";
import {
  BEHAVIOR_NOTE_MAX_LENGTH,
  computeBehaviorSummary,
  formatCairoMonthLabel,
  getBehaviorScoreBadgeVariant,
  shiftMonthKey,
  upsertBehaviorRatingSchema,
  type BehaviorRatingRecord,
  type RecruiterBehaviorProfile,
} from "./behavior-schemas";

export interface BehaviorRatingsManagerProps {
  monthKey: string;
  monthDate: string;
  currentMonthKey: string;
  monthOptions: string[];
  recruiters: RecruiterBehaviorProfile[];
  initialRatings: BehaviorRatingRecord[];
  loadError?: boolean;
}

type RatingFieldKey = "score" | "note";

function getScoreProgressTone(score: number): "success" | "accent" | "brand" | "warning" | "danger" {
  if (score >= 85) return "success";
  if (score >= 70) return "accent";
  if (score >= 55) return "brand";
  if (score >= 40) return "warning";
  return "danger";
}

/**
 * Admin Monthly Behavior Rating view: Cairo month selector, active recruiter cards
 * with scores/notes/rated dates, and an audit-logged rating/edit Drawer.
 */
export function BehaviorRatingsManager({
  monthKey,
  monthDate,
  currentMonthKey,
  monthOptions,
  recruiters,
  initialRatings,
  loadError = false,
}: BehaviorRatingsManagerProps) {
  const t = useTranslations("admin.behavior");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const dateLocale = locale === "en" ? "en" : "ar";

  const [ratings, setRatings] = React.useState<BehaviorRatingRecord[]>(initialRatings);
  const [prevSyncKey, setPrevSyncKey] = React.useState<{
    monthDate: string;
    initialRatings: BehaviorRatingRecord[];
  }>({ monthDate, initialRatings });

  if (prevSyncKey.monthDate !== monthDate || prevSyncKey.initialRatings !== initialRatings) {
    setPrevSyncKey({ monthDate, initialRatings });
    setRatings(initialRatings);
  }

  // Drawer form state
  const [activeRecruiter, setActiveRecruiter] = React.useState<RecruiterBehaviorProfile | null>(
    null,
  );
  const [scoreInput, setScoreInput] = React.useState("");
  const [noteInput, setNoteInput] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Partial<Record<RatingFieldKey, string>>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const errorSummaryRef = React.useRef<HTMLDivElement>(null);

  const ratingsByRecruiterId = React.useMemo(() => {
    const map = new Map<string, BehaviorRatingRecord>();
    for (const item of ratings) {
      map.set(item.recruiter_id, item);
    }
    return map;
  }, [ratings]);

  const summary = React.useMemo(
    () => computeBehaviorSummary(recruiters, ratingsByRecruiterId),
    [recruiters, ratingsByRecruiterId],
  );

  const selectedMonthLabel = React.useMemo(
    () => formatCairoMonthLabel(monthKey, dateLocale),
    [monthKey, dateLocale],
  );

  const activeExistingRating = activeRecruiter
    ? (ratingsByRecruiterId.get(activeRecruiter.id) ?? null)
    : null;

  const isCurrentOrFutureMonth = monthKey >= currentMonthKey;

  function navigateToMonth(nextMonthKey: string) {
    if (nextMonthKey === monthKey) {
      return;
    }
    router.push(`/admin/recruiters/behavior?month=${encodeURIComponent(nextMonthKey)}`);
  }

  function openRatingDrawer(recruiter: RecruiterBehaviorProfile, existing?: BehaviorRatingRecord) {
    setActiveRecruiter(recruiter);
    setScoreInput(existing ? String(existing.score) : "");
    setNoteInput(existing?.note ?? "");
    setFieldErrors({});
    setFormError(null);
  }

  function handleDrawerOpenChange(open: boolean) {
    if (!open && !isSubmitting) {
      setActiveRecruiter(null);
      setScoreInput("");
      setNoteInput("");
      setFieldErrors({});
      setFormError(null);
    }
  }

  function focusErrorSummary() {
    requestAnimationFrame(() => {
      errorSummaryRef.current?.focus();
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeRecruiter || isSubmitting) {
      return;
    }

    const parsed = upsertBehaviorRatingSchema.safeParse({
      recruiterId: activeRecruiter.id,
      month: monthDate,
      score: scoreInput,
      note: noteInput,
    });

    if (!parsed.success) {
      const nextErrors: Partial<Record<RatingFieldKey, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "score" && !nextErrors.score) {
          nextErrors.score = t("validation.scoreInvalid");
        } else if (field === "note" && !nextErrors.note) {
          nextErrors.note = t("validation.noteTooLong");
        }
      }
      setFieldErrors(nextErrors);
      setFormError(t("validation.summaryTitle"));
      focusErrorSummary();
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsSubmitting(true);

    try {
      const result = await upsertBehaviorRatingAction({
        recruiterId: parsed.data.recruiterId,
        month: parsed.data.month,
        score: parsed.data.score,
        note: parsed.data.note,
      });

      if (!result.ok) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setFormError(result.error);
        focusErrorSummary();
        return;
      }

      setRatings((prev) => {
        const filtered = prev.filter((item) => item.recruiter_id !== result.rating.recruiter_id);
        return [result.rating, ...filtered];
      });

      toast.success(
        t("toasts.saved", {
          name: activeRecruiter.display_name,
          month: selectedMonthLabel,
          score: result.rating.score,
        }),
      );

      setActiveRecruiter(null);
      setScoreInput("");
      setNoteInput("");
      router.refresh();
    } catch {
      setFormError(t("errors.saveFailed"));
      focusErrorSummary();
    } finally {
      setIsSubmitting(false);
    }
  }

  const fieldErrorLinks: Array<{ key: RatingFieldKey; id: string; message: string }> = (
    [
      { key: "score", id: "behavior-score-input" },
      { key: "note", id: "behavior-note-input" },
    ] as const
  )
    .map((item) => ({
      key: item.key,
      id: item.id,
      message: fieldErrors[item.key] ?? "",
    }))
    .filter((item) => item.message.length > 0);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Back Navigation + Page Header */}
      <div className="flex flex-col gap-3">
        <Button asChild variant="ghost" size="sm" className="self-start">
          <Link href="/admin/recruiters">
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t("backToRecruiters")}</span>
          </Link>
        </Button>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex items-center gap-2">
              <Award className="text-brand-600 h-6 w-6 shrink-0" aria-hidden="true" />
              <h1 className="text-text text-2xl leading-snug font-semibold">{t("title")}</h1>
            </div>
            <p className="text-text-muted text-sm leading-relaxed">{t("subtitle")}</p>
          </div>

          {/* Month Selector */}
          <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:min-w-72">
            <Label htmlFor="behavior-month-select">{t("monthSelector.label")}</Label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label={t("monthSelector.previousMonth")}
                onClick={() => navigateToMonth(shiftMonthKey(monthKey, -1))}
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Button>

              <div className="min-w-0 flex-1">
                <Select value={monthKey} onValueChange={navigateToMonth}>
                  <SelectTrigger id="behavior-month-select" className="tabular-nums">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {monthOptions.map((optionKey) => (
                      <SelectItem key={optionKey} value={optionKey} className="tabular-nums">
                        {formatCairoMonthLabel(optionKey, dateLocale)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="icon"
                disabled={isCurrentOrFutureMonth}
                aria-label={t("monthSelector.nextMonth")}
                onClick={() => navigateToMonth(shiftMonthKey(monthKey, 1))}
              >
                <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="flex flex-col gap-1 p-4 sm:p-5">
            <span className="text-text-muted text-xs font-medium">
              {t("stats.activeRecruiters")}
            </span>
            <span className="text-text text-2xl font-bold tabular-nums">
              {summary.activeRecruiters}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-4 sm:p-5">
            <span className="text-text-muted text-xs font-medium">{t("stats.ratedCount")}</span>
            <span className="text-success text-2xl font-bold tabular-nums">
              {summary.ratedCount}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-4 sm:p-5">
            <span className="text-text-muted text-xs font-medium">{t("stats.pendingCount")}</span>
            <span className="text-warning text-2xl font-bold tabular-nums">
              {summary.pendingCount}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-4 sm:p-5">
            <span className="text-text-muted text-xs font-medium">{t("stats.averageScore")}</span>
            <span className="text-brand-600 text-2xl font-bold tabular-nums">
              {summary.averageScore !== null ? summary.averageScore : "—"}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Load Error Alert */}
      {loadError && (
        <div
          role="alert"
          className="border-danger/30 bg-danger-bg text-danger flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-sm font-semibold">{t("loadError.title")}</p>
              <p className="text-xs opacity-90">{t("loadError.description")}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.refresh()}
            className="shrink-0"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>{t("loadError.retry")}</span>
          </Button>
        </div>
      )}

      {/* Empty State or Recruiters Grid */}
      {!loadError && recruiters.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t("empty.title")}
          description={t("empty.description")}
          action={
            <Button asChild variant="primary">
              <Link href="/admin/recruiters">{t("empty.actionLabel")}</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {recruiters.map((recruiter) => {
            const rating = ratingsByRecruiterId.get(recruiter.id);

            return (
              <Card key={recruiter.id} className="flex flex-col justify-between">
                <CardHeader className="gap-3 p-4 pb-3 sm:p-5 sm:pb-3">
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar
                        src={recruiter.avatar_url}
                        alt={recruiter.display_name}
                        name={recruiter.display_name}
                        size="md"
                      />
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <CardTitle className="truncate text-base">
                          {recruiter.display_name}
                        </CardTitle>
                        <span dir="ltr" className="text-text-muted truncate text-start text-xs">
                          @{recruiter.username}
                        </span>
                      </div>
                    </div>

                    {rating ? (
                      <Badge
                        variant={getBehaviorScoreBadgeVariant(rating.score)}
                        className="shrink-0 tabular-nums"
                      >
                        {t("card.scoreOutOf", { score: rating.score })}
                      </Badge>
                    ) : (
                      <Badge variant="warning" className="shrink-0">
                        {t("card.notRatedYet")}
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col justify-between gap-4 p-4 pt-0 sm:p-5 sm:pt-0">
                  {rating ? (
                    <div className="flex flex-col gap-3">
                      <ProgressBar
                        value={rating.score}
                        max={100}
                        tone={getScoreProgressTone(rating.score)}
                        size="sm"
                        ariaLabel={t("card.scoreOutOf", { score: rating.score })}
                      />
                      <p className="text-text bg-surface-subtle rounded-md px-3 py-2 text-sm leading-relaxed">
                        {rating.note ? (
                          rating.note
                        ) : (
                          <span className="text-text-muted">{t("card.noNote")}</span>
                        )}
                      </p>
                    </div>
                  ) : (
                    <p className="text-text-muted text-sm leading-relaxed">
                      {t("card.notRatedDescription")}
                    </p>
                  )}

                  <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                    {rating ? (
                      <span className="text-text-muted inline-flex items-center gap-1.5 text-xs tabular-nums">
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {t("card.ratedAt", {
                            date: formatCairoDate(rating.created_at, dateLocale),
                          })}
                        </span>
                      </span>
                    ) : (
                      <span className="text-text-muted text-xs">{selectedMonthLabel}</span>
                    )}

                    <Button
                      type="button"
                      variant={rating ? "secondary" : "primary"}
                      size="sm"
                      onClick={() => openRatingDrawer(recruiter, rating)}
                      aria-label={
                        rating
                          ? t("actions.editRatingLabel", { name: recruiter.display_name })
                          : t("actions.rateNowLabel", { name: recruiter.display_name })
                      }
                    >
                      {rating ? (
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Star className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{rating ? t("actions.editRating") : t("actions.rateNow")}</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Behavior Rating Drawer */}
      <Drawer open={Boolean(activeRecruiter)} onOpenChange={handleDrawerOpenChange}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="flex items-center gap-2">
              <Award className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {activeExistingRating ? t("drawer.editTitle") : t("drawer.createTitle")}
              </span>
            </DrawerTitle>
            {activeRecruiter && (
              <DrawerDescription>
                {t("drawer.description", {
                  name: activeRecruiter.display_name,
                  username: activeRecruiter.username,
                  month: selectedMonthLabel,
                })}
              </DrawerDescription>
            )}
          </DrawerHeader>

          <form onSubmit={handleSubmit} noValidate className="flex min-w-0 flex-col gap-4">
            {formError && (
              <div
                ref={errorSummaryRef}
                role="alert"
                tabIndex={-1}
                className="border-danger/30 bg-danger-bg text-danger flex flex-col gap-1.5 rounded-md border p-3 text-sm focus:outline-2 focus:outline-offset-2"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
                {fieldErrorLinks.length > 0 && (
                  <ul className="list-disc space-y-1 ps-5 text-xs">
                    {fieldErrorLinks.map((item) => (
                      <li key={item.key}>
                        <a href={`#${item.id}`} className="underline underline-offset-2">
                          {item.message}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <Input
              id="behavior-score-input"
              name="score"
              type="text"
              inputMode="numeric"
              dir="ltr"
              className="text-start tabular-nums"
              label={t("drawer.scoreLabel")}
              placeholder={t("drawer.scorePlaceholder")}
              helperText={t("drawer.scoreHelper")}
              value={scoreInput}
              onChange={(event) => setScoreInput(event.target.value)}
              disabled={isSubmitting}
              required
              error={fieldErrors.score}
            />

            <Textarea
              id="behavior-note-input"
              name="note"
              label={t("drawer.noteLabel")}
              placeholder={t("drawer.notePlaceholder")}
              helperText={t("drawer.noteHelper", {
                count: noteInput.length,
                max: BEHAVIOR_NOTE_MAX_LENGTH,
              })}
              value={noteInput}
              onChange={(event) => setNoteInput(event.target.value)}
              maxLength={BEHAVIOR_NOTE_MAX_LENGTH}
              disabled={isSubmitting}
              error={fieldErrors.note}
            />

            <DrawerFooter>
              <Button
                type="button"
                variant="secondary"
                disabled={isSubmitting}
                onClick={() => handleDrawerOpenChange(false)}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="submit" variant="primary" loading={isSubmitting}>
                {isSubmitting
                  ? t("drawer.submitting")
                  : activeExistingRating
                    ? t("drawer.submitEdit")
                    : t("drawer.submitCreate")}
              </Button>
            </DrawerFooter>
          </form>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
