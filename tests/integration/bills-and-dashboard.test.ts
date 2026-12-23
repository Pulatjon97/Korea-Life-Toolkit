import { afterAll, afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import * as item from "@/app/api/bills/[id]/route";
import * as collection from "@/app/api/bills/route";
import * as dashboard from "@/app/api/dashboard/route";
import * as deadlines from "@/app/api/deadlines/route";
import * as settings from "@/app/api/settings/route";
import { addDays, todayIn } from "@/domain/dates";
import { db } from "@/server/db";
import { call, removeUsers, signUp, type TestUser } from "./helpers";

let user: TestUser;
const today = todayIn("Asia/Seoul");

beforeEach(async () => {
  user = await signUp("bill-payer");
});
afterEach(async () => {
  vi.useRealTimers();
  await removeUsers(user);
});
afterAll(() => db.$disconnect());

async function addBill(body: object) {
  const created = await call(collection.POST, {
    user,
    method: "POST",
    body: { title: "Gas", dueDate: addDays(today, 3), ...body },
  });
  expect(created.status).toBe(201);
  return created.body.data;
}
const patch = (id: string, body: object) =>
  call(item.PATCH, { user, method: "PATCH", params: { id }, body });

describe("payment status", () => {
  test("paying and reopening are both recorded", async () => {
    const { id } = await addBill({});
    const paid = await patch(id, { status: "PAID" });
    expect(paid.body.data.status).toBe("PAID");
    expect(paid.body.data.paidAt).not.toBeNull();

    const reopened = await patch(id, { status: "UPCOMING" });
    expect(reopened.body.data).toMatchObject({ status: "UPCOMING", paidAt: null });
    expect(reopened.body.data.history.map((change: { status: string }) => change.status)).toEqual([
      "UPCOMING",
      "PAID",
    ]);
  });

  test("sending the same status twice adds nothing to the history", async () => {
    const { id } = await addBill({});
    await patch(id, { status: "PAID" });
    const again = await patch(id, { status: "PAID" });
    expect(again.body.data.history).toHaveLength(1);
  });

  test("an edit can't slip in a status change", async () => {
    const { id } = await addBill({});
    expect((await patch(id, { title: "Gas bill", status: "PAID" })).status).toBe(400);
    const edited = await patch(id, { title: "Gas bill" });
    expect(edited.body.data).toMatchObject({ title: "Gas bill", status: "UPCOMING", history: [] });
  });

  test("OVERDUE can't be set by hand", async () => {
    const { id } = await addBill({});
    expect((await patch(id, { status: "OVERDUE" })).status).toBe(400);
  });
});

test("a bill becomes overdue at midnight in the user's own timezone", async () => {
  const { id } = await addBill({ dueDate: "2026-12-24" });
  const statusAt = async (moment: string) => {
    vi.useFakeTimers({ now: new Date(moment), toFake: ["Date"] });
    return (await call(item.GET, { user, params: { id } })).body.data.status;
  };
  expect(await statusAt("2026-12-24T14:59:00Z")).toBe("UPCOMING"); // 23:59 in Seoul
  expect(await statusAt("2026-12-24T15:01:00Z")).toBe("OVERDUE"); // 00:01 in Seoul

  await call(settings.PATCH, { user, method: "PATCH", body: { timezone: "America/New_York" } });
  expect(await statusAt("2026-12-24T15:01:00Z")).toBe("UPCOMING"); // 10:01 in New York
});

describe("dashboard", () => {
  test("starts empty", async () => {
    const { body } = await call(dashboard.GET, { user });
    expect(body.data).toMatchObject({ isEmpty: true, reminders: [], billsDueSoon: [] });
  });

  test("shows a reminder from its day, without changing the bill", async () => {
    const active = await addBill({ title: "Phone", remindOn: today });
    await addBill({ title: "Later", remindOn: addDays(today, 1) });
    const { body } = await call(dashboard.GET, { user });
    expect(body.data.reminders.map((reminder: { title: string }) => reminder.title)).toEqual([
      "Phone",
    ]);
    const row = await db.bill.findUniqueOrThrow({ where: { id: active.id } });
    expect(row.status).toBe("UPCOMING");
  });

  test("hides reminders when the user turns them off", async () => {
    await addBill({ remindOn: today });
    await call(settings.PATCH, { user, method: "PATCH", body: { showReminders: false } });
    const { body } = await call(dashboard.GET, { user });
    expect(body.data.reminders).toEqual([]);
  });

  test("puts bills and deadlines on one route, in date order", async () => {
    await addBill({ title: "Gas", dueDate: addDays(today, 5) });
    await call(deadlines.POST, {
      user,
      method: "POST",
      body: { title: "KIIP", kind: "KIIP", eventDate: addDays(today, 2) },
    });
    const { body } = await call(dashboard.GET, { user });
    expect(body.data.route.stops.map((stop: { title: string }) => stop.title)).toEqual([
      "KIIP",
      "Gas",
    ]);
  });
});

test("settings refuse a timezone that doesn't exist", async () => {
  const { status } = await call(settings.PATCH, {
    user,
    method: "PATCH",
    body: { timezone: "Korea/Seoul" },
  });
  expect(status).toBe(400);
});
