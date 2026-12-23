"use client";

import { ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";
import { daysBetween, dDay, type IsoDate } from "@/domain/dates";
import { registrationState } from "@/domain/deadlines";
import { useI18n } from "@/i18n/client";
import type { Formatters } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import { api } from "@/lib/api";
import type { DeadlineDto } from "@/server/services/deadlines";
import { RowActions } from "@/components/ui/row-actions";
import { useToast } from "@/components/ui/toast";
import { DeadlineForm } from "./deadline-form";

function registrationText(
  deadline: DeadlineDto,
  today: IsoDate,
  m: Messages["deadlines"],
  f: Formatters,
): string | null {
  const { registrationStart: start, registrationEnd: end } = deadline;
  switch (registrationState(deadline, today)) {
    case "none":
      return null;
    case "not-open":
      return end ? m.opensAndCloses(f.date(start!), f.date(end)) : m.opens(f.date(start!));
    case "open":
      return end ? m.openUntil(f.date(end), f.countdown(today, end)) : m.opened(f.date(start!));
    case "closed":
      return m.closed(f.date(end!));
  }
}

export function DeadlineCard({ deadline, today }: { deadline: DeadlineDto; today: IsoDate }) {
  const { m, f } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const { eventDate } = deadline;
  const registration = registrationText(deadline, today, m.deadlines, f);
  const isOpen = registrationState(deadline, today) === "open";

  return (
    <article
      data-id={deadline.id}
      className="grid grid-cols-[4.75rem_1fr] gap-x-4 border-b border-rule py-7 last:border-0 sm:grid-cols-[9rem_1fr]"
    >
      <p className="pt-0.5">
        {eventDate ? (
          <>
            <span
              aria-hidden
              className="tnum block text-2xl leading-none font-semibold tracking-tighter sm:text-5xl"
            >
              {dDay(today, eventDate)}
            </span>
            <span className="sr-only">{f.countdown(today, eventDate)}</span>
          </>
        ) : (
          <span className="block leading-tight font-medium text-ink-soft">
            {m.deadlines.noDate}
          </span>
        )}
      </p>
      <div className="min-w-0">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="text-xl wrap-anywhere">{deadline.title}</h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="rounded bg-accent-wash px-1.5 py-0.5 text-xs font-medium text-accent">
                {m.kinds[deadline.kind]}
              </span>
              {eventDate && <time dateTime={eventDate}>{f.date(eventDate)}</time>}
            </p>
          </div>
          <div className="-mt-2">
            <RowActions
              name={deadline.title}
              editTitle={m.deadlines.editTitle}
              deleteTitle={m.deadlines.deleteTitle}
              deleteAction={m.deadlines.deleteAction}
              deleteText={m.deadlines.deleteText(deadline.title)}
              onDelete={async () => {
                await api("DELETE", `/api/deadlines/${deadline.id}`);
                toast({ message: m.deadlines.deleted });
                router.refresh();
              }}
              editForm={(close) => (
                <DeadlineForm today={today} deadline={deadline} onDone={close} />
              )}
            />
          </div>
        </div>
        {registration && (
          <div className="mt-4 mb-4 max-w-md">
            <p className={isOpen ? "font-medium text-accent" : "text-ink-soft"}>{registration}</p>
            <RegistrationBar deadline={deadline} today={today} />
          </div>
        )}
        {deadline.notes && (
          <p className="mt-2 text-sm wrap-anywhere whitespace-pre-line">{deadline.notes}</p>
        )}
        {deadline.officialUrl && (
          <p className="mt-2 text-sm">
            <a
              href={deadline.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="link inline-flex min-h-8 items-center gap-1.5 wrap-anywhere"
            >
              {new URL(deadline.officialUrl).hostname.replace(/^www\./, "")}
              <ExternalLink size={14} aria-hidden />
              <span className="sr-only">{m.common.newTab}</span>
            </a>
            <span className="block text-ink-soft">
              {deadline.verifiedOn
                ? m.deadlines.checked(f.date(deadline.verifiedOn))
                : m.deadlines.notChecked}
            </span>
          </p>
        )}
        {deadline.remindOn && (
          <p className="mt-2 text-sm text-ink-soft">
            {m.rows.reminderFrom(f.dateShort(deadline.remindOn))}
          </p>
        )}
      </div>
    </article>
  );
}

/** How much of the registration window has gone by. The sentence above it says the same in words. */
function RegistrationBar({ deadline, today }: { deadline: DeadlineDto; today: IsoDate }) {
  const { registrationStart: start, registrationEnd: end } = deadline;
  if (!start || !end || registrationState(deadline, today) !== "open") return null;
  const total = daysBetween(start, end) + 1;
  const gone = daysBetween(start, today) + 1;
  return (
    <div aria-hidden className="mt-2.5 h-1.5 rounded-full bg-accent-wash">
      <div
        className="grow-x h-full rounded-full bg-accent"
        style={{ width: `${(gone / total) * 100}%` }}
      />
    </div>
  );
}
