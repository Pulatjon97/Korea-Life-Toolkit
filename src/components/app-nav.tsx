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

/** One list: a tab bar at the bottom on phones and tablets, a rail of icons on a computer. */
export function AppNav() {
  const { m } = useI18n();
  const pathname = usePathname();
  const list = useIndicator<HTMLUListElement>(pathname);
  return (
    <nav
      aria-label={m.nav.main}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-surface px-2 pb-[env(safe-area-inset-bottom)] lg:static lg:border-0 lg:bg-transparent lg:p-0"
    >
      <ul
        ref={list}
        className="relative mx-auto grid max-w-xl grid-cols-5 lg:flex lg:flex-col lg:gap-2.5"
      >
        <li
          aria-hidden
          data-indicator
          className="glow-fill absolute top-0 left-0 h-0.5 rounded-full opacity-0 transition-[transform,width] duration-300 ease-out lg:h-(--height) lg:rounded-xl"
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
                  "group relative flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl text-xs font-medium whitespace-nowrap -outline-offset-2 transition-colors max-[24rem]:text-[0.6875rem] lg:size-12 lg:min-h-0",
                  current ? "text-ink lg:text-on-glow" : "text-ink-soft hover:text-ink",
                )}
              >
                <Icon size={21} aria-hidden />
                <span className="lg:pointer-events-none lg:absolute lg:left-full lg:ml-3 lg:-translate-x-1 lg:rounded-lg lg:bg-ink lg:px-3 lg:py-1.5 lg:text-sm lg:text-ground lg:opacity-0 lg:transition-[opacity,translate] lg:duration-150 lg:group-hover:translate-x-0 lg:group-hover:opacity-100 lg:group-focus-visible:translate-x-0 lg:group-focus-visible:opacity-100">
                  {m.nav[label]}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
