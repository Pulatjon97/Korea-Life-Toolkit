"use client";

import { useRouter } from "next/navigation";
import { EXPENSE_CATEGORIES } from "@/domain/expenses";
import type { IsoDate } from "@/domain/dates";
import { parseKrw } from "@/domain/money";
import { expenseSchema } from "@/domain/schemas";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/api";
import type { ExpenseDto } from "@/server/services/expenses";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { useForm } from "@/components/ui/use-form";

type Props = { today: IsoDate; expense?: ExpenseDto; onDone: () => void };

export function ExpenseForm({ today, expense, onDone }: Props) {
  const { m } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const { values, set, errors, formError, busy, formProps } = useForm({
    initial: {
      amountKrw: expense ? expense.amountKrw.toLocaleString("en-US") : "",
      occurredOn: expense?.occurredOn ?? today,
      category: expense?.category ?? "SUBWAY",
      memo: expense?.memo ?? "",
    },
    schema: expenseSchema,
    toInput: (form) => ({
      amountKrw: parseKrw(form.amountKrw) ?? undefined,
      occurredOn: form.occurredOn,
      category: form.category,
      memo: form.memo,
    }),
    onSubmit: async (input) => {
      if (expense) await api("PATCH", `/api/expenses/${expense.id}`, input);
      else await api("POST", "/api/expenses", input);
      toast({ message: expense ? m.expenses.saved : m.expenses.added });
      router.refresh();
      onDone();
    },
  });

  return (
    <form {...formProps} className="space-y-5">
      <Field label={m.expenses.amount} error={errors.amountKrw}>
        {(control) => (
          <div className="relative">
            <span
              aria-hidden
              className="absolute inset-y-0 left-3 flex items-center text-2xl font-medium"
            >
              ₩
            </span>
            <input
              {...control}
              className="field tnum min-h-14 pl-10 text-2xl font-medium"
              inputMode="numeric"
              autoComplete="off"
              placeholder="1,550"
              value={values.amountKrw}
              onChange={(event) => set("amountKrw", event.target.value)}
              onBlur={() => {
                const amount = parseKrw(values.amountKrw);
                if (amount !== null) set("amountKrw", amount.toLocaleString("en-US"));
              }}
            />
          </div>
        )}
      </Field>

      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{m.filters.category}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {EXPENSE_CATEGORIES.map((category) => (
            <label
              key={category}
              className="flex min-h-12 cursor-pointer flex-col justify-center rounded-lg border border-field px-3 py-1.5 leading-tight font-semibold transition-[background-color,border-color,color,scale] duration-150 hover:border-accent active:scale-97 has-checked:border-accent has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
            >
              <input
                type="radio"
                name="category"
                value={category}
                checked={values.category === category}
                onChange={() => set("category", category)}
                className="sr-only"
              />
              <span>{m.categories[category]}</span>
            </label>
          ))}
        </div>
        {errors.category && (
          <p className="mt-1.5 text-sm font-semibold text-alert">{errors.category}</p>
        )}
      </fieldset>

      <Field label={m.expenses.date} error={errors.occurredOn}>
        {(control) => (
          <input
            {...control}
            type="date"
            value={values.occurredOn}
            onChange={(event) => set("occurredOn", event.target.value)}
          />
        )}
      </Field>

      <Field label={m.expenses.memo} optional error={errors.memo}>
        {(control) => (
          <input
            {...control}
            maxLength={200}
            placeholder={m.expenses.memoExample}
            value={values.memo}
            onChange={(event) => set("memo", event.target.value)}
          />
        )}
      </Field>

      <FormError>{formError}</FormError>
      <Button type="submit" busy={busy} className="w-full">
        {expense ? m.expenses.save : m.expenses.add}
      </Button>
    </form>
  );
}
