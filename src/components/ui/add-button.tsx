"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { cx } from "@/lib/cx";
import { Button, type ButtonVariant } from "./button";
import { Dialog } from "./dialog";

type Props = {
  label: string;
  title: string;
  variant?: ButtonVariant;
  /** Keeps the button above the tab bar on phones, where a thumb can reach it. */
  floating?: boolean;
  children: (close: () => void) => React.ReactNode;
};

export function AddButton({ label, title, variant, floating, children }: Props) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button
        variant={variant}
        onClick={() => setOpen(true)}
        className={cx(
          "group",
          floating &&
            "max-lg:fixed max-lg:right-4 max-lg:bottom-[calc(5.25rem+env(safe-area-inset-bottom))] max-lg:z-20 max-lg:min-h-13 max-lg:px-5 max-lg:shadow-[0_12px_28px_-10px_rgb(8_15_35/0.55)]",
        )}
      >
        <Plus
          size={19}
          aria-hidden
          className="transition-transform duration-300 ease-out group-hover:rotate-90"
        />
        {label}
      </Button>
      {open && (
        <Dialog title={title} onClose={close}>
          {children(close)}
        </Dialog>
      )}
    </>
  );
}
