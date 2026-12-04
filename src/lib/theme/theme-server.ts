"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { THEME_COOKIE, type AppThemeMode } from "./theme";

const themeSchema = z.enum(["light", "dark"]);

/** Reads the active UI theme mode from the HTTP cookie, defaulting to `"light"`. */
export async function getServerTheme(): Promise<AppThemeMode> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(THEME_COOKIE)?.value;
    const parsed = themeSchema.safeParse(raw);
    return parsed.success ? parsed.data : "light";
  } catch {
    return "light";
  }
}

/**
 * Validates and persists the active UI theme mode in a cookie, then revalidates
 * the root layout so `<html data-theme>` updates immediately.
 */
export async function setThemeAction(theme: AppThemeMode): Promise<void> {
  const parsed = themeSchema.parse(theme);
  const cookieStore = await cookies();

  cookieStore.set(THEME_COOKIE, parsed, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  revalidatePath("/", "layout");
}
