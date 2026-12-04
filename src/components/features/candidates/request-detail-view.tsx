"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  ChevronRight,
  FileText,
  Layers,
  Phone,
  RefreshCw,
  Users,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type {
  QuickAddRequestOption,
  QuickAddSourceOption,
} from "@/components/features/candidates/candidate-schemas";
import { QuickAddCandidateButton } from "@/components/features/candidates/quick-add-candidate-drawer";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  StageChip,
} from "@/components/ui";
import { formatCairoDate, type DateLocale } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Enums } from "@/types/database.types";
import {
  computeRequestProgress,
  type OpenRequestItem,
  type RequestCandidateItem,
} from "./home-requests-helpers";

export interface RequestDetailViewProps {
  request: OpenRequestItem;
  candidates: RequestCandidateItem[];
  quickAddRequests: QuickAddRequestOption[];
  quickAddSources: QuickAddSourceOption[];
  canMutate: boolean;
  canViewPhones: boolean;
  showOwner: boolean;
  loadError?: boolean;
}

function getPriorityBadgeVariant(
  priority: Enums<"request_priority">,
): "danger" | "warning" | "info" | "neutral" {
  switch (priority) {
    case "urgent":
      return "danger";
    case "high":
      return "warning";
    case "normal":
      return "info";
    case "low":
      return "neutral";
  }
}

function getStatusBadgeVariant(status: Enums<"request_status">): "brand" | "neutral" | "danger" {
  switch (status) {
    case "open":
      return "brand";
    case "closed":
      return "neutral";
    case "cancelled":
      return "danger";
  }
}

/**
 * Hiring Request detail view showing full request metadata, headcount
 * fulfillment progress, Quick-Add Candidate trigger for mutating roles, and
 * privacy-aware candidate directory scoped to this request.
 */
