/**
 * Creates the demo account with six months of believable data, dated relative to today.
 * Safe to run again: it replaces the demo account and touches nobody else.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import {
  addDays,
  addMonths,
  DEFAULT_TIMEZONE,
  monthOf,
  toDbDate,
  todayIn,
} from "../src/domain/dates";
import type { ExpenseCategory } from "../src/domain/expenses";
import { DEMO_EMAIL, DEMO_PASSWORD } from "../src/lib/demo";
import { db } from "../src/server/db";

const today = todayIn(DEFAULT_TIMEZONE);
const day = (offset: number) => toDbDate(addDays(today, offset));

/** A small seeded generator, so every run gives the same history. */
let state = 20261224;
function random() {
  state = (state * 1103515245 + 12345) % 2147483648;
  return state / 2147483648;
}
const between = (low: number, high: number, step: number) =>
  low + Math.floor(random() * ((high - low) / step + 1)) * step;

type Entry = { occurredOn: Date; amountKrw: number; category: ExpenseCategory; memo?: string };

function expenseHistory(): Entry[] {
  const entries: Entry[] = [];
  const start = `${addMonths(monthOf(today), -5)}-01`;
  for (let date = start; date <= today; date = addDays(date, 1)) {
    const occurredOn = toDbDate(date);
    const weekday = occurredOn.getUTCDay();
    const isWorkday = weekday >= 1 && weekday <= 5;
    const add = (category: ExpenseCategory, amountKrw: number, memo?: string) =>
      entries.push({ occurredOn, amountKrw, category, memo });

    if (isWorkday && random() < 0.62) add("SUBWAY", between(3100, 3700, 100), "To campus and back");
    if (random() < 0.24) add("BUS", between(1500, 3000, 100));
    if ((weekday === 5 || weekday === 6) && random() < 0.34) {
      add("TAXI", between(6800, 19800, 100), "Home after the last train");
    }
    if (weekday === 0 && random() < 0.3) add("BIKE", 1000, "Han River");
    if (weekday === 6 && random() < 0.1) add("TRAIN", between(28600, 59800, 100), "KTX to Busan");
    if (weekday === 6 && random() < 0.1)
      add("EXPRESS_BUS", between(12400, 23000, 100), "To Gangneung");
  }
  return entries;
}

async function main() {
  await db.user.deleteMany({ where: { email: DEMO_EMAIL } });
  const userId = randomUUID();
  await db.user.create({
    data: {
      id: userId,
      name: "Dana",
      email: DEMO_EMAIL,
      emailVerified: true,
      accounts: {
        create: {
          id: randomUUID(),
          accountId: userId,
          providerId: "credential",
          password: await hashPassword(DEMO_PASSWORD),
        },
      },
      expenses: { createMany: { data: expenseHistory() } },
      deadlines: {
        createMany: {
          data: [
            {
              title: "TOPIK II",
              kind: "TOPIK",
              eventDate: day(47),
              registrationStart: day(6),
              registrationEnd: day(12),
              officialUrl: "https://www.topik.go.kr",
              verifiedOn: day(-3),
              remindOn: day(5),
              notes:
                "Sample date for the demo. Aiming for level 4.\nBring: ID card, admission slip.",
            },
            {
              title: "KIIP level test",
              kind: "KIIP",
              eventDate: day(24),
              registrationStart: day(-4),
              registrationEnd: day(9),
              officialUrl: "https://www.socinet.go.kr",
              verifiedOn: day(-1),
              remindOn: day(-1),
              notes: "Sample date for the demo. Speaking part is with an examiner.",
            },
            {
              title: "Speech contest for international students",
              kind: "OTHER",
              registrationEnd: day(33),
              notes: "The contest date hasn't been announced yet.",
            },
            {
              title: "TOPIK I",
              kind: "TOPIK",
              eventDate: day(-66),
              officialUrl: "https://www.topik.go.kr",
              verifiedOn: day(-70),
              notes: "Passed level 2.",
            },
          ],
        },
      },
    },
  });

  const bills = [
    { title: "Internet", amountKrw: 33000, due: -2 },
    { title: "Phone plan", amountKrw: 38500, due: 3, remind: -1 },
    { title: "Electricity", amountKrw: 43210, due: 7 },
    { title: "City gas", amountKrw: null, due: 13 },
    { title: "Building maintenance fee", amountKrw: 85000, due: 19 },
    { title: "Phone plan, last month", amountKrw: 38500, due: -27, paid: -29 },
    { title: "Electricity, last month", amountKrw: 39870, due: -23, paid: -24 },
    { title: "Building maintenance fee, last month", amountKrw: 82000, due: -11, paid: -12 },
  ];
  for (const { title, amountKrw, due, remind, paid } of bills) {
    // 10:24 in the morning in Seoul.
    const paidAt = paid === undefined ? null : new Date(day(paid).getTime() + 5_040_000);
    await db.bill.create({
      data: {
        userId,
        title,
        amountKrw,
        dueDate: day(due),
        remindOn: remind === undefined ? null : day(remind),
        status: paidAt ? "PAID" : "UPCOMING",
        paidAt,
        history: paidAt ? { create: { status: "PAID", changedAt: paidAt } } : undefined,
      },
    });
  }
  console.info(`Demo account ready: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
