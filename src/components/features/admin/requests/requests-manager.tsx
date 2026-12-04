"use client";

import * as React from "react";
import {
  AlertCircle,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  changeHiringRequestStatusAction,
  createHiringRequestAction,
  updateHiringRequestAction,
} from "@/app/(app)/admin/requests/actions";
import { RecruiterRecommendationCard } from "@/components/features/analytics/recruiter-recommendation-card";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  EmptyState,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  toast,
} from "@/components/ui";
import { formatCairoDate } from "@/lib/dates";
import type { RecruiterRecommendation } from "@/lib/scoring";
import { cn } from "@/lib/utils";
import {
  computeHeadcountProgress,
  createHiringRequestSchema,
  normalizeAsciiDigits,
  REQUEST_PRIORITIES,
  updateHiringRequestSchema,
  type AdminHiringRequestItem,
  type AdminRequestJobOption,
  type RequestPriority,
  type RequestStatus,
} from "./request-schemas";

export interface RequestsManagerProps {
  initialRequests: AdminHiringRequestItem[];
  jobs: AdminRequestJobOption[];
  recommendationsByFamily?: Record<string, RecruiterRecommendation[]>;
  loadError?: boolean;
}

type StatusFilter = "all" | RequestStatus;
type FormFieldKey = "jobId" | "department" | "headcount" | "priority" | "targetDate" | "notes";

function getStatusBadgeVariant(status: RequestStatus): "brand" | "neutral" | "danger" {
  switch (status) {
    case "open":
      return "brand";
    case "closed":
      return "neutral";
    case "cancelled":
      return "danger";
  }
}

function getPriorityBadgeVariant(
  priority: RequestPriority,
): "neutral" | "info" | "warning" | "danger" {
  switch (priority) {
    case "low":
      return "neutral";
    case "normal":
      return "info";
    case "high":
      return "warning";
    case "urgent":
      return "danger";
  }
}

function getJobTitle(
  job: Pick<AdminRequestJobOption, "title_ar" | "title_en"> | null,
  locale: string,
): string {
  if (!job) {
    return "—";
  }
  return locale === "en" ? job.title_en : job.title_ar;
}

function getFamilyName(
  family: { name_ar: string; name_en: string } | null | undefined,
  locale: string,
): string | null {
  if (!family) {
    return null;
  }
  return locale === "en" ? family.name_en : family.name_ar;
}

/**
 * Admin hiring requests management board: status filter pills, search,
 * headcount fulfillment progress bars, create/edit Drawer, and status actions.
 */