export function RequestDetailView({
  request,
  candidates,
  quickAddRequests,
  quickAddSources,
  canMutate,
  canViewPhones,
  showOwner,
  loadError = false,
}: RequestDetailViewProps) {
  const t = useTranslations("candidates.requests");
  const tUi = useTranslations("ui");
  const locale = useLocale();
  const router = useRouter();
  const isArabic = locale === "ar";
  const dateLocale: DateLocale = isArabic ? "ar" : "en";

  const jobTitle = request.job ? (isArabic ? request.job.titleAr : request.job.titleEn) : "—";
  const familyName = request.job
    ? isArabic
      ? request.job.familyNameAr
      : request.job.familyNameEn
    : "—";
  const progress = computeRequestProgress(request.hiredCount, request.headcount);

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* Top navigation & Quick-Add */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/requests"
          className={cn(
            "text-text-muted hover:text-text inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 py-2 text-sm font-medium transition-colors duration-150",
            "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
          )}
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          <span>{t("backToRequests")}</span>
        </Link>

        {canMutate && request.status === "open" && (
          <QuickAddCandidateButton
            defaultRequestId={request.id}
            requests={quickAddRequests}
            sources={quickAddSources}
            onSuccess={() => router.refresh()}
          />
        )}
      </div>

      {/* Request Summary Card */}
      <Card>
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <h1 className="text-text text-2xl leading-tight font-semibold">{jobTitle}</h1>
              <div className="text-text-muted flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{familyName}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{request.department}</span>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={getStatusBadgeVariant(request.status)}>
                {t(`status.${request.status}`)}
              </Badge>
              <Badge variant={getPriorityBadgeVariant(request.priority)}>
                {t(`priority.${request.priority}`)}
              </Badge>
            </div>
          </div>

          {request.job && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={request.job.decisionTrack === "recruiter" ? "brand" : "accent"}>
                {t(`track.${request.job.decisionTrack}`)}
              </Badge>
              <Badge variant="neutral">{t(`volume.${request.job.volumeType}`)}</Badge>
              <Badge variant="neutral">{t(`level.${request.job.level}`)}</Badge>
            </div>
          )}
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {/* Progress bar */}
          <div className="flex flex-col gap-2 rounded-lg bg-surface-subtle p-4">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-medium text-text">{t("progress.label")}</span>
              <span className="font-semibold text-text tabular-nums">
                {t("progress.hiredRatio", {
                  hired: progress.hired,
                  headcount: progress.headcount,
                })}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={t("progress.label")}
              aria-valuenow={progress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-3 w-full overflow-hidden rounded-pill bg-border"
            >
              <div
                className={cn(
                  "h-full rounded-pill transition-[width] duration-200",
                  progress.isComplete ? "bg-success" : "bg-brand-600",
                )}
                style={{ width: `${progress.percent}%` }}
              />
            </div>
            <div className="text-text-muted flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t("progress.pipelineCount", { count: request.activePipelineCount })}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {request.targetDate
                    ? t("progress.targetDate", {
                        date: formatCairoDate(request.targetDate, dateLocale),
                      })
                    : t("progress.noTargetDate")}
                </span>
              </span>
              <span>
                {t("progress.openedAt", {
                  date: formatCairoDate(request.createdAt, dateLocale),
                })}
              </span>
            </div>
          </div>

          {/* Notes */}
          <div className="border-border flex flex-col gap-1.5 border-t pt-3">
            <div className="text-text-muted flex items-center gap-1.5 text-xs font-medium">
              <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t("detail.notes")}</span>
            </div>
            <p className="text-text text-sm leading-relaxed whitespace-pre-line">
              {request.notes ?? t("detail.noNotes")}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Candidates section */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-lg">{t("detail.candidatesTitle")}</CardTitle>
          <Badge variant="brand" className="tabular-nums">
            {t("detail.candidatesCount", { count: candidates.length })}
          </Badge>
        </CardHeader>

        <CardContent>
          {loadError ? (
            <div
              role="alert"
              className="border-danger/30 bg-danger-bg text-danger flex flex-col items-center gap-3 rounded-lg border px-4 py-6 text-center"
            >
              <AlertCircle className="h-7 w-7 shrink-0" aria-hidden="true" />
              <p className="text-sm font-medium">{t("detail.candidatesLoadError")}</p>
              <Button
                type="button"
                variant="secondary"
                onClick={() => router.refresh()}
                className="min-h-11"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>{tUi("retry")}</span>
              </Button>
            </div>
          ) : candidates.length === 0 ? (
            <EmptyState
              icon={Users}
              title={t("detail.emptyCandidatesTitle")}
              description={t("detail.emptyCandidatesDescription")}
              action={
                canMutate && request.status === "open" ? (
                  <QuickAddCandidateButton
                    defaultRequestId={request.id}
                    requests={quickAddRequests}
                    sources={quickAddSources}
                    onSuccess={() => router.refresh()}
                  />
                ) : undefined
              }
            />
          ) : (
            <>
              {/* Mobile stacked cards */}
              <div className="flex flex-col gap-3 md:hidden" data-slot="request-candidates-mobile">
                {candidates.map((item) => (
                  <div
                    key={item.id}
                    className="border-border flex flex-col gap-2.5 rounded-lg border bg-surface p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/candidates/${item.id}`}
                        className="text-text hover:text-brand-700 inline-flex min-h-11 items-center font-semibold hover:underline"
                      >
                        {item.fullName ?? t("detail.unnamed")}
                      </Link>
                      <StageChip stage={item.stage} className="shrink-0" />
                    </div>

                    <div className="text-text-muted flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                      {canViewPhones && item.phoneDisplay && (
                        <span
                          dir="ltr"
                          className="text-text inline-flex items-center gap-1 font-medium tabular-nums"
                        >
                          <Phone className="text-brand-600 h-3.5 w-3.5" aria-hidden="true" />
                          <span>{item.phoneDisplay}</span>
                        </span>
                      )}
                      <span>{isArabic ? item.sourceNameAr : item.sourceNameEn}</span>
                      {showOwner && item.ownerName && <span>{item.ownerName}</span>}
                      <span className="tabular-nums">
                        {formatCairoDate(item.stageChangedAt, dateLocale)}
                      </span>
                    </div>

                    <Link
                      href={`/candidates/${item.id}`}
                      className={cn(
                        "border-border-strong bg-surface-subtle text-brand-700 hover:bg-brand-50 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors duration-150",
                        "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                      )}
                    >
                      <span>{t("detail.viewCandidate")}</span>
                      <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block" data-slot="request-candidates-table">
                <table className="w-full border-collapse text-start text-sm">
                  <thead>
                    <tr className="border-border bg-surface-subtle text-text-muted border-b text-xs font-semibold">
                      <th className="px-4 py-3 text-start">{t("detail.columns.candidate")}</th>
                      {canViewPhones && (
                        <th className="px-4 py-3 text-start">{t("detail.columns.phone")}</th>
                      )}
                      <th className="px-4 py-3 text-start">{t("detail.columns.source")}</th>
                      <th className="px-4 py-3 text-start">{t("detail.columns.stage")}</th>
                      {showOwner && (
                        <th className="px-4 py-3 text-start">{t("detail.columns.owner")}</th>
                      )}
                      <th className="px-4 py-3 text-start">{t("detail.columns.updatedAt")}</th>
                      <th className="px-4 py-3 text-end">{t("detail.columns.actions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {candidates.map((item) => (
                      <tr
                        key={item.id}
                        className="border-border hover:bg-brand-50/40 border-b transition-colors duration-150 last:border-b-0"
                      >
                        <td className="px-4 py-3 font-medium">
                          <Link
                            href={`/candidates/${item.id}`}
                            className="text-text hover:text-brand-700 inline-flex min-h-11 items-center hover:underline"
                          >
                            {item.fullName ?? t("detail.unnamed")}
                          </Link>
                        </td>
                        {canViewPhones && (
                          <td className="text-text px-4 py-3 tabular-nums">
                            {item.phoneDisplay ? (
                              <span dir="ltr" className="inline-block">
                                {item.phoneDisplay}
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                        )}
                        <td className="text-text-muted px-4 py-3">
                          {isArabic ? item.sourceNameAr : item.sourceNameEn}
                        </td>
                        <td className="px-4 py-3">
                          <StageChip stage={item.stage} />
                        </td>
                        {showOwner && (
                          <td className="text-text-muted px-4 py-3">{item.ownerName ?? "—"}</td>
                        )}
                        <td className="text-text-muted px-4 py-3 tabular-nums">
                          {formatCairoDate(item.stageChangedAt, dateLocale)}
                        </td>
                        <td className="px-4 py-3 text-end">
                          <Link
                            href={`/candidates/${item.id}`}
                            className={cn(
                              "text-brand-700 hover:bg-brand-50 inline-flex min-h-11 items-center gap-1 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150",
                              "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                            )}
                          >
                            <span>{t("detail.viewCandidate")}</span>
                            <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
