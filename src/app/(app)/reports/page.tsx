import type { Metadata } from "next";
import Link from "next/link";
import { CategoryBars } from "@/components/dashboard/category-bars";
import { MonthComparison } from "@/components/dashboard/month-comparison";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { FilterChips, MonthPicker } from "@/components/ui/filters";
import { Amount } from "@/components/ui/amount";
import { PageHeader } from "@/components/ui/page-header";
import { monthOf, todayIn } from "@/domain/dates";
import { EXPENSE_CATEGORIES } from "@/domain/expenses";
import { reportQuerySchema } from "@/domain/schemas";
import { readFilters } from "@/lib/search-params";
import { getMonthlyReport } from "@/server/services/summary";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).m.report.title };
}

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  const user = await requireUser();
  const { m, f } = await getI18n();
  const currentMonth = monthOf(todayIn(user.timezone));
  const { month = currentMonth, category } = readFilters(reportQuerySchema, await searchParams);
  const report = await getMonthlyReport(user.id, month, category);

  return (
    <>
      <PageHeader title={m.report.title}>
        {m.report.intro}{" "}
        <Link href={`/expenses?month=${month}`} className="link">
          {m.report.seeExpenses}
        </Link>
      </PageHeader>

      <div className="mb-10 flex flex-wrap items-center gap-x-6 gap-y-4 max-sm:flex-col max-sm:flex-nowrap max-sm:items-stretch">
        <MonthPicker month={month} />
        <FilterChips
          label={m.filters.category}
          name="category"
          value={category ?? ""}
          options={[
            { value: "", label: m.common.all },
            ...EXPENSE_CATEGORIES.map((value) => ({ value, label: m.categories[value] })),
          ]}
        />
      </div>

      <p className="font-medium">
        {category
          ? m.report.categoryIn(m.categories[category], f.month(month))
          : m.report.allIn(f.month(month))}
      </p>
      <p
        data-testid="report-total"
        className="mt-2 text-6xl leading-none font-semibold tracking-tighter sm:text-7xl"
      >
        <Amount value={report.totalKrw} />
      </p>
      <p className="mt-3 text-ink-soft">
        <MonthComparison report={report} inProgress={month === currentMonth} />
      </p>

      <div className="mt-10 grid gap-x-14 gap-y-10 border-t border-rule pt-10 lg:grid-cols-2">
        <section aria-labelledby="trend">
          <h2 id="trend" className="mb-8 text-2xl">
            {m.report.lastSix}
          </h2>
          <TrendChart points={report.trend} current={month} category={category} />
        </section>
        <section aria-labelledby="categories">
          <h2 id="categories" className="mb-5 text-2xl">
            {m.report.byCategory}
          </h2>
          {report.categories.length > 0 ? (
            <CategoryBars categories={report.categories} month={month} />
          ) : (
            <p className="text-ink-soft">{m.report.nothing}</p>
          )}
        </section>
      </div>
    </>
  );
}
