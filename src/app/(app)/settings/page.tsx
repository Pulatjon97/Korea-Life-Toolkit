import type { Metadata } from "next";
import Link from "next/link";
import {
  ChangePassword,
  DeleteAccount,
  SignOutButton,
} from "@/components/settings/account-actions";
import { SettingsForm } from "@/components/settings/settings-form";
import { PageHeader } from "@/components/ui/page-header";
import { DEFAULT_TIMEZONE } from "@/domain/dates";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).m.settings.title };
}

const section = "grid gap-x-10 gap-y-5 border-t border-rule py-8 lg:grid-cols-[14rem_1fr]";

export default async function SettingsPage() {
  const { name, email, timezone, showReminders } = await requireUser();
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
        <SettingsForm settings={{ name, timezone, showReminders }} timezones={timezones} />
      </section>
      <section aria-labelledby="account" className={section}>
        <h2 id="account" className="text-xl">
          {m.settings.account}
        </h2>
        <div>
          <p className="mb-4 wrap-anywhere">
            {m.settings.signedInAs} <strong>{email}</strong>
          </p>
          <div className="flex flex-wrap gap-3">
            <SignOutButton />
            <ChangePassword />
          </div>
        </div>
      </section>
      <section aria-labelledby="data" className={section}>
        <h2 id="data" className="text-xl">
          {m.settings.data}
        </h2>
        <div>
          <p className="mb-4 max-w-prose">
            {m.privacyLink.before}
            <Link href="/privacy" className="link">
              {m.privacyLink.link}
            </Link>
            {m.privacyLink.after} {m.settings.deleteErases}
          </p>
          <DeleteAccount />
        </div>
      </section>
    </>
  );
}
