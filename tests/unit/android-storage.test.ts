import { beforeEach, describe, expect, test, vi } from "vitest";
import { addDays, todayIn } from "@/domain/dates";
import { billSchema, deadlineSchema, expenseSchema } from "@/domain/schemas";

let file: string | null = null;
let isFull = false;

/**
 * Opens the app from nothing but the saved file. The website's own services run on the Android app's
 * storage instead of PostgreSQL.
 */
async function open() {
  vi.resetModules();
  vi.doMock("@/server/db", () => import("../../android/app/on-device/db"));
  return {
    bills: await import("@/server/services/bills"),
    deadlines: await import("@/server/services/deadlines"),
    expenses: await import("@/server/services/expenses"),
    device: await import("../../android/app/on-device/db"),
  };
}

const ME = "me";
const today = todayIn("Asia/Seoul");
const bill = (title: string, days: number) =>
  billSchema.parse({ title, amountKrw: 30_000, dueDate: addDays(today, days), remindOn: null });
const ride = (occurredOn: string, amountKrw: number) =>
  expenseSchema.parse({ occurredOn, amountKrw, category: "BUS", memo: "" });

beforeEach(() => {
  file = null;
  isFull = false;
  vi.stubGlobal("window", {
    KoreaLife: {
      load: () => file,
      save: (text: string) => {
        if (isFull) return false;
        file = text;
        return true;
      },
    },
  });
});

describe("Android app storage", () => {
  test("records are still there after the app is closed", async () => {
    const before = await open();
    const { id } = await before.bills.createBill(ME, bill("Internet", -2), today);
    await before.bills.setBillStatus(ME, id, "PAID", today);
    await before.expenses.createExpense(ME, ride("2026-12-01", 1_550));

    const after = await open();
    const [saved] = await after.bills.listBills(ME, today);
    expect(saved).toMatchObject({ title: "Internet", status: "PAID", dueDate: addDays(today, -2) });
    expect(saved.history).toHaveLength(1);
    const { meta } = await after.expenses.listExpenses(ME, { page: 1, pageSize: 25 });
    expect(meta).toMatchObject({ count: 1, totalKrw: 1_550 });
  });

  test("lists come in the same order and with the same filters as the website", async () => {
    const { bills, deadlines, expenses } = await open();
    for (const [title, days] of [
      ["Later", 9],
      ["Late", -1],
      ["Soon", 2],
    ] as const) {
      await bills.createBill(ME, bill(title, days), today);
    }
    const titles = async (status?: "UPCOMING" | "OVERDUE") =>
      (await bills.listBills(ME, today, status)).map(({ title }) => title);
    expect(await titles()).toEqual(["Late", "Soon", "Later"]);
    expect(await titles("OVERDUE")).toEqual(["Late"]);

    for (const [title, eventDate] of [
      ["No date", null],
      ["Exam", addDays(today, 5)],
    ] as const) {
      await deadlines.createDeadline(
        ME,
        deadlineSchema.parse({
          title,
          kind: "OTHER",
          eventDate,
          registrationEnd: addDays(today, 3),
        }),
      );
    }
    const upcoming = await deadlines.listDeadlines(ME, today, { when: "upcoming" });
    expect(upcoming.map(({ title }) => title)).toEqual(["Exam", "No date"]);

    for (const day of ["2026-10-31", "2026-11-01", "2026-11-30"]) {
      await expenses.createExpense(ME, ride(day, 1_000));
    }
    const { items, meta } = await expenses.listExpenses(ME, {
      month: "2026-11",
      page: 1,
      pageSize: 1,
    });
    expect(items[0].occurredOn).toBe("2026-11-30");
    expect(meta).toMatchObject({ count: 2, pageCount: 2, totalKrw: 2_000 });
  });

  test("when the device can't save, nothing changes and the app says so", async () => {
    const { bills } = await open();
    const { id } = await bills.createBill(ME, bill("Gas", 3), today);
    isFull = true;
    await expect(bills.deleteBill(ME, id)).rejects.toThrow();
    await expect(bills.createBill(ME, bill("Water", 3), today)).rejects.toThrow();
    expect(await bills.listBills(ME, today)).toHaveLength(1);
  });

  test("erasing removes the records and keeps the settings", async () => {
    const { bills, device } = await open();
    device.saveUser({ name: "Pulatjon", timezone: "Asia/Tashkent", showReminders: false });
    await bills.createBill(ME, bill("Gas", 3), today);
    device.eraseEverything();
    const after = await open();
    expect(await after.bills.listBills(ME, today)).toEqual([]);
    expect(after.device.readUser()).toMatchObject({ name: "Pulatjon", timezone: "Asia/Tashkent" });
  });
});
