"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { StoredBillStatus } from "@/domain/bills";
import { useI18n } from "@/i18n/client";
import { cx } from "@/lib/cx";
import { api, messageOf } from "@/lib/api";
import type { BillDto } from "@/server/services/bills";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

/** The one control that changes a payment status, with an undo in case of a mis-tap. */
export function PayButton({ bill }: { bill: Pick<BillDto, "id" | "title" | "status"> }) {
  const { m } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const paid = bill.status === "PAID";
  const label = paid ? m.bills.markUnpaid : m.bills.markPaid;

  async function setStatus(status: StoredBillStatus, canUndo: boolean) {
    setBusy(true);
    try {
      await api("PATCH", `/api/bills/${bill.id}`, { status });
      toast({
        message: (status === "PAID" ? m.bills.markedPaid : m.bills.markedUnpaid)(bill.title),
        action: canUndo
          ? { label: m.common.undo, run: () => setStatus(paid ? "PAID" : "UPCOMING", false) }
          : undefined,
      });
      router.refresh();
    } catch (error) {
      toast({ message: messageOf(error, m) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      variant="secondary"
      busy={busy}
      aria-label={`${label}: ${bill.title}`}
      onClick={() => setStatus(paid ? "UPCOMING" : "PAID", true)}
      className="group"
    >
      <svg viewBox="0 0 20 20" aria-hidden className="-ml-1 size-5 shrink-0">
        <circle
          cx="10"
          cy="10"
          r="8.25"
          strokeWidth="1.5"
          className={cx(
            "stroke-accent transition-[fill] duration-200",
            paid || busy ? "fill-accent" : "fill-transparent group-hover:fill-accent-wash",
          )}
        />
        {(paid || busy) && (
          <path
            d="m6.4 10.3 2.5 2.4 4.8-5.2"
            fill="none"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="draw-check stroke-on-accent"
          />
        )}
      </svg>
      {label}
    </Button>
  );
}
