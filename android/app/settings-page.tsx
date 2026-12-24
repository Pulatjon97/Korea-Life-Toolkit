import { SettingsForm } from "@/components/settings/settings-form";
import { PageHeader } from "@/components/ui/page-header";
import { DEFAULT_TIMEZONE } from "@/domain/dates";
import { deviceSettingsSchema } from "@/domain/schemas";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/session";
import { EraseButton } from "./erase-button";

const section = "grid gap-x-10 gap-y-5 border-t border-rule py-8 lg:grid-cols-[14rem_1fr]";

/** Like the website's, without the account: there is nothing to sign in to. */
export default async function SettingsPage() {
  const { name, timezone, showReminders } = await requireUser();
  const { m } = await getI18n();
  const timezones = [
    ...new Set([DEFAULT_TIMEZONE, timezone, ...Intl.supportedValuesOf("timeZone")]),
  ];
  return (
    <>
      <PageHeader title={m.settings.title} />
      <section aria-labelledby="profile" className={section}>
        <h2 id="profile" className="text-xl">
          {m.settings.profile}
        </h2>
        <SettingsForm
          settings={{ name, timezone, showReminders }}
          timezones={timezones}
          schema={deviceSettingsSchema}
        />
      </section>
      <section aria-labelledby="data" className={section}>
        <h2 id="data" className="text-xl">
          {m.settings.data}
        </h2>
        <div>
          <p className="mb-4 max-w-prose">{m.device.text}</p>
          <EraseButton />
        </div>
      </section>
    </>
  );
}
