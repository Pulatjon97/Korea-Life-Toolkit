"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { messageOf } from "@/lib/api";
import { Button } from "./button";
import { Dialog } from "./dialog";
import { FormError } from "./field";

type Props = {
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
};

export function ConfirmDialog({ title, children, confirmLabel, onConfirm, onClose }: Props) {
  const { m } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (caught) {
      setError(messageOf(caught, m));
      setBusy(false);
    }
  }

  return (
    <Dialog small title={title} onClose={onClose}>
      <div className="space-y-5">
        <div className="text-ink-soft">{children}</div>
        <FormError>{error}</FormError>
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            {m.common.cancel}
          </Button>
          <Button variant="danger" busy={busy} onClick={confirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
