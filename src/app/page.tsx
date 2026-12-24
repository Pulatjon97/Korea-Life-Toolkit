import Link from "next/link";
import { redirect } from "next/navigation";
import { DemoButton } from "@/components/auth/auth-forms";
import { Logo } from "@/components/logo";
import { Preferences } from "@/components/preferences";
import { ExampleTimeline } from "@/components/timeline/example";
import { buttonClass } from "@/components/ui/button";
import { getI18n } from "@/i18n/server";
import { getUser } from "@/server/session";

export default async function HomePage() {
  if (await getUser()) redirect("/dashboard");
  const { m } = await getI18n();
  const features = [
    [m.home.transport, m.home.transportText],
    [m.home.dates, m.home.datesText],
    [m.home.bills, m.home.billsText],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-8">
      <header className="flex justify-between gap-4 pt-3 lg:pt-6">
        <Logo compact />
        <div className="flex items-center gap-1.5 lg:items-start lg:gap-4">
          <Link href="/sign-in" className={buttonClass("quiet")}>
            {m.auth.signIn}
          </Link>
          <Preferences />
        </div>
      </header>

      <main>
        <section className="pt-14 pb-12 sm:pt-20 lg:pt-10 lg:pb-14">
          <h1 className="max-w-4xl text-5xl leading-[1.02] tracking-tighter sm:text-7xl lg:text-8xl">
            {m.home.title}
          </h1>
          <p className="mt-6 max-w-xl text-xl text-ink-soft">{m.home.intro}</p>
          <div className="mt-8 flex flex-wrap items-start gap-3">
            <Link href="/sign-up" className={buttonClass()}>
              {m.auth.signUp}
            </Link>
            {process.env.DEMO_MODE === "true" && <DemoButton />}
          </div>
        </section>

        <section aria-label={m.home.exampleLabel}>
          <ExampleTimeline />
          <p className="mt-4 max-w-prose text-sm text-ink-soft">{m.home.exampleNote}</p>
        </section>

        <section className="pt-20 sm:pt-28">
          {features.map(([title, text]) => (
            <div
              key={title}
              className="grid gap-x-12 gap-y-2 border-t border-rule py-8 md:grid-cols-[2fr_3fr] md:py-10"
            >
              <h2 className="text-3xl">{title}</h2>
              <p className="max-w-prose text-lg text-ink-soft">{text}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-rule pt-6 text-sm text-ink-soft">
        <p className="max-w-prose">{m.home.disclaimer}</p>
        <Link href="/privacy" className="link mt-2 inline-flex min-h-11 items-center">
          {m.privacy.title}
        </Link>
      </footer>
    </div>
  );
}
