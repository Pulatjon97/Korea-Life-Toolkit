"use client";

import Link from "next/link";
import { useState } from "react";
import type { IsoMonth } from "@/domain/dates";
import type { ExpenseCategory } from "@/domain/expenses";
import { formatKrw } from "@/domain/money";
import { useI18n } from "@/i18n/client";
import { cx } from "@/lib/cx";

type Point = { month: IsoMonth; totalKrw: number };
type Props = { points: Point[]; current: IsoMonth; category?: ExpenseCategory };

/** Rounds up to 1, 2, 2.5 or 5 times a power of ten, so the axis has clean numbers. */
export function niceCeiling(value: number): number {
  if (value <= 0) return 10_000;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((candidate) => candidate * power >= value)!;
  return step * power;
}

/** Monthly totals as columns. Hover or focus for an amount, choose one to open that month. */
export function TrendChart({ points, current, category }: Props) {
  const { m, f } = useI18n();
  const [active, setActive] = useState<IsoMonth | null>(null);
  const max = niceCeiling(Math.max(...points.map((point) => point.totalKrw)));

  return (
    <figure>
      <div className="flex gap-3 pt-7" onMouseLeave={() => setActive(null)}>
        <div
          aria-hidden
          className="tnum flex h-52 flex-col justify-between text-right text-xs whitespace-nowrap text-ink-soft"
        >
          {[max, max / 2, 0].map((tick) => (
            <span key={tick} className="-my-2.5 leading-5">
              {f.krwCompact(tick)}
            </span>
          ))}
        </div>
        <ul className="relative flex h-52 flex-1 bg-[linear-gradient(var(--color-rule),var(--color-rule)),linear-gradient(var(--color-rule),var(--color-rule)),linear-gradient(var(--color-field),var(--color-field))] bg-size-[100%_1px] bg-position-[0_0,0_50%,0_100%] bg-no-repeat">
          {points.map((point, index) => {
            const isCurrent = point.month === current;
            const isShown = active ? active === point.month : isCurrent;
            return (
              <li key={point.month} className="flex-1">
                <Link
                  href={`/reports?month=${point.month}${category ? `&category=${category}` : ""}`}
                  scroll={false}
                  aria-label={`${f.month(point.month)}: ${formatKrw(point.totalKrw)}`}
                  aria-current={isCurrent ? "page" : undefined}
                  onMouseEnter={() => setActive(point.month)}
                  onFocus={() => setActive(point.month)}
                  onBlur={() => setActive(null)}
                  className="relative flex h-full w-full items-end justify-center rounded-md"
                >
                  <span
                    className={cx(
                      "relative block w-3/5 max-w-12 rounded-t-md transition-[height,background-color] duration-500 ease-out",
                      isShown
                        ? "bg-linear-to-t from-glow-1 to-glow-2"
                        : "bg-linear-to-t from-ink/12 to-ink/20",
                    )}
                    style={{ height: `${(point.totalKrw / max) * 100}%` }}
                  >
                    <span
                      className="grow-y absolute inset-0 rounded-t-md [background-image:inherit]"
                      style={{ animationDelay: `${index * 50}ms` }}
                    />
                    {isShown && (
                      <span className="swap-in tnum absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 text-sm font-semibold whitespace-nowrap">
                        {formatKrw(point.totalKrw)}
                      </span>
                    )}
                  </span>
                </Link>
                <span
                  aria-hidden
                  className={cx(
                    "mt-2 block text-center text-sm",
                    isCurrent ? "font-semibold" : "text-ink-soft",
                  )}
                >
                  {f.monthShort(point.month)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <figcaption className="sr-only">
        {m.report.chartCaption(f.month(points[0].month), f.month(points[points.length - 1].month))}
      </figcaption>
      <div className="h-8" />
    </figure>
  );
}
