"use client";

import Link from "next/link";
import type { IsoMonth } from "@/domain/dates";
import type { CategoryTotal } from "@/domain/expenses";
import { formatKrw } from "@/domain/money";
import { useI18n } from "@/i18n/client";

type Props = { categories: CategoryTotal[]; month: IsoMonth };

/** A real table with a bar in it. Each category opens the rides behind its total. */
export function CategoryBars({ categories, month }: Props) {
  const { m } = useI18n();
  const largest = Math.max(...categories.map((item) => item.totalKrw));
  return (
    <table className="w-full">
      <caption className="sr-only">{m.report.tableCaption}</caption>
      <thead className="sr-only">
        <tr>
          <th scope="col">{m.filters.category}</th>
          <th scope="col">{m.report.share}</th>
          <th scope="col">{m.report.total}</th>
        </tr>
      </thead>
      <tbody>
        {categories.map((item, index) => (
          <tr key={item.category} className="group relative">
            <th scope="row" className="w-28 py-2.5 pr-3 text-left font-normal">
              <Link
                href={`/expenses?month=${month}&category=${item.category}`}
                className="underline-offset-4 group-hover:text-accent group-hover:underline before:absolute before:inset-0"
              >
                {m.categories[item.category]}
              </Link>
            </th>
            <td className="py-2.5">
              <span className="flex items-center gap-2.5 pr-12">
                <span
                  aria-hidden
                  className="block h-2.5 min-w-1 shrink-0 rounded-full bg-accent-soft transition-[width,background-color] duration-500 ease-out group-hover:bg-accent"
                  style={{ width: `${(item.totalKrw / largest) * 100}%` }}
                >
                  <span
                    className="grow-x block h-full rounded-full bg-accent"
                    style={{ animationDelay: `${index * 60}ms` }}
                  />
                </span>
                <span className="tnum text-sm text-ink-soft">{Math.round(item.share * 100)}%</span>
              </span>
            </td>
            <td className="tnum w-24 py-2.5 pl-3 text-right font-medium">
              {formatKrw(item.totalKrw)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
