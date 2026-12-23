import type { Bill, BillChange } from "@/generated/prisma/client";
import { billStatus, type BillStatus, type StoredBillStatus } from "@/domain/bills";
import { fromDbDate, type IsoDate, toDbDate } from "@/domain/dates";
import { type BillInput, billSchema } from "@/domain/schemas";
import { db } from "@/server/db";
import { notFound } from "@/server/http/errors";
import { parse } from "@/server/http/parse";

export type BillDto = ReturnType<typeof toDto>;

const include = { history: { orderBy: { changedAt: "desc" } } } as const;

function toDto(row: Bill & { history: BillChange[] }, today: IsoDate) {
  const dueDate = fromDbDate(row.dueDate);
  return {
    id: row.id,
    title: row.title,
    amountKrw: row.amountKrw,
    dueDate,
    // Worked out on every read, so it can't go stale overnight.
    status: billStatus({ status: row.status, dueDate }, today),
    remindOn: row.remindOn ? fromDbDate(row.remindOn) : null,
    paidAt: row.paidAt?.toISOString() ?? null,
    history: row.history.map(({ status, changedAt }) => ({
      status,
      changedAt: changedAt.toISOString(),
    })),
  };
}

const toRow = (input: BillInput) => ({
  title: input.title,
  amountKrw: input.amountKrw,
  dueDate: toDbDate(input.dueDate),
  remindOn: input.remindOn ? toDbDate(input.remindOn) : null,
});

export async function listBills(userId: string, today: IsoDate, status?: BillStatus) {
  const rows = await db.bill.findMany({
    where: {
      userId,
      status: status && (status === "PAID" ? "PAID" : "UPCOMING"),
      dueDate:
        status === "OVERDUE"
          ? { lt: toDbDate(today) }
          : status === "UPCOMING"
            ? { gte: toDbDate(today) }
            : undefined,
    },
    include,
    orderBy: [{ dueDate: status === "PAID" ? "desc" : "asc" }, { createdAt: "asc" }],
  });
  return rows.map((row) => toDto(row, today));
}

export async function getBill(userId: string, id: string, today: IsoDate): Promise<BillDto> {
  const row = await db.bill.findFirst({ where: { id, userId }, include });
  if (!row) throw notFound("bill");
  return toDto(row, today);
}

export async function createBill(userId: string, input: BillInput, today: IsoDate) {
  const row = await db.bill.create({ data: { ...toRow(input), userId }, include });
  return toDto(row, today);
}

/** Edits the details. Never touches the payment status. */
export async function updateBill(
  userId: string,
  id: string,
  changes: Record<string, unknown>,
  today: IsoDate,
) {
  const input = parse(billSchema, { ...(await getBill(userId, id, today)), ...changes });
  const { count } = await db.bill.updateMany({ where: { id, userId }, data: toRow(input) });
  if (count === 0) throw notFound("bill");
  return getBill(userId, id, today);
}

/** The only way a payment status changes. The change and its history row are saved together. */
export async function setBillStatus(
  userId: string,
  id: string,
  status: StoredBillStatus,
  today: IsoDate,
) {
  await db.$transaction(async (tx) => {
    // `not: status` makes repeating the request harmless: a second "paid" changes nothing.
    const { count } = await tx.bill.updateMany({
      where: { id, userId, status: { not: status } },
      data: { status, paidAt: status === "PAID" ? new Date() : null },
    });
    if (count > 0) await tx.billChange.create({ data: { billId: id, status } });
  });
  return getBill(userId, id, today);
}

export async function deleteBill(userId: string, id: string): Promise<void> {
  const { count } = await db.bill.deleteMany({ where: { id, userId } });
  if (count === 0) throw notFound("bill");
}
