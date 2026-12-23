import { describe, expect, test } from "vitest";
import { billSchema, deadlineSchema, expenseSchema, fieldErrors } from "@/domain/schemas";

const errorsOf = (result: { success: boolean; error?: Parameters<typeof fieldErrors>[0] }) =>
  result.error ? Object.keys(fieldErrors(result.error)) : [];

describe("expense input", () => {
  const valid = { occurredOn: "2026-12-24", amountKrw: 1550, category: "SUBWAY", memo: "" };

  test("accepts a normal expense and turns an empty memo into null", () =>
    expect(expenseSchema.parse(valid)).toEqual({ ...valid, memo: null }));

  test.each([0, -100, 12.5, Number.NaN, 100_000_001, "1550"])(
    "rejects the amount %s",
    (amountKrw) =>
      expect(errorsOf(expenseSchema.safeParse({ ...valid, amountKrw }))).toEqual(["amountKrw"]),
  );

  test("drops a userId sent by the browser", () =>
    expect(expenseSchema.parse({ ...valid, userId: "someone-else" })).not.toHaveProperty("userId"));
});

describe("deadline input", () => {
  const valid = { title: "TOPIK II", kind: "TOPIK", eventDate: "2027-04-11" };

  test("allows a missing event date when there's a registration date", () => {
    const input = { ...valid, eventDate: null, registrationEnd: "2027-03-01" };
    expect(deadlineSchema.safeParse(input).success).toBe(true);
    expect(errorsOf(deadlineSchema.safeParse({ ...valid, eventDate: null }))).toEqual([
      "eventDate",
    ]);
  });

  test("registration can't close before it opens", () => {
    const input = { ...valid, registrationStart: "2027-03-02", registrationEnd: "2027-03-01" };
    expect(errorsOf(deadlineSchema.safeParse(input))).toEqual(["registrationEnd"]);
  });

  test.each(["javascript:alert(1)", "data:text/html,x", "topik.go.kr", "https://", "ftp://a.kr"])(
    "refuses %s as a link",
    (officialUrl) =>
      expect(errorsOf(deadlineSchema.safeParse({ ...valid, officialUrl }))).toEqual([
        "officialUrl",
      ]),
  );

  test("accepts an https link", () =>
    expect(
      deadlineSchema.parse({ ...valid, officialUrl: "https://www.topik.go.kr" }).officialUrl,
    ).toBe("https://www.topik.go.kr"));
});

describe("bill input", () => {
  test("the amount is optional, but not zero", () => {
    const bill = { title: "Gas", dueDate: "2027-01-05" };
    expect(billSchema.parse(bill).amountKrw).toBeNull();
    expect(errorsOf(billSchema.safeParse({ ...bill, amountKrw: 0 }))).toEqual(["amountKrw"]);
  });

  test("a reminder can't come after the due date", () =>
    expect(
      errorsOf(
        billSchema.safeParse({ title: "Gas", dueDate: "2027-01-05", remindOn: "2027-01-06" }),
      ),
    ).toEqual(["remindOn"]));
});
