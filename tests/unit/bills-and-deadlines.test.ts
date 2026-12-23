import { describe, expect, test } from "vitest";
import { billStatus, needsAttention } from "@/domain/bills";
import { isPast, registrationState, upcomingMilestones } from "@/domain/deadlines";
import { buildRoute } from "@/domain/route";

const today = "2026-12-24";

describe("overdue bills", () => {
  test.each([
    ["UPCOMING", "2026-12-23", "OVERDUE"],
    ["UPCOMING", "2026-12-24", "UPCOMING"],
    ["UPCOMING", "2026-12-25", "UPCOMING"],
    ["PAID", "2026-12-01", "PAID"],
  ] as const)("%s and due %s is %s", (status, dueDate, expected) =>
    expect(billStatus({ status, dueDate }, today)).toBe(expected),
  );

  test("the attention list holds overdue bills and the next 14 days", () => {
    expect(needsAttention({ status: "OVERDUE", dueDate: "2026-10-01" }, today)).toBe(true);
    expect(needsAttention({ status: "UPCOMING", dueDate: "2027-01-07" }, today)).toBe(true);
    expect(needsAttention({ status: "UPCOMING", dueDate: "2027-01-08" }, today)).toBe(false);
    expect(needsAttention({ status: "PAID", dueDate: "2026-12-24" }, today)).toBe(false);
  });
});

describe("registration windows", () => {
  const state = (registrationStart: string | null, registrationEnd: string | null) =>
    registrationState({ registrationStart, registrationEnd }, today);

  test("includes both the opening and closing day", () => {
    expect(state("2026-12-24", "2026-12-30")).toBe("open");
    expect(state("2026-12-10", "2026-12-24")).toBe("open");
  });
  test("before, after and unknown", () => {
    expect(state("2026-12-25", null)).toBe("not-open");
    expect(state(null, "2026-12-23")).toBe("closed");
    expect(state(null, null)).toBe("none");
  });
});

test("a deadline with no announced date is never past", () => {
  expect(isPast({ eventDate: null }, today)).toBe(false);
  expect(isPast({ eventDate: "2026-12-24" }, today)).toBe(false);
  expect(isPast({ eventDate: "2026-12-23" }, today)).toBe(true);
});

const deadline = {
  id: "d1",
  title: "TOPIK II",
  registrationStart: "2026-12-20",
  registrationEnd: "2026-12-28",
  eventDate: "2027-01-20",
};

test("milestones already gone by are dropped", () =>
  expect(upcomingMilestones(deadline, today).map((item) => item.type)).toEqual([
    "registration-closes",
    "event",
  ]));

describe("the route on the dashboard", () => {
  const bills = [
    { id: "b1", title: "Gas", dueDate: "2027-01-05", status: "UPCOMING" as const },
    { id: "b2", title: "Internet", dueDate: "2026-12-20", status: "OVERDUE" as const },
    { id: "b3", title: "Phone", dueDate: "2026-12-26", status: "PAID" as const },
    { id: "b4", title: "Far away", dueDate: "2027-06-01", status: "UPCOMING" as const },
  ];

  test("runs in date order, without paid or distant bills", () => {
    const { stops, hidden } = buildRoute(bills, [deadline], today);
    expect(stops.map((stop) => [stop.title, stop.date, stop.overdue])).toEqual([
      ["Internet", "2026-12-20", true],
      ["TOPIK II", "2026-12-28", false],
      ["Gas", "2027-01-05", false],
      ["TOPIK II", "2027-01-20", false],
    ]);
    expect(hidden).toBe(0);
  });

  test("says how many stops don't fit", () =>
    expect(buildRoute(bills, [deadline], today, { limit: 1 })).toMatchObject({ hidden: 3 }));
});
