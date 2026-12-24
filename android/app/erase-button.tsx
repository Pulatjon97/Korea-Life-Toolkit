import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { useI18n } from "@/i18n/client";
import { eraseEverything } from "./on-device/db";

export function EraseButton() {
  const { m } = useI18n();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        {m.device.erase}
      </Button>
      {open && (
        <ConfirmDialog
          title={m.device.eraseTitle}
          confirmLabel={m.device.erase}
          onClose={() => setOpen(false)}
          onConfirm={async () => {
            eraseEverything();
            toast({ message: m.device.erased });
          }}
        >
          {m.device.eraseText}
        </ConfirmDialog>
      )}
    </>
  );
}
