"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Briefcase,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  MessageCircle,
  PhoneCall,
  UserPlus,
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
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  StageChip,
} from "@/components/ui";
import { formatCairoDateTime, type DateLocale } from "@/lib/dates";
import { buildTelHref, buildWhatsAppHref } from "@/lib/phone";
import { cn } from "@/lib/utils";
import type { DueFollowupItem, RecruiterHomeKpis } from "./home-requests-helpers";

export interface RecruiterHomeViewProps {
  displayName: string;
  kpis: RecruiterHomeKpis;
  followups: DueFollowupItem[];
  quickAddRequests: QuickAddRequestOption[];
  quickAddSources: QuickAddSourceOption[];
  canViewPhones: boolean;
  loadError?: boolean;
}

/**
 * Recruiter Home dashboard featuring a prominent Quick-Add Candidate trigger,
 * Cairo-month personal KPIs, and today's & overdue candidate follow-ups.
 */
export function RecruiterHomeView({
  displayName,
  kpis,
  followups,
  quickAddRequests,
  quickAddSources,
  canViewPhones,
  loadError = false,
}: RecruiterHomeViewProps) {
  const t = useTranslations("candidates.home");
  const tCalls = useTranslations("candidates.calls");
  const locale = useLocale();
  const router = useRouter();
  const isArabic = locale === "ar";
  const dateLocale: DateLocale = isArabic ? "ar" : "en";

  const overdueCount = React.useMemo(
    () => followups.filter((item) => item.isOverdue).length,
    [followups],
  );

  const kpiCards = [
    {
      key: "registered",
      label: t("kpis.registered"),
      value: kpis.registeredCount,
      icon: UserPlus,
      toneClass: "bg-brand-100 text-brand-700",
    },
    {
      key: "calls",
      label: t("kpis.calls"),
      value: kpis.callsCount,
      icon: PhoneCall,
      toneClass: "bg-info-bg text-info",
    },
    {
      key: "interviews",
      label: t("kpis.interviews"),
      value: kpis.interviewsCount,
      icon: CalendarCheck,
      toneClass: "bg-accent-100 text-accent-700",
    },
    {
      key: "conversions",
      label: t("kpis.conversions"),
      value: kpis.conversionsCount,
      icon: CheckCircle2,
      toneClass: "bg-success-bg text-success",
    },
  ] as const;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Hero / Quick-Add banner */}
      <Card className="border-brand-100 bg-surface">
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-text text-2xl leading-tight font-semibold">
              {t("title", { name: displayName })}
            </h1>
            <p className="text-text-muted text-sm leading-relaxed">{t("subtitle")}</p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <QuickAddCandidateButton
              size="lg"
              requests={quickAddRequests}
              sources={quickAddSources}
              onSuccess={() => router.refresh()}
              className="w-full sm:w-auto"
            />
            <div className="flex items-center gap-2">
              <Link
                href="/requests"
                className={cn(
                  "border-border-strong bg-surface text-text hover:bg-surface-subtle inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors duration-150 sm:flex-initial",
                  "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                )}
              >
                <Briefcase className="text-brand-600 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t("viewRequests")}</span>
              </Link>
              <Link
                href="/candidates"
                className={cn(
                  "border-border-strong bg-surface text-text hover:bg-surface-subtle inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors duration-150 sm:flex-initial",
                  "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                )}
              >
                <Users className="text-brand-600 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t("viewCandidates")}</span>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {loadError && (
        <Card className="border-danger/30 bg-danger-bg">
          <CardContent className="text-danger flex items-center gap-2.5 p-4">
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="text-sm font-medium">{t("loadError")}</p>
          </CardContent>
        </Card>
      )}

      {/* Monthly KPIs */}
      <section aria-labelledby="home-kpis-heading" className="flex flex-col gap-3">
        <h2 id="home-kpis-heading" className="text-text text-lg font-semibold">
          {t("kpisTitle")}
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-slot="home-kpi-grid">
          {kpiCards.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.key}>
                <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="text-text-muted text-xs leading-snug font-medium">
                      {item.label}
                    </span>
                    <span className="text-text text-2xl font-bold tabular-nums sm:text-3xl">
                      {item.value}
                    </span>
                  </div>
                  <div
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                      item.toneClass,
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Today's & Overdue Follow-ups */}
      <section aria-labelledby="home-followups-heading" className="flex flex-col gap-3">
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle id="home-followups-heading" className="text-lg">
                {t("followupsTitle")}
              </CardTitle>
              <Badge variant="brand" className="tabular-nums">
                {t("followupsCount", { count: followups.length })}
              </Badge>
              {overdueCount > 0 && (
                <Badge variant="danger" className="tabular-nums">
                  {t("overdueCount", { count: overdueCount })}
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent>
            {followups.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title={t("emptyFollowupsTitle")}
                description={t("emptyFollowupsDescription")}
              />
            ) : (
              <div className="flex flex-col gap-3" data-slot="home-followups-list">
                {followups.map((item) => {
                  const jobTitle = isArabic ? item.jobTitleAr : item.jobTitleEn;
                  return (
                    <article
                      key={item.candidateId}
                      className={cn(
                        "border-border flex flex-col gap-3 rounded-lg border bg-surface p-4 lg:flex-row lg:items-center lg:justify-between",
                        item.isOverdue && "border-danger/30 bg-danger-bg/30",
                      )}
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/candidates/${item.candidateId}`}
                            className="text-text hover:text-brand-700 inline-flex min-h-11 items-center text-base font-semibold hover:underline"
                          >
                            {item.fullName ?? t("unnamed")}
                          </Link>
                          <Badge variant={item.isOverdue ? "danger" : "brand"}>
                            {item.isOverdue ? t("badges.overdue") : t("badges.today")}
                          </Badge>
                          <StageChip stage={item.stage} />
                        </div>

                        <div className="text-text-muted flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                          <span>{`${jobTitle} — ${item.department}`}</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {t("followupAt", {
                                date: formatCairoDateTime(item.nextFollowupAt, dateLocale),
                              })}
                            </span>
                          </span>
                          <span>{tCalls(`outcomes.${item.outcome}`)}</span>
                        </div>

                        {item.note && (
                          <p className="text-text rounded-md bg-surface-subtle px-3 py-2 text-xs leading-relaxed">
                            {item.note}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {canViewPhones && item.phoneE164 && (
                          <>
                            <a
                              href={buildTelHref(item.phoneE164)}
                              className={cn(
                                "bg-brand-600 hover:bg-brand-700 shadow-card inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium text-white transition-colors duration-150 sm:flex-initial",
                                "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                              )}
                            >
                              <PhoneCall className="h-4 w-4" aria-hidden="true" />
                              <span>{t("actions.call")}</span>
                            </a>

                            <a
                              href={buildWhatsAppHref(item.phoneE164)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={cn(
                                "border-border-strong bg-surface text-accent-700 hover:bg-accent-100 shadow-card inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border px-3.5 py-2 text-sm font-medium transition-colors duration-150 sm:flex-initial",
                                "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                              )}
                            >
                              <MessageCircle
                                className="text-accent-600 h-4 w-4"
                                aria-hidden="true"
                              />
                              <span>{t("actions.whatsapp")}</span>
                            </a>
                          </>
                        )}

                        <Link
                          href={`/candidates/${item.candidateId}`}
                          className={cn(
                            "border-border-strong bg-surface text-brand-700 hover:bg-brand-50 inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium transition-colors duration-150 sm:flex-initial",
                            "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                          )}
                        >
                          <span>{t("actions.openCandidate")}</span>
                          <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
