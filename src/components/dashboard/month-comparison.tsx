"use client";

import { formatKrw } from "@/domain/money";
import { useI18n } from "@/i18n/client";
import type { MonthlyReport } from "@/server/services/summary";

type Props = { report: MonthlyReport; inProgress: boolean };

/** While a month is still running, it says so, because a part month always looks cheaper. */
export function MonthComparison({ report, inProgress }: Props) {
  const { m, f } = useI18n();
  const { comparison, previous, totalKrw } = report;
  const month = f.monthName(previous.month);
  if (previous.totalKrw === 0) {
    return <>{totalKrw === 0 ? m.report.nothingAtAll : m.report.nothingBefore(month)}</>;
  }
  if (comparison.differenceKrw === 0) return <>{m.report.same(month)}</>;
  const { before, after } = m.report.comparison({
    more: comparison.differenceKrw > 0,
    month,
    inProgress,
    percent: Math.abs(comparison.percent!),
  });
  return (
    <>
      {before}
      <strong className="tnum text-ink">{formatKrw(Math.abs(comparison.differenceKrw))}</strong>
      {after}
    </>
  );
}
