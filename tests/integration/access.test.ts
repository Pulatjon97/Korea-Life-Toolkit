import { afterAll, beforeAll, describe, expect, test } from "vitest";
import * as bill from "@/app/api/bills/[id]/route";
import * as bills from "@/app/api/bills/route";
import * as dashboard from "@/app/api/dashboard/route";
import * as deadline from "@/app/api/deadlines/[id]/route";
import * as deadlines from "@/app/api/deadlines/route";
import * as expense from "@/app/api/expenses/[id]/route";
import * as expenses from "@/app/api/expenses/route";
import * as report from "@/app/api/reports/monthly/route";
import * as settings from "@/app/api/settings/route";
import { auth } from "@/server/auth";
import { db } from "@/server/db";
import { call, removeUsers, signUp, type TestUser } from "./helpers";

let owner: TestUser;
let stranger: TestUser;

beforeAll(async () => {
  [owner, stranger] = await Promise.all([signUp("owner"), signUp("stranger")]);
});
afterAll(async () => {
  await removeUsers(owner, stranger);
  await db.$disconnect();
});

const resources = [
  {
    name: "expense",
    collection: expenses,
    item: expense,
    input: { occurredOn: "2026-12-10", amountKrw: 1550, category: "SUBWAY" },
    change: { amountKrw: 1 },
  },
  {
    name: "deadline",
    collection: deadlines,
    item: deadline,
    input: { title: "TOPIK II", kind: "TOPIK", eventDate: "2027-04-11" },
    change: { title: "Hijacked" },
  },
  {
    name: "bill",
    collection: bills,
    item: bill,
    input: { title: "Gas", dueDate: "2027-01-05", amountKrw: 20000 },
    change: { status: "PAID" },
  },
];

describe.each(resources)("another user's $name", ({ collection, item, input, change }) => {
  test("can't be listed, read, changed or deleted, even with its id", async () => {
    const created = await call(collection.POST, { user: owner, method: "POST", body: input });
    expect(created.status).toBe(201);
    const params = { id: created.body.data.id as string };

    const list = await call(collection.GET, { user: stranger });
    expect(list.body.data).toEqual([]);

    const attempts = await Promise.all([
      call(item.GET, { user: stranger, params }),
      call(item.PATCH, { user: stranger, method: "PATCH", params, body: change }),
      call(item.DELETE, { user: stranger, method: "DELETE", params }),
    ]);
    expect(attempts.map((attempt) => attempt.status)).toEqual([404, 404, 404]);

    const after = await call(item.GET, { user: owner, params });
    expect(after.body.data).toEqual(created.body.data);
  });
});

test("every endpoint answers 401 without a session", async () => {
  const params = { id: "anything" };
  const responses = await Promise.all([
    call(dashboard.GET),
    call(report.GET),
    call(settings.GET),
    call(settings.PATCH, { method: "PATCH", body: {} }),
    ...resources.flatMap(({ collection, item }) => [
      call(collection.GET),
      call(collection.POST, { method: "POST", body: {} }),
      call(item.GET, { params }),
      call(item.PATCH, { method: "PATCH", params, body: {} }),
      call(item.DELETE, { method: "DELETE", params }),
    ]),
  ]);
  expect(new Set(responses.map((response) => response.status))).toEqual(new Set([401]));
});

test("refuses a write that comes from another site", async () => {
  const { status, body } = await call(expenses.POST, {
    user: owner,
    method: "POST",
    body: resources[0].input,
    origin: "https://evil.example",
  });
  expect(status).toBe(403);
  expect(body.error.code).toBe("BAD_ORIGIN");
});

test("sign-up can't set protected fields", async () => {
  const email = `sneaky-${crypto.randomUUID()}@test.example`;
  const attempt = auth.api.signUpEmail({
    body: { name: "Sneaky", email, password: "a-long-test-password", currency: "USD" } as never,
  });
  await attempt.catch(() => {});
  const user = await db.user.findUnique({ where: { email } });
  expect(user?.currency ?? "KRW").toBe("KRW");
  await db.user.deleteMany({ where: { email } });
});

test("deleting an account needs the password and erases every record", async () => {
  const leaver = await signUp("leaver");
  for (const { collection, input } of resources) {
    await call(collection.POST, { user: leaver, method: "POST", body: input });
  }
  const headers = new Headers({ cookie: leaver.cookie });
  await expect(
    auth.api.deleteUser({ headers, body: { password: "not-the-password" } }),
  ).rejects.toThrow();
  expect(await db.user.count({ where: { id: leaver.id } })).toBe(1);

  await auth.api.deleteUser({ headers, body: { password: "a-long-test-password" } });
  const where = { userId: leaver.id };
  const left = await Promise.all([
    db.user.count({ where: { id: leaver.id } }),
    db.session.count({ where }),
    db.expense.count({ where }),
    db.deadline.count({ where }),
    db.bill.count({ where }),
  ]);
  expect(left).toEqual([0, 0, 0, 0, 0]);
});

test("passwords are stored hashed", async () => {
  const account = await db.account.findFirstOrThrow({ where: { userId: owner.id } });
  expect(account.password).toBeTruthy();
  expect(account.password).not.toContain("a-long-test-password");
});

test("the API explains errors in the reader's language", async () => {
  const user = { ...owner, cookie: `${owner.cookie}; locale=ko` };
  const { body } = await call(expenses.POST, { user, method: "POST", body: { amountKrw: -5 } });
  expect(body.error.message).toBe("표시된 항목을 확인하세요.");
  expect(body.error.fields.amountKrw).toBe("₩0보다 큰 금액을 입력하세요.");
});
