"use client";

import * as React from "react";
import {
  AlertCircle,
  Award,
  KeyRound,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  createUserAccountAction,
  resetUserPinAction,
  toggleUserActiveAction,
  updateUserAccountAction,
} from "@/app/(app)/admin/recruiters/actions";
import {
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
  PinInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  toast,
} from "@/components/ui";
import { formatCairoDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  ADMIN_ASSIGNABLE_ROLES,
  ASSIGNABLE_ROLES,
  createUserSchema,
  resetUserPinSchema,
  sortProfilesByStatusAndDate,
  updateUserSchema,
  type AdminUserProfile,
  type AssignableRole,
} from "./user-schemas";

export interface RecruitersManagerProps {
  currentUserId: string;
  isDeveloper?: boolean;
  initialProfiles: AdminUserProfile[];
  loadError?: boolean;
}

type RoleFilter = "all" | AssignableRole;
type StatusFilter = "all" | "active" | "inactive";
type CreateFieldKey = "displayName" | "username" | "role" | "pin";
type EditFieldKey = "displayName" | "role";

function getRoleBadgeVariant(role: AssignableRole): "warning" | "brand" | "info" | "accent" {
  switch (role) {
    case "developer":
      return "warning";
    case "admin":
      return "brand";
    case "viewer":
      return "info";
    case "recruiter":
      return "accent";
  }
}

function getInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  const first = parts[0]?.charAt(0) ?? "";
  const second = parts[1]?.charAt(0) ?? "";
  return `${first}${second}`.toUpperCase();
}

/**
 * Interactive admin user-management panel: filterable responsive list/cards,
 * account creation Drawer, PIN reset Drawer, and optimistic active toggle.
 */
