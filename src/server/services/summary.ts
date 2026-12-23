import { needsAttention } from "@/domain/bills";
import { addMonths, type IsoDate, type IsoMonth, monthOf, trailingMonths } from "@/domain/dates";
import { isPast } from "@/domain/deadlines";
import {
  compareMonths,
  type ExpenseCategory,
  sumKrw,
  totalsByCategory,
  totalsByMonth,
} from "@/domain/expenses";
import { buildRoute } from "@/domain/route";
import { listBills } from "./bills";
import { listDeadlines } from "./deadlines";
import { expensesBetween } from "./expenses";

const TREND_MONTHS = 6;
/** The timeline scrolls, so this only guards against an endless list. */
const ROUTE_LIMIT = 40;

/** Totals come from the matching expenses each time. No running total is stored anywhere. */
export async function getMonthlyReport(
  userId: string,
  month: IsoMonth,
  category?: ExpenseCategory,
) {
  const months = trailingMonths(month, TREND_MONTHS);
  const expenses = await expensesBetween(userId, months[0], month, category);
  const inMonth = expenses.filter((expense) => monthOf(expense.occurredOn) === month);
  const trend = totalsByMonth(expenses, months);
  const totalKrw = sumKrw(inMonth);
  const previousKrw = trend[trend.length - 2].totalKrw;

  return {
    month,
    category: category ?? null,
    totalKrw,
    count: inMonth.length,
    previous: { month: addMonths(month, -1), totalKrw: previousKrw },
    comparison: compareMonths(totalKrw, previousKrw),
    categories: totalsByCategory(inMonth),
    trend,
  };
}
export type MonthlyReport = Awaited<ReturnType<typeof getMonthlyReport>>;

export async function getDashboard(
  userId: string,
  month: IsoMonth,
  today: IsoDate,
  { showReminders }: { showReminders: boolean },
) {
  const [transport, allBills, allDeadlines] = await Promise.all([
    getMonthlyReport(userId, month),
    listBills(userId, today),
    listDeadlines(userId, today),
  ]);
  const deadlines = allDeadlines.filter((deadline) => !isPast(deadline, today));
  const unpaid = allBills.filter((bill) => bill.status !== "PAID");

  // Reading a reminder never changes the bill or deadline it belongs to.
  const isActive = (item: { remindOn: IsoDate | null }) =>
    item.remindOn !== null && item.remindOn <= today;
  const reminders = showReminders
    ? [
        ...unpaid
          .filter(isActive)
          .map(({ id, title, dueDate }) => ({ id, type: "bill" as const, title, date: dueDate })),
        ...deadlines.filter(isActive).map(({ id, title, eventDate }) => ({
          id,
          type: "deadline" as const,
          title,
          date: eventDate,
        })),
      ].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"))
    : [];

  return {
    today,
    transport,
    billsDueSoon: unpaid.filter((bill) => needsAttention(bill, today)),
    upcomingDeadlines: deadlines.slice(0, 5),
    route: buildRoute(unpaid, deadlines, today, { limit: ROUTE_LIMIT }),
    reminders,
    isEmpty:
      transport.trend.every((entry) => entry.totalKrw === 0) &&
      allBills.length === 0 &&
      allDeadlines.length === 0,
  };
}
export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;
