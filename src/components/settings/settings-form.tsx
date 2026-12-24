"use client";

import { useRouter } from "next/navigation";
import { type deviceSettingsSchema, settingsSchema } from "@/domain/schemas";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { useForm } from "@/components/ui/use-form";

type Props = {
  settings: { name: string; timezone: string; showReminders: boolean };
  timezones: string[];
  schema?: typeof settingsSchema | typeof deviceSettingsSchema;
};

export function SettingsForm({ settings, timezones, schema = settingsSchema }: Props) {
  const { m } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const { values, set, errors, formError, busy, formProps } = useForm({
    initial: settings,
    schema,
    toInput: (form) => form,
    onSubmit: async (input) => {
      await api("PATCH", "/api/settings", input);
      toast({ message: m.settings.saved });
      router.refresh();
    },
  });

  return (
    <form {...formProps} className="max-w-md space-y-5">
      <Field label={m.settings.name} error={errors.name}>
        {(control) => (
          <input
            {...control}
            autoComplete="name"
            maxLength={80}
            value={values.name}
            onChange={(event) => set("name", event.target.value)}
          />
        )}
      </Field>
      <Field label={m.settings.timezone} error={errors.timezone} hint={m.settings.timezoneHint}>
        {(control) => (
          <select
            {...control}
            value={values.timezone}
            onChange={(event) => set("timezone", event.target.value)}
          >
            {timezones.map((zone) => (
              <option key={zone} value={zone}>
                {zone.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        )}
      </Field>
      <div>
        <p className="text-sm font-medium">{m.settings.currency}</p>
        <p className="mt-1">{m.settings.currencyText}</p>
      </div>
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          className="size-5 shrink-0 accent-accent"
          checked={values.showReminders}
          onChange={(event) => set("showReminders", event.target.checked)}
        />
        {m.settings.showReminders}
      </label>
      <FormError>{formError}</FormError>
      <Button type="submit" busy={busy}>
        {m.settings.save}
      </Button>
    </form>
  );
}
