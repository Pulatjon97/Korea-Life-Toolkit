"use client";

import { useRouter } from "next/navigation";
import type { IsoDate } from "@/domain/dates";
import { sumKrw } from "@/domain/expenses";
import { formatKrw } from "@/domain/money";
import { useI18n } from "@/i18n/client";
import { api, messageOf } from "@/lib/api";
import type { ExpenseDto } from "@/server/services/expenses";
import { MotionList } from "@/components/ui/motion-list";
import { RowActions } from "@/components/ui/row-actions";
import { useToast } from "@/components/ui/toast";
import { ExpenseForm } from "./expense-form";

function groupByDate(expenses: ExpenseDto[]) {
  const groups = new Map<IsoDate, ExpenseDto[]>();
  for (const expense of expenses) {
    groups.set(expense.occurredOn, [...(groups.get(expense.occurredOn) ?? []), expense]);
  }
  return [...groups];
}

export function ExpenseList({ expenses, today }: { expenses: ExpenseDto[]; today: IsoDate }) {
  const { m, f } = useI18n();
  const router = useRouter();
  const toast = useToast();

  async function remove({ id, ...expense }: ExpenseDto) {
    await api("DELETE", `/api/expenses/${id}`);
    router.refresh();
    toast({
      message: m.expenses.deleted,
      action: {
        label: m.common.undo,
        run: async () => {
          try {
            await api("POST", "/api/expenses", expense);
            toast({ message: m.expenses.restored });
            router.refresh();
          } catch (error) {
            toast({ message: messageOf(error, m) });
          }
        },
      },
    });
  }

  return (
    <MotionList as="div" className="space-y-8">
      {groupByDate(expenses).map(([date, items]) => (
        <section key={date} data-id={date} aria-label={f.date(date)}>
          <h2 className="flex items-baseline justify-between gap-4 border-b border-rule pb-2 text-sm tracking-normal">
            <span>
              {f.date(date)}
              {date >= today && (
                <span className="font-normal text-ink-soft"> {f.countdown(today, date)}</span>
              )}
            </span>
            {items.length > 1 && (
              <span className="tnum font-normal text-ink-soft">{formatKrw(sumKrw(items))}</span>
            )}
          </h2>
          <MotionList className="relative">
            {items.map((expense) => {
              const category = m.categories[expense.category];
              const name = `${category}, ${formatKrw(expense.amountKrw)}`;
              return (
                <li
                  key={expense.id}
                  data-id={expense.id}
                  className="flex min-h-16 items-center gap-3 py-1.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{category}</p>
                    {expense.memo && (
                      <p className="text-sm wrap-anywhere text-ink-soft">{expense.memo}</p>
                    )}
                  </div>
                  <p className="tnum text-lg font-semibold">{formatKrw(expense.amountKrw)}</p>
                  <RowActions
                    name={name}
                    editTitle={m.expenses.editTitle}
                    deleteTitle={m.expenses.deleteTitle}
                    deleteAction={m.expenses.deleteAction}
                    deleteText={m.expenses.deleteText(name, f.date(date))}
                    onDelete={() => remove(expense)}
                    editForm={(close) => (
                      <ExpenseForm today={today} expense={expense} onDone={close} />
                    )}
                  />
                </li>
              );
            })}
          </MotionList>
        </section>
      ))}
    </MotionList>
  );
}
