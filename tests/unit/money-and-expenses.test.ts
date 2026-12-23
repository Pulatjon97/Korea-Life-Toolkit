import { describe, expect, test } from "vitest";
import { compareMonths, sumKrw, totalsByCategory, totalsByMonth } from "@/domain/expenses";
import { formatKrw, formatKrwCompact, parseKrw } from "@/domain/money";

test.each([
  ["12500", 12500],
  ["12,500", 12500],
  ["₩12,500", 12500],
  ["12500원", 12500],
  [" 1 550 ", 1550],
  ["12.5", null],
  ["-500", null],
  ["1e5", null],
  ["", null],
  ["abc", null],
])("reads %j as %s", (input, expected) => expect(parseKrw(input)).toBe(expected));

test("formats won only for display", () => {
  expect(formatKrw(12500)).toBe("₩12,500");
  expect(formatKrwCompact(9500)).toBe("₩9,500");
  expect(formatKrwCompact(12500)).toBe("₩12.5K");
});

const expenses = [
  { occurredOn: "2026-12-01", amountKrw: 1550, category: "SUBWAY" as const },
  { occurredOn: "2026-12-31", amountKrw: 14300, category: "TAXI" as const },
  { occurredOn: "2026-12-10", amountKrw: 1500, category: "SUBWAY" as const },
  { occurredOn: "2026-10-05", amountKrw: 3000, category: "BUS" as const },
];

describe("totals", () => {
  test("category totals add up to the overall total", () => {
    const categories = totalsByCategory(expenses);
    expect(categories.map((item) => [item.category, item.totalKrw, item.count])).toEqual([
      ["TAXI", 14300, 1],
      ["SUBWAY", 3050, 2],
      ["BUS", 3000, 1],
    ]);
    expect(sumKrw(categories.map((item) => ({ amountKrw: item.totalKrw })))).toBe(sumKrw(expenses));
    expect(categories.reduce((sum, item) => sum + item.share, 0)).toBeCloseTo(1);
  });

  test("months with no spending still appear", () =>
    expect(totalsByMonth(expenses, ["2026-10", "2026-11", "2026-12"])).toEqual([
      { month: "2026-10", totalKrw: 3000 },
      { month: "2026-11", totalKrw: 0 },
      { month: "2026-12", totalKrw: 17350 },
    ]));

  test("nothing recorded gives zero, not NaN", () => {
    expect(sumKrw([])).toBe(0);
    expect(totalsByCategory([])).toEqual([]);
  });

  test("compares with last month, and never divides by zero", () => {
    expect(compareMonths(12000, 10000)).toEqual({ differenceKrw: 2000, percent: 20 });
    expect(compareMonths(5000, 10000)).toEqual({ differenceKrw: -5000, percent: -50 });
    expect(compareMonths(5000, 0)).toEqual({ differenceKrw: 5000, percent: null });
  });
});
