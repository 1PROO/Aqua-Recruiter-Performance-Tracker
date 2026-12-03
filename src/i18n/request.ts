import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, isValidLocale, LOCALE_COOKIE, type Locale } from "./config";

type MessageRecord = Record<string, unknown>;

function isPlainObject(value: unknown): value is MessageRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function deepMerge(target: MessageRecord, source: MessageRecord): MessageRecord {
  const result: MessageRecord = { ...target };

  for (const [key, value] of Object.entries(source)) {
    const existing = result[key];
    if (isPlainObject(existing) && isPlainObject(value)) {
      result[key] = deepMerge(existing, value);
    } else {
      result[key] = value;
    }
  }

  return result;
}

function loadLocaleMessages(locale: Locale): MessageRecord {
  const messagesDir = path.join(process.cwd(), "messages");
  if (!fs.existsSync(messagesDir)) {
    return {};
  }

  const suffix = `.${locale}.json`;
  const files = fs
    .readdirSync(messagesDir)
    .filter((file) => file.endsWith(suffix))
    .sort();

  let merged: MessageRecord = {};

  for (const file of files) {
    const filePath = path.join(messagesDir, file);
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (isPlainObject(parsed)) {
      merged = deepMerge(merged, parsed);
    }
  }

  return merged;
}

export default getRequestConfig(async () => {
  let locale: Locale = DEFAULT_LOCALE;

  try {
    const cookieStore = await cookies();
    const cookieLocale = cookieStore.get(LOCALE_COOKIE)?.value;
    if (isValidLocale(cookieLocale)) {
      locale = cookieLocale;
    }
  } catch {
    locale = DEFAULT_LOCALE;
  }

  const messages = loadLocaleMessages(locale);

  return {
    locale,
    messages,
  };
});
