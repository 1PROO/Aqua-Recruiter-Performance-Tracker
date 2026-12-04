"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Layers,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Share2,
  Sliders,
  Target,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  createJobFamilyAction,
  saveOperationalTargetsAction,
  saveTargetsRulesAction,
  saveWeightsAction,
  toggleJobActiveAction,
  toggleSourceActiveAction,
  updateJobFamilyAction,
  upsertJobAction,
  upsertSourceAction,
} from "@/app/(app)/admin/settings/actions";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  toast,
} from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  BULK_WEIGHT_KEYS,
  createJobFamilySchema,
  DECISION_TRACKS,
  DEFAULT_BULK_WEIGHTS,
  DEFAULT_SINGLE_WEIGHTS,
  JOB_LEVELS,
  LEADERBOARD_MODES,
  normalizeAsciiDigits,
  parseIntegerInput,
  saveOperationalTargetsSchema,
  saveTargetsRulesSchema,
  saveWeightsSchema,
  SINGLE_WEIGHT_KEYS,
  sortJobFamilies,
  sumWeights,
  updateJobFamilySchema,
  upsertJobSchema,
  upsertSourceSchema,
  VOLUME_TYPES,
  type BulkWeightKey,
  type DecisionTrack,
  type JobCatalogItem,
  type JobFamilyItem,
  type JobLevel,
  type LeaderboardMode,
  type SingleWeightKey,
  type SourceCatalogItem,
  type SystemSettingsData,
  type VolumeType,
} from "./settings-schemas";

export interface SettingsManagerProps {
  isDeveloper?: boolean;
  initialSettings: SystemSettingsData;
  initialFamilies: JobFamilyItem[];
  initialJobs: JobCatalogItem[];
  initialSources: SourceCatalogItem[];
  loadError?: boolean;
}

type SettingsTabKey = "weights" | "targets" | "catalog" | "sources";

function bulkWeightsToText(weights: SystemSettingsData["score_weights_bulk"]): Record<BulkWeightKey, string> {
  return {
    volume: String(weights.volume),
    show_rate: String(weights.show_rate),
    acceptance: String(weights.acceptance),
    contracts: String(weights.contracts),
    retention_30: String(weights.retention_30),
    behavior: String(weights.behavior),
  };
}

function singleWeightsToText(
  weights: SystemSettingsData["score_weights_single"],
): Record<SingleWeightKey, string> {
  return {
    screening_quality: String(weights.screening_quality),
    show_rate: String(weights.show_rate),
    contracts: String(weights.contracts),
    retention_30: String(weights.retention_30),
    speed: String(weights.speed),
    behavior: String(weights.behavior),
  };
}

function sanitizeNumericText(raw: string): string {
  return normalizeAsciiDigits(raw).replace(/\D/g, "");
}

function getFamilyDisplayName(
  family: Pick<JobFamilyItem, "name_ar" | "name_en"> | undefined,
  locale: string,
): string {
  if (!family) {
    return "—";
  }
  return locale === "en" ? family.name_en : family.name_ar;
}

function getJobDisplayTitle(
  job: Pick<JobCatalogItem, "title_ar" | "title_en">,
  locale: string,
): string {
  return locale === "en" ? job.title_en : job.title_ar;
}

function getSourceDisplayName(
  source: Pick<SourceCatalogItem, "name_ar" | "name_en">,
  locale: string,
): string {
  return locale === "en" ? source.name_en : source.name_ar;
}

/**
 * Admin System Settings screen with 4 tabs:
 * 1) Scoring weights (bulk & single with live 100% sum check)
 * 2) Performance targets & system rules
 * 3) Job families & jobs catalog editor
 * 4) Candidate sources editor
 */
