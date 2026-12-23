import { type IsoDate, type IsoMonth, monthOf } from "./dates";

export const EXPENSE_CATEGORIES = [
  "SUBWAY",
  "BUS",
  "TAXI",
  "TRAIN",
  "EXPRESS_BUS",
  "BIKE",
  "OTHER",
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type CategoryTotal = {
  category: ExpenseCategory;
  totalKrw: number;
  count: number;
  /** Share of the total, from 0 to 1. */
  share: number;
};

type Countable = { amountKrw: number; category: ExpenseCategory };

export function sumKrw(expenses: Pick<Countable, "amountKrw">[]): number {
  return expenses.reduce((total, expense) => total + expense.amountKrw, 0);
}

/** Totals per category, largest first. Categories with no spending are left out. */
export function totalsByCategory(expenses: Countable[]): CategoryTotal[] {
  const total = sumKrw(expenses);
  const groups = new Map<ExpenseCategory, { totalKrw: number; count: number }>();
  for (const { category, amountKrw } of expenses) {
    const group = groups.get(category) ?? { totalKrw: 0, count: 0 };
    groups.set(category, { totalKrw: group.totalKrw + amountKrw, count: group.count + 1 });
  }
  return [...groups]
    .map(([category, group]) => ({ category, ...group, share: group.totalKrw / total }))
    .sort((a, b) => b.totalKrw - a.totalKrw);
}

/** One total per month in `months`, including months with nothing in them. */
export function totalsByMonth(
  expenses: { occurredOn: IsoDate; amountKrw: number }[],
  months: IsoMonth[],
): { month: IsoMonth; totalKrw: number }[] {
  const totals = new Map(months.map((month) => [month, 0]));
  for (const { occurredOn, amountKrw } of expenses) {
    const month = monthOf(occurredOn);
    if (totals.has(month)) totals.set(month, totals.get(month)! + amountKrw);
  }
  return [...totals].map(([month, totalKrw]) => ({ month, totalKrw }));
}

/** How this month compares with the last. `percent` is null when last month was zero. */
export function compareMonths(current: number, previous: number) {
  const differenceKrw = current - previous;
  return {
    differenceKrw,
    percent: previous === 0 ? null : Math.round((differenceKrw / previous) * 100),
  };
}
