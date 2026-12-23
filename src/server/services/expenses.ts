import type { Expense } from "@/generated/prisma/client";
import { fromDbDate, type IsoMonth, monthRange, toDbDate } from "@/domain/dates";
import type { ExpenseCategory } from "@/domain/expenses";
import { type ExpenseInput, type ExpenseQuery, expenseSchema } from "@/domain/schemas";
import { db } from "@/server/db";
import { notFound } from "@/server/http/errors";
import { parse } from "@/server/http/parse";

/**
 * Every function takes the signed-in user's id first and puts it in the WHERE clause, so a record
 * id alone is never enough to reach a record.
 */

export type ExpenseDto = ReturnType<typeof toDto>;

function toDto(row: Expense) {
  return {
    id: row.id,
    occurredOn: fromDbDate(row.occurredOn),
    amountKrw: row.amountKrw,
    category: row.category,
    memo: row.memo,
  };
}

const toRow = (input: ExpenseInput) => ({ ...input, occurredOn: toDbDate(input.occurredOn) });

function where(userId: string, filter: { month?: IsoMonth; category?: ExpenseCategory }) {
  const range = filter.month ? monthRange(filter.month) : null;
  return {
    userId,
    category: filter.category,
    occurredOn: range ? { gte: toDbDate(range.start), lt: toDbDate(range.end) } : undefined,
  };
}

export async function listExpenses(userId: string, query: ExpenseQuery) {
  const { page, pageSize } = query;
  const filter = where(userId, query);
  const [rows, summary] = await Promise.all([
    db.expense.findMany({
      where: filter,
      orderBy: [{ occurredOn: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    // The total covers the whole filtered set, not just this page.
    db.expense.aggregate({ where: filter, _sum: { amountKrw: true }, _count: true }),
  ]);
  return {
    items: rows.map(toDto),
    meta: {
      page,
      pageSize,
      count: summary._count,
      pageCount: Math.max(1, Math.ceil(summary._count / pageSize)),
      totalKrw: summary._sum.amountKrw ?? 0,
    },
  };
}

/** Everything from the first day of `from` to the last day of `to`. Feeds the calculations. */
export async function expensesBetween(
  userId: string,
  from: IsoMonth,
  to: IsoMonth,
  category?: ExpenseCategory,
) {
  const rows = await db.expense.findMany({
    where: {
      userId,
      category,
      occurredOn: { gte: toDbDate(monthRange(from).start), lt: toDbDate(monthRange(to).end) },
    },
    select: { occurredOn: true, amountKrw: true, category: true },
  });
  return rows.map((row) => ({ ...row, occurredOn: fromDbDate(row.occurredOn) }));
}

export async function getExpense(userId: string, id: string): Promise<ExpenseDto> {
  const row = await db.expense.findFirst({ where: { id, userId } });
  if (!row) throw notFound("expense");
  return toDto(row);
}

export async function createExpense(userId: string, input: ExpenseInput): Promise<ExpenseDto> {
  return toDto(await db.expense.create({ data: { ...toRow(input), userId } }));
}

/** Applies the changed fields to the saved record, then validates the result as a whole. */
export async function updateExpense(userId: string, id: string, changes: Record<string, unknown>) {
  const input = parse(expenseSchema, { ...(await getExpense(userId, id)), ...changes });
  const { count } = await db.expense.updateMany({ where: { id, userId }, data: toRow(input) });
  if (count === 0) throw notFound("expense");
  return getExpense(userId, id);
}

export async function deleteExpense(userId: string, id: string): Promise<void> {
  const { count } = await db.expense.deleteMany({ where: { id, userId } });
  if (count === 0) throw notFound("expense");
}
