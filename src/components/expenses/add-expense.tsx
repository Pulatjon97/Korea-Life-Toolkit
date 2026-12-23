"use client";

import type { IsoDate } from "@/domain/dates";
import { useI18n } from "@/i18n/client";
import { AddButton } from "@/components/ui/add-button";
import type { ButtonVariant } from "@/components/ui/button";
import { ExpenseForm } from "./expense-form";

type Props = { today: IsoDate; variant?: ButtonVariant; floating?: boolean };

export function AddExpense({ today, ...button }: Props) {
  const { m } = useI18n();
  return (
    <AddButton label={m.expenses.add} title={m.expenses.add} {...button}>
      {(close) => <ExpenseForm today={today} onDone={close} />}
    </AddButton>
  );
}
