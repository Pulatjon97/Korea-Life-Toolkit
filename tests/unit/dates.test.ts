import { describe, expect, test } from "vitest";
import {
  addDays,
  addMonths,
  dDay,
  fromDbDate,
  isIsoDate,
  isIsoMonth,
  isTimezone,
  monthRange,
  toDbDate,
  todayIn,
  trailingMonths,
} from "@/domain/dates";
import { formatters } from "@/i18n/format";

describe("today depends on the timezone", () => {
  // 15:30 UTC on the 24th is already 00:30 on the 25th in Seoul.
  const now = new Date("2026-12-24T15:30:00Z");

  test("just after midnight in Seoul", () => expect(todayIn("Asia/Seoul", now)).toBe("2026-12-25"));
  test("still the day before in New York", () =>
    expect(todayIn("America/New_York", now)).toBe("2026-12-24"));
  test("one minute before midnight in Seoul", () =>
    expect(todayIn("Asia/Seoul", new Date("2026-12-24T14:59:00Z"))).toBe("2026-12-24"));
});

test("a date survives the trip through the database type", () => {
  expect(fromDbDate(toDbDate("2027-04-11"))).toBe("2027-04-11");
  expect(toDbDate("2027-04-11").toISOString()).toBe("2027-04-11T00:00:00.000Z");
});

test("rejects dates that don't exist", () => {
  expect(isIsoDate("2028-02-29")).toBe(true);
  expect(isIsoDate("2027-02-29")).toBe(false);
  expect(isIsoDate("2027-13-01")).toBe(false);
  expect(isIsoDate("2027-4-1")).toBe(false);
  expect(isIsoMonth("2027-00")).toBe(false);
  expect(isTimezone("Asia/Seoul")).toBe(true);
  expect(isTimezone("Mars/Base")).toBe(false);
});

test("arithmetic crosses months and years", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(addMonths("2027-01", -1)).toBe("2026-12");
  expect(monthRange("2026-12")).toEqual({ start: "2026-12-01", end: "2027-01-01" });
  expect(trailingMonths("2027-02", 4)).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
});

test.each([
  ["2026-12-27", "D-3", "in 3 days"],
  ["2026-12-25", "D-1", "tomorrow"],
  ["2026-12-24", "D-Day", "today"],
  ["2026-12-22", "D+2", "2 days ago"],
])("counts down to %s as %s", (target, notation, words) => {
  expect(dDay("2026-12-24", target)).toBe(notation);
  expect(formatters("en").countdown("2026-12-24", target)).toBe(words);
});
