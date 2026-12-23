/**
 * Calendar dates.
 *
 * A deadline on 11 April is on 11 April wherever the reader is, so date-only values travel through
 * the app as "YYYY-MM-DD" strings. They become Date objects only at the database boundary (UTC
 * midnight, matching a Postgres `date`) and are always formatted in UTC. That avoids the usual
 * off-by-one-day bug.
 */
export type IsoDate = string; // "2026-12-24"
export type IsoMonth = string; // "2026-12"

export const DEFAULT_TIMEZONE = "Asia/Seoul";
const DAY_MS = 86_400_000;

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // new Date() rolls "02-31" over to March, so check that it round-trips.
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isIsoMonth(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && Number(value.slice(0, 4)) >= 1;
}

export function isTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function toDbDate(date: IsoDate): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function fromDbDate(date: Date): IsoDate {
  return date.toISOString().slice(0, 10);
}

/** The calendar date it is right now in the given timezone. */
export function todayIn(timezone: string, now: Date = new Date()): IsoDate {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function hourIn(timezone: string, now: Date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "numeric",
      hourCycle: "h23",
    }).format(now),
  );
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromDbDate(new Date(toDbDate(date).getTime() + days * DAY_MS));
}

export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toDbDate(to).getTime() - toDbDate(from).getTime()) / DAY_MS);
}

export function monthOf(date: IsoDate): IsoMonth {
  return date.slice(0, 7);
}

export function addMonths(month: IsoMonth, count: number): IsoMonth {
  const [year, index] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, index - 1 + count, 1));
  return date.toISOString().slice(0, 7);
}

/** First day of the month, and first day of the next one. Use as `>= start && < end`. */
export function monthRange(month: IsoMonth): { start: IsoDate; end: IsoDate } {
  return { start: `${month}-01`, end: `${addMonths(month, 1)}-01` };
}

/** The last `count` months, oldest first, ending with `month`. */
export function trailingMonths(month: IsoMonth, count: number): IsoMonth[] {
  return Array.from({ length: count }, (_, i) => addMonths(month, i - count + 1));
}

/**
 * Korean countdown notation: "D-3" is three days to go, "D-Day" is today, "D+2" is two days past.
 */
export function dDay(today: IsoDate, target: IsoDate): string {
  const days = daysBetween(today, target);
  if (days === 0) return "D-Day";
  return days > 0 ? `D-${days}` : `D+${-days}`;
}