export function RecruitersManager({
  currentUserId,
  isDeveloper = false,
  initialProfiles,
  loadError = false,
}: RecruitersManagerProps) {
  const t = useTranslations("admin.recruiters");
  const tRoles = useTranslations("admin.roles");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const dateLocale = locale === "en" ? "en" : "ar";

  const assignableRoles = isDeveloper ? ASSIGNABLE_ROLES : ADMIN_ASSIGNABLE_ROLES;

  const [profiles, setProfiles] = React.useState<AdminUserProfile[]>(initialProfiles);
  const [prevInitialProfiles, setPrevInitialProfiles] =
    React.useState<AdminUserProfile[]>(initialProfiles);

  if (initialProfiles !== prevInitialProfiles) {
    setPrevInitialProfiles(initialProfiles);
    setProfiles(initialProfiles);
  }

  // Filters
  const [searchQuery, setSearchQuery] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<RoleFilter>("all");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");

  // Create drawer state
  const [createOpen, setCreateOpen] = React.useState(false);
  const [displayName, setDisplayName] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [role, setRole] = React.useState<AssignableRole>("recruiter");
  const [pin, setPin] = React.useState("");
  const [createErrors, setCreateErrors] = React.useState<Partial<Record<CreateFieldKey, string>>>(
    {},
  );
  const [createFormError, setCreateFormError] = React.useState<string | null>(null);
  const [isCreating, setIsCreating] = React.useState(false);
  const createErrorSummaryRef = React.useRef<HTMLDivElement>(null);

  // Reset password drawer state
  const [resetTarget, setResetTarget] = React.useState<AdminUserProfile | null>(null);
  const [resetPin, setResetPin] = React.useState("");
  const [resetPinError, setResetPinError] = React.useState<string | null>(null);
  const [isResetting, setIsResetting] = React.useState(false);

  // Edit user drawer state
  const [editTarget, setEditTarget] = React.useState<AdminUserProfile | null>(null);
  const [editDisplayName, setEditDisplayName] = React.useState("");
  const [editRole, setEditRole] = React.useState<AssignableRole>("recruiter");
  const [editErrors, setEditErrors] = React.useState<Partial<Record<EditFieldKey, string>>>({});
  const [editFormError, setEditFormError] = React.useState<string | null>(null);
  const [isEditing, setIsEditing] = React.useState(false);

  // Active toggle state
  const [pendingToggleId, setPendingToggleId] = React.useState<string | null>(null);

  function canManageProfile(target: Pick<AdminUserProfile, "role">): boolean {
    if (isDeveloper) {
      return true;
    }
    return target.role === "recruiter" || target.role === "viewer";
  }

  const stats = React.useMemo(() => {
    const total = profiles.length;
    const active = profiles.filter((p) => p.is_active).length;
    const recruiters = profiles.filter((p) => p.role === "recruiter").length;
    const others = total - recruiters;
    return { total, active, recruiters, others };
  }, [profiles]);

  const filteredProfiles = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return profiles.filter((profile) => {
      if (roleFilter !== "all" && profile.role !== roleFilter) {
        return false;
      }
      if (statusFilter === "active" && !profile.is_active) {
        return false;
      }
      if (statusFilter === "inactive" && profile.is_active) {
        return false;
      }
      if (query) {
        const matchesName = profile.display_name.toLowerCase().includes(query);
        const matchesUsername = profile.username.toLowerCase().includes(query);
        return matchesName || matchesUsername;
      }
      return true;
    });
  }, [profiles, searchQuery, roleFilter, statusFilter]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || roleFilter !== "all" || statusFilter !== "all";

  function clearFilters() {
    setSearchQuery("");
    setRoleFilter("all");
    setStatusFilter("all");
  }

  function resetCreateForm() {
    setDisplayName("");
    setUsername("");
    setRole("recruiter");
    setPin("");
    setCreateErrors({});
    setCreateFormError(null);
  }

  function handleCreateOpenChange(open: boolean) {
    setCreateOpen(open);
    if (!open) {
      resetCreateForm();
    }
  }

  function focusErrorSummary() {
    requestAnimationFrame(() => {
      createErrorSummaryRef.current?.focus();
    });
  }

  async function handleCreateSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCreating) {
      return;
    }

    const parsed = createUserSchema.safeParse({
      username,
      displayName,
      role,
      pin,
    });

    if (!parsed.success) {
      const nextErrors: Partial<Record<CreateFieldKey, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "displayName" && !nextErrors.displayName) {
          nextErrors.displayName = t("validation.displayNameInvalid");
        } else if (field === "username" && !nextErrors.username) {
          nextErrors.username = t("validation.usernameInvalid");
        } else if (field === "role" && !nextErrors.role) {
          nextErrors.role = t("validation.roleInvalid");
        } else if (field === "pin" && !nextErrors.pin) {
          nextErrors.pin = t("validation.pinInvalid");
        }
      }
      setCreateErrors(nextErrors);
      setCreateFormError(t("validation.summaryTitle"));
      focusErrorSummary();
      return;
    }

    setCreateErrors({});
    setCreateFormError(null);
    setIsCreating(true);

    try {
      const result = await createUserAccountAction(parsed.data);
      if (!result.ok) {
        if (result.fieldErrors) {
          setCreateErrors(result.fieldErrors);
        }
        setCreateFormError(result.error);
        focusErrorSummary();
        return;
      }

      setProfiles((prev) => sortProfilesByStatusAndDate([result.profile, ...prev]));
      toast.success(t("toasts.created", { name: result.profile.display_name }));
      handleCreateOpenChange(false);
      router.refresh();
    } catch {
      setCreateFormError(t("errors.createFailed"));
      focusErrorSummary();
    } finally {
      setIsCreating(false);
    }
  }

  function openResetDrawer(profile: AdminUserProfile) {
    setResetTarget(profile);
    setResetPin("");
    setResetPinError(null);
  }

  function handleResetOpenChange(open: boolean) {
    if (!open) {
      setResetTarget(null);
      setResetPin("");
      setResetPinError(null);
    }
  }

  function openEditDrawer(profile: AdminUserProfile) {
    setEditTarget(profile);
    setEditDisplayName(profile.display_name);
    setEditRole(profile.role);
    setEditErrors({});
    setEditFormError(null);
  }

  function handleEditOpenChange(open: boolean) {
    if (!open && !isEditing) {
      setEditTarget(null);
      setEditErrors({});
      setEditFormError(null);
    }
  }

  async function handleEditSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editTarget || isEditing) {
      return;
    }

    const parsed = updateUserSchema.safeParse({
      userId: editTarget.id,
      displayName: editDisplayName,
      role: editRole,
    });

    if (!parsed.success) {
      const nextErrors: Partial<Record<EditFieldKey, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "displayName" && !nextErrors.displayName) {
          nextErrors.displayName = t("validation.displayNameInvalid");
        } else if (field === "role" && !nextErrors.role) {
          nextErrors.role = t("validation.roleInvalid");
        }
      }
      setEditErrors(nextErrors);
      setEditFormError(t("validation.summaryTitle"));
      return;
    }

    setEditErrors({});
    setEditFormError(null);
    setIsEditing(true);

    try {
      const result = await updateUserAccountAction(parsed.data);
      if (!result.ok) {
        if (result.fieldErrors) {
          setEditErrors(result.fieldErrors);
        }
        setEditFormError(result.error);
        return;
      }

      setProfiles((prev) =>
        sortProfilesByStatusAndDate(
          prev.map((item) => (item.id === result.profile.id ? result.profile : item)),
        ),
      );
      toast.success(t("toasts.updated", { name: result.profile.display_name }));
      setEditTarget(null);
      router.refresh();
    } catch {
      setEditFormError(t("errors.updateFailed"));
    } finally {
      setIsEditing(false);
    }
  }

  async function handleResetPinSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resetTarget || isResetting) {
      return;
    }

    const parsed = resetUserPinSchema.safeParse({
      userId: resetTarget.id,
      pin: resetPin,
    });

    if (!parsed.success) {
      setResetPinError(t("validation.pinInvalid"));
      return;
    }

    setResetPinError(null);
    setIsResetting(true);

    try {
      const result = await resetUserPinAction(parsed.data);
      if (!result.ok) {
        setResetPinError(result.fieldErrors?.pin ?? result.error);
        return;
      }

      toast.success(t("toasts.pinReset", { name: resetTarget.display_name }));
      handleResetOpenChange(false);
    } catch {
      setResetPinError(t("errors.resetPinFailed"));
    } finally {
      setIsResetting(false);
    }
  }

  async function handleToggleActive(profile: AdminUserProfile, nextActive: boolean) {
    if (pendingToggleId === profile.id) {
      return;
    }
    if (profile.id === currentUserId && !nextActive) {
      toast.error(t("errors.cannotDeactivateSelf"));
      return;
    }

    const previousState = profile.is_active;
    setPendingToggleId(profile.id);
    setProfiles((prev) =>
      prev.map((item) => (item.id === profile.id ? { ...item, is_active: nextActive } : item)),
    );

    try {
      const result = await toggleUserActiveAction({
        userId: profile.id,
        isActive: nextActive,
      });

      if (!result.ok) {
        setProfiles((prev) =>
          prev.map((item) =>
            item.id === profile.id ? { ...item, is_active: previousState } : item,
          ),
        );
        toast.error(result.error);
        return;
      }

      setProfiles((prev) => prev.map((item) => (item.id === profile.id ? result.profile : item)));
      toast.success(
        nextActive
          ? t("toasts.activated", { name: profile.display_name })
          : t("toasts.deactivated", { name: profile.display_name }),
      );
      router.refresh();
    } catch {
      setProfiles((prev) =>
        prev.map((item) => (item.id === profile.id ? { ...item, is_active: previousState } : item)),
      );
      toast.error(t("errors.toggleFailed"));
    } finally {
      setPendingToggleId(null);
    }
  }

  const createFieldLinks: Array<{ key: CreateFieldKey; id: string; message: string }> = (
    [
      { key: "displayName", id: "create-display-name" },
      { key: "username", id: "create-username" },
      { key: "role", id: "create-role" },
      { key: "pin", id: "create-pin" },
    ] as const
  )
    .map((item) => ({
      key: item.key,
      id: item.id,
      message: createErrors[item.key] ?? "",
    }))
    .filter((item) => item.message.length > 0);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-text text-2xl leading-snug font-semibold">{t("title")}</h1>
          <p className="text-text-muted text-sm leading-relaxed">{t("subtitle")}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button asChild variant="secondary" className="w-full shrink-0 sm:w-auto">
            <Link href="/admin/recruiters/behavior">
              <Award className="h-4 w-4" aria-hidden="true" />
              <span>{t("behaviorButton")}</span>
            </Link>
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={() => handleCreateOpenChange(true)}
            className="w-full shrink-0 sm:w-auto"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>{t("createButton")}</span>
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="flex flex-col gap-1 p-4 sm:p-5">
            <span className="text-text-muted text-xs font-medium">{t("stats.total")}</span>
            <span className="text-text text-2xl font-bold tabular-nums">{stats.total}</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-4 sm:p-5">
            <span className="text-text-muted text-xs font-medium">{t("stats.active")}</span>
            <span className="text-success text-2xl font-bold tabular-nums">{stats.active}</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-4 sm:p-5">
            <span className="text-text-muted text-xs font-medium">{t("stats.recruiters")}</span>
            <span className="text-brand-600 text-2xl font-bold tabular-nums">
              {stats.recruiters}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-4 sm:p-5">
            <span className="text-text-muted text-xs font-medium">{t("stats.others")}</span>
            <span className="text-text text-2xl font-bold tabular-nums">{stats.others}</span>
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

      {/* Filters Card */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
            <div className="md:col-span-6">
              <Label htmlFor="users-search" className="mb-1.5">
                {t("filters.searchLabel")}
              </Label>
              <div className="relative">
                <Search
                  className="text-text-muted pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  aria-hidden="true"
                />
                <Input
                  id="users-search"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={t("filters.searchPlaceholder")}
                  className="ps-9"
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <Label htmlFor="users-role-filter" className="mb-1.5">
                {t("filters.roleLabel")}
              </Label>
              <Select
                value={roleFilter}
                onValueChange={(value) => setRoleFilter(value as RoleFilter)}
              >
                <SelectTrigger id="users-role-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("filters.roleAll")}</SelectItem>
                  <SelectItem value="recruiter">{tRoles("recruiter")}</SelectItem>
                  <SelectItem value="viewer">{tRoles("viewer")}</SelectItem>
                  <SelectItem value="admin">{tRoles("admin")}</SelectItem>
                  {isDeveloper && (
                    <SelectItem value="developer">{tRoles("developer")}</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-3">
              <Label htmlFor="users-status-filter" className="mb-1.5">
                {t("filters.statusLabel")}
              </Label>
              <Select
                value={statusFilter}
                onValueChange={(value) => setStatusFilter(value as StatusFilter)}
              >
                <SelectTrigger id="users-status-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("filters.statusAll")}</SelectItem>
                  <SelectItem value="active">{t("filters.statusActive")}</SelectItem>
                  <SelectItem value="inactive">{t("filters.statusInactive")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <p className="text-text-muted text-xs tabular-nums">
              {t("filters.showingCount", {
                shown: filteredProfiles.length,
                total: profiles.length,
              })}
            </p>
            {hasActiveFilters && (
              <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{t("filters.clear")}</span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Empty States or Users List */}
      {!loadError && profiles.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t("empty.title")}
          description={t("empty.description")}
          actionLabel={t("createButton")}
          onAction={() => handleCreateOpenChange(true)}
        />
      ) : !loadError && filteredProfiles.length === 0 ? (
        <EmptyState
          icon={Search}
          title={t("empty.filteredTitle")}
          description={t("empty.filteredDescription")}
          actionLabel={t("filters.clear")}
          onAction={clearFilters}
        />
      ) : (
        <>
          {/* Mobile Cards (<768px) */}
          <div className="flex flex-col gap-3 md:hidden">
            {filteredProfiles.map((profile) => {
              const isSelf = profile.id === currentUserId;
              const isToggling = pendingToggleId === profile.id;
              const canManageTarget = canManageProfile(profile);
              const roleBadgeVariant = getRoleBadgeVariant(profile.role);

              return (
                <Card key={profile.id}>
                  <CardHeader className="gap-3 p-4 pb-3">
                    <div className="flex min-w-0 items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          aria-hidden="true"
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                            profile.is_active
                              ? "bg-brand-100 text-brand-700"
                              : "bg-surface-subtle text-text-muted",
                          )}
                        >
                          {getInitials(profile.display_name)}
                        </div>
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <CardTitle className="truncate text-base">
                              {profile.display_name}
                            </CardTitle>
                            {isSelf && <Badge variant="brand">{t("badges.you")}</Badge>}
                          </div>
                          <span dir="ltr" className="text-text-muted truncate text-start text-xs">
                            @{profile.username}
                          </span>
                        </div>
                      </div>
                      <Badge
                        variant={profile.is_active ? "success" : "neutral"}
                        className="shrink-0"
                      >
                        {profile.is_active ? t("badges.active") : t("badges.inactive")}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="flex flex-col gap-3 p-4 pt-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <Badge variant={roleBadgeVariant}>{tRoles(profile.role)}</Badge>
                      <span className="text-text-muted tabular-nums">
                        {t("table.joinedAt")}: {formatCairoDate(profile.created_at, dateLocale)}
                      </span>
                    </div>

                    <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <Switch
                          checked={profile.is_active}
                          disabled={isSelf || isToggling || !canManageTarget}
                          onCheckedChange={(checked) => handleToggleActive(profile, checked)}
                          label={profile.is_active ? t("badges.active") : t("badges.inactive")}
                          aria-label={
                            profile.is_active
                              ? t("actions.deactivateLabel", { name: profile.display_name })
                              : t("actions.activateLabel", { name: profile.display_name })
                          }
                        />
                        {isSelf && (
                          <span className="text-text-muted text-xs">
                            {t("actions.selfDeactivateNote")}
                          </span>
                        )}
                      </div>

                      {canManageTarget && (
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => openEditDrawer(profile)}
                            aria-label={t("actions.editUserLabel", { name: profile.display_name })}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                            <span>{t("actions.editUser")}</span>
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => openResetDrawer(profile)}
                          >
                            <KeyRound className="h-4 w-4" aria-hidden="true" />
                            <span>{t("actions.resetPin")}</span>
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Desktop Table (>=768px) */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead className="border-border bg-surface-subtle text-text-muted border-b text-xs font-semibold">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-start">
                      {t("table.user")}
                    </th>
                    <th scope="col" className="px-4 py-3 text-start">
                      {t("table.role")}
                    </th>
                    <th scope="col" className="px-4 py-3 text-start">
                      {t("table.status")}
                    </th>
                    <th scope="col" className="px-4 py-3 text-start">
                      {t("table.joinedAt")}
                    </th>
                    <th scope="col" className="px-4 py-3 text-end">
                      {t("table.actions")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {filteredProfiles.map((profile) => {
                    const isSelf = profile.id === currentUserId;
                    const isToggling = pendingToggleId === profile.id;
                    const canManageTarget = canManageProfile(profile);
                    const roleBadgeVariant = getRoleBadgeVariant(profile.role);

                    return (
                      <tr
                        key={profile.id}
                        className="hover:bg-surface-subtle/60 transition-colors duration-150"
                      >
                        <td className="px-4 py-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div
                              aria-hidden="true"
                              className={cn(
                                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                                profile.is_active
                                  ? "bg-brand-100 text-brand-700"
                                  : "bg-surface-subtle text-text-muted",
                              )}
                            >
                              {getInitials(profile.display_name)}
                            </div>
                            <div className="flex min-w-0 flex-col">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={cn(
                                    "truncate font-medium",
                                    profile.is_active ? "text-text" : "text-text-muted",
                                  )}
                                >
                                  {profile.display_name}
                                </span>
                                {isSelf && <Badge variant="brand">{t("badges.you")}</Badge>}
                              </div>
                              <span
                                dir="ltr"
                                className="text-text-muted truncate text-start text-xs"
                              >
                                @{profile.username}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={roleBadgeVariant}>{tRoles(profile.role)}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={profile.is_active ? "success" : "neutral"}>
                            {profile.is_active ? t("badges.active") : t("badges.inactive")}
                          </Badge>
                        </td>
                        <td className="text-text-muted px-4 py-3 whitespace-nowrap tabular-nums">
                          {formatCairoDate(profile.created_at, dateLocale)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <Switch
                              checked={profile.is_active}
                              disabled={isSelf || isToggling || !canManageTarget}
                              onCheckedChange={(checked) => handleToggleActive(profile, checked)}
                              title={isSelf ? t("actions.selfDeactivateNote") : undefined}
                              aria-label={
                                profile.is_active
                                  ? t("actions.deactivateLabel", { name: profile.display_name })
                                  : t("actions.activateLabel", { name: profile.display_name })
                              }
                            />
                            {canManageTarget && (
                              <>
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => openEditDrawer(profile)}
                                  aria-label={t("actions.editUserLabel", {
                                    name: profile.display_name,
                                  })}
                                >
                                  <Pencil className="h-4 w-4" aria-hidden="true" />
                                  <span>{t("actions.editUser")}</span>
                                </Button>
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => openResetDrawer(profile)}
                                >
                                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                                  <span>{t("actions.resetPin")}</span>
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* Create User Account Drawer */}
      <Drawer open={createOpen} onOpenChange={handleCreateOpenChange}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="flex items-center gap-2">
              <ShieldCheck className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t("createDrawer.title")}</span>
            </DrawerTitle>
            <DrawerDescription>{t("createDrawer.description")}</DrawerDescription>
          </DrawerHeader>

          <form onSubmit={handleCreateSubmit} noValidate className="flex min-w-0 flex-col gap-4">
            {createFormError && (
              <div
                ref={createErrorSummaryRef}
                role="alert"
                tabIndex={-1}
                className="border-danger/30 bg-danger-bg text-danger flex flex-col gap-1.5 rounded-md border p-3 text-sm focus:outline-2 focus:outline-offset-2"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{createFormError}</span>
                </div>
                {createFieldLinks.length > 0 && (
                  <ul className="list-disc space-y-1 ps-5 text-xs">
                    {createFieldLinks.map((item) => (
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
              id="create-display-name"
              name="displayName"
              label={t("createDrawer.displayNameLabel")}
              placeholder={t("createDrawer.displayNamePlaceholder")}
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              disabled={isCreating}
              required
              minLength={2}
              maxLength={80}
              error={createErrors.displayName}
            />

            <Input
              id="create-username"
              name="username"
              label={t("createDrawer.usernameLabel")}
              placeholder={t("createDrawer.usernamePlaceholder")}
              helperText={t("createDrawer.usernameHelper")}
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="off"
              dir="ltr"
              className="text-start"
              disabled={isCreating}
              required
              error={createErrors.username}
            />

            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor="create-role" required>
                {t("createDrawer.roleLabel")}
              </Label>
              <Select
                value={role}
                onValueChange={(value) => setRole(value as AssignableRole)}
                disabled={isCreating}
              >
                <SelectTrigger id="create-role" aria-describedby="create-role-helper">
                  <SelectValue placeholder={t("createDrawer.rolePlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {assignableRoles.map((roleOption) => (
                    <SelectItem key={roleOption} value={roleOption}>
                      {tRoles(roleOption)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p id="create-role-helper" className="text-text-muted text-xs leading-relaxed">
                {t("createDrawer.roleHelper")}
              </p>
              {createErrors.role && (
                <p role="alert" className="text-danger text-xs leading-relaxed font-medium">
                  {createErrors.role}
                </p>
              )}
            </div>

            <PinInput
              id="create-pin"
              name="pin"
              label={t("createDrawer.pinLabel")}
              helperText={t("createDrawer.pinHelper")}
              value={pin}
              onChange={setPin}
              allowAlphanumeric
              maxLength={72}
              autoComplete="new-password"
              disabled={isCreating}
              required
              error={createErrors.pin}
            />

            <DrawerFooter>
              <Button
                type="button"
                variant="secondary"
                disabled={isCreating}
                onClick={() => handleCreateOpenChange(false)}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="submit" variant="primary" loading={isCreating}>
                {isCreating ? t("createDrawer.submitting") : t("createDrawer.submit")}
              </Button>
            </DrawerFooter>
          </form>
        </DrawerContent>
      </Drawer>

      {/* Reset PIN Drawer */}
      <Drawer open={Boolean(resetTarget)} onOpenChange={handleResetOpenChange}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="flex items-center gap-2">
              <KeyRound className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t("resetDrawer.title")}</span>
            </DrawerTitle>
            {resetTarget && (
              <DrawerDescription>
                {t("resetDrawer.description", {
                  name: resetTarget.display_name,
                  username: resetTarget.username,
                })}
              </DrawerDescription>
            )}
          </DrawerHeader>

          <form onSubmit={handleResetPinSubmit} noValidate className="flex min-w-0 flex-col gap-4">
            <PinInput
              id="reset-pin-input"
              name="pin"
              label={t("resetDrawer.pinLabel")}
              helperText={t("resetDrawer.pinHelper")}
              value={resetPin}
              onChange={setResetPin}
              allowAlphanumeric
              maxLength={72}
              autoComplete="new-password"
              disabled={isResetting}
              required
              error={resetPinError ?? undefined}
            />

            <DrawerFooter>
              <Button
                type="button"
                variant="secondary"
                disabled={isResetting}
                onClick={() => handleResetOpenChange(false)}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="submit" variant="primary" loading={isResetting}>
                {isResetting ? t("resetDrawer.submitting") : t("resetDrawer.submit")}
              </Button>
            </DrawerFooter>
          </form>
        </DrawerContent>
      </Drawer>

      {/* Edit User Drawer */}
      <Drawer open={Boolean(editTarget)} onOpenChange={handleEditOpenChange}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="flex items-center gap-2">
              <Pencil className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t("editDrawer.title")}</span>
            </DrawerTitle>
            {editTarget && (
              <DrawerDescription>
                {t("editDrawer.description", {
                  name: editTarget.display_name,
                  username: editTarget.username,
                })}
              </DrawerDescription>
            )}
          </DrawerHeader>

          <form onSubmit={handleEditSubmit} noValidate className="flex min-w-0 flex-col gap-4">
            {editFormError && (
              <div
                role="alert"
                className="border-danger/30 bg-danger-bg text-danger flex items-center gap-2 rounded-md border p-3 text-sm font-semibold"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{editFormError}</span>
              </div>
            )}

            <Input
              id="edit-display-name"
              name="displayName"
              label={t("createDrawer.displayNameLabel")}
              placeholder={t("createDrawer.displayNamePlaceholder")}
              value={editDisplayName}
              onChange={(event) => setEditDisplayName(event.target.value)}
              disabled={isEditing}
              required
              minLength={2}
              maxLength={80}
              error={editErrors.displayName}
            />

            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor="edit-role" required>
                {t("createDrawer.roleLabel")}
              </Label>
              <Select
                value={editRole}
                onValueChange={(value) => setEditRole(value as AssignableRole)}
                disabled={isEditing || editTarget?.id === currentUserId}
              >
                <SelectTrigger id="edit-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {assignableRoles.map((roleOption) => (
                    <SelectItem key={roleOption} value={roleOption}>
                      {tRoles(roleOption)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {editTarget?.id === currentUserId && (
                <p className="text-text-muted text-xs leading-relaxed">
                  {t("errors.cannotChangeOwnRole")}
                </p>
              )}
              {editErrors.role && (
                <p role="alert" className="text-danger text-xs leading-relaxed font-medium">
                  {editErrors.role}
                </p>
              )}
            </div>

            <DrawerFooter>
              <Button
                type="button"
                variant="secondary"
                disabled={isEditing}
                onClick={() => handleEditOpenChange(false)}
              >
                {tCommon("cancel")}
              </Button>
              <Button type="submit" variant="primary" loading={isEditing}>
                {isEditing ? t("editDrawer.submitting") : t("editDrawer.submit")}
              </Button>
            </DrawerFooter>
          </form>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
