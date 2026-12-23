"use client";

import { useI18n } from "@/i18n/client";
import { AddButton } from "@/components/ui/add-button";
import type { ButtonVariant } from "@/components/ui/button";
import { BillForm } from "./bill-form";

export function AddBill(button: { variant?: ButtonVariant; floating?: boolean }) {
  const { m } = useI18n();
  return (
    <AddButton label={m.bills.add} title={m.bills.add} {...button}>
      {(close) => <BillForm onDone={close} />}
    </AddButton>
  );
}
