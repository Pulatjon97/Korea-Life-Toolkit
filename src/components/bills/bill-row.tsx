"use client";

import { useRouter } from "next/navigation";
import type { IsoDate } from "@/domain/dates";
import { formatKrw } from "@/domain/money";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/api";
import type { BillDto } from "@/server/services/bills";
import { RowActions } from "@/components/ui/row-actions";
import { useToast } from "@/components/ui/toast";
import { BillForm } from "./bill-form";
import { BillStatus } from "./bill-status";
import { PayButton } from "./pay-button";

type Props = { bill: BillDto; today: IsoDate; timezone: string };

export function BillRow({ bill, today, timezone }: Props) {
  const { m, f } = useI18n();
  const router = useRouter();
  const toast = useToast();

  return (
    <li data-id={bill.id} className="border-b border-rule py-6 last:border-0">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-48">
          <h2 className="text-lg wrap-anywhere">{bill.title}</h2>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <BillStatus status={bill.status} />
            <span>
              {m.bills.due(f.date(bill.dueDate))}
              {bill.status !== "PAID" && (
                <span className={bill.status === "OVERDUE" ? "font-medium text-alert" : undefined}>
                  , {f.countdown(today, bill.dueDate)}
                </span>
              )}
            </span>
          </p>
        </div>
        <p
          className={
            bill.amountKrw === null
              ? "pt-0.5 text-ink-soft"
              : "tnum text-2xl leading-7 font-semibold tracking-tight"
          }
        >
          {bill.amountKrw === null ? m.bills.noAmount : formatKrw(bill.amountKrw)}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
        <PayButton bill={bill} />
        {bill.remindOn && bill.status !== "PAID" && (
          <span className="text-sm text-ink-soft max-sm:order-last max-sm:w-full">
            {m.rows.reminderFrom(f.dateShort(bill.remindOn))}
          </span>
        )}
        <div className="ml-auto">
          <RowActions
            name={bill.title}
            editTitle={m.bills.editTitle}
            deleteTitle={m.bills.deleteTitle}
            deleteAction={m.bills.deleteAction}
            deleteText={m.bills.deleteText(bill.title)}
            onDelete={async () => {
              await api("DELETE", `/api/bills/${bill.id}`);
              toast({ message: m.bills.deleted });
              router.refresh();
            }}
            editForm={(close) => <BillForm bill={bill} onDone={close} />}
          />
        </div>
      </div>

      {bill.history.length > 0 && (
        <details className="mt-1 text-sm">
          <summary className="inline-flex min-h-9 items-center text-ink-soft underline underline-offset-4">
            {m.bills.history}
          </summary>
          <ol className="mt-1 space-y-1">
            {bill.history.map((change) => (
              <li key={change.changedAt}>
                {(change.status === "PAID" ? m.bills.historyPaid : m.bills.historyUnpaid)(
                  f.moment(change.changedAt, timezone),
                )}
              </li>
            ))}
          </ol>
        </details>
      )}
    </li>
  );
}
