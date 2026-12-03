"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Check,
  ClipboardCheck,
  FileText,
  GitCommitHorizontal,
  MessageCircle,
  Pencil,
  PhoneCall,
  X,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  recruiterTransitionAction,
  updateCandidateNameAction,
} from "@/app/(app)/candidates/[id]/actions";
import {
  RECRUITER_QUICK_STAGES,
  type RecruiterQuickStage,
} from "@/components/features/calls/call-schemas";
import { CallResultDrawer } from "@/components/features/calls/call-result-drawer";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  StageChip,
  toast,
} from "@/components/ui";
import { formatCairoDate, formatCairoDateTime, type DateLocale } from "@/lib/dates";
import { buildTelHref, buildWhatsAppHref } from "@/lib/phone";
import { STAGE_META } from "@/lib/theme/theme";
import { cn } from "@/lib/utils";
import { buildCandidateTimeline, type CandidateDetailData } from "./candidate-detail-types";

export interface CandidateDetailProps {
  candidate: CandidateDetailData;
  canMutate: boolean;
  canViewPhones: boolean;
  showOwner: boolean;
  /** Extension slot for C-05 interview scheduling and track decision controls. */
  interviewSlot?: React.ReactNode;
}

/**
 * Candidate detail view with role-gated Call/WhatsApp actions, quick stage
 * transitions, CallResultDrawer trigger, interviews/employment summary, and
 * merged chronological timeline.
 */
