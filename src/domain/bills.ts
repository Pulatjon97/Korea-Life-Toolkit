import { addDays, type IsoDate } from "./dates";

export type StoredBillStatus = "UPCOMING" | "PAID";
export const BILL_STATUSES = ["UPCOMING", "OVERDUE", "PAID"] as const;
export type BillStatus = (typeof BILL_STATUSES)[number];

/** A bill counts as "due soon" from this many days before its due date. */
export const DUE_SOON_DAYS = 14;

/**
 * A bill is overdue when it is unpaid and its due date is before today in the user's timezone.
 * A bill due today is not overdue yet.
 */
export function billStatus(
  bill: { status: StoredBillStatus; dueDate: IsoDate },
  today: IsoDate,
): BillStatus {
  if (bill.status === "PAID") return "PAID";
  return bill.dueDate < today ? "OVERDUE" : "UPCOMING";
}

export function needsAttention(bill: { status: BillStatus; dueDate: IsoDate }, today: IsoDate) {
  if (bill.status === "OVERDUE") return true;
  return bill.status === "UPCOMING" && bill.dueDate <= addDays(today, DUE_SOON_DAYS);
}
