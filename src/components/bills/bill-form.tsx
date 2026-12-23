"use client";

import { useRouter } from "next/navigation";
import type { IsoDate } from "@/domain/dates";
import { parseKrw } from "@/domain/money";
import { billSchema } from "@/domain/schemas";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/api";
import type { BillDto } from "@/server/services/bills";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { useForm } from "@/components/ui/use-form";

export function BillForm({ bill, onDone }: { bill?: BillDto; onDone: () => void }) {
  const { m } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const { values, set, errors, formError, busy, formProps } = useForm({
    initial: {
      title: bill?.title ?? "",
      amountKrw: bill?.amountKrw?.toLocaleString("en-US") ?? "",
      dueDate: bill?.dueDate ?? ("" as IsoDate),
      remindOn: bill?.remindOn ?? "",
    },
    schema: billSchema,
    toInput: (form) => ({
      title: form.title,
      // Empty is allowed. Text that isn't a number is sent as NaN so it fails, not saved as blank.
      amountKrw: form.amountKrw.trim() === "" ? null : (parseKrw(form.amountKrw) ?? Number.NaN),
      dueDate: form.dueDate || undefined,
      remindOn: form.remindOn || null,
    }),
    onSubmit: async (input) => {
      if (bill) await api("PATCH", `/api/bills/${bill.id}`, input);
      else await api("POST", "/api/bills", input);
      toast({ message: bill ? m.bills.saved : m.bills.added });
      router.refresh();
      onDone();
    },
  });

  return (
    <form {...formProps} className="space-y-5">
      <Field label={m.bills.name} error={errors.title}>
        {(control) => (
          <input
            {...control}
            maxLength={120}
            placeholder={m.bills.nameExample}
            value={values.title}
            onChange={(event) => set("title", event.target.value)}
          />
        )}
      </Field>
      <Field label={m.bills.amount} optional error={errors.amountKrw} hint={m.bills.amountHint}>
        {(control) => (
          <input
            {...control}
            className="field tnum"
            inputMode="numeric"
            autoComplete="off"
            placeholder="43,200"
            value={values.amountKrw}
            onChange={(event) => set("amountKrw", event.target.value)}
          />
        )}
      </Field>
      <Field label={m.bills.dueDate} error={errors.dueDate}>
        {(control) => (
          <input
            {...control}
            type="date"
            value={values.dueDate}
            onChange={(event) => set("dueDate", event.target.value)}
          />
        )}
      </Field>
      <Field label={m.rows.remindFrom} optional error={errors.remindOn} hint={m.bills.remindHint}>
        {(control) => (
          <input
            {...control}
            type="date"
            value={values.remindOn}
            onChange={(event) => set("remindOn", event.target.value)}
          />
        )}
      </Field>
      <FormError>{formError}</FormError>
      <Button type="submit" busy={busy} className="w-full">
        {bill ? m.bills.save : m.bills.add}
      </Button>
    </form>
  );
}
