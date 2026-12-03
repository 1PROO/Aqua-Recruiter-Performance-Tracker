import { describe, expect, it } from "vitest";
import * as LucideIcons from "lucide-react";
import arMessages from "../../../messages/ui.ar.json";
import enMessages from "../../../messages/ui.en.json";
import { cn } from "@/lib/utils";
import { BRAND, CANDIDATE_STAGES, HEATMAP_SCALE, STAGE_META, THEME_COLORS } from "./theme";

describe("theme & brand tokens", () => {
  it("exposes Aqua Technology International brand metadata", () => {
    expect(BRAND.logoPath).toBe("/brand/aqua-logo.png");
    expect(BRAND.iconPath).toBe("/brand/aqua-icon.png");
    expect(BRAND.website).toBe("https://aqua-waterfilter.com");
    expect(THEME_COLORS.brand600).toBe("#0067B2");
    expect(THEME_COLORS.accent500).toBe("#7BC247");
  });

  it("defines all 18 candidate stages with valid Lucide icons and i18n keys", () => {
    expect(CANDIDATE_STAGES).toHaveLength(18);

    const arStages = arMessages.ui.stages as Record<string, string>;
    const enStages = enMessages.ui.stages as Record<string, string>;

    for (const stage of CANDIDATE_STAGES) {
      const meta = STAGE_META[stage];
      expect(meta).toBeDefined();
      expect(meta.i18nKey).toBe(`ui.stages.${stage}`);
      expect(arStages[stage]).toBeTruthy();
      expect(enStages[stage]).toBeTruthy();
      expect(LucideIcons[meta.icon]).toBeDefined();
    }
  });

  it("includes required common UI copy keys in Arabic and English", () => {
    const requiredKeys = [
      "loading",
      "emptyTitle",
      "emptyAction",
      "errorTitle",
      "retry",
      "save",
      "saving",
      "cancel",
      "confirm",
      "close",
      "search",
      "filter",
      "clearFilters",
      "insufficientData",
    ] as const;

    const arUi = arMessages.ui as Record<string, unknown>;
    const enUi = enMessages.ui as Record<string, unknown>;

    for (const key of requiredKeys) {
      expect(typeof arUi[key]).toBe("string");
      expect(typeof enUi[key]).toBe("string");
      expect((arUi[key] as string).length).toBeGreaterThan(0);
      expect((enUi[key] as string).length).toBeGreaterThan(0);
    }
  });

  it("covers 0-100 contiguously in the 5-step heatmap scale", () => {
    expect(HEATMAP_SCALE.steps).toHaveLength(5);
    expect(HEATMAP_SCALE.steps[0]?.minScore).toBe(0);
    expect(HEATMAP_SCALE.steps[4]?.maxScore).toBe(100);
    for (let i = 1; i < HEATMAP_SCALE.steps.length; i++) {
      const prev = HEATMAP_SCALE.steps[i - 1]!;
      const curr = HEATMAP_SCALE.steps[i]!;
      expect(curr.minScore).toBe(prev.maxScore + 1);
    }
    expect(HEATMAP_SCALE.insufficientData.defaultMinSample).toBe(5);
  });

  it("merges conflicting Tailwind classes via cn", () => {
    expect(cn("ps-2 py-1", false && "hidden", "ps-4")).toBe("py-1 ps-4");
  });
});
