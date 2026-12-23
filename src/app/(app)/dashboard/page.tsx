import { Bell } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AddBill } from "@/components/bills/add-bill";
import { BillStatus } from "@/components/bills/bill-status";
import { PayButton } from "@/components/bills/pay-button";
import { CategoryBars } from "@/components/dashboard/category-bars";
import { MonthComparison } from "@/components/dashboard/month-comparison";
import { AddDeadline } from "@/components/deadlines/add-deadline";
import { AddExpense } from "@/components/expenses/add-expense";
import { Timeline } from "@/components/timeline/timeline";
import { Amount } from "@/components/ui/amount";
import { MonthPicker } from "@/components/ui/filters";
import { MotionList } from "@/components/ui/motion-list";
import { EmptyState } from "@/components/ui/page-header";
import { dDay, hourIn, monthOf, todayIn } from "@/domain/dates";
import { formatKrw } from "@/domain/money";
import { monthQuerySchema } from "@/domain/schemas";
import { readFilters } from "@/lib/search-params";
import { getDashboard } from "@/server/services/summary";
import type { Messages } from "@/i18n/messages";
import { sampleTranslator } from "@/i18n/demo";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).m.nav.dashboard };
}

function greeting(hour: number, m: Messages["dashboard"]) {
  if (hour >= 5 && hour < 12) return m.morning;
  if (hour >= 12 && hour < 18) return m.afternoon;
  return m.evening;
}

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  const { locale, m, f } = await getI18n();
  const today = todayIn(user.timezone);
  const { month = monthOf(today) } = readFilters(monthQuerySchema, await searchParams);
  const { transport, billsDueSoon, upcomingDeadlines, route, reminders, isEmpty } =
    await getDashboard(user.id, month, today, user);
  const translate = sampleTranslator(user.email, locale);

  return (
    <>
      <header className="mb-10 flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
        <div>
          <h1 className="text-4xl wrap-anywhere sm:text-5xl">
            {greeting(hourIn(user.timezone), m.dashboard)(user.name)}
          </h1>
          <p className="mt-2 text-ink-soft">{f.date(today)}</p>
        </div>
        <div className="flex flex-wrap gap-2 max-sm:grid max-sm:w-full max-sm:grid-cols-2 max-sm:*:first:col-span-2">
          <AddExpense today={today} />
          <AddDeadline today={today} variant="secondary" />
          <AddBill variant="secondary" />
        </div>
      </header>

      {isEmpty ? (
        <EmptyState title={m.dashboard.emptyTitle}>{m.dashboard.emptyText}</EmptyState>
      ) : (
        <div className="space-y-14">
          <div className="space-y-3">
            <section aria-labelledby="ahead">
              <Timeline
                title={m.dashboard.ahead}
                stops={route.stops.map(translate)}
                today={today}
              />
              {route.stops.length === 0 && (
                <p className="mt-4 text-ink-soft">{m.dashboard.clear}</p>
              )}
              {route.hidden > 0 && (
                <p className="mt-4 text-sm text-ink-soft">{m.dashboard.hidden(route.hidden)}</p>
              )}
            </section>

            {reminders.length > 0 && (
              <section
                aria-labelledby="reminders"
                className="flex flex-wrap items-center gap-x-6 gap-y-1 rounded-2xl bg-notice-wash px-5 py-3 sm:px-8"
              >
                <h2 id="reminders" className="flex items-center gap-2 text-base">
                  <Bell size={17} aria-hidden />
                  {m.dashboard.reminders}
                </h2>
                <ul className="flex flex-wrap gap-x-6">
                  {reminders.map(translate).map((item) => (
                    <li key={item.id}>
                      <Link
                        href={item.type === "bill" ? "/bills" : "/deadlines"}
                        className="group inline-flex min-h-11 flex-wrap items-center gap-x-2"
                      >
                        <span className="underline decoration-ink/30 underline-offset-4 transition-colors group-hover:decoration-ink">
                          {item.title}
                        </span>
                        <span className="text-sm text-ink-soft">
                          {item.date
                            ? `${f.dateShort(item.date)}, ${f.countdown(today, item.date)}`
                            : m.dashboard.noDate}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <section
            aria-labelledby="transport"
            className="rounded-2xl bg-surface px-5 py-6 sm:px-8 sm:py-8"
          >
            <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
              <h2 id="transport" className="text-2xl">
                {m.dashboard.transportIn(f.monthName(month))}
              </h2>
              <MonthPicker month={month} />
            </div>
            <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[20rem_1fr]">
              <div>
                <p
                  data-testid="transport-total"
                  className="text-5xl leading-none font-semibold tracking-tighter sm:text-6xl"
                >
                  <Amount value={transport.totalKrw} />
                </p>
                <p className="mt-3 text-ink-soft">
                  <MonthComparison report={transport} inProgress={month === monthOf(today)} />
                </p>
                <Link
                  href={`/reports?month=${month}`}
                  className="link mt-3 inline-flex min-h-11 items-center"
                >
                  {m.dashboard.openReport}
                </Link>
              </div>
              {transport.categories.length > 0 ? (
                <CategoryBars categories={transport.categories} month={month} />
              ) : (
                <p className="text-ink-soft">{m.dashboard.noTransport}</p>
              )}
            </div>
          </section>

          <div className="grid gap-x-16 gap-y-14 lg:grid-cols-2">
            <section aria-labelledby="bills">
              <div className="mb-2 flex items-baseline justify-between gap-4">
                <h2 id="bills" className="text-2xl">
                  {m.dashboard.billsSoon}
                </h2>
                <Link href="/bills" className="link">
                  {m.dashboard.allBills}
                </Link>
              </div>
              {billsDueSoon.length === 0 ? (
                <p className="py-3 text-ink-soft">{m.dashboard.noBillsSoon}</p>
              ) : (
                <MotionList className="relative">
                  {billsDueSoon.map(translate).map((bill) => (
                    <li
                      key={bill.id}
                      data-id={bill.id}
                      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-rule py-4 last:border-0"
                    >
                      <div className="min-w-0">
                        <p className="font-medium wrap-anywhere">
                          {bill.title}
                          {bill.amountKrw !== null && (
                            <span className="tnum font-normal"> {formatKrw(bill.amountKrw)}</span>
                          )}
                        </p>
                        <p className="mt-0.5 flex items-center gap-2 text-sm text-ink-soft">
                          {bill.status === "OVERDUE" && <BillStatus status="OVERDUE" />}
                          {m.bills.due(f.dateShort(bill.dueDate))},{" "}
                          {f.countdown(today, bill.dueDate)}
                        </p>
                      </div>
                      <PayButton bill={bill} />
                    </li>
                  ))}
                </MotionList>
              )}
            </section>

            <section aria-labelledby="deadlines">
              <div className="mb-2 flex items-baseline justify-between gap-4">
                <h2 id="deadlines" className="text-2xl">
                  {m.dashboard.upcomingDeadlines}
                </h2>
                <Link href="/deadlines" className="link">
                  {m.dashboard.allDeadlines}
                </Link>
              </div>
              {upcomingDeadlines.length === 0 ? (
                <p className="py-3 text-ink-soft">{m.dashboard.noDeadlines}</p>
              ) : (
                <ul>
                  {upcomingDeadlines.map(translate).map((deadline) => (
                    <li
                      key={deadline.id}
                      className="flex items-center justify-between gap-4 border-b border-rule py-4 last:border-0"
                    >
                      <div className="min-w-0">
                        <p className="font-medium wrap-anywhere">{deadline.title}</p>
                        <p className="mt-0.5 text-sm text-ink-soft">
                          {deadline.eventDate
                            ? f.date(deadline.eventDate)
                            : m.dashboard.notAnnounced}
                        </p>
                      </div>
                      {deadline.eventDate && (
                        <p className="tnum text-3xl font-semibold tracking-tighter whitespace-nowrap">
                          <span aria-hidden>{dDay(today, deadline.eventDate)}</span>
                          <span className="sr-only">{f.countdown(today, deadline.eventDate)}</span>
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </>
  );
}
