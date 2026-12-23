"use client";

import { X } from "lucide-react";
import { useId, useLayoutEffect, useRef } from "react";
import { useI18n } from "@/i18n/client";
import { cx } from "@/lib/cx";
import { IconButton } from "./button";

type Props = {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  /** A small box in the middle, for a question. Forms open as a sheet from the side. */
  small?: boolean;
};

/**
 * Native modal dialog: the browser traps focus, closes on Escape and returns focus afterwards.
 * Mount it to open it. On phones it sits at the bottom, within reach of a thumb.
 */
export function Dialog({ title, onClose, children, small }: Props) {
  const { m } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // A layout effect, because its cleanup runs while the dialog is still in the page. Closing it any
  // later would lose the browser's own step of returning focus to the button that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    // Start in the first field if there is one, rather than on the Close button.
    dialog.querySelector<HTMLElement>("input, select, textarea")?.focus();
    return () => dialog.close();
  }, []);

  /** Plays the way out, then lets the parent remove it. */
  async function leave() {
    const dialog = ref.current!;
    if (dialog.dataset.closing !== undefined) return;
    dialog.dataset.closing = "";
    await Promise.allSettled(dialog.getAnimations?.().map((animation) => animation.finished) ?? []);
    onClose();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      data-small={small || undefined}
      onCancel={(event) => {
        event.preventDefault();
        void leave();
      }}
      onClick={(event) => {
        // Only the backdrop is the dialog itself. Everything inside sits in the div below.
        if (event.target === event.currentTarget) void leave();
      }}
      className={cx(
        "sheet fixed inset-x-0 top-auto bottom-0 m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl bg-surface text-ink",
        small
          ? "sm:inset-0 sm:m-auto sm:h-fit sm:max-w-md sm:rounded-2xl"
          : "sm:inset-y-0 sm:right-0 sm:left-auto sm:h-dvh sm:max-h-none sm:max-w-md sm:rounded-none",
      )}
    >
      <div className="min-h-full">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-surface pt-4 pr-3 pb-3 pl-5 sm:pl-7">
          <h2 id={titleId} className="text-xl">
            {title}
          </h2>
          <IconButton aria-label={m.common.close} onClick={() => void leave()}>
            <X size={20} aria-hidden />
          </IconButton>
        </div>
        <div className="px-5 pt-1 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:px-7">
          {children}
        </div>
      </div>
    </dialog>
  );
}