export function CandidateDetail({
  candidate,
  canMutate,
  canViewPhones,
  showOwner,
  interviewSlot,
}: CandidateDetailProps) {
  const t = useTranslations("candidates");
  const tUi = useTranslations("ui");
  const locale = useLocale();
  const router = useRouter();
  const isArabic = locale === "ar";
  const dateLocale: DateLocale = isArabic ? "ar" : "en";

  const [callDrawerOpen, setCallDrawerOpen] = React.useState(false);
  const [showPostCallPrompt, setShowPostCallPrompt] = React.useState(false);
  const [isEditingName, setIsEditingName] = React.useState(false);
  const [nameDraft, setNameDraft] = React.useState(candidate.fullName ?? "");
  const [isSavingName, setIsSavingName] = React.useState(false);
  const [pendingStage, setPendingStage] = React.useState<RecruiterQuickStage | null>(null);

  const timeline = React.useMemo(
    () => buildCandidateTimeline(candidate.callLogs, candidate.events),
    [candidate.callLogs, candidate.events],
  );

  const jobTitle = isArabic ? candidate.jobTitleAr : candidate.jobTitleEn;
  const familyName = isArabic ? candidate.familyNameAr : candidate.familyNameEn;
  const sourceName = isArabic ? candidate.sourceNameAr : candidate.sourceNameEn;
  const displayName = candidate.fullName ?? t("detail.unnamed");

  function handleSaveName(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSavingName) {
      return;
    }

    setIsSavingName(true);
    void updateCandidateNameAction({
      candidateId: candidate.id,
      fullName: nameDraft,
    })
      .then((res) => {
        if (res.status === "ok") {
          toast.success(t("detail.nameSaved"));
          setIsEditingName(false);
          router.refresh();
          return;
        }
        toast.error(res.message);
      })
      .catch(() => {
        toast.error(t("detail.nameError"));
      })
      .finally(() => {
        setIsSavingName(false);
      });
  }

  function handleQuickTransition(toStage: RecruiterQuickStage) {
    if (pendingStage || candidate.stage === toStage) {
      return;
    }

    setPendingStage(toStage);
    void recruiterTransitionAction({
      candidateId: candidate.id,
      toStage,
    })
      .then((res) => {
        if (res.status === "ok") {
          toast.success(t("detail.actions.transitionSuccess"));
          router.refresh();
          return;
        }
        toast.error(res.message);
      })
      .catch(() => {
        toast.error(t("detail.actions.transitionError"));
      })
      .finally(() => {
        setPendingStage(null);
      });
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div>
        <Link
          href="/candidates"
          className={cn(
            "text-text-muted hover:text-text inline-flex min-h-11 items-center gap-2 rounded-md px-2 py-2 text-sm font-medium transition-colors duration-150",
            "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
          )}
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          <span>{t("detail.backToList")}</span>
        </Link>
      </div>

      {/* Candidate header & metadata */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              {isEditingName ? (
                <form onSubmit={handleSaveName} className="flex flex-wrap items-center gap-2">
                  <Input
                    aria-label={t("detail.namePlaceholder")}
                    placeholder={t("detail.namePlaceholder")}
                    value={nameDraft}
                    onChange={(event) => setNameDraft(event.target.value)}
                    disabled={isSavingName}
                    containerClassName="min-w-48 flex-1"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    loading={isSavingName}
                    className="min-h-11"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>{t("detail.saveName")}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isSavingName}
                    onClick={() => {
                      setIsEditingName(false);
                      setNameDraft(candidate.fullName ?? "");
                    }}
                    className="min-h-11"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    <span>{tUi("cancel")}</span>
                  </Button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-text min-w-0 text-2xl leading-tight font-semibold">
                    {displayName}
                  </h1>
                  {canMutate && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={t("detail.editName")}
                      onClick={() => {
                        setNameDraft(candidate.fullName ?? "");
                        setIsEditingName(true);
                      }}
                    >
                      <Pencil className="text-text-muted h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <StageChip stage={candidate.stage} />
                <Badge variant="brand">{t(`detail.tracks.${candidate.decisionTrack}`)}</Badge>
                <span className="text-text-muted text-sm">{jobTitle}</span>
              </div>
            </div>
          </div>

          <dl className="border-border grid grid-cols-1 gap-3 border-t pt-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {canViewPhones && candidate.phoneDisplay && (
              <div className="flex flex-col gap-0.5">
                <dt className="text-text-muted text-xs">{t("detail.meta.phone")}</dt>
                <dd dir="ltr" className="text-text text-start font-semibold tabular-nums">
                  {candidate.phoneDisplay}
                </dd>
              </div>
            )}
            <div className="flex flex-col gap-0.5">
              <dt className="text-text-muted text-xs">{t("detail.meta.request")}</dt>
              <dd>
                <Link
                  href={`/requests/${candidate.requestId}`}
                  className="text-brand-600 hover:text-brand-700 inline-flex min-h-11 items-center font-medium hover:underline"
                >
                  {`${jobTitle} — ${candidate.department}`}
                </Link>
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-text-muted text-xs">{t("detail.meta.source")}</dt>
              <dd className="text-text font-medium">{sourceName}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-text-muted text-xs">{t("detail.meta.family")}</dt>
              <dd className="text-text font-medium">{familyName}</dd>
            </div>
            {showOwner && candidate.ownerName && (
              <div className="flex flex-col gap-0.5">
                <dt className="text-text-muted text-xs">{t("detail.meta.owner")}</dt>
                <dd className="text-text font-medium">{candidate.ownerName}</dd>
              </div>
            )}
            <div className="flex flex-col gap-0.5">
              <dt className="text-text-muted text-xs">{t("detail.meta.registeredAt")}</dt>
              <dd className="text-text font-medium tabular-nums">
                {formatCairoDate(candidate.createdAt, dateLocale)}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {/* Action bar for recruiter/admin */}
      {canMutate && (
        <Card data-slot="candidate-actions-bar">
          <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
            {canViewPhones && candidate.phoneE164 && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <a
                  href={buildTelHref(candidate.phoneE164)}
                  onClick={() => setShowPostCallPrompt(true)}
                  className={cn(
                    "bg-brand-600 hover:bg-brand-700 shadow-card inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150",
                    "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                  )}
                >
                  <PhoneCall className="h-4 w-4" aria-hidden="true" />
                  <span>{t("detail.actions.call")}</span>
                </a>

                <a
                  href={buildWhatsAppHref(candidate.phoneE164)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setShowPostCallPrompt(true)}
                  className={cn(
                    "border-border-strong bg-surface text-accent-700 hover:bg-accent-100 shadow-card inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-sm font-medium transition-colors duration-150",
                    "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                  )}
                >
                  <MessageCircle className="text-accent-600 h-4 w-4" aria-hidden="true" />
                  <span>{t("detail.actions.whatsapp")}</span>
                </a>

                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => {
                    setShowPostCallPrompt(false);
                    setCallDrawerOpen(true);
                  }}
                  className="min-h-12 w-full"
                >
                  <ClipboardCheck className="text-brand-600 h-4 w-4" aria-hidden="true" />
                  <span>{t("detail.actions.logCall")}</span>
                </Button>
              </div>
            )}

            {showPostCallPrompt && (
              <div
                role="status"
                className="border-border-strong bg-brand-50 text-text flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2.5 text-sm"
              >
                <span className="min-w-0 font-medium">{t("detail.actions.postCallPrompt")}</span>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setShowPostCallPrompt(false);
                    setCallDrawerOpen(true);
                  }}
                  className="min-h-11"
                >
                  {t("detail.actions.logCall")}
                </Button>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <p className="text-text-muted text-xs font-medium">
                {t("detail.actions.quickStagesTitle")}
              </p>
              <div className="flex flex-wrap gap-2">
                {RECRUITER_QUICK_STAGES.map((stageKey) => {
                  const isCurrent = candidate.stage === stageKey;
                  const isNegative = STAGE_META[stageKey].tone === "danger";
                  return (
                    <Button
                      key={stageKey}
                      type="button"
                      variant={isCurrent ? "primary" : "secondary"}
                      size="sm"
                      loading={pendingStage === stageKey}
                      disabled={isCurrent || pendingStage !== null}
                      onClick={() => handleQuickTransition(stageKey)}
                      className={cn(
                        "min-h-11",
                        !isCurrent && isNegative && "text-danger hover:bg-danger-bg",
                      )}
                    >
                      <span>{tUi(`stages.${stageKey}`)}</span>
                    </Button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Modular Interviews & Employment Section (extension slot for C-05) */}
      <Card data-slot="candidate-interviews-slot">
        <CardHeader className="pb-3">
          <CardTitle>{t("detail.interviewsSectionTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {interviewSlot}

          {candidate.interviews.length > 0 ? (
            <div className="flex flex-col gap-2">
              {candidate.interviews.map((interview) => (
                <div
                  key={interview.id}
                  className="border-border bg-surface-subtle flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2.5 text-sm"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-text font-medium">
                      {t(`detail.interviewType.${interview.interviewerType}`)}
                      {interview.managerName ? ` — ${interview.managerName}` : ""}
                    </span>
                    <span className="text-text-muted text-xs tabular-nums">
                      {formatCairoDateTime(interview.scheduledAt, dateLocale)}
                    </span>
                  </div>
                  <Badge
                    variant={
                      interview.decision === "accepted"
                        ? "success"
                        : interview.decision === "rejected"
                          ? "danger"
                          : "neutral"
                    }
                  >
                    {t(`detail.interviewDecision.${interview.decision}`)}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            !interviewSlot && (
              <p className="text-text-muted text-sm">{t("detail.interviewsPlaceholder")}</p>
            )
          )}

          {candidate.employment && (
            <div className="border-border flex flex-col gap-2 border-t pt-3">
              <p className="text-text text-sm font-semibold">{t("detail.employment.title")}</p>
              <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
                {candidate.employment.contractSignedAt && (
                  <div className="bg-surface-subtle rounded-md p-2.5">
                    <dt className="text-text-muted">{t("detail.employment.contractSigned")}</dt>
                    <dd className="text-text mt-0.5 font-medium tabular-nums">
                      {formatCairoDate(candidate.employment.contractSignedAt, dateLocale)}
                    </dd>
                  </div>
                )}
                <div className="bg-surface-subtle rounded-md p-2.5">
                  <dt className="text-text-muted">{t("detail.employment.trainingStatus")}</dt>
                  <dd className="text-text mt-0.5 font-medium">
                    {t(`detail.employment.training.${candidate.employment.trainingStatus}`)}
                  </dd>
                </div>
                {candidate.employment.workStartedAt && (
                  <div className="bg-surface-subtle rounded-md p-2.5">
                    <dt className="text-text-muted">{t("detail.employment.workStarted")}</dt>
                    <dd className="text-text mt-0.5 font-medium tabular-nums">
                      {formatCairoDate(candidate.employment.workStartedAt, dateLocale)}
                    </dd>
                  </div>
                )}
                <div className="bg-surface-subtle rounded-md p-2.5">
                  <dt className="text-text-muted">{t("detail.employment.retentionStatus")}</dt>
                  <dd className="text-text mt-0.5 font-medium">
                    {t(`detail.employment.retention.${candidate.employment.retentionStatus}`)}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Merged Chronological Timeline */}
      <Card data-slot="candidate-timeline">
        <CardHeader className="pb-3">
          <CardTitle>{t("timeline.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          {timeline.length === 0 ? (
            <p className="text-text-muted text-sm">{t("timeline.empty")}</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {timeline.map((entry) => {
                if (entry.kind === "call") {
                  const { call } = entry;
                  return (
                    <li
                      key={entry.id}
                      className="border-border bg-surface-subtle flex flex-col gap-2 rounded-md border p-3 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <PhoneCall
                            className="text-brand-600 h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="text-text font-semibold">{t("timeline.callEntry")}</span>
                          <Badge
                            variant={
                              call.outcome === "answered_interested"
                                ? "success"
                                : call.outcome === "answered_not_interested" ||
                                    call.outcome === "wrong_number"
                                  ? "danger"
                                  : "info"
                            }
                          >
                            {t(`calls.outcomes.${call.outcome}`)}
                          </Badge>
                        </div>
                        <span className="text-text-muted text-xs tabular-nums">
                          {formatCairoDateTime(call.calledAt, dateLocale)}
                        </span>
                      </div>

                      {call.note && (
                        <p className="text-text text-sm leading-relaxed">{call.note}</p>
                      )}

                      <div className="text-text-muted flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                        {call.recruiterName && (
                          <span>{t("timeline.byActor", { name: call.recruiterName })}</span>
                        )}
                        {call.nextFollowupAt && (
                          <span className="text-brand-700 inline-flex items-center gap-1 font-medium tabular-nums">
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {t("timeline.nextFollowup", {
                                date: formatCairoDate(call.nextFollowupAt, dateLocale),
                              })}
                            </span>
                          </span>
                        )}
                      </div>
                    </li>
                  );
                }

                const { event } = entry;
                return (
                  <li
                    key={entry.id}
                    className="border-border bg-surface flex flex-col gap-2 rounded-md border p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <GitCommitHorizontal
                          className="text-accent-600 h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-text font-semibold">
                          {event.eventType === "registered"
                            ? t("timeline.registeredEntry")
                            : t("timeline.eventEntry")}
                        </span>
                        {event.fromStage && <StageChip stage={event.fromStage} />}
                        {event.fromStage && event.toStage && (
                          <span className="text-text-muted text-xs" aria-hidden="true">
                            →
                          </span>
                        )}
                        {event.toStage && <StageChip stage={event.toStage} />}
                      </div>
                      <span className="text-text-muted text-xs tabular-nums">
                        {formatCairoDateTime(event.occurredAt, dateLocale)}
                      </span>
                    </div>

                    {event.note && (
                      <p className="text-text text-sm leading-relaxed">{event.note}</p>
                    )}

                    <div className="text-text-muted flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      {event.actorName && (
                        <span>{t("timeline.byActor", { name: event.actorName })}</span>
                      )}
                      {event.paperRef && (
                        <Badge variant="neutral" className="tabular-nums">
                          <FileText className="h-3 w-3" aria-hidden="true" />
                          <span>{t("timeline.paperRef", { ref: event.paperRef })}</span>
                        </Badge>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </CardContent>
      </Card>

      {canMutate && (
        <CallResultDrawer
          open={callDrawerOpen}
          onOpenChange={setCallDrawerOpen}
          candidateId={candidate.id}
          candidateDisplayName={displayName}
          onSuccess={() => router.refresh()}
        />
      )}
    </div>
  );
}
