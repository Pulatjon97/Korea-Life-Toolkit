"use client";

import { useRef, useState } from "react";
import type { z } from "zod";
import { fieldErrors } from "@/domain/schemas";
import { useI18n } from "@/i18n/client";
import { errorText } from "@/i18n/messages";
import { ApiError } from "@/lib/api";

/**
 * Form state for one zod schema. `toInput` turns the raw strings in the fields into what the
 * schema expects. The server checks the same schema again, and its field errors land in the same
 * place.
 */
export function useForm<V extends Record<string, unknown>, S extends z.ZodType>(options: {
  initial: V;
  schema: S;
  toInput: (values: V) => unknown;
  onSubmit: (input: z.output<S>) => Promise<void>;
}) {
  const { m } = useI18n();
  const [values, setValues] = useState(options.initial);
  // Kept as keys and translated below, so they follow a change of language.
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLFormElement>(null);

  function set<K extends keyof V & string>(name: K, value: V[K]) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      const rest = { ...current };
      delete rest[name];
      return rest;
    });
  }

  function showErrors(fields: Record<string, string>) {
    setErrors(fields);
    // After the errors render, move to the first one so nobody has to hunt for it.
    requestAnimationFrame(() =>
      ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setFormError(null);
    const result = options.schema.safeParse(options.toInput(values));
    if (!result.success) return showErrors(fieldErrors(result.error));

    setBusy(true);
    try {
      await options.onSubmit(result.data);
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        showErrors(error.fields);
      }
      setFormError(error instanceof ApiError ? error.message : "generic");
    } finally {
      setBusy(false);
    }
  }

  return {
    values,
    set,
    errors: Object.fromEntries(
      Object.entries(errors).map(([name, text]) => [name, errorText(m, text)]),
    ) as Record<string, string | undefined>,
    formError: formError && errorText(m, formError),
    busy,
    formProps: { ref, onSubmit: submit, noValidate: true },
  };
}
