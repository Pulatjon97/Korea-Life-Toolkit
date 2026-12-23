import { addDays, type IsoDate } from "./dates";
import type { BillStatus } from "./bills";
import { type Milestone, upcomingMilestones } from "./deadlines";

/** One stop on the dashboard timeline: a bill, or a date belonging to a deadline. */
export type Stop = {
  key: string;
  date: IsoDate;
  type: "bill" | Milestone["type"];
  title: string;
  overdue: boolean;
};

type RouteBill = { id: string; title: string; dueDate: IsoDate; status: BillStatus };
type RouteDeadline = {
  id: string;
  title: string;
  eventDate: IsoDate | null;
  registrationStart: IsoDate | null;
  registrationEnd: IsoDate | null;
};

/**
 * Everything ahead in date order: overdue bills first, then each bill and deadline date within
 * `days` of today. `hidden` is how many more there are beyond `limit`.
 */
export function buildRoute(
  bills: RouteBill[],
  deadlines: RouteDeadline[],
  today: IsoDate,
  { days = 60, limit = 6 }: { days?: number; limit?: number } = {},
): { stops: Stop[]; hidden: number } {
  const last = addDays(today, days);
  const stops: Stop[] = [];

  for (const bill of bills) {
    if (bill.status === "PAID" || bill.dueDate > last) continue;
    stops.push({
      key: `bill-${bill.id}`,
      date: bill.dueDate,
      type: "bill",
      title: bill.title,
      overdue: bill.status === "OVERDUE",
    });
  }

  for (const deadline of deadlines) {
    for (const { date, type } of upcomingMilestones(deadline, today)) {
      if (date > last) continue;
      stops.push({
        key: `${type}-${deadline.id}`,
        date,
        type,
        title: deadline.title,
        overdue: false,
      });
    }
  }

  stops.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
  return { stops: stops.slice(0, limit), hidden: Math.max(0, stops.length - limit) };
}
