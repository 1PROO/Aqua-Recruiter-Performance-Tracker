import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(__dirname, "../../..");

function walkDir(dir: string, collector: string[] = []): string[] {
  if (!fs.existsSync(dir)) return collector;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(fullPath, collector);
    } else {
      collector.push(fullPath);
    }
  }
  return collector;
}

function getAuditSourceFiles(): string[] {
  const dirs = [path.join(REPO_ROOT, "src/components"), path.join(REPO_ROOT, "src/app")];
  return dirs
    .flatMap((dir) => walkDir(dir))
    .filter((filePath) => {
      const base = path.basename(filePath);
      if (!/\.(ts|tsx)$/.test(base)) return false;
      if (base.includes(".test.")) return false;
      if (base === "globals.css" || base === "theme.ts") return false;
      return true;
    })
    .sort();
}

function rel(filePath: string): string {
  return path.relative(REPO_ROOT, filePath);
}

function flattenKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const key of Object.keys(obj).sort()) {
    const nextKey = prefix ? `${prefix}.${key}` : key;
    const value = obj[key];
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      keys.push(...flattenKeys(value as Record<string, unknown>, nextKey));
    } else {
      keys.push(nextKey);
    }
  }
  return keys;
}

describe("Design system, RTL, privacy & i18n codebase audit", () => {
  const sourceFiles = getAuditSourceFiles();

  it("finds source files in src/components and src/app", () => {
    expect(sourceFiles.length).toBeGreaterThan(0);
  });

  it("contains zero raw hex color literals in src/components and src/app", () => {
    const hexRegex = /#[0-9a-fA-F]{3,8}\b/g;
    const violations: string[] = [];

    for (const filePath of sourceFiles) {
      const content = fs.readFileSync(filePath, "utf8");
      const matches = content.match(hexRegex);
      if (matches && matches.length > 0) {
        violations.push(`${rel(filePath)}: ${matches.join(", ")}`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("contains zero physical directional Tailwind classes (uses logical RTL classes only)", () => {
    const physicalTokenRegex =
      /(?:^|[\s"'`:!])(-?(?:ml|mr|pl|pr|left|right)-(?:[0-9a-zA-Z/.]+|\[[^\]]+\])|text-(?:left|right))(?=$|[\s"'`])/gm;
    const violations: string[] = [];

    for (const filePath of sourceFiles) {
      const content = fs.readFileSync(filePath, "utf8");
      const matches = Array.from(content.matchAll(physicalTokenRegex), (m) => m[1]).filter(
        (token): token is string => Boolean(token),
      );
      if (matches.length > 0) {
        violations.push(`${rel(filePath)}: ${matches.join(", ")}`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("contains zero console.log( or @ts-ignore leftovers", () => {
    const violations: string[] = [];

    for (const filePath of sourceFiles) {
      const content = fs.readFileSync(filePath, "utf8");
      if (/console\.log\(/.test(content)) {
        violations.push(`${rel(filePath)}: console.log(`);
      }
      if (/@ts-ignore/.test(content)) {
        violations.push(`${rel(filePath)}: @ts-ignore`);
      }
    }

    expect(violations).toEqual([]);
  });

  it("never references phone_e164 or phone_raw in analytics, leaderboard, profile, or pending routes", () => {
    const restrictedDirs = [
      "src/components/features/analytics",
      "src/app/(app)/leaderboard",
      "src/app/(app)/profile",
      "src/app/(app)/admin/analytics",
      "src/app/(app)/admin/pending",
    ];
    const violations: string[] = [];

    for (const dir of restrictedDirs) {
      const absDir = path.join(REPO_ROOT, dir);
      const files = walkDir(absDir).filter(
        (filePath) => /\.(ts|tsx)$/.test(filePath) && !path.basename(filePath).includes(".test."),
      );
      for (const filePath of files) {
        const content = fs.readFileSync(filePath, "utf8");
        if (/\b(phone_e164|phone_raw)\b/.test(content)) {
          violations.push(rel(filePath));
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it("provides a loading.tsx alongside every page.tsx under src/app/(app)/", () => {
    const appDir = path.join(REPO_ROOT, "src/app/(app)");
    const pageFiles = walkDir(appDir).filter((filePath) => path.basename(filePath) === "page.tsx");

    expect(pageFiles.length).toBeGreaterThan(0);

    const missingLoading = pageFiles
      .filter((pagePath) => !fs.existsSync(path.join(path.dirname(pagePath), "loading.tsx")))
      .map((pagePath) => rel(pagePath));

    expect(missingLoading).toEqual([]);
  });

  it("maintains identical nested key sets between messages/*.ar.json and messages/*.en.json", () => {
    const messagesDir = path.join(REPO_ROOT, "messages");
    const files = fs.readdirSync(messagesDir).filter((name) => name.endsWith(".json"));

    const arNamespaces = files
      .filter((name) => name.endsWith(".ar.json"))
      .map((name) => name.replace(/\.ar\.json$/, ""))
      .sort();
    const enNamespaces = files
      .filter((name) => name.endsWith(".en.json"))
      .map((name) => name.replace(/\.en\.json$/, ""))
      .sort();

    expect(arNamespaces.length).toBeGreaterThan(0);
    expect(arNamespaces).toEqual(enNamespaces);

    const mismatches: string[] = [];
    for (const ns of arNamespaces) {
      const arRaw = JSON.parse(
        fs.readFileSync(path.join(messagesDir, `${ns}.ar.json`), "utf8"),
      ) as Record<string, unknown>;
      const enRaw = JSON.parse(
        fs.readFileSync(path.join(messagesDir, `${ns}.en.json`), "utf8"),
      ) as Record<string, unknown>;

      const arKeys = flattenKeys(arRaw);
      const enKeys = flattenKeys(enRaw);

      const onlyInAr = arKeys.filter((k) => !enKeys.includes(k));
      const onlyInEn = enKeys.filter((k) => !arKeys.includes(k));

      if (onlyInAr.length > 0) {
        mismatches.push(`${ns} missing in en: ${onlyInAr.join(", ")}`);
      }
      if (onlyInEn.length > 0) {
        mismatches.push(`${ns} missing in ar: ${onlyInEn.join(", ")}`);
      }
    }

    expect(mismatches).toEqual([]);
  });

  it("enforces overflow-x: clip, dark theme tokens, and prefers-reduced-motion in globals.css", () => {
    const globalsCss = fs.readFileSync(path.join(REPO_ROOT, "src/app/globals.css"), "utf8");
    expect(globalsCss).toContain("overflow-x: clip;");
    expect(globalsCss).toContain(':root[data-theme="dark"]');
    expect(globalsCss).toContain("color-scheme: dark;");
    expect(globalsCss).toContain("prefers-reduced-motion: reduce");
    expect(globalsCss).toContain("cubic-bezier(0.2, 0, 0, 1)");
  });
});
