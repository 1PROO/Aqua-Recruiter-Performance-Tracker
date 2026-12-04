"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  FileSignature,
  FileText,
  GraduationCap,
  type LucideIcon,
  RefreshCw,
  Search,
  Send,
  User,
  X,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  bulkConfirmPendingAction,
  confirmPendingAction,
  type PendingFieldKey,
} from "@/app/(app)/admin/pending/actions";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Checkbox,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  EmptyState,
  Input,
  Label,
  StageChip,
  Textarea,
  toast,
} from "@/components/ui";
import { formatCairoDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  bulkConfirmPendingSchema,
  cairoDateToOccurredAtIso,
  computeCairoDaysElapsed,
  confirmPendingSchema,
  getActionsForItem,
  getCompatibleBulkActions,
  getPendingTabForStage,
  isValidIsoCalendarDate,
  PENDING_QUEUE_TABS,
  type AdminPendingTargetStage,
  type GroupedPendingQueue,
  type PendingActionDefinition,
  type PendingActionKey,
  type PendingQueueItem,
  type PendingQueueTab,
} from "./pending-schemas";

export interface PendingQueueViewProps {
  initialQueue: GroupedPendingQueue;
  defaultOccurredAt: string;
  loadError?: boolean;
}

type DrawerTargetState =
  | {
      mode: "single";
      item: PendingQueueItem;
      action: PendingActionDefinition;
    }
  | {
      mode: "bulk";
      items: PendingQueueItem[];
      action: PendingActionDefinition;
    };

const TAB_ICONS: Record<PendingQueueTab, LucideIcon> = {
  awaiting_manager: Send,
  awaiting_contract: FileSignature,
  awaiting_training: GraduationCap,
  awaiting_work_start: Briefcase,
  retention_due: Award,
};

const ACTION_ICONS: Record<PendingActionKey, LucideIcon> = {
  manager_accepted: CheckCircle2,
  manager_rejected: XCircle,
  contract_signed: FileSignature,
  did_not_start: XCircle,
  training_attended: GraduationCap,
  training_not_attended: XCircle,
  work_started: Briefcase,
  retained_30d: Award,
  left_before_30d: XCircle,
};

function getJobTitle(item: Pick<PendingQueueItem, "jobTitleAr" | "jobTitleEn">, locale: string): string {
  const title = locale === "en" ? item.jobTitleEn : item.jobTitleAr;
  return title || item.jobTitleAr || item.jobTitleEn || "—";
}

function getButtonVariantForAction(
  action: PendingActionDefinition,
  index: number,
): "primary" | "secondary" | "danger" {
  if (action.tone === "negative") {
    return "danger";
  }
  return index === 0 ? "primary" : "secondary";
}

/**
 * Admin Pending Queue screen: 4 grouped confirmation tabs with live counts,
 * multi-select bulk actions, and an event-date/paper-ref confirmation Drawer.
 */
