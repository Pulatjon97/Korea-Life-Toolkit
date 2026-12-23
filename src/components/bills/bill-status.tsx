"use client";

import { Check, Clock, TriangleAlert } from "lucide-react";
import type { BillStatus as Status } from "@/domain/bills";
import { useI18n } from "@/i18n/client";
import { cx } from "@/lib/cx";

const styles = {
  UPCOMING: { icon: Clock, className: "bg-ink/7 text-ink" },
  OVERDUE: { icon: TriangleAlert, className: "bg-alert-wash text-alert" },
  PAID: { icon: Check, className: "bg-paid-wash text-paid" },
} as const;

/** Icon and word as well as colour, so the status never depends on colour alone. */
export function BillStatus({ status }: { status: Status }) {
  const { m } = useI18n();
  const { icon: Icon, className } = styles[status];
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium",
        className,
      )}
    >
      <Icon size={13} strokeWidth={2.5} aria-hidden />
      {m.bills.status[status]}
    </span>
  );
}