export function SettingsManager({
  isDeveloper = false,
  initialSettings,
  initialFamilies,
  initialJobs,
  initialSources,
  loadError = false,
}: SettingsManagerProps) {
  const t = useTranslations("admin.settings");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();

  const [activeTab, setActiveTab] = React.useState<SettingsTabKey>("targets");
  const resolvedActiveTab: SettingsTabKey =
    !isDeveloper && activeTab === "weights" ? "targets" : activeTab;

  // Sync props
  const [prevProps, setPrevProps] = React.useState({
    initialSettings,
    initialFamilies,
    initialJobs,
    initialSources,
  });

  // Tab 1: Weights state
  const [bulkText, setBulkText] = React.useState<Record<BulkWeightKey, string>>(() =>
    bulkWeightsToText(initialSettings.score_weights_bulk),
  );
  const [singleText, setSingleText] = React.useState<Record<SingleWeightKey, string>>(() =>
    singleWeightsToText(initialSettings.score_weights_single),
  );
  const [weightsError, setWeightsError] = React.useState<string | null>(null);
  const [weightsFieldErrors, setWeightsFieldErrors] = React.useState<Record<string, string>>({});
  const [savingWeights, setSavingWeights] = React.useState(false);

  // Tab 2: Targets & rules state
  const [monthlyLeadsText, setMonthlyLeadsText] = React.useState(() =>
    String(initialSettings.score_targets.monthly_leads),
  );
  const [monthlyCallsText, setMonthlyCallsText] = React.useState(() =>
    String(initialSettings.score_targets.monthly_calls),
  );
  const [speedDaysText, setSpeedDaysText] = React.useState(() =>
    String(initialSettings.score_targets.speed_days_single),
  );
  const [minSampleText, setMinSampleText] = React.useState(() =>
    String(initialSettings.min_sample),
  );
  const [claimWindowText, setClaimWindowText] = React.useState(() =>
    String(initialSettings.claim_window_days),
  );
  const [retentionDaysText, setRetentionDaysText] = React.useState(() =>
    String(initialSettings.retention_days),
  );
  const [leaderboardMode, setLeaderboardMode] = React.useState<LeaderboardMode>(
    initialSettings.leaderboard_mode,
  );
  const [targetsError, setTargetsError] = React.useState<string | null>(null);
  const [targetsFieldErrors, setTargetsFieldErrors] = React.useState<Record<string, string>>({});
  const [savingTargets, setSavingTargets] = React.useState(false);

  const [advancedRulesError, setAdvancedRulesError] = React.useState<string | null>(null);
  const [advancedRulesFieldErrors, setAdvancedRulesFieldErrors] = React.useState<
    Record<string, string>
  >({});
  const [savingAdvancedRules, setSavingAdvancedRules] = React.useState(false);

  // Tab 3: Catalog state
  const [families, setFamilies] = React.useState<JobFamilyItem[]>(() =>
    sortJobFamilies(initialFamilies),
  );
  const [jobs, setJobs] = React.useState<JobCatalogItem[]>(initialJobs);
  const [jobFamilyFilter, setJobFamilyFilter] = React.useState<string>("all");
  const [jobSearch, setJobSearch] = React.useState<string>("");
  const [togglingJobId, setTogglingJobId] = React.useState<string | null>(null);

  // Family Drawer
  const [familyDrawerOpen, setFamilyDrawerOpen] = React.useState(false);
  const [editingFamily, setEditingFamily] = React.useState<JobFamilyItem | null>(null);
  const [familyNameAr, setFamilyNameAr] = React.useState("");
  const [familyNameEn, setFamilyNameEn] = React.useState("");
  const [familySortOrderText, setFamilySortOrderText] = React.useState("0");
  const [familyFieldErrors, setFamilyFieldErrors] = React.useState<Record<string, string>>({});
  const [familyFormError, setFamilyFormError] = React.useState<string | null>(null);
  const [savingFamily, setSavingFamily] = React.useState(false);

  // Job Drawer
  const [jobDrawerOpen, setJobDrawerOpen] = React.useState(false);
  const [editingJob, setEditingJob] = React.useState<JobCatalogItem | null>(null);
  const [jobTitleAr, setJobTitleAr] = React.useState("");
  const [jobTitleEn, setJobTitleEn] = React.useState("");
  const [jobFamilyId, setJobFamilyId] = React.useState("");
  const [jobLevel, setJobLevel] = React.useState<JobLevel>("employee");
  const [jobDecisionTrack, setJobDecisionTrack] = React.useState<DecisionTrack>("manager");
  const [jobVolumeType, setJobVolumeType] = React.useState<VolumeType>("single");
  const [jobIsActive, setJobIsActive] = React.useState(true);
  const [jobFieldErrors, setJobFieldErrors] = React.useState<Record<string, string>>({});
  const [jobFormError, setJobFormError] = React.useState<string | null>(null);
  const [savingJob, setSavingJob] = React.useState(false);

  // Tab 4: Sources state
  const [sources, setSources] = React.useState<SourceCatalogItem[]>(initialSources);
  const [togglingSourceId, setTogglingSourceId] = React.useState<string | null>(null);
  const [sourceDrawerOpen, setSourceDrawerOpen] = React.useState(false);
  const [editingSource, setEditingSource] = React.useState<SourceCatalogItem | null>(null);
  const [sourceNameAr, setSourceNameAr] = React.useState("");
  const [sourceNameEn, setSourceNameEn] = React.useState("");
  const [sourceIsActive, setSourceIsActive] = React.useState(true);
  const [sourceFieldErrors, setSourceFieldErrors] = React.useState<Record<string, string>>({});
  const [sourceFormError, setSourceFormError] = React.useState<string | null>(null);
  const [savingSource, setSavingSource] = React.useState(false);

  if (
    initialSettings !== prevProps.initialSettings ||
    initialFamilies !== prevProps.initialFamilies ||
    initialJobs !== prevProps.initialJobs ||
    initialSources !== prevProps.initialSources
  ) {
    setPrevProps({
      initialSettings,
      initialFamilies,
      initialJobs,
      initialSources,
    });
    setBulkText(bulkWeightsToText(initialSettings.score_weights_bulk));
    setSingleText(singleWeightsToText(initialSettings.score_weights_single));
    setMonthlyLeadsText(String(initialSettings.score_targets.monthly_leads));
    setMonthlyCallsText(String(initialSettings.score_targets.monthly_calls));
    setSpeedDaysText(String(initialSettings.score_targets.speed_days_single));
    setMinSampleText(String(initialSettings.min_sample));
    setClaimWindowText(String(initialSettings.claim_window_days));
    setRetentionDaysText(String(initialSettings.retention_days));
    setLeaderboardMode(initialSettings.leaderboard_mode);
    setFamilies(sortJobFamilies(initialFamilies));
    setJobs(initialJobs);
    setSources(initialSources);
  }

  // Live weights calculation
  const parsedBulkWeights = React.useMemo(
    () => ({
      volume: parseIntegerInput(bulkText.volume),
      show_rate: parseIntegerInput(bulkText.show_rate),
      acceptance: parseIntegerInput(bulkText.acceptance),
      contracts: parseIntegerInput(bulkText.contracts),
      retention_30: parseIntegerInput(bulkText.retention_30),
      behavior: parseIntegerInput(bulkText.behavior),
    }),
    [bulkText],
  );

  const parsedSingleWeights = React.useMemo(
    () => ({
      screening_quality: parseIntegerInput(singleText.screening_quality),
      show_rate: parseIntegerInput(singleText.show_rate),
      contracts: parseIntegerInput(singleText.contracts),
      retention_30: parseIntegerInput(singleText.retention_30),
      speed: parseIntegerInput(singleText.speed),
      behavior: parseIntegerInput(singleText.behavior),
    }),
    [singleText],
  );

  const bulkSum = React.useMemo(() => sumWeights(parsedBulkWeights), [parsedBulkWeights]);
  const singleSum = React.useMemo(() => sumWeights(parsedSingleWeights), [parsedSingleWeights]);

  // Derived family lookup and job counts
  const familyMap = React.useMemo(() => {
    const map = new Map<string, JobFamilyItem>();
    for (const family of families) {
      map.set(family.id, family);
    }
    return map;
  }, [families]);

  const jobsCountByFamily = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const job of jobs) {
      counts.set(job.family_id, (counts.get(job.family_id) ?? 0) + 1);
    }
    return counts;
  }, [jobs]);

  const filteredJobs = React.useMemo(() => {
    const query = jobSearch.trim().toLowerCase();
    return jobs.filter((job) => {
      if (jobFamilyFilter !== "all" && job.family_id !== jobFamilyFilter) {
        return false;
      }
      if (query) {
        const family = familyMap.get(job.family_id);
        return (
          job.title_ar.toLowerCase().includes(query) ||
          job.title_en.toLowerCase().includes(query) ||
          (family?.name_ar.toLowerCase().includes(query) ?? false) ||
          (family?.name_en.toLowerCase().includes(query) ?? false)
        );
      }
      return true;
    });
  }, [jobs, jobFamilyFilter, jobSearch, familyMap]);

  function mapErrorMessage(code: string): string {
    switch (code) {
      case "weightInvalid":
        return t("validation.weightInvalid");
      case "bulkSumInvalid":
        return t("validation.bulkSumInvalid");
      case "singleSumInvalid":
        return t("validation.singleSumInvalid");
      case "monthlyLeadsInvalid":
        return t("validation.monthlyLeadsInvalid");
      case "monthlyCallsInvalid":
        return t("validation.monthlyCallsInvalid");
      case "speedDaysInvalid":
        return t("validation.speedDaysInvalid");
      case "minSampleInvalid":
        return t("validation.minSampleInvalid");
      case "claimWindowDaysInvalid":
        return t("validation.claimWindowDaysInvalid");
      case "retentionDaysInvalid":
        return t("validation.retentionDaysInvalid");
      case "leaderboardModeInvalid":
        return t("validation.leaderboardModeInvalid");
      case "nameArInvalid":
        return t("validation.nameArInvalid");
      case "nameEnInvalid":
        return t("validation.nameEnInvalid");
      case "sortOrderInvalid":
        return t("validation.sortOrderInvalid");
      case "familyIdInvalid":
        return t("validation.familyIdInvalid");
      case "titleArInvalid":
        return t("validation.titleArInvalid");
      case "titleEnInvalid":
        return t("validation.titleEnInvalid");
      case "levelInvalid":
        return t("validation.levelInvalid");
      case "decisionTrackInvalid":
        return t("validation.decisionTrackInvalid");
      case "volumeTypeInvalid":
        return t("validation.volumeTypeInvalid");
      default:
        return t("validation.summaryTitle");
    }
  }

  function mapIssuesToRecord(
    issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
  ): Record<string, string> {
    const errors: Record<string, string> = {};
    for (const issue of issues) {
      const key = issue.path.map(String).join(".");
      if (key && !errors[key]) {
        errors[key] = mapErrorMessage(issue.message);
      }
    }
    return errors;
  }

  // Handlers: Tab 1 (Weights)
  async function handleWeightsSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingWeights) {
      return;
    }

    const payload = {
      bulk: parsedBulkWeights,
      single: parsedSingleWeights,
    };

    const parsed = saveWeightsSchema.safeParse(payload);
    if (!parsed.success) {
      const mapped = mapIssuesToRecord(parsed.error.issues);
      setWeightsFieldErrors(mapped);
      setWeightsError(t("validation.summaryTitle"));
      return;
    }

    setWeightsFieldErrors({});
    setWeightsError(null);
    setSavingWeights(true);

    try {
      const result = await saveWeightsAction(parsed.data);
      if (!result.ok) {
        setWeightsFieldErrors(result.fieldErrors ?? {});
        setWeightsError(result.error);
        return;
      }

      setBulkText(bulkWeightsToText(result.bulk));
      setSingleText(singleWeightsToText(result.single));
      toast.success(t("toasts.weightsSaved"));
      router.refresh();
    } catch {
      setWeightsError(t("errors.saveWeightsFailed"));
    } finally {
      setSavingWeights(false);
    }
  }

  function handleResetDefaultWeights() {
    setBulkText(bulkWeightsToText(DEFAULT_BULK_WEIGHTS));
    setSingleText(singleWeightsToText(DEFAULT_SINGLE_WEIGHTS));
    setWeightsFieldErrors({});
    setWeightsError(null);
  }

  // Handlers: Operational Targets (Admin + Developer)
  async function handleOperationalTargetsSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingTargets) {
      return;
    }

    const payload = {
      monthly_leads: parseIntegerInput(monthlyLeadsText),
      monthly_calls: parseIntegerInput(monthlyCallsText),
      claim_window_days: parseIntegerInput(claimWindowText),
    };

    const parsed = saveOperationalTargetsSchema.safeParse(payload);
    if (!parsed.success) {
      setTargetsFieldErrors(mapIssuesToRecord(parsed.error.issues));
      setTargetsError(t("validation.summaryTitle"));
      return;
    }

    setTargetsFieldErrors({});
    setTargetsError(null);
    setSavingTargets(true);

    try {
      const result = await saveOperationalTargetsAction(parsed.data);
      if (!result.ok) {
        setTargetsFieldErrors(result.fieldErrors ?? {});
        setTargetsError(result.error);
        return;
      }

      setMonthlyLeadsText(String(result.monthly_leads));
      setMonthlyCallsText(String(result.monthly_calls));
      setClaimWindowText(String(result.claim_window_days));
      toast.success(t("toasts.targetsSaved"));
      router.refresh();
    } catch {
      setTargetsError(t("errors.saveTargetsFailed"));
    } finally {
      setSavingTargets(false);
    }
  }

  // Handlers: Advanced Scoring Thresholds & Rules (Developer only)
  async function handleTargetsSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingAdvancedRules) {
      return;
    }

    const payload = {
      score_targets: {
        monthly_leads: parseIntegerInput(monthlyLeadsText),
        monthly_calls: parseIntegerInput(monthlyCallsText),
        speed_days_single: parseIntegerInput(speedDaysText),
      },
      min_sample: parseIntegerInput(minSampleText),
      claim_window_days: parseIntegerInput(claimWindowText),
      retention_days: parseIntegerInput(retentionDaysText),
      leaderboard_mode: leaderboardMode,
    };

    const parsed = saveTargetsRulesSchema.safeParse(payload);
    if (!parsed.success) {
      setAdvancedRulesFieldErrors(mapIssuesToRecord(parsed.error.issues));
      setAdvancedRulesError(t("validation.summaryTitle"));
      return;
    }

    setAdvancedRulesFieldErrors({});
    setAdvancedRulesError(null);
    setSavingAdvancedRules(true);

    try {
      const result = await saveTargetsRulesAction(parsed.data);
      if (!result.ok) {
        setAdvancedRulesFieldErrors(result.fieldErrors ?? {});
        setAdvancedRulesError(result.error);
        return;
      }

      setMonthlyLeadsText(String(result.score_targets.monthly_leads));
      setMonthlyCallsText(String(result.score_targets.monthly_calls));
      setSpeedDaysText(String(result.score_targets.speed_days_single));
      setMinSampleText(String(result.min_sample));
      setClaimWindowText(String(result.claim_window_days));
      setRetentionDaysText(String(result.retention_days));
      setLeaderboardMode(result.leaderboard_mode);
      toast.success(t("toasts.targetsSaved"));
      router.refresh();
    } catch {
      setAdvancedRulesError(t("errors.saveTargetsFailed"));
    } finally {
      setSavingAdvancedRules(false);
    }
  }

  // Handlers: Tab 3 (Families)
  function openCreateFamilyDrawer() {
    const nextOrder =
      families.length > 0 ? Math.max(...families.map((family) => family.sort_order)) + 1 : 1;
    setEditingFamily(null);
    setFamilyNameAr("");
    setFamilyNameEn("");
    setFamilySortOrderText(String(nextOrder));
    setFamilyFieldErrors({});
    setFamilyFormError(null);
    setFamilyDrawerOpen(true);
  }

  function openEditFamilyDrawer(family: JobFamilyItem) {
    setEditingFamily(family);
    setFamilyNameAr(family.name_ar);
    setFamilyNameEn(family.name_en);
    setFamilySortOrderText(String(family.sort_order));
    setFamilyFieldErrors({});
    setFamilyFormError(null);
    setFamilyDrawerOpen(true);
  }

  async function handleFamilySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingFamily) {
      return;
    }

    const basePayload = {
      name_ar: familyNameAr,
      name_en: familyNameEn,
      sort_order: parseIntegerInput(familySortOrderText),
    };

    const parsed = editingFamily
      ? updateJobFamilySchema.safeParse({ ...basePayload, id: editingFamily.id })
      : createJobFamilySchema.safeParse(basePayload);

    if (!parsed.success) {
      setFamilyFieldErrors(mapIssuesToRecord(parsed.error.issues));
      setFamilyFormError(t("validation.summaryTitle"));
      return;
    }

    setFamilyFieldErrors({});
    setFamilyFormError(null);
    setSavingFamily(true);

    try {
      const result = editingFamily
        ? await updateJobFamilyAction({ ...basePayload, id: editingFamily.id })
        : await createJobFamilyAction(basePayload);

      if (!result.ok) {
        setFamilyFieldErrors(result.fieldErrors ?? {});
        setFamilyFormError(result.error);
        return;
      }

      if (editingFamily) {
        setFamilies((prev) =>
          sortJobFamilies(
            prev.map((item) => (item.id === result.family.id ? result.family : item)),
          ),
        );
        toast.success(
          t("toasts.familyUpdated", { name: getFamilyDisplayName(result.family, locale) }),
        );
      } else {
        setFamilies((prev) => sortJobFamilies([...prev, result.family]));
        toast.success(
          t("toasts.familyCreated", { name: getFamilyDisplayName(result.family, locale) }),
        );
      }

      setFamilyDrawerOpen(false);
      router.refresh();
    } catch {
      setFamilyFormError(t("errors.familySaveFailed"));
    } finally {
      setSavingFamily(false);
    }
  }

  // Handlers: Tab 3 (Jobs)
  function openCreateJobDrawer() {
    setEditingJob(null);
    setJobTitleAr("");
    setJobTitleEn("");
    setJobFamilyId(families[0]?.id ?? "");
    setJobLevel("employee");
    setJobDecisionTrack("manager");
    setJobVolumeType("single");
    setJobIsActive(true);
    setJobFieldErrors({});
    setJobFormError(null);
    setJobDrawerOpen(true);
  }

  function openEditJobDrawer(job: JobCatalogItem) {
    setEditingJob(job);
    setJobTitleAr(job.title_ar);
    setJobTitleEn(job.title_en);
    setJobFamilyId(job.family_id);
    setJobLevel(job.level);
    setJobDecisionTrack(job.decision_track);
    setJobVolumeType(job.volume_type);
    setJobIsActive(job.is_active);
    setJobFieldErrors({});
    setJobFormError(null);
    setJobDrawerOpen(true);
  }

  async function handleJobSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingJob) {
      return;
    }

    const payload = {
      ...(editingJob ? { id: editingJob.id } : {}),
      title_ar: jobTitleAr,
      title_en: jobTitleEn,
      family_id: jobFamilyId,
      level: jobLevel,
      decision_track: jobDecisionTrack,
      volume_type: jobVolumeType,
      is_active: jobIsActive,
    };

    const parsed = upsertJobSchema.safeParse(payload);
    if (!parsed.success) {
      setJobFieldErrors(mapIssuesToRecord(parsed.error.issues));
      setJobFormError(t("validation.summaryTitle"));
      return;
    }

    setJobFieldErrors({});
    setJobFormError(null);
    setSavingJob(true);

    try {
      const result = await upsertJobAction(parsed.data);
      if (!result.ok) {
        setJobFieldErrors(result.fieldErrors ?? {});
        setJobFormError(result.error);
        return;
      }

      if (editingJob) {
        setJobs((prev) =>
          prev.map((item) => (item.id === result.job.id ? result.job : item)),
        );
        toast.success(
          t("toasts.jobUpdated", { title: getJobDisplayTitle(result.job, locale) }),
        );
      } else {
        setJobs((prev) => [result.job, ...prev]);
        toast.success(
          t("toasts.jobCreated", { title: getJobDisplayTitle(result.job, locale) }),
        );
      }

      setJobDrawerOpen(false);
      router.refresh();
    } catch {
      setJobFormError(t("errors.jobSaveFailed"));
    } finally {
      setSavingJob(false);
    }
  }

  async function handleToggleJobActive(job: JobCatalogItem, nextActive: boolean) {
    if (togglingJobId === job.id) {
      return;
    }

    setTogglingJobId(job.id);
    try {
      const result = await toggleJobActiveAction({ id: job.id, is_active: nextActive });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      setJobs((prev) =>
        prev.map((item) => (item.id === result.job.id ? result.job : item)),
      );
      toast.success(
        nextActive
          ? t("toasts.jobActivated", { title: getJobDisplayTitle(result.job, locale) })
          : t("toasts.jobDeactivated", { title: getJobDisplayTitle(result.job, locale) }),
      );
      router.refresh();
    } catch {
      toast.error(t("errors.jobToggleFailed"));
    } finally {
      setTogglingJobId(null);
    }
  }

  // Handlers: Tab 4 (Sources)
  function openCreateSourceDrawer() {
    setEditingSource(null);
    setSourceNameAr("");
    setSourceNameEn("");
    setSourceIsActive(true);
    setSourceFieldErrors({});
    setSourceFormError(null);
    setSourceDrawerOpen(true);
  }

  function openEditSourceDrawer(source: SourceCatalogItem) {
    setEditingSource(source);
    setSourceNameAr(source.name_ar);
    setSourceNameEn(source.name_en);
    setSourceIsActive(source.is_active);
    setSourceFieldErrors({});
    setSourceFormError(null);
    setSourceDrawerOpen(true);
  }

  async function handleSourceSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingSource) {
      return;
    }

    const payload = {
      ...(editingSource ? { id: editingSource.id } : {}),
      name_ar: sourceNameAr,
      name_en: sourceNameEn,
      is_active: sourceIsActive,
    };

    const parsed = upsertSourceSchema.safeParse(payload);
    if (!parsed.success) {
      setSourceFieldErrors(mapIssuesToRecord(parsed.error.issues));
      setSourceFormError(t("validation.summaryTitle"));
      return;
    }

    setSourceFieldErrors({});
    setSourceFormError(null);
    setSavingSource(true);

    try {
      const result = await upsertSourceAction(parsed.data);
      if (!result.ok) {
        setSourceFieldErrors(result.fieldErrors ?? {});
        setSourceFormError(result.error);
        return;
      }

      if (editingSource) {
        setSources((prev) =>
          prev.map((item) => (item.id === result.source.id ? result.source : item)),
        );
        toast.success(
          t("toasts.sourceUpdated", { name: getSourceDisplayName(result.source, locale) }),
        );
      } else {
        setSources((prev) => [result.source, ...prev]);
        toast.success(
          t("toasts.sourceCreated", { name: getSourceDisplayName(result.source, locale) }),
        );
      }

      setSourceDrawerOpen(false);
      router.refresh();
    } catch {
      setSourceFormError(t("errors.sourceSaveFailed"));
    } finally {
      setSavingSource(false);
    }
  }

  async function handleToggleSourceActive(source: SourceCatalogItem, nextActive: boolean) {
    if (togglingSourceId === source.id) {
      return;
    }

    setTogglingSourceId(source.id);
    try {
      const result = await toggleSourceActiveAction({ id: source.id, is_active: nextActive });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      setSources((prev) =>
        prev.map((item) => (item.id === result.source.id ? result.source : item)),
      );
      toast.success(
        nextActive
          ? t("toasts.sourceActivated", { name: getSourceDisplayName(result.source, locale) })
          : t("toasts.sourceDeactivated", { name: getSourceDisplayName(result.source, locale) }),
      );
      router.refresh();
    } catch {
      toast.error(t("errors.sourceToggleFailed"));
    } finally {
      setTogglingSourceId(null);
    }
  }

  const bulkSumValid = bulkSum === 100;
  const singleSumValid = singleSum === 100;
  const weightsErrorList = Object.entries(weightsFieldErrors);
  const targetsErrorList = Object.entries(targetsFieldErrors);
  const advancedRulesErrorList = Object.entries(advancedRulesFieldErrors);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-text text-xl font-bold tracking-tight sm:text-2xl">{t("title")}</h1>
        <p className="text-text-muted text-sm leading-relaxed">
          {isDeveloper ? t("subtitleDeveloper") : t("subtitle")}
        </p>
      </div>

      {/* Preferences Link Card */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex min-w-0 items-center gap-3">
            <Palette className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-text text-sm font-semibold">{t("preferencesCard.title")}</p>
              <p className="text-text-muted text-xs leading-relaxed">
                {t("preferencesCard.description")}
              </p>
            </div>
          </div>
          <Button asChild variant="secondary" size="sm" className="min-h-11 w-full shrink-0 sm:w-auto">
            <Link href="/preferences">
              <span>{t("preferencesCard.action")}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </CardContent>
      </Card>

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

      {/* Settings Tabs (3 operational tabs for admin; 4th advanced tab for developer) */}
      <Tabs
        value={resolvedActiveTab}
        onValueChange={(value) => setActiveTab(value as SettingsTabKey)}
        dir={locale === "en" ? "ltr" : "rtl"}
      >
        <TabsList aria-label={t("tabs.tablistLabel")} className="w-full justify-start sm:w-auto">
          <TabsTrigger value="targets">
            <Target className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("tabs.targets")}</span>
          </TabsTrigger>
          <TabsTrigger value="catalog">
            <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("tabs.catalog")}</span>
          </TabsTrigger>
          <TabsTrigger value="sources">
            <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t("tabs.sources")}</span>
          </TabsTrigger>
          {isDeveloper && (
            <TabsTrigger value="weights">
              <Sliders className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t("tabs.weights")}</span>
            </TabsTrigger>
          )}
        </TabsList>

        {/* Tab 1: Operational Targets */}
        <TabsContent value="targets" className="mt-2">
          <form
            onSubmit={handleOperationalTargetsSubmit}
            noValidate
            className="flex min-w-0 flex-col gap-6"
          >
            {targetsError && (
              <div
                role="alert"
                className="border-danger/30 bg-danger-bg text-danger flex flex-col gap-1.5 rounded-lg border p-4 text-sm"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{targetsError}</span>
                </div>
                {targetsErrorList.length > 0 && (
                  <ul className="list-disc space-y-1 ps-5 text-xs">
                    {targetsErrorList.map(([key, message]) => (
                      <li key={key}>{message}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <Card>
              <CardHeader>
                <CardTitle>{t("targets.targetsTitle")}</CardTitle>
                <CardDescription>{t("targets.targetsDescription")}</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Input
                  id="target-monthly-leads"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  className="text-start tabular-nums"
                  label={t("targets.monthlyLeadsLabel")}
                  helperText={t("targets.monthlyLeadsHelper")}
                  value={monthlyLeadsText}
                  onChange={(event) => setMonthlyLeadsText(sanitizeNumericText(event.target.value))}
                  disabled={savingTargets}
                  required
                  error={targetsFieldErrors.monthly_leads}
                />
                <Input
                  id="target-monthly-calls"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  className="text-start tabular-nums"
                  label={t("targets.monthlyCallsLabel")}
                  helperText={t("targets.monthlyCallsHelper")}
                  value={monthlyCallsText}
                  onChange={(event) => setMonthlyCallsText(sanitizeNumericText(event.target.value))}
                  disabled={savingTargets}
                  required
                  error={targetsFieldErrors.monthly_calls}
                />
                <Input
                  id="rule-claim-window"
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  className="text-start tabular-nums"
                  label={t("targets.claimWindowDaysLabel")}
                  helperText={t("targets.claimWindowDaysHelper")}
                  value={claimWindowText}
                  onChange={(event) => setClaimWindowText(sanitizeNumericText(event.target.value))}
                  disabled={savingTargets}
                  required
                  error={targetsFieldErrors.claim_window_days}
                />
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" loading={savingTargets}>
                <span>{savingTargets ? t("targets.saving") : t("targets.saveButton")}</span>
              </Button>
            </div>
          </form>
        </TabsContent>

        {/* Tab 4 (Developer only): Scoring Weights & Advanced Thresholds */}
        {isDeveloper && (
          <TabsContent value="weights" className="mt-2 flex flex-col gap-8">
            <form onSubmit={handleWeightsSubmit} noValidate className="flex min-w-0 flex-col gap-6">
              {weightsError && (
                <div
                  role="alert"
                  className="border-danger/30 bg-danger-bg text-danger flex flex-col gap-1.5 rounded-lg border p-4 text-sm"
                >
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{weightsError}</span>
                  </div>
                  {weightsErrorList.length > 0 && (
                    <ul className="list-disc space-y-1 ps-5 text-xs">
                      {weightsErrorList.map(([key, message]) => (
                        <li key={key}>{message}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Bulk Weights Card */}
                <Card>
                  <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex flex-col gap-1">
                      <CardTitle>{t("weights.bulkTitle")}</CardTitle>
                      <CardDescription>{t("weights.bulkDescription")}</CardDescription>
                    </div>
                    <Badge
                      variant={bulkSumValid ? "success" : "danger"}
                      className="shrink-0 tabular-nums"
                      data-testid="bulk-weights-total"
                    >
                      {bulkSumValid ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{t("weights.totalLabel", { total: bulkSum })}</span>
                    </Badge>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    {!bulkSumValid && (
                      <p className="text-danger text-xs font-medium">{t("weights.sumInvalid")}</p>
                    )}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {BULK_WEIGHT_KEYS.map((key) => {
                        const fieldPath = `bulk.${key}`;
                        return (
                          <Input
                            key={key}
                            id={`weight-bulk-${key}`}
                            type="text"
                            inputMode="numeric"
                            dir="ltr"
                            className="text-start tabular-nums"
                            label={t(`weights.bulkFields.${key}`)}
                            helperText={t("weights.helper")}
                            value={bulkText[key]}
                            onChange={(event) => {
                              const cleaned = sanitizeNumericText(event.target.value);
                              setBulkText((prev) => ({ ...prev, [key]: cleaned }));
                            }}
                            disabled={savingWeights}
                            required
                            error={weightsFieldErrors[fieldPath]}
                          />
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                {/* Single Weights Card */}
                <Card>
                  <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex flex-col gap-1">
                      <CardTitle>{t("weights.singleTitle")}</CardTitle>
                      <CardDescription>{t("weights.singleDescription")}</CardDescription>
                    </div>
                    <Badge
                      variant={singleSumValid ? "success" : "danger"}
                      className="shrink-0 tabular-nums"
                      data-testid="single-weights-total"
                    >
                      {singleSumValid ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{t("weights.totalLabel", { total: singleSum })}</span>
                    </Badge>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    {!singleSumValid && (
                      <p className="text-danger text-xs font-medium">{t("weights.sumInvalid")}</p>
                    )}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {SINGLE_WEIGHT_KEYS.map((key) => {
                        const fieldPath = `single.${key}`;
                        return (
                          <Input
                            key={key}
                            id={`weight-single-${key}`}
                            type="text"
                            inputMode="numeric"
                            dir="ltr"
                            className="text-start tabular-nums"
                            label={t(`weights.singleFields.${key}`)}
                            helperText={t("weights.helper")}
                            value={singleText[key]}
                            onChange={(event) => {
                              const cleaned = sanitizeNumericText(event.target.value);
                              setSingleText((prev) => ({ ...prev, [key]: cleaned }));
                            }}
                            disabled={savingWeights}
                            required
                            error={weightsFieldErrors[fieldPath]}
                          />
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={savingWeights}
                  onClick={handleResetDefaultWeights}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>{t("weights.resetDefaults")}</span>
                </Button>
                <Button type="submit" variant="primary" loading={savingWeights}>
                  <span>{savingWeights ? t("weights.saving") : t("weights.saveButton")}</span>
                </Button>
              </div>
            </form>

            {/* Advanced Thresholds & Leaderboard Rules (Developer only) */}
            <form onSubmit={handleTargetsSubmit} noValidate className="flex min-w-0 flex-col gap-6">
              {advancedRulesError && (
                <div
                  role="alert"
                  className="border-danger/30 bg-danger-bg text-danger flex flex-col gap-1.5 rounded-lg border p-4 text-sm"
                >
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{advancedRulesError}</span>
                  </div>
                  {advancedRulesErrorList.length > 0 && (
                    <ul className="list-disc space-y-1 ps-5 text-xs">
                      {advancedRulesErrorList.map(([key, message]) => (
                        <li key={key}>{message}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>{t("targets.rulesTitle")}</CardTitle>
                  <CardDescription>{t("targets.rulesDescription")}</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    id="target-speed-days"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    className="text-start tabular-nums"
                    label={t("targets.speedDaysSingleLabel")}
                    helperText={t("targets.speedDaysSingleHelper")}
                    value={speedDaysText}
                    onChange={(event) => setSpeedDaysText(sanitizeNumericText(event.target.value))}
                    disabled={savingAdvancedRules}
                    required
                    error={advancedRulesFieldErrors["score_targets.speed_days_single"]}
                  />
                  <Input
                    id="rule-min-sample"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    className="text-start tabular-nums"
                    label={t("targets.minSampleLabel")}
                    helperText={t("targets.minSampleHelper")}
                    value={minSampleText}
                    onChange={(event) => setMinSampleText(sanitizeNumericText(event.target.value))}
                    disabled={savingAdvancedRules}
                    required
                    error={advancedRulesFieldErrors.min_sample}
                  />
                  <Input
                    id="rule-retention-days"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    className="text-start tabular-nums"
                    label={t("targets.retentionDaysLabel")}
                    helperText={t("targets.retentionDaysHelper")}
                    value={retentionDaysText}
                    onChange={(event) =>
                      setRetentionDaysText(sanitizeNumericText(event.target.value))
                    }
                    disabled={savingAdvancedRules}
                    required
                    error={advancedRulesFieldErrors.retention_days}
                  />

                  <div className="flex min-w-0 flex-col gap-1.5">
                    <Label htmlFor="rule-leaderboard-mode" required>
                      {t("targets.leaderboardModeLabel")}
                    </Label>
                    <Select
                      value={leaderboardMode}
                      onValueChange={(value) => setLeaderboardMode(value as LeaderboardMode)}
                      disabled={savingAdvancedRules}
                    >
                      <SelectTrigger id="rule-leaderboard-mode">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LEADERBOARD_MODES.map((mode) => (
                          <SelectItem key={mode} value={mode}>
                            {t(`targets.leaderboardModes.${mode}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-text-muted text-xs leading-relaxed">
                      {t("targets.leaderboardModeHelper")}
                    </p>
                    {advancedRulesFieldErrors.leaderboard_mode && (
                      <p role="alert" className="text-danger text-xs font-medium">
                        {advancedRulesFieldErrors.leaderboard_mode}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <div className="flex justify-end">
                <Button type="submit" variant="primary" loading={savingAdvancedRules}>
                  <span>
                    {savingAdvancedRules ? t("targets.saving") : t("targets.saveAdvancedButton")}
                  </span>
                </Button>
              </div>
            </form>
          </TabsContent>
        )}

        {/* Tab 3: Job Families & Jobs Catalog */}
        <TabsContent value="catalog" className="mt-2 flex flex-col gap-6">
          {/* Job Families Section */}
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>{t("catalog.familiesTitle")}</CardTitle>
                  <Badge variant="brand" className="tabular-nums">
                    {t("catalog.familiesCount", { count: families.length })}
                  </Badge>
                </div>
                <CardDescription>{t("catalog.familiesDescription")}</CardDescription>
              </div>
              <Button
                type="button"
                variant="primary"
                onClick={openCreateFamilyDrawer}
                className="shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{t("catalog.addFamilyButton")}</span>
              </Button>
            </CardHeader>
            <CardContent>
              {families.length === 0 ? (
                <EmptyState
                  icon={Layers}
                  title={t("catalog.emptyFamiliesTitle")}
                  description={t("catalog.emptyFamiliesDescription")}
                  action={
                    <Button type="button" variant="primary" onClick={openCreateFamilyDrawer}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>{t("catalog.addFamilyButton")}</span>
                    </Button>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {families.map((family) => {
                    const jobCount = jobsCountByFamily.get(family.id) ?? 0;
                    return (
                      <div
                        key={family.id}
                        className="border-border bg-surface-subtle/50 flex min-w-0 items-center justify-between gap-3 rounded-lg border p-3.5"
                      >
                        <div className="flex min-w-0 flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-text truncate text-sm font-semibold">
                              {family.name_ar}
                            </span>
                            <Badge variant="neutral" className="tabular-nums">
                              {t("catalog.sortOrderBadge", { order: family.sort_order })}
                            </Badge>
                          </div>
                          <div className="text-text-muted flex flex-wrap items-center gap-2 text-xs">
                            <span dir="ltr" className="truncate">
                              {family.name_en}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {t("catalog.jobsInFamilyCount", { count: jobCount })}
                            </span>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => openEditFamilyDrawer(family)}
                          aria-label={`${t("catalog.editFamilyButton")} ${getFamilyDisplayName(family, locale)}`}
                          className="shrink-0"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                          <span>{t("catalog.editFamilyButton")}</span>
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Jobs Catalog Section */}
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>{t("catalog.jobsTitle")}</CardTitle>
                  <Badge variant="brand" className="tabular-nums">
                    {t("catalog.jobsCount", { count: jobs.length })}
                  </Badge>
                </div>
                <CardDescription>{t("catalog.jobsDescription")}</CardDescription>
              </div>
              <Button
                type="button"
                variant="primary"
                onClick={openCreateJobDrawer}
                disabled={families.length === 0}
                className="shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{t("catalog.addJobButton")}</span>
              </Button>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {/* Filter bar */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor="catalog-family-filter">{t("catalog.filterFamilyLabel")}</Label>
                  <Select value={jobFamilyFilter} onValueChange={setJobFamilyFilter}>
                    <SelectTrigger id="catalog-family-filter">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t("catalog.filterFamilyAll")}</SelectItem>
                      {families.map((family) => (
                        <SelectItem key={family.id} value={family.id}>
                          {getFamilyDisplayName(family, locale)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor="catalog-job-search">{t("catalog.searchJobsLabel")}</Label>
                  <div className="relative flex items-center">
                    <Search
                      className="text-text-muted pointer-events-none absolute start-3 h-4 w-4"
                      aria-hidden="true"
                    />
                    <Input
                      id="catalog-job-search"
                      type="search"
                      value={jobSearch}
                      onChange={(event) => setJobSearch(event.target.value)}
                      placeholder={t("catalog.searchJobsPlaceholder")}
                      className={cn("ps-9", jobSearch && "pe-11")}
                    />
                    {jobSearch && (
                      <button
                        type="button"
                        onClick={() => setJobSearch("")}
                        aria-label={t("catalog.clearFilters")}
                        className="text-text-muted hover:text-text absolute end-1 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {jobs.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title={t("catalog.emptyJobsTitle")}
                  description={t("catalog.emptyJobsDescription")}
                  action={
                    <Button
                      type="button"
                      variant="primary"
                      onClick={openCreateJobDrawer}
                      disabled={families.length === 0}
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>{t("catalog.addJobButton")}</span>
                    </Button>
                  }
                />
              ) : filteredJobs.length === 0 ? (
                <EmptyState
                  icon={Search}
                  title={t("catalog.emptyFilteredJobsTitle")}
                  description={t("catalog.emptyFilteredJobsDescription")}
                  action={
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setJobFamilyFilter("all");
                        setJobSearch("");
                      }}
                    >
                      {t("catalog.clearFilters")}
                    </Button>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {filteredJobs.map((job) => {
                    const family = familyMap.get(job.family_id);
                    const isToggling = togglingJobId === job.id;
                    return (
                      <div
                        key={job.id}
                        className="border-border bg-surface flex min-w-0 flex-col justify-between gap-3 rounded-lg border p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-col gap-1">
                            <p className="text-text truncate text-sm font-semibold">
                              {job.title_ar}
                            </p>
                            <p dir="ltr" className="text-text-muted truncate text-start text-xs">
                              {job.title_en}
                            </p>
                          </div>
                          <Badge variant={job.is_active ? "success" : "neutral"} className="shrink-0">
                            {job.is_active ? t("catalog.activeBadge") : t("catalog.inactiveBadge")}
                          </Badge>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant="info">{getFamilyDisplayName(family, locale)}</Badge>
                          <Badge variant="neutral">{t(`catalog.levels.${job.level}`)}</Badge>
                          <Badge variant="brand">
                            {t(`catalog.tracks.${job.decision_track}`)}
                          </Badge>
                          <Badge
                            variant={job.volume_type === "bulk" ? "accent" : "neutral"}
                          >
                            {t(`catalog.volumes.${job.volume_type}`)}
                          </Badge>
                        </div>

                        <div className="border-border flex items-center justify-between gap-2 border-t pt-3">
                          <Switch
                            checked={job.is_active}
                            disabled={isToggling}
                            onCheckedChange={(checked) => void handleToggleJobActive(job, checked)}
                            aria-label={t("catalog.toggleJobActiveLabel", {
                              title: getJobDisplayTitle(job, locale),
                            })}
                          />
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => openEditJobDrawer(job)}
                            aria-label={`${t("catalog.editJobButton")} ${getJobDisplayTitle(job, locale)}`}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                            <span>{t("catalog.editJobButton")}</span>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Candidate Sources */}
        <TabsContent value="sources" className="mt-2">
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>{t("sources.title")}</CardTitle>
                  <Badge variant="brand" className="tabular-nums">
                    {t("sources.count", { count: sources.length })}
                  </Badge>
                </div>
                <CardDescription>{t("sources.description")}</CardDescription>
              </div>
              <Button
                type="button"
                variant="primary"
                onClick={openCreateSourceDrawer}
                className="shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{t("sources.addButton")}</span>
              </Button>
            </CardHeader>
            <CardContent>
              {sources.length === 0 ? (
                <EmptyState
                  icon={Share2}
                  title={t("sources.emptyTitle")}
                  description={t("sources.emptyDescription")}
                  action={
                    <Button type="button" variant="primary" onClick={openCreateSourceDrawer}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>{t("sources.addButton")}</span>
                    </Button>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {sources.map((source) => {
                    const isToggling = togglingSourceId === source.id;
                    return (
                      <div
                        key={source.id}
                        className="border-border bg-surface flex min-w-0 flex-col justify-between gap-3 rounded-lg border p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <p className="text-text truncate text-sm font-semibold">
                              {source.name_ar}
                            </p>
                            <p dir="ltr" className="text-text-muted truncate text-start text-xs">
                              {source.name_en}
                            </p>
                          </div>
                          <Badge
                            variant={source.is_active ? "success" : "neutral"}
                            className="shrink-0"
                          >
                            {source.is_active
                              ? t("sources.activeBadge")
                              : t("sources.inactiveBadge")}
                          </Badge>
                        </div>

                        <div className="border-border flex items-center justify-between gap-2 border-t pt-3">
                          <Switch
                            checked={source.is_active}
                            disabled={isToggling}
                            onCheckedChange={(checked) =>
                              void handleToggleSourceActive(source, checked)
                            }
                            aria-label={t("sources.toggleActiveLabel", {
                              name: getSourceDisplayName(source, locale),
                            })}
                          />
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => openEditSourceDrawer(source)}
                            aria-label={`${t("sources.editButton")} ${getSourceDisplayName(source, locale)}`}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                            <span>{t("sources.editButton")}</span>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Family Create / Edit Drawer */}
      <Drawer
        open={familyDrawerOpen}
        onOpenChange={(open) => {
          setFamilyDrawerOpen(open);
          if (!open) {
            setEditingFamily(null);
            setFamilyFieldErrors({});
            setFamilyFormError(null);
          }
        }}
      >
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="flex items-center gap-2">
              <Layers className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {editingFamily
                  ? t("catalog.familyDrawer.editTitle")
                  : t("catalog.familyDrawer.createTitle")}
              </span>
            </DrawerTitle>
            <DrawerDescription>
              {editingFamily
                ? t("catalog.familyDrawer.editDescription")
                : t("catalog.familyDrawer.createDescription")}
            </DrawerDescription>
          </DrawerHeader>

          <form onSubmit={handleFamilySubmit} noValidate className="flex min-w-0 flex-col gap-4">
            {familyFormError && (
              <div
                role="alert"
                className="border-danger/30 bg-danger-bg text-danger flex items-center gap-2 rounded-md border p-3 text-sm font-semibold"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{familyFormError}</span>
              </div>
            )}

            <Input
              id="family-name-ar"
              label={t("catalog.familyDrawer.nameArLabel")}
              placeholder={t("catalog.familyDrawer.nameArPlaceholder")}
              value={familyNameAr}
              onChange={(event) => setFamilyNameAr(event.target.value)}
              disabled={savingFamily}
              required
              error={familyFieldErrors.name_ar}
            />

            <Input
              id="family-name-en"
              dir="ltr"
              className="text-start"
              label={t("catalog.familyDrawer.nameEnLabel")}
              placeholder={t("catalog.familyDrawer.nameEnPlaceholder")}
              value={familyNameEn}
              onChange={(event) => setFamilyNameEn(event.target.value)}
              disabled={savingFamily}
              required
              error={familyFieldErrors.name_en}
            />

            <Input
              id="family-sort-order"
              type="text"
              inputMode="numeric"
              dir="ltr"
              className="text-start tabular-nums"
              label={t("catalog.familyDrawer.sortOrderLabel")}
              helperText={t("catalog.familyDrawer.sortOrderHelper")}
              value={familySortOrderText}
              onChange={(event) => setFamilySortOrderText(sanitizeNumericText(event.target.value))}
              disabled={savingFamily}
              required
              error={familyFieldErrors.sort_order}
            />

            <DrawerFooter>
              <Button
                type="button"
                variant="secondary"
                disabled={savingFamily}
                onClick={() => setFamilyDrawerOpen(false)}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="submit" variant="primary" loading={savingFamily}>
                {savingFamily
                  ? t("catalog.familyDrawer.submitting")
                  : editingFamily
                    ? t("catalog.familyDrawer.editSubmit")
                    : t("catalog.familyDrawer.createSubmit")}
              </Button>
            </DrawerFooter>
          </form>
        </DrawerContent>
      </Drawer>

      {/* Job Create / Edit Drawer */}
      <Drawer
        open={jobDrawerOpen}
        onOpenChange={(open) => {
          setJobDrawerOpen(open);
          if (!open) {
            setEditingJob(null);
            setJobFieldErrors({});
            setJobFormError(null);
          }
        }}
      >
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="flex items-center gap-2">
              <Briefcase className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {editingJob ? t("catalog.jobDrawer.editTitle") : t("catalog.jobDrawer.createTitle")}
              </span>
            </DrawerTitle>
            <DrawerDescription>
              {editingJob
                ? t("catalog.jobDrawer.editDescription")
                : t("catalog.jobDrawer.createDescription")}
            </DrawerDescription>
          </DrawerHeader>

          <form onSubmit={handleJobSubmit} noValidate className="flex min-w-0 flex-col gap-4">
            {jobFormError && (
              <div
                role="alert"
                className="border-danger/30 bg-danger-bg text-danger flex items-center gap-2 rounded-md border p-3 text-sm font-semibold"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{jobFormError}</span>
              </div>
            )}

            <Input
              id="job-title-ar"
              label={t("catalog.jobDrawer.titleArLabel")}
              placeholder={t("catalog.jobDrawer.titleArPlaceholder")}
              value={jobTitleAr}
              onChange={(event) => setJobTitleAr(event.target.value)}
              disabled={savingJob}
              required
              error={jobFieldErrors.title_ar}
            />

            <Input
              id="job-title-en"
              dir="ltr"
              className="text-start"
              label={t("catalog.jobDrawer.titleEnLabel")}
              placeholder={t("catalog.jobDrawer.titleEnPlaceholder")}
              value={jobTitleEn}
              onChange={(event) => setJobTitleEn(event.target.value)}
              disabled={savingJob}
              required
              error={jobFieldErrors.title_en}
            />

            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor="job-family-select" required>
                {t("catalog.jobDrawer.familyLabel")}
              </Label>
              <Select value={jobFamilyId} onValueChange={setJobFamilyId} disabled={savingJob}>
                <SelectTrigger
                  id="job-family-select"
                  aria-invalid={jobFieldErrors.family_id ? true : undefined}
                >
                  <SelectValue placeholder={t("catalog.jobDrawer.familyPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {families.map((family) => (
                    <SelectItem key={family.id} value={family.id}>
                      {getFamilyDisplayName(family, locale)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {jobFieldErrors.family_id && (
                <p role="alert" className="text-danger text-xs font-medium">
                  {jobFieldErrors.family_id}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="job-level-select" required>
                  {t("catalog.jobDrawer.levelLabel")}
                </Label>
                <Select
                  value={jobLevel}
                  onValueChange={(value) => setJobLevel(value as JobLevel)}
                  disabled={savingJob}
                >
                  <SelectTrigger id="job-level-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {JOB_LEVELS.map((level) => (
                      <SelectItem key={level} value={level}>
                        {t(`catalog.levels.${level}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="job-track-select" required>
                  {t("catalog.jobDrawer.decisionTrackLabel")}
                </Label>
                <Select
                  value={jobDecisionTrack}
                  onValueChange={(value) => setJobDecisionTrack(value as DecisionTrack)}
                  disabled={savingJob}
                >
                  <SelectTrigger id="job-track-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DECISION_TRACKS.map((track) => (
                      <SelectItem key={track} value={track}>
                        {t(`catalog.tracks.${track}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="job-volume-select" required>
                  {t("catalog.jobDrawer.volumeTypeLabel")}
                </Label>
                <Select
                  value={jobVolumeType}
                  onValueChange={(value) => setJobVolumeType(value as VolumeType)}
                  disabled={savingJob}
                >
                  <SelectTrigger id="job-volume-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VOLUME_TYPES.map((volume) => (
                      <SelectItem key={volume} value={volume}>
                        {t(`catalog.volumes.${volume}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Switch
              id="job-is-active"
              checked={jobIsActive}
              onCheckedChange={setJobIsActive}
              disabled={savingJob}
              label={t("catalog.jobDrawer.isActiveLabel")}
            />

            <DrawerFooter>
              <Button
                type="button"
                variant="secondary"
                disabled={savingJob}
                onClick={() => setJobDrawerOpen(false)}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="submit" variant="primary" loading={savingJob}>
                {savingJob
                  ? t("catalog.jobDrawer.submitting")
                  : editingJob
                    ? t("catalog.jobDrawer.editSubmit")
                    : t("catalog.jobDrawer.createSubmit")}
              </Button>
            </DrawerFooter>
          </form>
        </DrawerContent>
      </Drawer>

      {/* Source Create / Edit Drawer */}
      <Drawer
        open={sourceDrawerOpen}
        onOpenChange={(open) => {
          setSourceDrawerOpen(open);
          if (!open) {
            setEditingSource(null);
            setSourceFieldErrors({});
            setSourceFormError(null);
          }
        }}
      >
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="flex items-center gap-2">
              <Share2 className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {editingSource ? t("sources.drawer.editTitle") : t("sources.drawer.createTitle")}
              </span>
            </DrawerTitle>
            <DrawerDescription>
              {editingSource
                ? t("sources.drawer.editDescription")
                : t("sources.drawer.createDescription")}
            </DrawerDescription>
          </DrawerHeader>

          <form onSubmit={handleSourceSubmit} noValidate className="flex min-w-0 flex-col gap-4">
            {sourceFormError && (
              <div
                role="alert"
                className="border-danger/30 bg-danger-bg text-danger flex items-center gap-2 rounded-md border p-3 text-sm font-semibold"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{sourceFormError}</span>
              </div>
            )}

            <Input
              id="source-name-ar"
              label={t("sources.drawer.nameArLabel")}
              placeholder={t("sources.drawer.nameArPlaceholder")}
              value={sourceNameAr}
              onChange={(event) => setSourceNameAr(event.target.value)}
              disabled={savingSource}
              required
              error={sourceFieldErrors.name_ar}
            />

            <Input
              id="source-name-en"
              dir="ltr"
              className="text-start"
              label={t("sources.drawer.nameEnLabel")}
              placeholder={t("sources.drawer.nameEnPlaceholder")}
              value={sourceNameEn}
              onChange={(event) => setSourceNameEn(event.target.value)}
              disabled={savingSource}
              required
              error={sourceFieldErrors.name_en}
            />

            <Switch
              id="source-is-active"
              checked={sourceIsActive}
              onCheckedChange={setSourceIsActive}
              disabled={savingSource}
              label={t("sources.drawer.isActiveLabel")}
            />

            <DrawerFooter>
              <Button
                type="button"
                variant="secondary"
                disabled={savingSource}
                onClick={() => setSourceDrawerOpen(false)}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="submit" variant="primary" loading={savingSource}>
                {savingSource
                  ? t("sources.drawer.submitting")
                  : editingSource
                    ? t("sources.drawer.editSubmit")
                    : t("sources.drawer.createSubmit")}
              </Button>
            </DrawerFooter>
          </form>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
