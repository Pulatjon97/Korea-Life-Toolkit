"use client";

import { useId } from "react";
import { useI18n } from "@/i18n/client";
import { cx } from "@/lib/cx";

type FieldProps = {
  label: string;
  hint?: React.ReactNode;
  error?: string;
  optional?: boolean;
  className?: string;
  /** Receives the attributes that tie the control to its label, hint and error. */
  children: (control: {
    id: string;
    "aria-describedby": string | undefined;
    "aria-invalid": true | undefined;
    className: string;
  }) => React.ReactNode;
};

export function Field({ label, hint, error, optional, className, children }: FieldProps) {
  const { m } = useI18n();
  const id = useId();
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ");
  return (
    <div className={cx("min-w-0", className)}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
        {optional && <span className="font-normal text-ink-soft"> {m.common.optional}</span>}
      </label>
      {children({
        id,
        "aria-describedby": describedBy || undefined,
        "aria-invalid": error ? true : undefined,
        className: "field",
      })}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-semibold text-alert">
          {error}
        </p>
      )}
      {hint && (
        <div id={`${id}-hint`} className="mt-1.5 text-xs text-ink-soft">
          {hint}
        </div>
      )}
    </div>
  );
}

export function FormError({ children }: { children?: string | null }) {
  // The live region is always present, so screen readers announce text that arrives later.
  return (
    <div role="alert">
      {children && (
        <p className="rounded-lg bg-alert-wash px-4 py-3 text-sm font-semibold text-alert">
          {children}
        </p>
      )}
    </div>
  );
}
