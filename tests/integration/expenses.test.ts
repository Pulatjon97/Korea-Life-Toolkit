import { afterAll, beforeAll, describe, expect, test } from "vitest";
import * as collection from "@/app/api/expenses/route";
import * as item from "@/app/api/expenses/[id]/route";
import * as report from "@/app/api/reports/monthly/route";
import { db } from "@/server/db";
import { call, removeUsers, signUp, type TestUser } from "./helpers";

let ana: TestUser;
let ben: TestUser;

beforeAll(async () => {
  [ana, ben] = await Promise.all([signUp("ana"), signUp("ben")]);
});
afterAll(async () => {
  await removeUsers(ana, ben);
  await db.$disconnect();
});

const ride = { occurredOn: "2026-12-10", amountKrw: 1550, category: "SUBWAY" };
const add = (user: TestUser, body: object) =>
  call(collection.POST, { user, method: "POST", body: { ...ride, ...body } });

describe("creating and reading", () => {
  test("saves an expense for the signed-in user, whatever userId is sent", async () => {
    const { status, body } = await add(ana, { userId: ben.id, memo: "To work" });
    expect(status).toBe(201);
    expect(body.data).toMatchObject({ ...ride, memo: "To work" });
    const row = await db.expense.findUniqueOrThrow({ where: { id: body.data.id } });
    expect(row.userId).toBe(ana.id);
  });

  test("answers 400 and names the bad fields", async () => {
    const { status, body } = await add(ana, { amountKrw: -5, occurredOn: "2026-02-30" });
    expect(status).toBe(400);
    expect(body.error.code).toBe("INVALID_INPUT");
    expect(Object.keys(body.error.fields).sort()).toEqual(["amountKrw", "occurredOn"]);
  });

  test("answers 400 for broken JSON", async () => {
    const { status } = await call(collection.POST, { user: ana, method: "POST", body: "{oops" });
    expect(status).toBe(400);
  });

  test("the database itself refuses a zero amount", async () => {
    const data = { ...ride, amountKrw: 0, userId: ana.id } as const;
    await expect(
      db.expense.create({
        data: { ...data, occurredOn: new Date("2026-12-10"), category: "SUBWAY" },
      }),
    ).rejects.toThrow();
  });
});

describe("month boundaries, filters and totals", () => {
  test("counts the first and last day of the month and nothing outside it", async () => {
    await add(ben, { occurredOn: "2026-10-31", amountKrw: 9000, category: "TAXI" });
    await add(ben, { occurredOn: "2026-11-01", amountKrw: 1000 });
    await add(ben, { occurredOn: "2026-11-30", amountKrw: 2000, category: "BUS" });
    await add(ben, { occurredOn: "2026-12-01", amountKrw: 5000 });

    const path = "/api/expenses?month=2026-11";
    const { body } = await call(collection.GET, { user: ben, path });
    expect(body.meta).toMatchObject({ count: 2, totalKrw: 3000 });

    const summary = await call(report.GET, {
      user: ben,
      path: "/api/reports/monthly?month=2026-11",
    });
    expect(summary.body.data).toMatchObject({
      totalKrw: 3000,
      previous: { month: "2026-10", totalKrw: 9000 },
      categories: [
        { category: "BUS", totalKrw: 2000 },
        { category: "SUBWAY", totalKrw: 1000 },
      ],
    });
  });

  test("the total covers every page, not just the one returned", async () => {
    const path = "/api/expenses?month=2026-11&pageSize=1&page=2";
    const { body } = await call(collection.GET, { user: ben, path });
    expect(body.data).toHaveLength(1);
    expect(body.meta).toMatchObject({ page: 2, pageCount: 2, count: 2, totalKrw: 3000 });
  });

  test("filters by category", async () => {
    const path = "/api/expenses?month=2026-11&category=BUS";
    const { body } = await call(collection.GET, { user: ben, path });
    expect(body.meta).toMatchObject({ count: 1, totalKrw: 2000 });
  });

  test("answers 400 for a filter that makes no sense", async () => {
    const { status } = await call(collection.GET, {
      user: ben,
      path: "/api/expenses?month=2026-99",
    });
    expect(status).toBe(400);
  });
});

describe("changing and deleting", () => {
  test("PATCH changes only the fields sent", async () => {
    const { body } = await add(ana, { memo: "Keep me" });
    const params = { id: body.data.id };
    const changed = await call(item.PATCH, {
      user: ana,
      method: "PATCH",
      params,
      body: { amountKrw: 2000 },
    });
    expect(changed.body.data).toMatchObject({ amountKrw: 2000, memo: "Keep me" });
  });

  test("a deleted expense is gone", async () => {
    const { body } = await add(ana, {});
    const params = { id: body.data.id };
    expect((await call(item.DELETE, { user: ana, method: "DELETE", params })).status).toBe(200);
    expect((await call(item.GET, { user: ana, params })).status).toBe(404);
  });
});
