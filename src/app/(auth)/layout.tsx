import Link from "next/link";
import { Logo } from "@/components/logo";
import { Preferences } from "@/components/preferences";
import { ExampleTimeline } from "@/components/timeline/example";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-8">
        <Link href="/" className="inline-flex min-h-11 items-center">
          <Logo />
        </Link>
        <Preferences />
      </header>
      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-16 px-4 pt-6 pb-16 sm:px-8 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <main className="mx-auto w-full max-w-md">{children}</main>
        <aside className="max-lg:hidden">
          <ExampleTimeline small />
        </aside>
      </div>
    </div>
  );
}
