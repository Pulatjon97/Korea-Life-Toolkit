import type { Deadline } from "@/generated/prisma/client";
import { fromDbDate, type IsoDate, toDbDate } from "@/domain/dates";
import { type DeadlineKind, isPast } from "@/domain/deadlines";
import { type DeadlineInput, deadlineSchema } from "@/domain/schemas";
import { db } from "@/server/db";
import { notFound } from "@/server/http/errors";
import { parse } from "@/server/http/parse";

const DATE_FIELDS = [
  "eventDate",
  "registrationStart",
  "registrationEnd",
  "verifiedOn",
  "remindOn",
] as const;
type DateField = (typeof DATE_FIELDS)[number];

export type DeadlineDto = ReturnType<typeof toDto>;

function toDto(row: Deadline) {
  const date = (value: Date | null) => (value ? fromDbDate(value) : null);
  return {
    id: row.id,
    title: row.title,
    kind: row.kind,
    eventDate: date(row.eventDate),
    registrationStart: date(row.registrationStart),
    registrationEnd: date(row.registrationEnd),
    officialUrl: row.officialUrl,
    verifiedOn: date(row.verifiedOn),
    notes: row.notes,
    remindOn: date(row.remindOn),
  };
}

function toRow(input: DeadlineInput) {
  const dates = Object.fromEntries(
    DATE_FIELDS.map((field) => [field, input[field] ? toDbDate(input[field]) : null]),
  ) as Record<DateField, Date | null>;
  return { ...input, ...dates };
}

type Filter = { when?: "upcoming" | "past"; kind?: DeadlineKind };

/** Soonest first when upcoming, most recent first when past. Undated ones come last. */
export async function listDeadlines(userId: string, today: IsoDate, filter: Filter = {}) {
  const past = filter.when === "past";
  const rows = await db.deadline.findMany({
    where: { userId, kind: filter.kind },
    orderBy: [{ eventDate: { sort: past ? "desc" : "asc", nulls: "last" } }, { createdAt: "asc" }],
  });
  const items = rows.map(toDto);
  return filter.when ? items.filter((item) => isPast(item, today) === past) : items;
}

export async function getDeadline(userId: string, id: string): Promise<DeadlineDto> {
  const row = await db.deadline.findFirst({ where: { id, userId } });
  if (!row) throw notFound("deadline");
  return toDto(row);
}

export async function createDeadline(userId: string, input: DeadlineInput): Promise<DeadlineDto> {
  return toDto(await db.deadline.create({ data: { ...toRow(input), userId } }));
}

export async function updateDeadline(
  userId: string,
  id: string,
  changes: Record<string, unknown>,
): Promise<DeadlineDto> {
  const input = parse(deadlineSchema, { ...(await getDeadline(userId, id)), ...changes });
  const { count } = await db.deadline.updateMany({ where: { id, userId }, data: toRow(input) });
  if (count === 0) throw notFound("deadline");
  return getDeadline(userId, id);
}

export async function deleteDeadline(userId: string, id: string): Promise<void> {
  const { count } = await db.deadline.deleteMany({ where: { id, userId } });
  if (count === 0) throw notFound("deadline");
}
