"use client";

import { useRouter } from "next/navigation";
import type { IsoDate } from "@/domain/dates";
import { DEADLINE_KINDS, OFFICIAL_SITES } from "@/domain/deadlines";
import { deadlineSchema } from "@/domain/schemas";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/api";
import type { DeadlineDto } from "@/server/services/deadlines";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { useForm } from "@/components/ui/use-form";

type Props = { today: IsoDate; deadline?: DeadlineDto; onDone: () => void };

export function DeadlineForm({ today, deadline, onDone }: Props) {
  const { m } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const { values, set, errors, formError, busy, formProps } = useForm({
    initial: {
      title: deadline?.title ?? "",
      kind: deadline?.kind ?? "TOPIK",
      eventDate: deadline?.eventDate ?? "",
      registrationStart: deadline?.registrationStart ?? "",
      registrationEnd: deadline?.registrationEnd ?? "",
      officialUrl: deadline?.officialUrl ?? "",
      verifiedOn: deadline?.verifiedOn ?? "",
      notes: deadline?.notes ?? "",
      remindOn: deadline?.remindOn ?? "",
    },
    schema: deadlineSchema,
    toInput: (form) => ({
      ...form,
      eventDate: form.eventDate || null,
      registrationStart: form.registrationStart || null,
      registrationEnd: form.registrationEnd || null,
      verifiedOn: form.verifiedOn || null,
      remindOn: form.remindOn || null,
    }),
    onSubmit: async (input) => {
      if (deadline) await api("PATCH", `/api/deadlines/${deadline.id}`, input);
      else await api("POST", "/api/deadlines", input);
      toast({ message: deadline ? m.deadlines.saved : m.deadlines.added });
      router.refresh();
      onDone();
    },
  });
  const site = OFFICIAL_SITES[values.kind];

  const dateField = (
    name: "eventDate" | "registrationStart" | "registrationEnd" | "remindOn",
    label: string,
    hint?: string,
  ) => (
    <Field label={label} optional error={errors[name]} hint={hint}>
      {(control) => (
        <input
          {...control}
          type="date"
          value={values[name]}
          onChange={(event) => set(name, event.target.value)}
        />
      )}
    </Field>
  );

  return (
    <form {...formProps} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-[1fr_9rem]">
        <Field label={m.deadlines.name} error={errors.title}>
          {(control) => (
            <input
              {...control}
              maxLength={120}
              placeholder={m.deadlines.nameExample}
              value={values.title}
              onChange={(event) => set("title", event.target.value)}
            />
          )}
        </Field>
        <Field label={m.filters.type} error={errors.kind} className="max-sm:order-first">
          {(control) => (
            <select
              {...control}
              value={values.kind}
              onChange={(event) => set("kind", event.target.value as typeof values.kind)}
            >
              {DEADLINE_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {m.kinds[kind]}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>

      {dateField("eventDate", m.deadlines.eventDate, m.deadlines.eventDateHint)}
      <div className="grid grid-cols-1 gap-5 min-[26rem]:grid-cols-2">
        {dateField("registrationStart", m.deadlines.registrationStart)}
        {dateField("registrationEnd", m.deadlines.registrationEnd)}
      </div>

      <Field
        label={m.deadlines.officialPage}
        optional
        error={errors.officialUrl}
        hint={
          site &&
          values.officialUrl !== site && (
            <button
              type="button"
              className="link min-h-8 text-sm"
              onClick={() => set("officialUrl", site)}
            >
              {m.deadlines.useSite(site.replace("https://www.", ""))}
            </button>
          )
        }
      >
        {(control) => (
          <input
            {...control}
            type="url"
            inputMode="url"
            placeholder="https://"
            value={values.officialUrl}
            onChange={(event) => set("officialUrl", event.target.value)}
          />
        )}
      </Field>

      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          className="size-5 shrink-0 accent-accent"
          checked={values.verifiedOn === today}
          onChange={(event) =>
            set("verifiedOn", event.target.checked ? today : (deadline?.verifiedOn ?? ""))
          }
        />
        {m.deadlines.checkedToday}
      </label>

      {dateField("remindOn", m.rows.remindFrom, m.deadlines.remindHint)}

      <Field label={m.deadlines.notes} optional error={errors.notes}>
        {(control) => (
          <textarea
            {...control}
            rows={3}
            maxLength={2000}
            placeholder={m.deadlines.notesExample}
            value={values.notes}
            onChange={(event) => set("notes", event.target.value)}
          />
        )}
      </Field>

      <FormError>{formError}</FormError>
      <Button type="submit" busy={busy} className="w-full">
        {deadline ? m.deadlines.save : m.deadlines.add}
      </Button>
    </form>
  );
}
