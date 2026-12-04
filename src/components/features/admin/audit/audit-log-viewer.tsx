"use client";

import * as React from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  ScrollText,
  Search,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { fetchAuditLogsAction } from "@/app/(app)/admin/audit/actions";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from "@/components/ui";
import { formatCairoDateTime } from "@/lib/dates";
import {
  AUDIT_ENTITY_FILTERS,
  AUDIT_PAGE_SIZE,
  formatAuditJson,
  formatEntityIdPreview,
  KNOWN_AUDIT_ACTIONS,
  KNOWN_AUDIT_ENTITIES,
  type AuditActorOption,
  type AuditLogEntry,
} from "./audit-schemas";

export interface AuditLogViewerProps {
  initialItems: AuditLogEntry[];
  initialTotalCount: number;
  actors: AuditActorOption[];
  loadError?: boolean;
}

type AppRole = "developer" | "admin" | "viewer" | "recruiter";

function getRoleBadgeVariant(role: AppRole): "warning" | "brand" | "info" | "accent" {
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

function getEntityBadgeVariant(entity: string): "info" | "brand" | "accent" | "neutral" {
  switch (entity) {
    case "candidates":
      return "info";
    case "hiring_requests":
      return "accent";
    case "profiles":
      return "brand";
    default:
      return "neutral";
  }
}

/**
 * Admin audit log viewer with server-side pagination, entity/action/actor
 * filters, mobile cards + desktop table, and sanitized JSON detail Drawer.
 */
export function AuditLogViewer({
  initialItems,
  initialTotalCount,
  actors,
  loadError = false,
}: AuditLogViewerProps) {
  const t = useTranslations("admin.audit");
  const tRoles = useTranslations("admin.roles");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const dateLocale = locale === "en" ? "en" : "ar";

  const [items, setItems] = React.useState<AuditLogEntry[]>(initialItems);
  const [totalCount, setTotalCount] = React.useState<number>(initialTotalCount);
  const [page, setPage] = React.useState<number>(1);
  const [entityFilter, setEntityFilter] = React.useState<string>("all");
  const [actionQuery, setActionQuery] = React.useState<string>("");
  const [actorIdFilter, setActorIdFilter] = React.useState<string>("all");

  const [isFetching, setIsFetching] = React.useState<boolean>(false);
  const [fetchError, setFetchError] = React.useState<string | null>(null);
  const [selectedEntry, setSelectedEntry] = React.useState<AuditLogEntry | null>(null);

  const requestCounterRef = React.useRef(0);
  const isFirstRenderRef = React.useRef(true);

  const totalPages = Math.max(1, Math.ceil(totalCount / AUDIT_PAGE_SIZE));
  const hasActiveFilters =
    entityFilter !== "all" || actionQuery.trim().length > 0 || actorIdFilter !== "all";

  const runFetch = React.useCallback(
    async (params: { entity: string; action: string; actorId: string; page: number }) => {
      const requestId = ++requestCounterRef.current;
      setIsFetching(true);
      setFetchError(null);

      try {
        const result = await fetchAuditLogsAction(params);
        if (requestId !== requestCounterRef.current) {
          return;
        }
        if (!result.ok) {
          setFetchError(result.error);
          return;
        }
        setItems(result.items);
        setTotalCount(result.totalCount);
        setPage(result.page);
      } catch {
        if (requestId === requestCounterRef.current) {
          setFetchError(t("errors.fetchFailed"));
        }
      } finally {
        if (requestId === requestCounterRef.current) {
          setIsFetching(false);
        }
      }
    },
    [t],
  );

  // Debounce action text filter changes
  React.useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    const timer = setTimeout(() => {
      void runFetch({
        entity: entityFilter,
        action: actionQuery,
        actorId: actorIdFilter,
        page: 1,
      });
    }, 250);

    return () => clearTimeout(timer);
    // Only trigger debounce on actionQuery changes; select & page changes fetch directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionQuery]);

  function handleEntityChange(nextEntity: string) {
    setEntityFilter(nextEntity);
    void runFetch({
      entity: nextEntity,
      action: actionQuery,
      actorId: actorIdFilter,
      page: 1,
    });
  }

  function handleActorChange(nextActorId: string) {
    setActorIdFilter(nextActorId);
    void runFetch({
      entity: entityFilter,
      action: actionQuery,
      actorId: nextActorId,
      page: 1,
    });
  }

  function handlePageChange(nextPage: number) {
    if (nextPage < 1 || nextPage > totalPages || isFetching) {
      return;
    }
    void runFetch({
      entity: entityFilter,
      action: actionQuery,
      actorId: actorIdFilter,
      page: nextPage,
    });
  }

  function clearFilters() {
    setEntityFilter("all");
    setActionQuery("");
    setActorIdFilter("all");
    void runFetch({
      entity: "all",
      action: "",
      actorId: "all",
      page: 1,
    });
  }

  function getLocalizedActionLabel(action: string): string {
    if ((KNOWN_AUDIT_ACTIONS as readonly string[]).includes(action)) {
      const normalizedKey = action.replace(/\./g, "_");
      return t(`actionsMap.${normalizedKey}` as Parameters<typeof t>[0]);
    }
    return action;
  }

  function getLocalizedEntityLabel(entity: string): string {
    if ((KNOWN_AUDIT_ENTITIES as readonly string[]).includes(entity)) {
      return t(`entities.${entity}` as Parameters<typeof t>[0]);
    }
    return entity;
  }

  const showInitialError = loadError && items.length === 0 && !fetchError;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {/* Header */}
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-text text-2xl leading-snug font-semibold">{t("title")}</h1>
        <p className="text-text-muted text-sm leading-relaxed">{t("subtitle")}</p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <Label htmlFor="audit-action-filter" className="mb-1.5">
                {t("filters.actionLabel")}
              </Label>
              <div className="relative">
                <Search
                  className="text-text-muted pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  aria-hidden="true"
                />
                <Input
                  id="audit-action-filter"
                  type="search"
                  value={actionQuery}
                  onChange={(event) => setActionQuery(event.target.value)}
                  placeholder={t("filters.actionPlaceholder")}
                  className="ps-9"
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <Label htmlFor="audit-entity-filter" className="mb-1.5">
                {t("filters.entityLabel")}
              </Label>
              <Select value={entityFilter} onValueChange={handleEntityChange}>
                <SelectTrigger id="audit-entity-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AUDIT_ENTITY_FILTERS.map((entity) => (
                    <SelectItem key={entity} value={entity}>
                      {entity === "all" ? t("filters.entityAll") : getLocalizedEntityLabel(entity)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-4">
              <Label htmlFor="audit-actor-filter" className="mb-1.5">
                {t("filters.actorLabel")}
              </Label>
              <Select value={actorIdFilter} onValueChange={handleActorChange}>
                <SelectTrigger id="audit-actor-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("filters.actorAll")}</SelectItem>
                  {actors.map((actor) => (
                    <SelectItem key={actor.id} value={actor.id}>
                      {actor.display_name} (@{actor.username})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <p className="text-text-muted text-xs tabular-nums">
              {t("filters.showingCount", { total: totalCount })}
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

      {/* Error Banner */}
      {(fetchError || showInitialError) && (
        <div
          role="alert"
          className="border-danger/30 bg-danger-bg text-danger flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-sm font-semibold">{t("loadError.title")}</p>
              <p className="text-xs opacity-90">{fetchError ?? t("loadError.description")}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              if (showInitialError) {
                router.refresh();
              } else {
                void runFetch({
                  entity: entityFilter,
                  action: actionQuery,
                  actorId: actorIdFilter,
                  page,
                });
              }
            }}
            className="shrink-0"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>{t("loadError.retry")}</span>
          </Button>
        </div>
      )}

      {/* Loading Skeletons */}
      {isFetching ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          {Array.from({ length: 5 }).map((_, index) => (
            <Card key={index}>
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div className="flex min-w-0 flex-col gap-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="h-9 w-24 shrink-0" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !showInitialError && items.length === 0 ? (
        <EmptyState
          icon={hasActiveFilters ? Search : ScrollText}
          title={hasActiveFilters ? t("empty.filteredTitle") : t("empty.title")}
          description={hasActiveFilters ? t("empty.filteredDescription") : t("empty.description")}
          actionLabel={hasActiveFilters ? t("filters.clear") : undefined}
          onAction={hasActiveFilters ? clearFilters : undefined}
        />
      ) : (
        <>
          {/* Mobile Cards (<768px) */}
          <div className="flex flex-col gap-3 md:hidden">
            {items.map((entry) => {
              const actionLabel = getLocalizedActionLabel(entry.action);
              const entityLabel = getLocalizedEntityLabel(entry.entity);

              return (
                <Card key={entry.id}>
                  <CardHeader className="gap-2 p-4 pb-3">
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <CardTitle className="text-base">{actionLabel}</CardTitle>
                        <span
                          dir="ltr"
                          className="text-text-muted truncate text-start font-mono text-xs"
                        >
                          {entry.action}
                        </span>
                      </div>
                      <Badge variant={getEntityBadgeVariant(entry.entity)} className="shrink-0">
                        {entityLabel}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="flex flex-col gap-3 p-4 pt-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="text-text font-medium">
                          {entry.actor ? entry.actor.display_name : t("systemActor")}
                        </span>
                        {entry.actor && (
                          <Badge variant={getRoleBadgeVariant(entry.actor.role)}>
                            {tRoles(entry.actor.role)}
                          </Badge>
                        )}
                      </div>
                      <span dir="ltr" className="text-text-muted font-mono tabular-nums">
                        #{formatEntityIdPreview(entry.entity_id)}
                      </span>
                    </div>

                    <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                      <span className="text-text-muted text-xs tabular-nums">
                        {formatCairoDateTime(entry.created_at, dateLocale)}
                      </span>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedEntry(entry)}
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        <span>{t("viewDetails")}</span>
                      </Button>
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
                      {t("table.timestamp")}
                    </th>
                    <th scope="col" className="px-4 py-3 text-start">
                      {t("table.actor")}
                    </th>
                    <th scope="col" className="px-4 py-3 text-start">
                      {t("table.action")}
                    </th>
                    <th scope="col" className="px-4 py-3 text-start">
                      {t("table.entityId")}
                    </th>
                    <th scope="col" className="px-4 py-3 text-end">
                      {t("table.details")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {items.map((entry) => {
                    const actionLabel = getLocalizedActionLabel(entry.action);
                    const entityLabel = getLocalizedEntityLabel(entry.entity);

                    return (
                      <tr
                        key={entry.id}
                        className="hover:bg-surface-subtle/60 transition-colors duration-150"
                      >
                        <td className="text-text-muted px-4 py-3 whitespace-nowrap tabular-nums">
                          {formatCairoDateTime(entry.created_at, dateLocale)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <span className="text-text truncate font-medium">
                              {entry.actor ? entry.actor.display_name : t("systemActor")}
                            </span>
                            {entry.actor && (
                              <Badge variant={getRoleBadgeVariant(entry.actor.role)}>
                                {tRoles(entry.actor.role)}
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <span className="text-text font-medium">{actionLabel}</span>
                            <Badge variant={getEntityBadgeVariant(entry.entity)}>
                              {entityLabel}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            dir="ltr"
                            className="text-text-muted font-mono text-xs tabular-nums"
                          >
                            {formatEntityIdPreview(entry.entity_id)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-end">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setSelectedEntry(entry)}
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                            <span>{t("viewDetails")}</span>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Server Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-text-muted text-sm tabular-nums">
                {t("pagination.pageOf", { page, totalPages })}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1 || isFetching}
                  onClick={() => handlePageChange(page - 1)}
                >
                  <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  <span>{t("pagination.previous")}</span>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages || isFetching}
                  onClick={() => handlePageChange(page + 1)}
                >
                  <span>{t("pagination.next")}</span>
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Payload Details Drawer */}
      <Drawer
        open={Boolean(selectedEntry)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedEntry(null);
          }
        }}
      >
        <DrawerContent className="sm:max-w-2xl">
          <DrawerHeader>
            <DrawerTitle className="flex items-center gap-2">
              <ScrollText className="text-brand-600 h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t("drawer.title")}</span>
            </DrawerTitle>
            <DrawerDescription>{t("drawer.description")}</DrawerDescription>
          </DrawerHeader>

          {selectedEntry && (
            <div className="flex min-w-0 flex-col gap-4">
              <dl className="border-border bg-surface-subtle/50 grid grid-cols-1 gap-3 rounded-md border p-3 text-xs sm:grid-cols-2">
                <div className="flex flex-col gap-0.5">
                  <dt className="text-text-muted font-medium">{t("drawer.action")}</dt>
                  <dd className="text-text font-semibold">
                    {getLocalizedActionLabel(selectedEntry.action)}{" "}
                    <span dir="ltr" className="text-text-muted font-mono font-normal">
                      ({selectedEntry.action})
                    </span>
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="text-text-muted font-medium">{t("drawer.entity")}</dt>
                  <dd className="text-text font-semibold">
                    {getLocalizedEntityLabel(selectedEntry.entity)}
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="text-text-muted font-medium">{t("drawer.actor")}</dt>
                  <dd className="text-text font-semibold">
                    {selectedEntry.actor
                      ? `${selectedEntry.actor.display_name} (@${selectedEntry.actor.username})`
                      : t("systemActor")}
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="text-text-muted font-medium">{t("drawer.timestamp")}</dt>
                  <dd className="text-text font-semibold tabular-nums">
                    {formatCairoDateTime(selectedEntry.created_at, dateLocale)}
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5 sm:col-span-2">
                  <dt className="text-text-muted font-medium">{t("drawer.entityId")}</dt>
                  <dd dir="ltr" className="text-text text-start font-mono break-all tabular-nums">
                    {selectedEntry.entity_id ?? "—"}
                  </dd>
                </div>
              </dl>

              <div className="flex min-w-0 flex-col gap-1.5">
                <h4 className="text-text text-xs font-semibold">{t("drawer.before")}</h4>
                {selectedEntry.before !== null ? (
                  <pre
                    dir="ltr"
                    className="border-border bg-surface-subtle text-text max-h-56 overflow-auto rounded-md border p-3 text-start font-mono text-xs leading-relaxed tabular-nums"
                  >
                    {formatAuditJson(selectedEntry.before)}
                  </pre>
                ) : (
                  <p className="border-border bg-surface-subtle/40 text-text-muted rounded-md border px-3 py-2 text-xs">
                    {t("drawer.noPayload")}
                  </p>
                )}
              </div>

              <div className="flex min-w-0 flex-col gap-1.5">
                <h4 className="text-text text-xs font-semibold">{t("drawer.after")}</h4>
                {selectedEntry.after !== null ? (
                  <pre
                    dir="ltr"
                    className="border-border bg-surface-subtle text-text max-h-56 overflow-auto rounded-md border p-3 text-start font-mono text-xs leading-relaxed tabular-nums"
                  >
                    {formatAuditJson(selectedEntry.after)}
                  </pre>
                ) : (
                  <p className="border-border bg-surface-subtle/40 text-text-muted rounded-md border px-3 py-2 text-xs">
                    {t("drawer.noPayload")}
                  </p>
                )}
              </div>
            </div>
          )}

          <DrawerFooter>
            <Button type="button" variant="secondary" onClick={() => setSelectedEntry(null)}>
              {tCommon("close")}
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
