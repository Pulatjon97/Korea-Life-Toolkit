"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { addMonths, type IsoMonth } from "@/domain/dates";
import { useI18n } from "@/i18n/client";
import { cx } from "@/lib/cx";
import { useIndicator } from "./use-indicator";

/** Filters live in the URL, so a filtered view can be bookmarked and survives a refresh. */
function useFilterHref() {
  const pathname = usePathname();
  const params = useSearchParams();
  return (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete("page");
    const query = next.toString();
    return query ? `${pathname}?${query}` : pathname;
  };
}

const step =
  "inline-flex size-11 items-center justify-center rounded-full border border-rule bg-surface text-ink transition-[border-color,scale] hover:border-field active:scale-92";

export function MonthPicker({ month }: { month: IsoMonth }) {
  const { m, f } = useI18n();
  const href = useFilterHref();
  return (
    <nav aria-label={m.filters.month} className="flex items-center gap-2">
      <Link
        href={href("month", addMonths(month, -1))}
        aria-label={m.filters.previousMonth(f.month(addMonths(month, -1)))}
        className={step}
        scroll={false}
      >
        <ChevronLeft size={20} aria-hidden />
      </Link>
      <span
        aria-live="polite"
        className="min-w-36 text-center text-base font-medium first-letter:uppercase"
      >
        {f.month(month)}
      </span>
      <Link
        href={href("month", addMonths(month, 1))}
        aria-label={m.filters.nextMonth(f.month(addMonths(month, 1)))}
        className={step}
        scroll={false}
      >
        <ChevronRight size={20} aria-hidden />
      </Link>
    </nav>
  );
}

type Option = { value: string; label: string };

type FilterProps = {
  label: string;
  name: string;
  value: string;
  options: (Option & { count?: number })[];
};

/** Choices in a row that scrolls sideways on a phone. For filters with many short names. */
export function FilterChips({ label, name, value, options }: FilterProps) {
  const href = useFilterHref();
  return (
    <nav
      aria-label={label}
      className="-mx-4 flex max-w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
    >
      {options.map((option) => {
        const current = option.value === value;
        return (
          <Link
            key={option.value}
            href={href(name, option.value)}
            aria-current={current ? "page" : undefined}
            scroll={false}
            className={cx(
              "inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-[background-color,border-color,color,scale] duration-200 active:scale-96",
              current
                ? "border-ink bg-ink text-ground"
                : "border-rule bg-surface text-ink-soft hover:border-field hover:text-ink",
            )}
          >
            {option.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Two or three views of the same list, with a marker that slides to the one on screen. */
export function FilterTabs({ label, name, value, options }: FilterProps) {
  const href = useFilterHref();
  const list = useIndicator<HTMLElement>(value);
  return (
    <nav
      ref={list}
      aria-label={label}
      className="relative flex w-fit max-w-full overflow-x-auto rounded-xl bg-ink/7 p-1 [scrollbar-width:none]"
    >
      <span
        aria-hidden
        data-indicator
        className="absolute top-0 left-0 h-(--height) rounded-lg bg-surface dark:bg-ink/15 opacity-0 transition-[transform,width] duration-300 ease-out"
      />
      {options.map((option) => {
        const current = option.value === value;
        return (
          <Link
            key={option.value}
            href={href(name, option.value)}
            aria-current={current ? "page" : undefined}
            scroll={false}
            className={cx(
              "relative flex min-h-10 items-center gap-2 rounded-lg px-4 font-medium whitespace-nowrap -outline-offset-2 transition-colors sm:px-5",
              current ? "text-ink" : "text-ink-soft hover:text-ink",
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span className="tnum font-normal text-ink-soft">{option.count}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
