import { describe, expect, test } from "vitest";
import { buildScale } from "@/components/timeline/scale";

const today = "2026-12-24";
const stop = (date: string, overdue = false) => ({
  key: date,
  date,
  type: "bill" as const,
  title: date,
  overdue,
});

describe("the timeline's scale", () => {
  test("starts a little before today and ends 60 days on", () => {
    const { days, percent } = buildScale([], today);
    expect(days[0].day).toBe(-3);
    expect(days.at(-1)).toMatchObject({ day: 60, date: "2027-02-22" });
    expect([percent(-3), percent(60)]).toEqual([0, 100]);
  });

  test("reaches back for an overdue bill, but not forever", () => {
    expect(buildScale([stop("2026-12-14", true)], today).start).toBe(-10);
    const old = buildScale([stop("2026-06-01", true)], today);
    expect(old.start).toBe(-14);
    expect(old.percent(old.marks[0].day)).toBe(0);
    expect(old.dayAt(0)).toBe(old.marks[0].day);
  });

  test("settles on a stop nearby, and otherwise on the plain day", () => {
    const { dayAt } = buildScale([stop("2027-01-03")], today); // Day 10.
    expect(dayAt((11 + 3) / 63)).toBe(10);
    expect(dayAt((30 + 3) / 63)).toBe(30);
    expect(dayAt(-1)).toBe(-3);
    expect(dayAt(2)).toBe(60);
  });

  test("the line is highest where most is due, and flat with nothing", () => {
    const busy = buildScale(
      [stop("2026-12-29"), stop("2026-12-30"), stop("2026-12-31"), stop("2027-02-02")],
      today,
    );
    expect(busy.height(6)).toBeCloseTo(1);
    expect(busy.height(40)).toBeLessThan(busy.height(6));
    expect(busy.height(40)).toBeGreaterThan(busy.height(25));
    expect(buildScale([], today).height(10)).toBe(0);
  });
});
