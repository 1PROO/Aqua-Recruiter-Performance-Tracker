import * as React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Users } from "lucide-react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import arMessages from "../../../messages/ui.ar.json";
import enMessages from "../../../messages/ui.en.json";
import {
  Avatar,
  DateRangePicker,
  FunnelChart,
  ProgressBar,
  RankRow,
  Stat,
  Table,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TrendChart,
  getAvatarInitials,
  resolveDateRangePreset,
  type DateRangeValue,
  type TableColumn,
} from "./index";

class MockResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", MockResizeObserver);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderWithIntl(ui: React.ReactElement, locale: "ar" | "en" = "ar") {
  const messages = locale === "ar" ? arMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe("UI primitives batch 2", () => {
  describe("Stat", () => {
    it("renders title, tabular value, denominator subtitle, delta badge, and decorative icon", () => {
      const { container } = render(
        <Stat
          title="الاحتفاظ 30 يوم"
          value="80%"
          subtitle="80% · 8 من 10"
          delta={{ value: "+12%", tone: "positive" }}
          icon={Users}
        />,
      );

      expect(screen.getByText("الاحتفاظ 30 يوم")).toBeTruthy();
      const valueEl = screen.getByText("80%");
      expect(valueEl.className).toContain("tabular-nums");
      expect(screen.getByText("80% · 8 من 10")).toBeTruthy();
      expect(screen.getByText("+12%")).toBeTruthy();

      const svgs = container.querySelectorAll("svg");
      expect(svgs.length).toBeGreaterThanOrEqual(2);
      for (const svg of svgs) {
        expect(svg.getAttribute("aria-hidden")).toBe("true");
      }
    });

    it("renders skeleton geometry when loading is true", () => {
      const { container } = render(<Stat title="المرشحون" value={42} loading />);
      const root = container.querySelector('[data-slot="stat"]');
      expect(root?.getAttribute("aria-busy")).toBe("true");
      expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThanOrEqual(3);
    });
  });

  describe("Tabs", () => {
    it("switches tab panels and enforces 44px trigger height", () => {
      render(
        <Tabs defaultValue="calls" dir="rtl">
          <TabsList>
            <TabsTrigger value="calls">المكالمات</TabsTrigger>
            <TabsTrigger value="interviews">المقابلات</TabsTrigger>
          </TabsList>
          <TabsContent value="calls">سجل المكالمات</TabsContent>
          <TabsContent value="interviews">جدول المقابلات</TabsContent>
        </Tabs>,
      );

      const callsTrigger = screen.getByRole("tab", { name: "المكالمات" });
      const interviewsTrigger = screen.getByRole("tab", { name: "المقابلات" });
      expect(callsTrigger.className).toContain("min-h-11");
      expect(callsTrigger.getAttribute("aria-selected")).toBe("true");
      expect(screen.getByText("سجل المكالمات")).toBeTruthy();

      fireEvent.mouseDown(interviewsTrigger, { button: 0 });
      fireEvent.click(interviewsTrigger);
      expect(interviewsTrigger.getAttribute("aria-selected")).toBe("true");
      expect(screen.getByText("جدول المقابلات")).toBeTruthy();
    });
  });

  describe("Table", () => {
    interface Row {
      id: string;
      name: string;
      hired: number;
    }

    const columns: TableColumn<Row>[] = [
      { id: "name", header: "الاسم", cell: (r) => r.name },
      { id: "hired", header: "التعيينات", cell: (r) => r.hired, numeric: true },
    ];

    const rows: Row[] = [
      { id: "1", name: "سارة محمود", hired: 7 },
      { id: "2", name: "كريم عادل", hired: 5 },
    ];

    it("renders desktop semantic table and stacked mobile card fallback without overflow", () => {
      const handleRowClick = vi.fn();
      const { container } = renderWithIntl(
        <Table
          caption="ملخص أداء الفريق"
          data={rows}
          columns={columns}
          getRowKey={(r) => r.id}
          onRowClick={handleRowClick}
        />,
      );

      const desktopWrapper = container.querySelector("table")?.parentElement;
      expect(desktopWrapper?.className).toContain("hidden");
      expect(desktopWrapper?.className).toContain("sm:block");
      expect(screen.getByText("ملخص أداء الفريق")).toBeTruthy();

      const colHeaders = container.querySelectorAll('th[scope="col"]');
      expect(colHeaders.length).toBe(2);

      const mobileList = container.querySelector('[data-slot="table-mobile-list"]');
      expect(mobileList?.className).toContain("sm:hidden");
      const mobileCards = container.querySelectorAll('[data-slot="table-mobile-card"]');
      expect(mobileCards.length).toBe(2);

      fireEvent.click(mobileCards[0]!);
      expect(handleRowClick).toHaveBeenCalledWith(rows[0]);
    });

    it("renders empty state when data is empty and skeletons when loading", () => {
      const { rerender } = renderWithIntl(
        <Table data={[]} columns={columns} getRowKey={(r) => r.id} emptyTitle="لا يوجد نتائج" />,
      );
      expect(screen.getByText("لا يوجد نتائج")).toBeTruthy();

      rerender(
        <NextIntlClientProvider locale="ar" messages={arMessages}>
          <Table data={rows} columns={columns} getRowKey={(r) => r.id} loading />
        </NextIntlClientProvider>,
      );
      expect(screen.getByLabelText(arMessages.ui.batch2.table.loading)).toBeTruthy();
    });
  });

  describe("Avatar", () => {
    it("renders crisp Arabic/Latin initials fallback and size tokens", () => {
      expect(getAvatarInitials("أحمد علي")).toBe("أ ع");
      expect(getAvatarInitials("Mona Hassan")).toBe("MH");

      const { container } = render(<Avatar alt="أحمد علي" size="lg" />);
      const root = container.querySelector('[data-slot="avatar"]');
      expect(root?.getAttribute("data-size")).toBe("lg");
      expect(root?.className).toContain("h-12");
      expect(screen.getByText("أ ع")).toBeTruthy();
    });
  });

  describe("DateRangePicker", () => {
    it("computes Africa/Cairo Saturday-start week, month, and last_month boundaries accurately", () => {
      // Wednesday 2026-03-18 12:00 UTC (14:00 Cairo UTC+2)
      const wednesday = new Date("2026-03-18T12:00:00.000Z");

      // Cairo week starts Saturday 2026-03-14 00:00:00 Cairo = 2026-03-13T22:00:00.000Z
      const week = resolveDateRangePreset("this_week", wednesday);
      expect(week.from?.toISOString()).toBe("2026-03-13T22:00:00.000Z");
      expect(week.to?.toISOString()).toBe("2026-03-18T21:59:59.999Z");

      // This month: 2026-03-01 00:00:00 Cairo = 2026-02-28T22:00:00.000Z
      const thisMonth = resolveDateRangePreset("this_month", wednesday);
      expect(thisMonth.from?.toISOString()).toBe("2026-02-28T22:00:00.000Z");

      // Last month (Feb 2026): 2026-02-01..2026-02-28 Cairo
      const lastMonth = resolveDateRangePreset("last_month", wednesday);
      expect(lastMonth.from?.toISOString()).toBe("2026-01-31T22:00:00.000Z");
      expect(lastMonth.to?.toISOString()).toBe("2026-02-28T21:59:59.999Z");

      // All time: null bounds
      const allTime = resolveDateRangePreset("all_time", wednesday);
      expect(allTime.from).toBeNull();
      expect(allTime.to).toBeNull();
    });

    it("renders Arabic presets, updates controlled value, and validates inverted custom dates", () => {
      const refNow = new Date("2026-03-18T12:00:00.000Z");

      function Harness() {
        const [range, setRange] = React.useState<DateRangeValue>(() =>
          resolveDateRangePreset("today", refNow),
        );
        return <DateRangePicker value={range} onChange={setRange} now={refNow} />;
      }

      renderWithIntl(<Harness />, "ar");

      const presets = arMessages.ui.batch2.dateRange.presets;
      for (const label of Object.values(presets)) {
        const btn = screen.getByRole("button", { name: label });
        expect(btn.className).toContain("min-h-11");
      }

      const thisWeekBtn = screen.getByRole("button", { name: presets.this_week });
      fireEvent.click(thisWeekBtn);
      expect(thisWeekBtn.getAttribute("aria-pressed")).toBe("true");

      const customBtn = screen.getByRole("button", { name: presets.custom });
      fireEvent.click(customBtn);

      const fromInput = screen.getByLabelText(
        arMessages.ui.batch2.dateRange.from,
      ) as HTMLInputElement;
      const toInput = screen.getByLabelText(arMessages.ui.batch2.dateRange.to) as HTMLInputElement;
      expect(fromInput.value).toBe("2026-03-14");
      expect(toInput.value).toBe("2026-03-18");

      // Inverted range triggers accessible alert
      fireEvent.change(fromInput, { target: { value: "2026-03-25" } });
      expect(screen.getByRole("alert").textContent).toBe(
        arMessages.ui.batch2.dateRange.invalidRange,
      );
    });
  });

  describe("ProgressBar", () => {
    it("sets accessible progressbar ARIA attributes and displays X / Y tabular summary", () => {
      render(
        <ProgressBar
          label="اكتمال المستندات"
          value={8}
          max={10}
          showValue
          tone="accent"
        />,
      );

      const bar = screen.getByRole("progressbar");
      expect(bar.getAttribute("aria-valuenow")).toBe("8");
      expect(bar.getAttribute("aria-valuemin")).toBe("0");
      expect(bar.getAttribute("aria-valuemax")).toBe("10");
      expect(screen.getByText("8 / 10").className).toContain("tabular-nums");
    });
  });

  describe("RankRow", () => {
    it("highlights current user with brand-50 + brand-600 start border and avoids red shaming on lower ranks", () => {
      const { container } = renderWithIntl(
        <div>
          <RankRow
            rank={1}
            name="نورا سالم"
            score={94}
            summary="12 تعيين · 40 مقابلة"
            isCurrentUser
            provisional
          />
          <RankRow rank={7} name="يوسف طارق" score={51} summary="2 تعيين · 14 مقابلة" />
        </div>,
        "ar",
      );

      const rows = container.querySelectorAll('[data-slot="rank-row"]');
      const ownRow = rows[0]!;
      const lowerRow = rows[1]!;

      expect(ownRow.getAttribute("data-current-user")).toBe("true");
      expect(ownRow.className).toContain("bg-brand-50");
      expect(ownRow.className).toContain("border-s-brand-600");
      expect(ownRow.querySelector('[data-rank-medal="1"]')).not.toBeNull();
      expect(screen.getByText(arMessages.ui.batch2.rank.you)).toBeTruthy();
      expect(screen.getByText(arMessages.ui.batch2.rank.provisional)).toBeTruthy();

      expect(lowerRow.className).not.toContain("danger");
      expect(lowerRow.innerHTML).not.toContain("bg-danger");
      expect(lowerRow.innerHTML).not.toContain("text-danger");
      expect(screen.getByText("7")).toBeTruthy();
    });
  });

  describe("FunnelChart", () => {
    it("renders stages with denominator conversion % and highlights the sharpest drop-off", () => {
      const { container } = renderWithIntl(
        <FunnelChart
          title="قمع التوظيف"
          steps={[
            { id: "new", label: "جديد", count: 100 },
            { id: "interview", label: "حضر المقابلة", count: 40 },
            { id: "accepted", label: "مقبول", count: 30 },
          ]}
        />,
        "ar",
      );

      expect(screen.getByText("قمع التوظيف")).toBeTruthy();
      expect(container.querySelector('[dir="ltr"]')).not.toBeNull();

      // Step 1 -> 2 dropped 60% (40 of 100), Step 2 -> 3 dropped 25% (30 of 40)
      expect(screen.getByText("40% · 40 من 100")).toBeTruthy();
      expect(screen.getByText("75% · 30 من 40")).toBeTruthy();
      expect(screen.getByText(arMessages.ui.batch2.funnel.sharpestDrop)).toBeTruthy();

      const dropRow = container.querySelector('[data-stage-id="interview"]');
      expect(dropRow?.getAttribute("data-sharpest-drop")).toBe("true");
    });

    it("renders EmptyState when steps is empty", () => {
      renderWithIntl(<FunnelChart steps={[]} />, "ar");
      expect(screen.getByText(arMessages.ui.batch2.funnel.emptyTitle)).toBeTruthy();
    });
  });

  describe("TrendChart", () => {
    it("renders legend, dir=ltr chart wrapper, and accessible screen-reader data table", () => {
      const { container } = renderWithIntl(
        <TrendChart
          title="اتجاه التعيينات الأسبوعي"
          seriesLabel="تعيينات"
          data={[
            { date: "2026-03-07", label: "7 مارس", value: 4 },
            { date: "2026-03-14", label: "14 مارس", value: 7 },
          ]}
        />,
        "ar",
      );

      expect(
        screen.getByRole("heading", { name: "اتجاه التعيينات الأسبوعي" }),
      ).toBeTruthy();
      expect(container.querySelector('[dir="ltr"]')).not.toBeNull();
      const summaryTable = container.querySelector('[data-slot="trend-summary"]');
      expect(summaryTable).not.toBeNull();
      expect(screen.getByText("7 مارس")).toBeTruthy();
      expect(screen.getByText("14 مارس")).toBeTruthy();
    });

    it("renders EmptyState when data is empty", () => {
      renderWithIntl(<TrendChart data={[]} />, "ar");
      expect(screen.getByText(arMessages.ui.batch2.trend.emptyTitle)).toBeTruthy();
    });
  });
});