export function RequestsManager({
  initialRequests,
  jobs,
  recommendationsByFamily = {},
  loadError = false,
}: RequestsManagerProps) {
  const t = useTranslations("admin.requests");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const dateLocale = locale === "en" ? "en" : "ar";

  const [requests, setRequests] = React.useState<AdminHiringRequestItem[]>(initialRequests);
  const [prevInitialRequests, setPrevInitialRequests] =
    React.useState<AdminHiringRequestItem[]>(initialRequests);

  if (initialRequests !== prevInitialRequests) {
    setPrevInitialRequests(initialRequests);
    setRequests(initialRequests);
  }

  // Filters
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  // Create / Edit drawer state
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingRequest, setEditingRequest] = React.useState<AdminHiringRequestItem | null>(null);
  const [jobId, setJobId] = React.useState<string>("");
  const [department, setDepartment] = React.useState("");
  const [headcountText, setHeadcountText] = React.useState("1");
  const [priority, setPriority] = React.useState<RequestPriority>("normal");
  const [targetDate, setTargetDate] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Partial<Record<FormFieldKey, string>>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const errorSummaryRef = React.useRef<HTMLDivElement>(null);

  // Status mutations & cancel confirmation
  const [pendingStatusId, setPendingStatusId] = React.useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = React.useState<AdminHiringRequestItem | null>(null);
  const [expandedRecommendationIds, setExpandedRecommendationIds] = React.useState<
    Record<string, boolean>
  >({});

  const selectableJobs = React.useMemo(() => {
    if (!editingRequest?.job) {
      return jobs;
    }
    const alreadyInList = jobs.some((job) => job.id === editingRequest.job_id);
    if (alreadyInList) {
      return jobs;
    }
    return [
      {
        ...editingRequest.job,
        is_active: false,
      },
      ...jobs,
    ];
  }, [jobs, editingRequest]);

  const selectedJob = React.useMemo(
    () => selectableJobs.find((job) => job.id === jobId) ?? null,
    [selectableJobs, jobId],
  );
  const selectedFamily = selectedJob?.job_families ?? null;
  const selectedFamilyId = selectedFamily?.id ?? null;
  const selectedFamilyTitle = getFamilyName(selectedFamily, locale) ?? undefined;
  const selectedFamilyRecommendations = selectedFamilyId
    ? (recommendationsByFamily[selectedFamilyId] ?? [])
    : [];

  function toggleRequestRecommendations(requestId: string) {
    setExpandedRecommendationIds((prev) => ({
      ...prev,
      [requestId]: !prev[requestId],
    }));
  }

  const statusCounts = React.useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: requests.length,
      open: 0,
      closed: 0,
      cancelled: 0,
    };
    let totalNeeded = 0;
    let totalHired = 0;

    for (const req of requests) {
      counts[req.status] += 1;
      if (req.status !== "cancelled") {
        totalNeeded += req.headcount;
        totalHired += req.hiredCount;
      }
    }

    return {
      ...counts,
      totalNeeded,
      totalHired,
    };
  }, [requests]);

  const filteredRequests = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return requests.filter((req) => {
      if (statusFilter !== "all" && req.status !== statusFilter) {
        return false;
      }
      if (query) {
        const matchesJobAr = req.job?.title_ar.toLowerCase().includes(query) ?? false;
        const matchesJobEn = req.job?.title_en.toLowerCase().includes(query) ?? false;
        const matchesFamilyAr =
          req.job?.job_families?.name_ar.toLowerCase().includes(query) ?? false;
        const matchesFamilyEn =
          req.job?.job_families?.name_en.toLowerCase().includes(query) ?? false;
        const matchesDept = req.department.toLowerCase().includes(query);
        const matchesNotes = req.notes?.toLowerCase().includes(query) ?? false;
        return (
          matchesJobAr ||
          matchesJobEn ||
          matchesFamilyAr ||
          matchesFamilyEn ||
          matchesDept ||
          matchesNotes
        );
      }
      return true;
    });
  }, [requests, statusFilter, searchQuery]);

  const hasActiveFilters = statusFilter !== "all" || searchQuery.trim().length > 0;

  function clearFilters() {
    setStatusFilter("all");
    setSearchQuery("");
  }

  function openCreateDrawer() {
    setEditingRequest(null);
    setJobId(jobs[0]?.id ?? "");
    setDepartment("");
    setHeadcountText("1");
    setPriority("normal");
    setTargetDate("");
    setNotes("");
    setFieldErrors({});
    setFormError(null);
    setDrawerOpen(true);
  }

  function openEditDrawer(request: AdminHiringRequestItem) {
    setEditingRequest(request);
    setJobId(request.job_id);
    setDepartment(request.department);
    setHeadcountText(String(request.headcount));
    setPriority(request.priority);
    setTargetDate(request.target_date ?? "");
    setNotes(request.notes ?? "");
    setFieldErrors({});
    setFormError(null);
    setDrawerOpen(true);
  }

  function handleDrawerOpenChange(open: boolean) {
    setDrawerOpen(open);
    if (!open) {
      setEditingRequest(null);
      setFieldErrors({});
      setFormError(null);
    }
  }

  function focusErrorSummary() {
    requestAnimationFrame(() => {
      errorSummaryRef.current?.focus();
    });
  }

  function mapZodIssues(
    issues: ReadonlyArray<{ path: PropertyKey[] }>,
  ): Partial<Record<FormFieldKey, string>> {
    const nextErrors: Partial<Record<FormFieldKey, string>> = {};
    for (const issue of issues) {
      const field = issue.path[0];
      if (field === "jobId" && !nextErrors.jobId) {
        nextErrors.jobId = t("validation.jobIdInvalid");
      } else if (field === "department" && !nextErrors.department) {
        nextErrors.department = t("validation.departmentInvalid");
      } else if (field === "headcount" && !nextErrors.headcount) {
        nextErrors.headcount = t("validation.headcountInvalid");
      } else if (field === "priority" && !nextErrors.priority) {
        nextErrors.priority = t("validation.priorityInvalid");
      } else if (field === "targetDate" && !nextErrors.targetDate) {
        nextErrors.targetDate = t("validation.targetDateInvalid");
      } else if (field === "notes" && !nextErrors.notes) {
        nextErrors.notes = t("validation.notesInvalid");
      }
    }
    return nextErrors;
  }

  async function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const asciiHeadcount = normalizeAsciiDigits(headcountText).trim();
    const parsedHeadcount = asciiHeadcount.length > 0 ? Number(asciiHeadcount) : Number.NaN;

    const basePayload = {
      jobId,
      department,
      headcount: parsedHeadcount,
      priority,
      targetDate: targetDate.trim() || null,
      notes: notes.trim() || null,
    };

    const validationResult = editingRequest
      ? updateHiringRequestSchema.safeParse({
          ...basePayload,
          requestId: editingRequest.id,
        })
      : createHiringRequestSchema.safeParse(basePayload);

    if (!validationResult.success) {
      setFieldErrors(mapZodIssues(validationResult.error.issues));
      setFormError(t("validation.summaryTitle"));
      focusErrorSummary();
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsSubmitting(true);

    try {
      const result = editingRequest
        ? await updateHiringRequestAction({
            ...basePayload,
            requestId: editingRequest.id,
          })
        : await createHiringRequestAction(basePayload);

      if (!result.ok) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setFormError(result.error);
        focusErrorSummary();
        return;
      }

      if (editingRequest) {
        setRequests((prev) =>
          prev.map((item) => (item.id === result.request.id ? result.request : item)),
        );
        toast.success(t("toasts.updated", { job: getJobTitle(result.request.job, locale) }));
      } else {
        setRequests((prev) => [result.request, ...prev]);
        toast.success(t("toasts.created", { job: getJobTitle(result.request.job, locale) }));
      }

      handleDrawerOpenChange(false);
      router.refresh();
    } catch {
      setFormError(editingRequest ? t("errors.updateFailed") : t("errors.createFailed"));
      focusErrorSummary();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStatusChange(request: AdminHiringRequestItem, nextStatus: RequestStatus) {
    if (pendingStatusId === request.id) {
      return;
    }

    setPendingStatusId(request.id);
    try {
      const result = await changeHiringRequestStatusAction({
        requestId: request.id,
        status: nextStatus,
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      setRequests((prev) =>
        prev.map((item) => (item.id === result.request.id ? result.request : item)),
      );

      const jobName = getJobTitle(result.request.job, locale);
      if (nextStatus === "closed") {
        toast.success(t("toasts.closed", { job: jobName }));
      } else if (nextStatus === "cancelled") {
        toast.success(t("toasts.cancelled", { job: jobName }));
      } else {
        toast.success(t("toasts.reopened", { job: jobName }));
      }

      setCancelTarget(null);
      router.refresh();
    } catch {
      toast.error(t("errors.statusChangeFailed"));
    } finally {
      setPendingStatusId(null);
    }
  }

  const formFieldLinks: Array<{ key: FormFieldKey; id: string; message: string }> = (
    [
      { key: "jobId", id: "request-job" },
      { key: "department", id: "request-department" },
      { key: "headcount", id: "request-headcount" },
      { key: "priority", id: "request-priority" },
      { key: "targetDate", id: "request-target-date" },
      { key: "notes", id: "request-notes" },
    ] as const
  )
    .map((item) => ({
      key: item.key,
      id: item.id,
      message: fieldErrors[item.key] ?? "",
    }))
    .filter((item) => item.message.length > 0);

  const filterTabs: Array<{ value: StatusFilter; label: string; count: number }> = [
    { value: "all", label: t("filters.all"), count: statusCounts.all },
    { value: "open", label: t("filters.open"), count: statusCounts.open },
    { value: "closed", label: t("filters.closed"), count: statusCounts.closed },
    { value: "cancelled", label: t("filters.cancelled"), count: statusCounts.cancelled },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-text text-2xl leading-snug font-semibold">{t("title")}</h1>
          <p className="text-text-muted text-sm leading-relaxed">{t("subtitle")}</p>
        </div>
        <Button
          type="button"
          variant="primary"
          onClick={openCreateDrawer}
          disabled={jobs.length === 0}
          className="w-full shrink-0 sm:w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t("createButton")}</span>
        </Button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="flex flex-col gap-1 p-4 sm:p-5">
            <span className="text-text-muted text-xs font-medium">{t("stats.total")}</span>
            <span className="text-text text-2xl font-bold tabular-nums">{statusCounts.all}</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-4 sm:p-5">
            <span className="text-text-muted text-xs font-medium">{t("stats.open")}</span>
            <span className="text-brand-600 text-2xl font-bold tabular-nums">
              {statusCounts.open}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-4 sm:p-5">
            <span className="text-text-muted text-xs font-medium">{t("stats.needed")}</span>
            <span className="text-text text-2xl font-bold tabular-nums">
              {statusCounts.totalNeeded}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-4 sm:p-5">
            <span className="text-text-muted text-xs font-medium">{t("stats.hired")}</span>
            <span className="text-success text-2xl font-bold tabular-nums">
              {statusCounts.totalHired}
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

      {/* Filter Bar */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
          <div
            role="group"
            aria-label={t("filters.statusTablist")}
            className="flex flex-wrap items-center gap-2"
          >
            {filterTabs.map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(tab.value)}
                  className={cn(
                    "rounded-pill inline-flex min-h-11 cursor-pointer items-center gap-2 border px-4 py-2 text-sm font-medium transition-colors duration-150",
                    "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
                    active
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-border-strong bg-surface text-text hover:bg-surface-subtle",
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "rounded-pill px-2 py-0.5 text-xs font-semibold tabular-nums",
                      active ? "bg-white/20 text-white" : "bg-surface-subtle text-text-muted",
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 flex-1">
              <Label htmlFor="requests-search" className="mb-1.5">
                {t("filters.searchLabel")}
              </Label>
              <div className="relative">
                <Search
                  className="text-text-muted pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  aria-hidden="true"
                />
                <Input
                  id="requests-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={t("filters.searchPlaceholder")}
                  className="ps-9"
                />
              </div>
            </div>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{t("filters.clear")}</span>
              </Button>
            )}
          </div>

          <p className="text-text-muted text-xs tabular-nums">
            {t("filters.showingCount", {
              shown: filteredRequests.length,
              total: requests.length,
            })}
          </p>
        </CardContent>
      </Card>

      {/* Empty States or Requests Grid */}
      {!loadError && requests.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={t("empty.title")}
          description={t("empty.description")}
          actionLabel={t("createButton")}
          onAction={openCreateDrawer}
        />
      ) : !loadError && filteredRequests.length === 0 ? (
        <EmptyState
          icon={Search}
          title={t("empty.filteredTitle")}
          description={t("empty.filteredDescription")}
          actionLabel={t("filters.clear")}
          onAction={clearFilters}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredRequests.map((req) => {
            const jobTitle = getJobTitle(req.job, locale);
            const familyName = getFamilyName(req.job?.job_families, locale);
            const reqFamilyId = req.job?.job_families?.id ?? null;
            const reqFamilyRecommendations = reqFamilyId
              ? (recommendationsByFamily[reqFamilyId] ?? [])
              : [];
            const topRecommendation = reqFamilyRecommendations[0] ?? null;
            const isRecommendationsExpanded = Boolean(expandedRecommendationIds[req.id]);
            const progress = computeHeadcountProgress(req.hiredCount, req.headcount);
            const isBusy = pendingStatusId === req.id;

            return (
              <Card key={req.id} className="justify-between">
                <CardHeader className="gap-3 p-4 pb-3 sm:p-5 sm:pb-3">
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-1">
                      <CardTitle className="text-base sm:text-lg">{jobTitle}</CardTitle>
                      <div className="text-text-muted flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className="text-text font-medium">{req.department}</span>
                        {familyName && (
                          <>
                            <span aria-hidden="true">•</span>
                            <span className="inline-flex items-center gap-1">
                              <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>{familyName}</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                      <Badge variant={getPriorityBadgeVariant(req.priority)}>
                        {t(`priority.${req.priority}`)}
                      </Badge>
                      <Badge variant={getStatusBadgeVariant(req.status)}>
                        {t(`status.${req.status}`)}
                      </Badge>
                    </div>
                  </div>

                  {req.job && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={req.job.decision_track === "recruiter" ? "accent" : "info"}>
                        {t(`track.${req.job.decision_track}`)}
                      </Badge>
                      <Badge variant="neutral">{t(`volume.${req.job.volume_type}`)}</Badge>
                    </div>
                  )}
                </CardHeader>

                <CardContent className="flex flex-col gap-3 p-4 pt-0 sm:p-5 sm:pt-0">
                  {/* Headcount fulfillment progress bar */}
                  <div className="border-border bg-surface-subtle/60 flex flex-col gap-2 rounded-md border p-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-text font-medium">{t("progress.label")}</span>
                      <div className="flex items-center gap-2 tabular-nums">
                        <span className="text-text font-semibold">
                          {t("progress.hiredRatio", {
                            hired: progress.hired,
                            headcount: progress.headcount,
                          })}
                        </span>
                        <span
                          className={cn(
                            "font-semibold",
                            progress.isComplete ? "text-accent-600" : "text-brand-600",
                          )}
                        >
                          {progress.percent}%
                        </span>
                      </div>
                    </div>

                    <div
                      role="progressbar"
                      aria-label={t("progress.label")}
                      aria-valuemin={0}
                      aria-valuemax={progress.headcount}
                      aria-valuenow={progress.hired}
                      className="bg-surface-subtle border-border h-2.5 w-full overflow-hidden rounded-full border"
                    >
                      <div
                        className={cn(
                          "h-full rounded-full transition-[width] duration-150",
                          progress.isComplete ? "bg-accent-500" : "bg-brand-600",
                        )}
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>

                    <div className="text-text-muted flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {t("progress.pipelineCount", { count: req.activePipelineCount })}
                        </span>
                      </span>

                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {req.target_date
                            ? t("progress.targetDate", {
                                date: formatCairoDate(req.target_date, dateLocale),
                              })
                            : t("progress.noTargetDate")}
                        </span>
                      </span>
                    </div>
                  </div>

                  {req.notes && (
                    <p className="text-text-muted line-clamp-2 text-xs leading-relaxed">
                      {req.notes}
                    </p>
                  )}

                  <p className="text-text-muted text-xs tabular-nums">
                    {t("progress.createdAt", {
                      date: formatCairoDate(req.created_at, dateLocale),
                    })}
                  </p>

                  {req.status === "open" && reqFamilyId && (
                    <div className="flex min-w-0 flex-col gap-2 pt-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-expanded={isRecommendationsExpanded}
                        aria-controls={`request-recommendations-${req.id}`}
                        onClick={() => toggleRequestRecommendations(req.id)}
                        className="border-border bg-surface-subtle/40 hover:bg-surface-subtle text-text w-full justify-between border px-3 text-xs font-medium"
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                          <UserCheck className="text-brand-600 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {isRecommendationsExpanded
                              ? t("recommendations.hideCardTrigger")
                              : t("recommendations.showCardTrigger")}
                          </span>
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1.5">
                          {topRecommendation && (
                            <Badge variant="brand" className="max-w-36 truncate">
                              {topRecommendation.displayName}
                            </Badge>
                          )}
                          <ChevronDown
                            className={cn(
                              "text-text-muted h-4 w-4 shrink-0 transition-transform duration-150",
                              isRecommendationsExpanded && "rotate-180",
                            )}
                            aria-hidden="true"
                          />
                        </span>
                      </Button>

                      {isRecommendationsExpanded && (
                        <div id={`request-recommendations-${req.id}`} className="min-w-0">
                          <RecruiterRecommendationCard
                            familyTitle={familyName ?? undefined}
                            recommendations={reqFamilyRecommendations}
                            compact
                            maxItems={3}
                            emptyActionHref="/admin/recruiters"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>

                <CardFooter className="justify-between gap-2 p-4 sm:px-5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => openEditDrawer(req)}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    <span>{t("actions.edit")}</span>
                  </Button>

                  <div className="flex flex-wrap items-center gap-2">
                    {req.status === "open" ? (
                      <>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          loading={isBusy}
                          onClick={() => handleStatusChange(req, "closed")}
                        >
                          <CheckCircle2 className="text-success h-4 w-4" aria-hidden="true" />
                          <span>{t("actions.close")}</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => setCancelTarget(req)}
                          className="text-danger hover:bg-danger-bg hover:text-danger"
                        >
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          <span>{t("actions.cancelRequest")}</span>
                        </Button>
                      </>
                    ) : (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        loading={isBusy}
                        onClick={() => handleStatusChange(req, "open")}
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>{t("actions.reopen")}</span>
                      </Button>
                    )}
                  </div>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Hiring Request Drawer */}
      <Drawer open={drawerOpen} onOpenChange={handleDrawerOpenChange}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="flex items-center gap-2">
              <Briefcase className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{editingRequest ? t("drawer.editTitle") : t("drawer.createTitle")}</span>
            </DrawerTitle>
            <DrawerDescription>
              {editingRequest ? t("drawer.editDescription") : t("drawer.createDescription")}
            </DrawerDescription>
          </DrawerHeader>

          <form onSubmit={handleFormSubmit} noValidate className="flex min-w-0 flex-col gap-4">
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
                {formFieldLinks.length > 0 && (
                  <ul className="list-disc space-y-1 ps-5 text-xs">
                    {formFieldLinks.map((item) => (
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

            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor="request-job" required>
                {t("drawer.jobLabel")}
              </Label>
              <Select value={jobId} onValueChange={setJobId} disabled={isSubmitting}>
                <SelectTrigger
                  id="request-job"
                  aria-invalid={fieldErrors.jobId ? true : undefined}
                  aria-describedby={fieldErrors.jobId ? "request-job-error" : undefined}
                >
                  <SelectValue placeholder={t("drawer.jobPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {selectableJobs.map((job) => {
                    const family = getFamilyName(job.job_families, locale);
                    return (
                      <SelectItem key={job.id} value={job.id}>
                        {getJobTitle(job, locale)}
                        {family ? ` — ${family}` : ""}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {fieldErrors.jobId && (
                <p
                  id="request-job-error"
                  role="alert"
                  className="text-danger text-xs leading-relaxed font-medium"
                >
                  {fieldErrors.jobId}
                </p>
              )}
            </div>

            {selectedJob && selectedFamilyId && (
              <div className="flex min-w-0 flex-col gap-2" data-testid="drawer-job-recommendations">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={selectedJob.decision_track === "recruiter" ? "accent" : "info"}>
                      {t(`track.${selectedJob.decision_track}`)}
                    </Badge>
                    <Badge variant="neutral">{t(`volume.${selectedJob.volume_type}`)}</Badge>
                  </div>
                  <span className="text-text-muted">{t("recommendations.drawerHint")}</span>
                </div>
                <RecruiterRecommendationCard
                  familyTitle={selectedFamilyTitle}
                  recommendations={selectedFamilyRecommendations}
                  compact
                  maxItems={3}
                  emptyActionHref="/admin/recruiters"
                />
              </div>
            )}

            <Input
              id="request-department"
              name="department"
              label={t("drawer.departmentLabel")}
              placeholder={t("drawer.departmentPlaceholder")}
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              disabled={isSubmitting}
              required
              minLength={2}
              maxLength={100}
              error={fieldErrors.department}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                id="request-headcount"
                name="headcount"
                type="text"
                inputMode="numeric"
                dir="ltr"
                className="text-start tabular-nums"
                label={t("drawer.headcountLabel")}
                placeholder={t("drawer.headcountPlaceholder")}
                helperText={t("drawer.headcountHelper")}
                value={headcountText}
                onChange={(event) =>
                  setHeadcountText(normalizeAsciiDigits(event.target.value).replace(/\D/g, ""))
                }
                disabled={isSubmitting}
                required
                error={fieldErrors.headcount}
              />

              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="request-priority" required>
                  {t("drawer.priorityLabel")}
                </Label>
                <Select
                  value={priority}
                  onValueChange={(val) => setPriority(val as RequestPriority)}
                  disabled={isSubmitting}
                >
                  <SelectTrigger id="request-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REQUEST_PRIORITIES.map((option) => (
                      <SelectItem key={option} value={option}>
                        {t(`priority.${option}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors.priority && (
                  <p role="alert" className="text-danger text-xs leading-relaxed font-medium">
                    {fieldErrors.priority}
                  </p>
                )}
              </div>
            </div>

            <Input
              id="request-target-date"
              name="targetDate"
              type="date"
              dir="ltr"
              className="text-start tabular-nums"
              label={t("drawer.targetDateLabel")}
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
              disabled={isSubmitting}
              error={fieldErrors.targetDate}
            />

            <Textarea
              id="request-notes"
              name="notes"
              label={t("drawer.notesLabel")}
              placeholder={t("drawer.notesPlaceholder")}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              disabled={isSubmitting}
              maxLength={1000}
              error={fieldErrors.notes}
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
                  : editingRequest
                    ? t("drawer.editSubmit")
                    : t("drawer.createSubmit")}
              </Button>
            </DrawerFooter>
          </form>
        </DrawerContent>
      </Drawer>

      {/* Cancel Request Confirmation Dialog */}
      <Dialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setCancelTarget(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("cancelDialog.title")}</DialogTitle>
            {cancelTarget && (
              <DialogDescription>
                {t("cancelDialog.description", {
                  job: getJobTitle(cancelTarget.job, locale),
                  department: cancelTarget.department,
                })}
              </DialogDescription>
            )}
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              disabled={Boolean(cancelTarget && pendingStatusId === cancelTarget.id)}
              onClick={() => setCancelTarget(null)}
            >
              {tCommon("cancel")}
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={Boolean(cancelTarget && pendingStatusId === cancelTarget.id)}
              onClick={() => {
                if (cancelTarget) {
                  void handleStatusChange(cancelTarget, "cancelled");
                }
              }}
            >
              {cancelTarget && pendingStatusId === cancelTarget.id
                ? t("cancelDialog.submitting")
                : t("cancelDialog.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
