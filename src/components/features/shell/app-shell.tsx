"use client";

import * as React from "react";
import {
  BarChart3,
  Briefcase,
  Clock,
  Eye,
  Home,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  Trophy,
  User,
  UserCog,
  Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { signOutAction } from "@/app/(auth)/login/actions";
import {
  Badge,
  Button,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui";
import { isReadOnlyRole, type UserRole } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { LocaleSwitcher } from "./locale-switcher";
import {
  getMobilePrimaryTabs,
  getNavItemsForRole,
  isNavItemActive,
  type NavIconKey,
} from "./nav-items";

export interface ShellUser {
  id: string;
  username: string;
  display_name: string;
  role: UserRole;
  avatar_url: string | null;
}

export interface AppShellProps {
  user: ShellUser;
  children: React.ReactNode;
}

const NAV_ICONS: Record<NavIconKey, React.ComponentType<{ className?: string }>> = {
  home: Home,
  users: Users,
  briefcase: Briefcase,
  trophy: Trophy,
  user: User,
  clock: Clock,
  userCog: UserCog,
  barChart: BarChart3,
  settings: Settings,
  scrollText: ScrollText,
};

function getRoleBadgeVariant(role: UserRole): "brand" | "info" | "accent" {
  switch (role) {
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
 * Authenticated application shell with RTL desktop sidebar and mobile
 * top header, bottom tab bar (max 5 items), and overflow drawer.
 */
export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const tCommon = useTranslations("common");
  const tAuth = useTranslations("auth");
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const navItems = React.useMemo(
    () => getNavItemsForRole(user.role, user.id),
    [user.role, user.id],
  );
  const mobileTabs = React.useMemo(() => getMobilePrimaryTabs(navItems), [navItems]);
  const roleBadgeVariant = getRoleBadgeVariant(user.role);
  const initials = getInitials(user.display_name);

  return (
    <div className="bg-bg text-text flex min-h-dvh w-full flex-col md:flex-row">
      {/* Desktop RTL Start Sidebar */}
      <aside
        aria-label={tCommon("sidebarNav")}
        className="border-border bg-surface hidden md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:shrink-0 md:flex-col md:border-e"
      >
        <div className="border-border flex items-center gap-3 border-b px-4 py-4">
          <Image
            src="/brand/aqua-logo.png"
            alt={tCommon("companyName")}
            width={276}
            height={100}
            priority
            className="h-9 w-auto object-contain"
          />
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = NAV_ICONS[item.icon];
            const active = isNavItemActive(pathname, item.href);

            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors duration-150",
                  active
                    ? "bg-brand-50 text-brand-600 font-semibold"
                    : "text-text-muted hover:bg-surface-subtle hover:text-text font-medium",
                )}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{tCommon(`nav.${item.labelKey}`)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-border flex flex-col gap-3 border-t p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div
              aria-hidden="true"
              className="bg-brand-100 text-brand-700 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
            >
              {initials}
            </div>
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
              <span className="text-text w-full truncate text-start text-sm font-semibold">
                {user.display_name}
              </span>
              <Badge variant={roleBadgeVariant}>{tCommon(`roles.${user.role}`)}</Badge>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <LocaleSwitcher variant="secondary" />
            <form action={signOutAction}>
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                className="text-text-muted hover:text-danger min-h-11 gap-1.5"
              >
                <LogOut className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                <span>{tAuth("signOutButton")}</span>
              </Button>
            </form>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Top Header */}
      <header className="border-border bg-surface/95 sticky top-0 z-30 flex items-center justify-between gap-2 border-b px-4 py-2 backdrop-blur-sm md:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <Image
            src="/brand/aqua-icon.png"
            alt={tCommon("companyName")}
            width={128}
            height={128}
            priority
            className="h-8 w-8 shrink-0 rounded-md object-contain"
          />
          <span className="text-text truncate text-sm font-semibold">
            {tCommon("shortAppName")}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <LocaleSwitcher variant="ghost" />
          <Button
            type="button"
            variant="icon"
            aria-label={tCommon("openMenu")}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>
      </header>

      {/* Mobile Overflow & Account Drawer */}
      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DrawerContent>
          <DrawerHeader>
            <div className="flex items-center gap-3">
              <div
                aria-hidden="true"
                className="bg-brand-100 text-brand-700 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
              >
                {initials}
              </div>
              <div className="flex min-w-0 flex-col items-start gap-1">
                <DrawerTitle className="truncate">{user.display_name}</DrawerTitle>
                <DrawerDescription className="flex flex-wrap items-center gap-2">
                  <span dir="ltr" className="text-text-muted text-xs">
                    @{user.username}
                  </span>
                  <Badge variant={roleBadgeVariant}>{tCommon(`roles.${user.role}`)}</Badge>
                </DrawerDescription>
              </div>
            </div>
          </DrawerHeader>

          <nav aria-label={tCommon("menuTitle")} className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = NAV_ICONS[item.icon];
              const active = isNavItemActive(pathname, item.href);

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 min-w-0 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors duration-150",
                    active
                      ? "bg-brand-50 text-brand-600 font-semibold"
                      : "text-text hover:bg-surface-subtle font-medium",
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{tCommon(`nav.${item.labelKey}`)}</span>
                </Link>
              );
            })}
          </nav>

          <DrawerFooter>
            <form action={signOutAction} className="w-full">
              <Button type="submit" variant="secondary" className="text-danger w-full gap-2">
                <LogOut className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                <span>{tAuth("signOutButton")}</span>
              </Button>
            </form>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      {/* Main Content Container */}
      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-[1200px] min-w-0 px-4 py-4 pb-24 sm:px-6 md:pb-8">
          {isReadOnlyRole(user.role) && (
            <div className="mb-4 flex items-center">
              <Badge variant="info" className="py-1.5">
                <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{tCommon("viewerReadOnlyBadge")}</span>
              </Badge>
            </div>
          )}
          {children}
        </div>
      </main>

      {/* Mobile Sticky Bottom Tab Bar (max 5 primary tabs) */}
      <nav
        aria-label={tCommon("primaryNav")}
        className="border-border bg-surface/95 fixed start-0 end-0 bottom-0 z-30 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
      >
        <div className={cn("grid w-full", mobileTabs.length === 4 ? "grid-cols-4" : "grid-cols-5")}>
          {mobileTabs.map((item) => {
            const Icon = NAV_ICONS[item.icon];
            const active = isNavItemActive(pathname, item.href);

            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 px-1 py-1.5 text-center transition-colors duration-150",
                  active ? "text-brand-600 font-semibold" : "text-text-muted font-medium",
                )}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="w-full truncate text-xs leading-tight">
                  {tCommon(`nav.${item.labelKey}`)}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
