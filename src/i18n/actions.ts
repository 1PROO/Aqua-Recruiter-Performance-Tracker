"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { LOCALE_COOKIE, LOCALES, type Locale } from "./config";

const localeSchema = z.enum(LOCALES);

/**
 * Validates and persists the active UI locale in a cookie, then revalidates
 * the root layout so `<html lang>` and `dir` update immediately.
 */
export async function setLocaleAction(locale: Locale): Promise<void> {
  const parsed = localeSchema.parse(locale);
  const cookieStore = await cookies();

  cookieStore.set(LOCALE_COOKIE, parsed, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  revalidatePath("/", "layout");
}
