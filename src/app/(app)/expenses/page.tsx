import type { Metadata } from "next";
import Link from "next/link";
import { AddExpense } from "@/components/expenses/add-expense";
import { ExpenseList } from "@/components/expenses/expense-list";
import { buttonClass } from "@/components/ui/button";
import { FilterChips, MonthPicker } from "@/components/ui/filters";
import { Amount } from "@/components/ui/amount";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { monthOf, todayIn } from "@/domain/dates";
import { EXPENSE_CATEGORIES } from "@/domain/expenses";
import { expenseQuerySchema } from "@/domain/schemas";
import { readFilters } from "@/lib/search-params";
import { listExpenses } from "@/server/services/expenses";
import { sampleTranslator } from "@/i18n/demo";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).m.expenses.title };
}

export default async function ExpensesPage({ searchParams }: PageProps<"/expenses">) {
  const user = await requireUser();
  const { locale, m, f } = await getI18n();
  const today = todayIn(user.timezone);
  const query = readFilters(expenseQuerySchema, await searchParams);
  const month = query.month ?? monthOf(today);
  const { items, meta } = await listExpenses(user.id, { ...query, month });

  const pageHref = (page: number) => {
    const params = new URLSearchParams({ month, page: String(page) });
    if (query.category) params.set("category", query.category);
    return `/expenses?${params}`;
  };

  return (
    <>
      <PageHeader title={m.expenses.title} action={<AddExpense today={today} floating />}>
        {m.expenses.intro}
      </PageHeader>

      <div className="mb-10 flex flex-wrap items-center gap-x-6 gap-y-4 max-sm:flex-col max-sm:flex-nowrap max-sm:items-stretch">
        <MonthPicker month={month} />
        <FilterChips
          label={m.filters.category}
          name="category"
          value={query.category ?? ""}
          options={[
            { value: "", label: m.common.all },
            ...EXPENSE_CATEGORIES.map((value) => ({ value, label: m.categories[value] })),
          ]}
        />
      </div>

      {meta.count === 0 ? (
        <EmptyState
          title={
            query.category
              ? m.expenses.noneIn(m.categories[query.category], f.month(month))
              : m.expenses.none(f.month(month))
          }
        >
          {query.category ? m.expenses.noneInText : m.expenses.noneText}
        </EmptyState>
      ) : (
        <>
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <p className="flex flex-wrap items-baseline gap-x-4">
              <Amount
                data-testid="expenses-total"
                className="text-5xl font-semibold tracking-tighter"
                value={meta.totalKrw}
              />
              <span className="text-ink-soft">{m.expenses.from(meta.count)}</span>
            </p>
            <Link href={`/reports?month=${month}`} className="link">
              {m.dashboard.openReport}
            </Link>
          </div>
          <ExpenseList expenses={items.map(sampleTranslator(user.email, locale))} today={today} />
          {meta.pageCount > 1 && (
            <nav
              aria-label={m.expenses.pages}
              className="mt-8 flex items-center justify-between gap-4"
            >
              {meta.page > 1 ? (
                <Link href={pageHref(meta.page - 1)} className={buttonClass("secondary")}>
                  {m.expenses.newer}
                </Link>
              ) : (
                <span />
              )}
              <span className="text-sm text-ink-soft">
                {m.expenses.page(meta.page, meta.pageCount)}
              </span>
              {meta.page < meta.pageCount ? (
                <Link href={pageHref(meta.page + 1)} className={buttonClass("secondary")}>
                  {m.expenses.older}
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      )}
    </>
  );
}
