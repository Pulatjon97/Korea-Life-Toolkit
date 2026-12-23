"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { IconButton } from "./button";
import { ConfirmDialog } from "./confirm-dialog";
import { Dialog } from "./dialog";

type Props = {
  /** What this row is, for screen readers: "Edit Electricity bill". */
  name: string;
  editTitle: string;
  deleteTitle: string;
  deleteAction: string;
  deleteText: React.ReactNode;
  onDelete: () => Promise<void>;
  editForm: (close: () => void) => React.ReactNode;
};

export function RowActions({
  name,
  editTitle,
  deleteTitle,
  deleteAction,
  deleteText,
  onDelete,
  editForm,
}: Props) {
  const { m } = useI18n();
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  const close = () => setOpen(null);
  return (
    <div className="-mr-2 flex shrink-0">
      <IconButton aria-label={m.rows.edit(name)} onClick={() => setOpen("edit")}>
        <Pencil size={18} aria-hidden />
      </IconButton>
      <IconButton aria-label={m.rows.delete(name)} onClick={() => setOpen("delete")}>
        <Trash2 size={18} aria-hidden />
      </IconButton>
      {open === "edit" && (
        <Dialog title={editTitle} onClose={close}>
          {editForm(close)}
        </Dialog>
      )}
      {open === "delete" && (
        <ConfirmDialog
          title={deleteTitle}
          confirmLabel={deleteAction}
          onConfirm={onDelete}
          onClose={close}
        >
          {deleteText}
        </ConfirmDialog>
      )}
    </div>
  );
}
