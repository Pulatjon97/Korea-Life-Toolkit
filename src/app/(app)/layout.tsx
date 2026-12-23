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
      {/* No blur below lg: it would trap the fixed tab bar inside the header. */}
      <header className="sticky top-0 z-30 border-b border-rule bg-ground lg:bg-ground/85 lg:backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          <Link href="/dashboard" className="inline-flex min-h-10 items-center justify-self-start">
            <Logo />
          </Link>
          <AppNav />
          <div className="justify-self-end">
            <Preferences />
          </div>
        </div>
      </header>
      <main
        id="main"
        className="mx-auto w-full max-w-6xl min-w-0 px-4 pt-8 pb-44 sm:px-8 lg:pt-12 lg:pb-24"
      >
        {children}
      </main>
    </>
  );
}
