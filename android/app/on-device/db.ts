import type { PrismaClient } from "@/generated/prisma/client";
import { DEFAULT_TIMEZONE } from "@/domain/dates";
import type { SettingsInput } from "@/domain/schemas";
import { storage } from "./storage";

/**
 * The part of Prisma that `src/server/services` uses, on top of one saved file. The services run
 * unchanged, so the app and the website follow the same rules.
 */

type Value = string | number | boolean | Date | null;
type Row = Record<string, Value>;
type Condition = Value | undefined | { gte?: Value; lt?: Value; not?: Value };
type Where = Record<string, Condition>;
type Direction = "asc" | "desc";
type Order = Record<string, Direction | { sort: Direction }>;
type Query = {
  where?: Where;
  orderBy?: Order | Order[];
  skip?: number;
  take?: number;
  include?: object;
};

const TABLES = ["expense", "deadline", "bill", "billChange"] as const;
type Table = (typeof TABLES)[number];
type Data = Record<Table, Row[]> & { version: 1; user: SettingsInput };

/** The one owner of everything on this device. */
const OWNER = "me";

/** What Prisma's schema fills in when a value is left out. */
const DEFAULTS: Record<Table, Row> = {
  expense: { memo: null },
  deadline: {},
  bill: { status: "UPCOMING", paidAt: null },
  billChange: {},
};

const empty = (): Data => ({
  version: 1,
  user: { name: "", timezone: DEFAULT_TIMEZONE, showReminders: true },
  expense: [],
  deadline: [],
  bill: [],
  billChange: [],
});

const DATE = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;

let cached: Data | undefined;

function read(): Data {
  if (cached) return cached;
  const text = storage.load();
  if (!text) return (cached = empty());
  const saved = JSON.parse(text) as Data;
  for (const table of TABLES) {
    for (const row of saved[table]) {
      for (const [field, value] of Object.entries(row)) {
        // Only times are written this way. What people type can't be mistaken for one.
        const isTime =
          field.endsWith("At") || field.endsWith("On") || /Date$|Start$|End$/.test(field);
        if (isTime && typeof value === "string" && DATE.test(value)) row[field] = new Date(value);
      }
    }
  }
  return (cached = { ...empty(), ...saved });
}

/** Saves first, so that what's on screen is never ahead of what's kept. */
function write(changes: Partial<Data>) {
  const next = { ...read(), ...changes };
  storage.save(JSON.stringify(next));
  cached = next;
}

export const readUser = () => ({ id: OWNER, email: "", ...read().user });
export const saveUser = (user: SettingsInput) => write({ user });
export const eraseEverything = () => write({ ...empty(), user: read().user });

const plain = (value: Value | undefined) =>
  value instanceof Date ? value.getTime() : (value ?? null);

function matches(row: Row, where: Where = {}) {
  return Object.entries(where).every(([field, condition]) => {
    if (condition === undefined) return true;
    const value = plain(row[field]);
    if (condition === null || typeof condition !== "object" || condition instanceof Date) {
      return value === plain(condition);
    }
    const { gte, lt, not } = condition;
    return (
      (gte === undefined || (value !== null && value >= plain(gte)!)) &&
      (lt === undefined || (value !== null && value < plain(lt)!)) &&
      (not === undefined || value !== plain(not))
    );
  });
}

/** Empty values come last either way, as the services ask for. */
function compare(a: Row, b: Row, orders: Order[]) {
  for (const order of orders) {
    for (const [field, direction] of Object.entries(order)) {
      const [x, y] = [plain(a[field]), plain(b[field])];
      if (x === y) continue;
      if (x === null) return 1;
      if (y === null) return -1;
      const sort = typeof direction === "string" ? direction : direction.sort;
      return x < y === (sort === "asc") ? -1 : 1;
    }
  }
  return 0;
}

function table(name: Table) {
  const select = ({ where, orderBy = [], skip = 0, take, include }: Query = {}) =>
    read()
      [name].filter((row) => matches(row, where))
      .sort((a, b) => compare(a, b, [orderBy].flat()))
      .slice(skip, take === undefined ? undefined : skip + take)
      .map((row) => (include ? withHistory(row) : { ...row }));

  return {
    findMany: async (query?: Query) => select(query),
    findFirst: async (query?: Query) => select(query)[0] ?? null,
    async create({ data, include }: { data: Row; include?: object }) {
      const now = new Date();
      const given = Object.fromEntries(
        Object.entries(data).filter(([, value]) => value !== undefined),
      );
      const times: Row =
        name === "billChange" ? { changedAt: now } : { createdAt: now, updatedAt: now };
      const row = { id: crypto.randomUUID(), ...DEFAULTS[name], ...times, ...given };
      write({ [name]: [...read()[name], row] });
      return include ? withHistory(row) : { ...row };
    },
    async updateMany({ where, data }: { where: Where; data: Row }) {
      let count = 0;
      const rows = read()[name].map((row) => {
        if (!matches(row, where)) return row;
        count += 1;
        return { ...row, ...data, updatedAt: new Date() };
      });
      if (count > 0) write({ [name]: rows });
      return { count };
    },
    async deleteMany({ where }: { where: Where }) {
      const rows = read()[name].filter((row) => !matches(row, where));
      const count = read()[name].length - rows.length;
      if (count === 0) return { count };
      // A bill's history goes with it.
      const kept = new Set(rows.map((row) => row.id));
      const history = read().billChange.filter((change) => kept.has(change.billId));
      write(name === "bill" ? { bill: rows, billChange: history } : { [name]: rows });
      return { count };
    },
    async aggregate({ where }: Query) {
      const rows = read()[name].filter((row) => matches(row, where));
      const sum = rows.reduce((total, row) => total + Number(row.amountKrw), 0);
      return { _count: rows.length, _sum: { amountKrw: rows.length ? sum : null } };
    },
  };
}

const withHistory = (row: Row) => ({
  ...row,
  history: read()
    .billChange.filter((change) => change.billId === row.id)
    .sort((a, b) => compare(a, b, [{ changedAt: "desc" }])),
});

const tables = {
  expense: table("expense"),
  deadline: table("deadline"),
  bill: table("bill"),
  billChange: table("billChange"),
};

/** All of the changes inside are kept, or none of them. */
async function transaction<T>(run: (tx: typeof tables) => Promise<T>): Promise<T> {
  const before = read();
  try {
    return await run(tables);
  } catch (error) {
    write(before);
    throw error;
  }
}

export const db = { ...tables, $transaction: transaction } as unknown as PrismaClient;
