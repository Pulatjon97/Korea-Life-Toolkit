import Link from "next/link";
import { AppNav } from "@/components/app-nav";
import { Logo } from "@/components/logo";
import { Preferences } from "@/components/preferences";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/session";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireUser();
  const { m } = await getI18n();
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-3 font-medium text-surface focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {m.common.skip}
      </a>
      {/* A bar across the top on a phone. On a computer it splits into the two sides. */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-rule bg-ground px-4 sm:px-8 lg:contents">
        <div className="lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-21 lg:flex-col lg:items-center lg:justify-between lg:border-r lg:border-rule lg:bg-ground lg:py-6">
          <Link href="/dashboard" className="inline-flex min-h-10 items-center">
            <Logo rail />
          </Link>
          <AppNav />
          {/* Balances the logo, so the menu sits in the middle. */}
          <span className="max-lg:hidden lg:h-10" />
        </div>
        <div className="lg:fixed lg:top-6 lg:right-6 lg:z-30">
          <Preferences />
        </div>
      </header>
      <div className="lg:pr-30 lg:pl-21">
        <main
          id="main"
          className="mx-auto w-full max-w-6xl min-w-0 px-4 pt-8 pb-44 sm:px-8 lg:pt-7 lg:pr-0 lg:pl-10 lg:pb-24"
        >
          {children}
        </main>
      </div>
    </>
  );
}
