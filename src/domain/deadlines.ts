import type { IsoDate } from "./dates";

export const DEADLINE_KINDS = ["TOPIK", "KIIP", "OTHER"] as const;
export type DeadlineKind = (typeof DEADLINE_KINDS)[number];

/** Starting points only. The user can replace them, and the app never reads dates from them. */
export const OFFICIAL_SITES: Partial<Record<DeadlineKind, string>> = {
  TOPIK: "https://www.topik.go.kr",
  KIIP: "https://www.socinet.go.kr",
};

type Dates = {
  eventDate: IsoDate | null;
  registrationStart: IsoDate | null;
  registrationEnd: IsoDate | null;
};

export type RegistrationState = "none" | "not-open" | "open" | "closed";

/** Uses only the registration dates. The exam date never implies anything about registration. */
export function registrationState(
  { registrationStart, registrationEnd }: Omit<Dates, "eventDate">,
  today: IsoDate,
): RegistrationState {
  if (!registrationStart && !registrationEnd) return "none";
  if (registrationStart && today < registrationStart) return "not-open";
  if (registrationEnd && today > registrationEnd) return "closed";
  return "open";
}

/** Past only when a known event date has gone by. With no date yet, it is still ahead. */
export function isPast({ eventDate }: Pick<Dates, "eventDate">, today: IsoDate): boolean {
  return eventDate !== null && eventDate < today;
}

export type Milestone = {
  date: IsoDate;
  type: "registration-opens" | "registration-closes" | "event";
};

/** Every date still ahead for a deadline, soonest first. */
export function upcomingMilestones(deadline: Dates, today: IsoDate): Milestone[] {
  const all: { date: IsoDate | null; type: Milestone["type"] }[] = [
    { date: deadline.registrationStart, type: "registration-opens" },
    { date: deadline.registrationEnd, type: "registration-closes" },
    { date: deadline.eventDate, type: "event" },
  ];
  return all
    .filter((item): item is Milestone => item.date !== null && item.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
}