export function PendingQueueView({
  initialQueue,
  defaultOccurredAt,
  loadError = false,
}: PendingQueueViewProps) {
  const t = useTranslations("admin.pending");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const dateLocale = locale === "en" ? "en" : "ar";

  const [queue, setQueue] = React.useState<GroupedPendingQueue>(initialQueue);
  const [prevInitialQueue, setPrevInitialQueue] =
    React.useState<GroupedPendingQueue>(initialQueue);

  if (initialQueue !== prevInitialQueue) {
    setPrevInitialQueue(initialQueue);
    setQueue(initialQueue);
  }

  const [activeTab, setActiveTab] = React.useState<PendingQueueTab>(() => {
    for (const tab of PENDING_QUEUE_TABS) {
      if (initialQueue[tab].length > 0) {
        return tab;
      }
    }
    return "awaiting_manager";
  });

  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);

  // Confirmation drawer state
  const [drawerTarget, setDrawerTarget] = React.useState<DrawerTargetState | null>(null);
  const [occurredAt, setOccurredAt] = React.useState(defaultOccurredAt);
  const [paperRef, setPaperRef] = React.useState("");
  const [note, setNote] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Partial<Record<PendingFieldKey, string>>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const errorSummaryRef = React.useRef<HTMLDivElement>(null);

  const activeItems = queue[activeTab];

  const filteredItems = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return activeItems;
    }
    return activeItems.filter((item) => {
      const nameMatch = item.fullName?.toLowerCase().includes(query) ?? false;
      const jobArMatch = item.jobTitleAr.toLowerCase().includes(query);
      const jobEnMatch = item.jobTitleEn.toLowerCase().includes(query);
      const deptMatch = item.department.toLowerCase().includes(query);
      const ownerMatch = item.ownerName?.toLowerCase().includes(query) ?? false;
      return nameMatch || jobArMatch || jobEnMatch || deptMatch || ownerMatch;
    });
  }, [activeItems, searchQuery]);

  const selectedIdSet = React.useMemo(() => new Set(selectedIds), [selectedIds]);

  const selectedItems = React.useMemo(
    () => activeItems.filter((item) => selectedIdSet.has(item.id)),
    [activeItems, selectedIdSet],
  );

  const compatibleBulkActions = React.useMemo(
    () => getCompatibleBulkActions(activeTab, selectedItems),
    [activeTab, selectedItems],
  );

  const allFilteredSelected =
    filteredItems.length > 0 && filteredItems.every((item) => selectedIdSet.has(item.id));

  function handleTabChange(nextTab: PendingQueueTab) {
    setActiveTab(nextTab);
    setSelectedIds([]);
  }

  function toggleItemSelection(candidateId: string) {
    setSelectedIds((prev) =>
      prev.includes(candidateId)
        ? prev.filter((id) => id !== candidateId)
        : [...prev, candidateId],
    );
  }

  function toggleSelectAll() {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredItems.map((item) => item.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const nextSet = new Set(selectedIds);
      for (const item of filteredItems) {
        nextSet.add(item.id);
      }
      setSelectedIds(Array.from(nextSet));
    }
  }

  function clearSelection() {
    setSelectedIds([]);
  }

  function openSingleDrawer(item: PendingQueueItem, action: PendingActionDefinition) {
    setDrawerTarget({ mode: "single", item, action });
    setOccurredAt(defaultOccurredAt);
    setPaperRef("");
    setNote("");
    setFieldErrors({});
    setFormError(null);
  }

  function openBulkDrawer(action: PendingActionDefinition) {
    if (selectedItems.length === 0) {
      return;
    }
    setDrawerTarget({ mode: "bulk", items: selectedItems, action });
    setOccurredAt(defaultOccurredAt);
    setPaperRef("");
    setNote("");
    setFieldErrors({});
    setFormError(null);
  }

  function handleDrawerOpenChange(open: boolean) {
    if (!open && !isSubmitting) {
      setDrawerTarget(null);
      setFieldErrors({});
      setFormError(null);
    }
  }

  function focusErrorSummary() {
    requestAnimationFrame(() => {
      errorSummaryRef.current?.focus();
    });
  }

  function mapClientIssues(
    issues: ReadonlyArray<{ path: PropertyKey[] }>,
  ): Partial<Record<PendingFieldKey, string>> {
    const errors: Partial<Record<PendingFieldKey, string>> = {};
    for (const issue of issues) {
      const field = issue.path[0];
      if (field === "occurredAt" && !errors.occurredAt) {
        errors.occurredAt = t("validation.occurredAtInvalid");
      } else if (field === "paperRef" && !errors.paperRef) {
        errors.paperRef = t("validation.paperRefTooLong");
      } else if (field === "note" && !errors.note) {
        errors.note = t("validation.noteTooLong");
      } else if (field === "candidateIds" && !errors.candidateIds) {
        errors.candidateIds = t("validation.candidateIdsInvalid");
      }
    }
    return errors;
  }

  function applyConfirmedTransition(
    confirmedIds: ReadonlyArray<string>,
    toStage: AdminPendingTargetStage,
    occurredAtDateStr?: string,
  ): PendingQueueTab | null {
    const confirmedSet = new Set(confirmedIds);
    const destinationTab = getPendingTabForStage(toStage);
    const eventIso =
      occurredAtDateStr && isValidIsoCalendarDate(occurredAtDateStr)
        ? cairoDateToOccurredAtIso(occurredAtDateStr)
        : new Date().toISOString();

    setQueue((prev) => {
      const sourceItems = prev[activeTab];
      const remainingSource = sourceItems.filter((item) => !confirmedSet.has(item.id));

      if (!destinationTab || destinationTab === activeTab) {
        return {
          ...prev,
          [activeTab]: remainingSource,
        };
      }

      const movedItems: PendingQueueItem[] = sourceItems
        .filter((item) => confirmedSet.has(item.id))
        .map((item) => {
          const nextEmployment =
            toStage === "contract_signed"
              ? {
                  contractSignedAt: eventIso,
                  trainingStatus: item.employment?.trainingStatus ?? ("pending" as const),
                  trainingAt: item.employment?.trainingAt ?? null,
                  workStartedAt: item.employment?.workStartedAt ?? null,
                  retentionDueAt: item.employment?.retentionDueAt ?? null,
                  retentionStatus: item.employment?.retentionStatus ?? ("pending" as const),
                }
              : toStage === "training_attended"
                ? {
                    contractSignedAt: item.employment?.contractSignedAt ?? item.stageChangedAt,
                    trainingStatus: "attended" as const,
                    trainingAt: eventIso,
                    workStartedAt: item.employment?.workStartedAt ?? null,
                    retentionDueAt: item.employment?.retentionDueAt ?? null,
                    retentionStatus: item.employment?.retentionStatus ?? ("pending" as const),
                  }
                : item.employment;

          return {
            ...item,
            stage: toStage,
            stageChangedAt: eventIso,
            waitingDays: computeCairoDaysElapsed(eventIso),
            employment: nextEmployment,
          };
        });

      const mergedDestination = [
        ...prev[destinationTab].filter((item) => !confirmedSet.has(item.id)),
        ...movedItems,
      ].sort((a, b) => b.waitingDays - a.waitingDays);

      return {
        ...prev,
        [activeTab]: remainingSource,
        [destinationTab]: mergedDestination,
      };
    });

    setSelectedIds((prev) => prev.filter((id) => !confirmedSet.has(id)));
    return destinationTab;
  }

  async function handleConfirmSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!drawerTarget || isSubmitting) {
      return;
    }

    const trimmedOccurredAt = occurredAt.trim();
    if (!trimmedOccurredAt) {
      setFieldErrors({ occurredAt: t("validation.occurredAtInvalid") });
      setFormError(t("validation.summaryTitle"));
      focusErrorSummary();
      return;
    }

    const basePayload = {
      toStage: drawerTarget.action.toStage,
      occurredAt: trimmedOccurredAt,
      paperRef: paperRef.trim() || undefined,
      note: note.trim() || undefined,
      trainingNotAttended: drawerTarget.action.trainingNotAttended,
    };

    if (drawerTarget.mode === "single") {
      const payload = {
        candidateId: drawerTarget.item.id,
        ...basePayload,
      };
      const validated = confirmPendingSchema.safeParse(payload);
      if (!validated.success) {
        setFieldErrors(mapClientIssues(validated.error.issues));
        setFormError(t("validation.summaryTitle"));
        focusErrorSummary();
        return;
      }

      setFieldErrors({});
      setFormError(null);
      setIsSubmitting(true);

      try {
        const result = await confirmPendingAction(payload);
        if (!result.ok) {
          if (result.fieldErrors) {
            setFieldErrors(result.fieldErrors);
          }
          setFormError(result.error);
          focusErrorSummary();
          return;
        }

        const displayName = drawerTarget.item.fullName?.trim() || t("card.unnamedCandidate");
        const destinationTab = applyConfirmedTransition(
          [drawerTarget.item.id],
          result.toStage,
          trimmedOccurredAt,
        );
        if (destinationTab) {
          toast.success(
            t("toasts.confirmedSingleMoved", {
              action: t(`actions.${drawerTarget.action.key}`),
              name: displayName,
              tab: t(`tabs.${destinationTab}`),
            }),
          );
        } else {
          toast.success(
            t("toasts.confirmedSingle", {
              action: t(`actions.${drawerTarget.action.key}`),
              name: displayName,
            }),
          );
        }
        setDrawerTarget(null);
        router.refresh();
      } catch {
        setFormError(t("errors.confirmFailed"));
        focusErrorSummary();
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const candidateIds = drawerTarget.items.map((item) => item.id);
    const bulkPayload = {
      candidateIds,
      ...basePayload,
    };
    const validatedBulk = bulkConfirmPendingSchema.safeParse(bulkPayload);
    if (!validatedBulk.success) {
      setFieldErrors(mapClientIssues(validatedBulk.error.issues));
      setFormError(t("validation.summaryTitle"));
      focusErrorSummary();
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsSubmitting(true);

    try {
      const result = await bulkConfirmPendingAction(bulkPayload);
      if (!result.ok) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setFormError(result.error);
        focusErrorSummary();
        return;
      }

      const destinationTab = applyConfirmedTransition(
        result.confirmedIds,
        result.toStage,
        trimmedOccurredAt,
      );
      if (result.failedIds.length > 0) {
        toast.error(
          t("toasts.partialBulk", {
            confirmed: result.confirmedIds.length,
            failed: result.failedIds.length,
          }),
        );
      } else if (destinationTab) {
        toast.success(
          t("toasts.confirmedBulkMoved", {
            action: t(`actions.${drawerTarget.action.key}`),
            count: result.confirmedIds.length,
            tab: t(`tabs.${destinationTab}`),
          }),
        );
      } else {
        toast.success(
          t("toasts.confirmedBulk", {
            action: t(`actions.${drawerTarget.action.key}`),
            count: result.confirmedIds.length,
          }),
        );
      }
      setDrawerTarget(null);
      router.refresh();
    } catch {
      setFormError(t("errors.bulkFailed"));
      focusErrorSummary();
    } finally {
      setIsSubmitting(false);
    }
  }

  const isManagerDecision =
    drawerTarget?.action.key === "manager_accepted" ||
    drawerTarget?.action.key === "manager_rejected";

  const statCards: ReadonlyArray<{ tab: PendingQueueTab; label: string }> = [
    { tab: "awaiting_manager", label: t("stats.awaitingManager") },
    { tab: "awaiting_contract", label: t("stats.awaitingContract") },
    { tab: "awaiting_training", label: t("stats.awaitingTraining") },
    { tab: "awaiting_work_start", label: t("stats.awaitingWorkStart") },
    { tab: "retention_due", label: t("stats.retentionDue") },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-text text-xl font-bold tracking-tight sm:text-2xl">{t("title")}</h1>
        <p className="text-text-muted text-sm leading-relaxed">{t("subtitle")}</p>
      </div>

      {/* Load error alert */}
      {loadError && (
        <div
          role="alert"
          className="border-danger/30 bg-danger-bg text-danger flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-semibold">{t("loadError.title")}</p>
              <p className="text-xs opacity-90">{t("loadError.description")}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.refresh()}
            className="border-danger/40 text-danger hover:bg-danger/10 shrink-0"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>{t("loadError.retry")}</span>
          </Button>
        </div>
      )}

      {/* 5 Live Group Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map(({ tab, label }) => {
          const TabIcon = TAB_ICONS[tab];
          const count = queue[tab].length;
          const isCurrent = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => handleTabChange(tab)}
              className={cn(
                "border-border bg-surface shadow-card flex min-h-11 cursor-pointer flex-col gap-1.5 rounded-lg border p-4 text-start transition-colors duration-150 sm:p-5",
                "hover:border-brand-400 focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                isCurrent && "border-brand-600 bg-brand-50/60",
              )}
            >
              <div className="text-text-muted flex items-center justify-between gap-2 text-xs font-medium">
                <span className="truncate">{label}</span>
                <TabIcon
                  className={cn("h-4 w-4 shrink-0", isCurrent ? "text-brand-600" : "text-text-muted")}
                  aria-hidden="true"
                />
              </div>
              <span
                className={cn(
                  "text-2xl font-bold tabular-nums",
                  tab === "retention_due" && count > 0 ? "text-danger" : "text-text",
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tabs + Search */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
          <div
            role="tablist"
            aria-label={t("tabs.tablistLabel")}
            className="flex flex-wrap items-center gap-2"
          >
            {PENDING_QUEUE_TABS.map((tab) => {
              const TabIcon = TAB_ICONS[tab];
              const isSelected = activeTab === tab;
              const count = queue[tab].length;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleTabChange(tab)}
                  className={cn(
                    "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-150",
                    "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                    isSelected
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-border bg-surface text-text hover:bg-surface-subtle",
                  )}
                >
                  <TabIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t(`tabs.${tab}`)}</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                      isSelected ? "bg-white/20 text-white" : "bg-surface-subtle text-text-muted",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative min-w-0 flex-1">
              <Search
                className="text-text-muted pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={t("filters.searchPlaceholder")}
                aria-label={t("filters.searchLabel")}
                className="ps-10 pe-10"
              />
              {searchQuery.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={t("filters.clear")}
                  className="text-text-muted hover:text-text absolute end-1 top-1/2 inline-flex min-h-11 min-w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <span className="text-text-muted shrink-0 text-xs font-medium tabular-nums">
              {t("filters.showingCount", {
                shown: filteredItems.length,
                total: activeItems.length,
              })}
            </span>
          </div>

          {/* Select-all & Bulk Action Bar */}
          {filteredItems.length > 0 && (
            <div className="border-border flex flex-col gap-3 border-t pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Checkbox
                  checked={allFilteredSelected}
                  onCheckedChange={toggleSelectAll}
                  label={t("bulk.selectAll", { count: filteredItems.length })}
                />
                {selectedItems.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearSelection}
                    className="text-text-muted"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    <span>{t("bulk.clearSelection")}</span>
                  </Button>
                )}
              </div>

              {selectedItems.length > 0 && (
                <div
                  role="region"
                  aria-label={t("bulk.selectedCount", { count: selectedItems.length })}
                  className="border-brand-400/50 bg-brand-50 flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-brand-700 text-sm font-semibold tabular-nums">
                      {t("bulk.selectedCount", { count: selectedItems.length })}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {compatibleBulkActions.map((action, index) => {
                      const ActionIcon = ACTION_ICONS[action.key];
                      return (
                        <Button
                          key={action.key}
                          type="button"
                          size="sm"
                          variant={getButtonVariantForAction(action, index)}
                          onClick={() => openBulkDrawer(action)}
                        >
                          <ActionIcon className="h-4 w-4" aria-hidden="true" />
                          <span>{t(`actions.${action.key}`)}</span>
                        </Button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Empty state or Queue list */}
      {filteredItems.length === 0 ? (
        <EmptyState
          icon={searchQuery.trim().length > 0 ? Search : TAB_ICONS[activeTab]}
          title={
            searchQuery.trim().length > 0
              ? t("empty.filteredTitle")
              : t(`empty.${activeTab}_title`)
          }
          description={
            searchQuery.trim().length > 0
              ? t("empty.filteredDescription")
              : t(`empty.${activeTab}_description`)
          }
          action={
            searchQuery.trim().length > 0 ? (
              <Button type="button" variant="secondary" onClick={() => setSearchQuery("")}>
                {t("filters.clear")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {filteredItems.map((item) => {
            const displayName = item.fullName?.trim() || t("card.unnamedCandidate");
            const jobTitle = getJobTitle(item, locale);
            const itemActions = getActionsForItem(activeTab, item.stage);
            const isChecked = selectedIdSet.has(item.id);
            const isRetentionTab = activeTab === "retention_due";

            const durationLabel = isRetentionTab
              ? item.waitingDays === 0
                ? t("card.dueToday")
                : t("card.overdueDays", { days: item.waitingDays })
              : item.waitingDays === 0
                ? t("card.waitingToday")
                : t("card.waitingDays", { days: item.waitingDays });

            const durationVariant: "neutral" | "warning" | "danger" = isRetentionTab
              ? item.waitingDays >= 3
                ? "danger"
                : "warning"
              : item.waitingDays >= 3
                ? "warning"
                : "neutral";

            return (
              <Card
                key={item.id}
                className={cn(
                  "transition-colors duration-150",
                  isChecked && "border-brand-600 bg-brand-50/30",
                )}
              >
                <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
                  {/* Top row: checkbox + candidate identity + stage/waiting badges */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-2">
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={() => toggleItemSelection(item.id)}
                        aria-label={t("bulk.selectItem", { name: displayName })}
                      />
                      <div className="flex min-w-0 flex-col gap-1 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/candidates/${item.id}`}
                            className="text-text hover:text-brand-600 inline-flex min-h-11 items-center gap-1.5 text-base font-semibold underline-offset-4 hover:underline"
                          >
                            <span className="truncate">{displayName}</span>
                            <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                          </Link>
                        </div>
                        <div className="text-text-muted flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm">
                          <span className="inline-flex items-center gap-1">
                            <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {jobTitle}
                              {item.department ? ` · ${item.department}` : ""}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {t("card.recruiterOwner", {
                                name: item.ownerName ?? t("card.unknownOwner"),
                              })}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 ps-11 sm:shrink-0 sm:ps-0">
                      <StageChip stage={item.stage} />
                      <Badge variant={durationVariant} className="tabular-nums">
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{durationLabel}</span>
                      </Badge>
                    </div>
                  </div>

                  {/* Relevant Cairo dates */}
                  <div className="text-text-muted flex flex-wrap items-center gap-x-4 gap-y-1.5 ps-11 text-xs tabular-nums">
                    {activeTab === "awaiting_manager" && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {t("card.sentToManagerAt", {
                            date: formatCairoDate(item.stageChangedAt, dateLocale),
                          })}
                        </span>
                      </span>
                    )}

                    {activeTab === "awaiting_contract" && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {t("card.acceptedAt", {
                            date: formatCairoDate(item.stageChangedAt, dateLocale),
                          })}
                        </span>
                      </span>
                    )}

                    {activeTab === "awaiting_training" && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {t("card.contractSignedAt", {
                            date: formatCairoDate(
                              item.employment?.contractSignedAt ?? item.stageChangedAt,
                              dateLocale,
                            ),
                          })}
                        </span>
                      </span>
                    )}

                    {activeTab === "awaiting_work_start" && (
                      <>
                        {item.employment?.contractSignedAt && (
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {t("card.contractSignedAt", {
                                date: formatCairoDate(
                                  item.employment.contractSignedAt,
                                  dateLocale,
                                ),
                              })}
                            </span>
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5">
                          <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {t("card.trainingAttendedAt", {
                              date: formatCairoDate(
                                item.employment?.trainingAt ?? item.stageChangedAt,
                                dateLocale,
                              ),
                            })}
                          </span>
                        </span>
                      </>
                    )}

                    {activeTab === "retention_due" && (
                      <>
                        {item.employment?.workStartedAt && (
                          <span className="inline-flex items-center gap-1.5">
                            <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {t("card.workStartedAt", {
                                date: formatCairoDate(item.employment.workStartedAt, dateLocale),
                              })}
                            </span>
                          </span>
                        )}
                        {item.employment?.retentionDueAt && (
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {t("card.retentionDueAt", {
                                date: formatCairoDate(item.employment.retentionDueAt, dateLocale),
                              })}
                            </span>
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {/* Item actions */}
                  <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-3 ps-11">
                    <div className="flex flex-wrap items-center gap-2">
                      {itemActions.map((action, index) => {
                        const ActionIcon = ACTION_ICONS[action.key];
                        return (
                          <Button
                            key={action.key}
                            type="button"
                            size="sm"
                            variant={getButtonVariantForAction(action, index)}
                            onClick={() => openSingleDrawer(item, action)}
                          >
                            <ActionIcon className="h-4 w-4" aria-hidden="true" />
                            <span>{t(`actions.${action.key}`)}</span>
                          </Button>
                        );
                      })}
                    </div>

                    <Button asChild variant="secondary" size="sm">
                      <Link href={`/candidates/${item.id}`}>
                        <span>{t("card.viewProfile")}</span>
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Confirmation Drawer (Single & Bulk) */}
      <Drawer open={drawerTarget !== null} onOpenChange={handleDrawerOpenChange}>
        <DrawerContent>
          {drawerTarget && (
            <form onSubmit={handleConfirmSubmit} className="flex flex-col gap-4" noValidate>
              <DrawerHeader>
                <DrawerTitle>
                  {drawerTarget.mode === "single"
                    ? t("drawer.singleTitle", {
                        action: t(`actions.${drawerTarget.action.key}`),
                      })
                    : t("drawer.bulkTitle", {
                        action: t(`actions.${drawerTarget.action.key}`),
                      })}
                </DrawerTitle>
                <DrawerDescription>
                  {drawerTarget.mode === "single"
                    ? t("drawer.singleDescription", {
                        name: drawerTarget.item.fullName?.trim() || t("card.unnamedCandidate"),
                        job: getJobTitle(drawerTarget.item, locale),
                        department: drawerTarget.item.department,
                      })
                    : t("drawer.bulkDescription", {
                        count: drawerTarget.items.length,
                      })}
                </DrawerDescription>
              </DrawerHeader>

              {drawerTarget.mode === "bulk" && (
                <div className="bg-surface-subtle border-border flex flex-col gap-2 rounded-lg border p-3">
                  <span className="text-text text-xs font-semibold">
                    {t("drawer.selectedListLabel")}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {drawerTarget.items.slice(0, 6).map((item) => (
                      <Badge key={item.id} variant="neutral">
                        {item.fullName?.trim() || t("card.unnamedCandidate")}
                      </Badge>
                    ))}
                    {drawerTarget.items.length > 6 && (
                      <Badge variant="brand" className="tabular-nums">
                        +{drawerTarget.items.length - 6}
                      </Badge>
                    )}
                  </div>
                </div>
              )}

              {formError && (
                <div
                  ref={errorSummaryRef}
                  tabIndex={-1}
                  role="alert"
                  className="border-danger/30 bg-danger-bg text-danger flex items-start gap-2.5 rounded-lg border p-3 text-sm"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="font-medium">{formError}</span>
                </div>
              )}

              {/* Actual event date (Africa/Cairo) */}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pending-occurred-at" required>
                  {t("drawer.occurredAtLabel")}
                </Label>
                <Input
                  id="pending-occurred-at"
                  type="date"
                  value={occurredAt}
                  onChange={(event) => setOccurredAt(event.target.value)}
                  helperText={t("drawer.occurredAtHelper")}
                  error={fieldErrors.occurredAt}
                  className="tabular-nums"
                  required
                />
              </div>

              {/* Paper Reference (prominent for manager decisions) */}
              <div
                className={cn(
                  "flex flex-col gap-1.5",
                  isManagerDecision && "border-brand-400/60 bg-brand-50/70 rounded-lg border p-3",
                )}
              >
                <Label
                  htmlFor="pending-paper-ref"
                  className="inline-flex items-center gap-1.5"
                >
                  <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isManagerDecision
                      ? t("drawer.paperRefManagerLabel")
                      : t("drawer.paperRefLabel")}
                  </span>
                </Label>
                <Input
                  id="pending-paper-ref"
                  type="text"
                  value={paperRef}
                  onChange={(event) => setPaperRef(event.target.value)}
                  placeholder={t("drawer.paperRefPlaceholder")}
                  maxLength={100}
                  helperText={isManagerDecision ? t("drawer.paperRefManagerHelper") : undefined}
                  error={fieldErrors.paperRef}
                />
              </div>

              {/* Optional Note */}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pending-note">{t("drawer.noteLabel")}</Label>
                <Textarea
                  id="pending-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={t("drawer.notePlaceholder")}
                  maxLength={1000}
                  rows={3}
                  error={fieldErrors.note}
                />
              </div>

              <DrawerFooter>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleDrawerOpenChange(false)}
                  disabled={isSubmitting}
                >
                  {tCommon("cancel")}
                </Button>
                <Button
                  type="submit"
                  variant={drawerTarget.action.tone === "negative" ? "danger" : "primary"}
                  loading={isSubmitting}
                >
                  {isSubmitting
                    ? t("drawer.submitting")
                    : drawerTarget.mode === "single"
                      ? t("drawer.submitSingle")
                      : t("drawer.submitBulk", { count: drawerTarget.items.length })}
                </Button>
              </DrawerFooter>
            </form>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}
