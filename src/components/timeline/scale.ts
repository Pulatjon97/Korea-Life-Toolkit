import { addDays, daysBetween, type IsoDate, monthOf } from "@/domain/dates";
import type { Stop } from "@/domain/route";

export const DAYS_AHEAD = 60;
const MIN_BEHIND = 3;
const MAX_BEHIND = 14;
/** How close, in days, the pointer has to be for the line to settle on a stop. */
const SNAP = 1.5;
/** How far, in days, one stop lifts the line around it. */
const SPREAD = 4;

export type Mark = Stop & { day: number };

/** Places every stop on a line of days, where 0 is today. */
export function buildScale(stops: Stop[], today: IsoDate) {
  const marks: Mark[] = stops
    .map((stop) => ({ ...stop, day: daysBetween(today, stop.date) }))
    .sort((a, b) => a.day - b.day);
  const oldest = Math.max(0, -(marks[0]?.day ?? 0));
  // Bills overdue for longer than the line reaches back wait at its left end.
  const start = -Math.min(MAX_BEHIND, Math.max(MIN_BEHIND, oldest));
  const days = Array.from({ length: DAYS_AHEAD - start + 1 }, (_, index) => {
    const day = start + index;
    const date = addDays(today, day);
    return { day, date, isMonthStart: date.endsWith("-01"), month: monthOf(date) };
  });
  const place = (day: number) => Math.max(start, Math.min(DAYS_AHEAD, day));
  const percent = (day: number) => ((place(day) - start) / (DAYS_AHEAD - start)) * 100;

  /** The day at a point along the line, from 0 to 1. Settles on a stop when one is near. */
  function dayAt(ratio: number): number {
    const exact = start + Math.max(0, Math.min(1, ratio)) * (DAYS_AHEAD - start);
    let nearest: Mark | undefined;
    for (const mark of marks) {
      const distance = Math.abs(place(mark.day) - exact);
      if (distance <= SNAP && (!nearest || distance < Math.abs(place(nearest.day) - exact))) {
        nearest = mark;
      }
    }
    return nearest ? nearest.day : Math.round(exact);
  }

  const raw = (day: number) =>
    marks.reduce((sum, mark) => sum + Math.exp(-(((day - place(mark.day)) / SPREAD) ** 2)), 0);
  const peak = Math.max(1, ...days.map(({ day }) => raw(day)));
  /** How busy a day and the ones around it are, from 0 to 1. This is the height of the line. */
  const height = (day: number) => raw(place(day)) / peak;

  /** The line itself, in a box 1000 wide and 100 high with 0 at the top. */
  function path(): string {
    const points = [];
    for (let day = start; day <= DAYS_AHEAD; day += 0.5) {
      points.push(`${(percent(day) * 10).toFixed(1)} ${(100 - height(day) * 100).toFixed(1)}`);
    }
    return `M${points.join("L")}`;
  }

  return { marks, days, start, place, percent, dayAt, height, path };
}
