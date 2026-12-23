"use client";

import type { IsoDate } from "@/domain/dates";
import { useI18n } from "@/i18n/client";
import { AddButton } from "@/components/ui/add-button";
import type { ButtonVariant } from "@/components/ui/button";
import { DeadlineForm } from "./deadline-form";

type Props = { today: IsoDate; variant?: ButtonVariant; floating?: boolean };

export function AddDeadline({ today, ...button }: Props) {
  const { m } = useI18n();
  return (
    <AddButton label={m.deadlines.add} title={m.deadlines.add} {...button}>
      {(close) => <DeadlineForm today={today} onDone={close} />}
    </AddButton>
  );
}
