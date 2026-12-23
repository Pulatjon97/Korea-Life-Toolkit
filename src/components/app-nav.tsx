"use client";

import { CalendarDays, House, ReceiptText, Settings, TrainFront } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useIndicator } from "@/components/ui/use-indicator";
import { useI18n } from "@/i18n/client";
import { cx } from "@/lib/cx";

const items = [
  { href: "/dashboard", label: "dashboard", icon: House },
  { href: "/expenses", label: "expenses", icon: TrainFront, also: "/reports" },
  { href: "/deadlines", label: "deadlines", icon: CalendarDays },
  { href: "/bills", label: "bills", icon: ReceiptText },
  { href: "/settings", label: "settings", icon: Settings },
] as const;

/** One list: a tab bar at the bottom on phones and tablets, part of the top bar on a computer. */
export function AppNav() {
  const { m } = useI18n();
  const pathname = usePathname();
  const list = useIndicator<HTMLUListElement>(pathname);
  return (
    <nav
      aria-label={m.nav.main}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-surface px-2 pb-[env(safe-area-inset-bottom)] lg:static lg:border-0 lg:bg-transparent lg:p-0"
    >
      <ul ref={list} className="relative mx-auto grid max-w-xl grid-cols-5 lg:flex">
        <li
          aria-hidden
          data-indicator
          className="absolute top-0 left-0 h-0.5 rounded-full bg-accent opacity-0 transition-[transform,width] duration-300 ease-out lg:h-full lg:rounded-lg lg:bg-ink/7"
        />
        {items.map((item) => {
          const { href, label, icon: Icon } = item;
          const current =
            pathname.startsWith(href) || ("also" in item && pathname.startsWith(item.also));
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cx(
                  "relative flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium whitespace-nowrap -outline-offset-2 transition-colors max-[24rem]:text-[0.6875rem] lg:min-h-10 lg:flex-row lg:gap-2 lg:px-3.5 lg:text-[0.9375rem]",
                  current ? "text-accent lg:text-ink" : "text-ink-soft hover:text-ink",
                )}
              >
                <Icon aria-hidden className="size-5.25 lg:size-4.5 lg:max-xl:hidden" />
                {m.nav[label]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
