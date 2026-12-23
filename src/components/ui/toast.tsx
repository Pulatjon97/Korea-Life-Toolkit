"use client";

import { X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/client";

type Toast = {
  message: string;
  action?: { label: string; run: () => void | Promise<void> };
};

const ToastContext = createContext<(toast: Toast) => void>(() => {});
export const useToast = () => useContext(ToastContext);

/** Long enough to read the message and reach for Undo. */
const VISIBLE_MS = 8000;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { m } = useI18n();
  const [toast, setToast] = useState<(Toast & { id: number }) | null>(null);
  const show = useCallback((next: Toast) => setToast({ ...next, id: Date.now() }), []);
  const hide = useMemo(() => () => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hide, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast, hide]);

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-24 z-40 flex justify-center lg:bottom-8"
      >
        {toast && (
          <div
            key={toast.id}
            className="toast-in pointer-events-auto relative flex min-h-13 items-center gap-1 overflow-hidden rounded-lg bg-panel py-1 pr-1 pl-4 font-medium text-on-panel shadow-[0_16px_40px_-16px_rgb(8_15_35/0.6)]"
          >
            <span
              aria-hidden
              className="toast-time absolute inset-x-0 bottom-0 h-0.5 bg-panel-date"
              style={{ animationDuration: `${VISIBLE_MS}ms` }}
            />
            {toast.message}
            {toast.action && (
              <button
                type="button"
                className="min-h-11 rounded-md px-3 text-panel-date transition-colors hover:bg-panel-raised focus-visible:outline-panel-date"
                onClick={() => {
                  hide();
                  void toast.action!.run();
                }}
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              aria-label={m.common.dismiss}
              className="inline-flex size-11 items-center justify-center rounded-md transition-colors hover:bg-panel-raised focus-visible:outline-panel-date"
              onClick={hide}
            >
              <X size={18} aria-hidden />
            </button>
          </div>
        )}
      </div>
    </ToastContext>
  );
}
