import * as React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it } from "vitest";
import adminAr from "../../../../../messages/admin.ar.json";
import adminEn from "../../../../../messages/admin.en.json";
import { buildReportExportHref, ExportReportsPanel } from "./export-reports-panel";

afterEach(() => {
  cleanup();
});

function renderPanel(
  props: React.ComponentProps<typeof ExportReportsPanel>,
  locale: "ar" | "en" = "ar",
) {
  const messages = locale === "en" ? adminEn : adminAr;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <ExportReportsPanel {...props} />
    </NextIntlClientProvider>,
  );
}

describe("ExportReportsPanel", () => {
  it("renders three CSV download links with active filters and min-h-11 touch targets", () => {
    renderPanel(
      {
        canViewPhones: true,
        filters: {
          preset: "custom",
          fromDateStr: "2026-12-01",
          toDateStr: "2026-12-15",
          recruiterId: "11111111-1111-4111-8111-111111111111",
          familyId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        },
      },
      "ar",
    );

    const funnelLink = screen.getByRole("link", {
      name: adminAr.admin.export.reports.funnel.label,
    });
    const sourcesLink = screen.getByRole("link", {
      name: adminAr.admin.export.reports.sources.label,
    });
    const candidatesLink = screen.getByRole("link", {
      name: adminAr.admin.export.reports.candidates.label,
    });

    for (const link of [funnelLink, sourcesLink, candidatesLink]) {
      expect(link.hasAttribute("download")).toBe(true);
      expect(link.className).toContain("min-h-11");
    }

    expect(funnelLink.getAttribute("href")).toBe(
      buildReportExportHref("funnel", {
        locale: "ar",
        filters: {
          preset: "custom",
          fromDateStr: "2026-12-01",
          toDateStr: "2026-12-15",
          recruiterId: "11111111-1111-4111-8111-111111111111",
          familyId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        },
      }),
    );
    expect(candidatesLink.getAttribute("href")).toContain("report=candidates");
    expect(candidatesLink.getAttribute("href")).toContain("from=2026-12-01");
    expect(candidatesLink.getAttribute("href")).toContain("to=2026-12-15");
    expect(screen.queryByTestId("viewer-phone-omission-notice")).toBeNull();
  });

  it("displays phone-omission notice when canViewPhones is false (viewer)", () => {
    renderPanel({ canViewPhones: false }, "en");

    const notice = screen.getByTestId("viewer-phone-omission-notice");
    expect(notice.textContent).toContain(adminEn.admin.export.viewerNotice);

    const candidatesLink = screen.getByRole("link", {
      name: adminEn.admin.export.reports.candidates.label,
    });
    expect(candidatesLink.getAttribute("href")).toBe("/api/reports/export?report=candidates&locale=en");
  });
});
