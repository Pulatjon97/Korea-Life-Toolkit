import type { Metadata } from "next";
import { AddBill } from "@/components/bills/add-bill";
import { BillRow } from "@/components/bills/bill-row";
import { FilterTabs } from "@/components/ui/filters";
import { MotionList } from "@/components/ui/motion-list";
import { KoreanTerms } from "@/components/ui/korean-terms";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { BILL_STATUSES } from "@/domain/bills";
import { todayIn } from "@/domain/dates";
import { billQuerySchema } from "@/domain/schemas";
import { readFilters } from "@/lib/search-params";
import { listBills } from "@/server/services/bills";
import { sampleTranslator } from "@/i18n/demo";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).m.bills.title };
}

const TERMS = [
  { ko: "납부기한", roman: "napbu gihan", key: "dueDate" },
  { ko: "관리비", roman: "gwallibi", key: "maintenance" },
  { ko: "전기요금", roman: "jeongi yogeum", key: "electricity" },
  { ko: "도시가스", roman: "dosi gaseu", key: "gas" },
  { ko: "건강보험료", roman: "geongang boheomnyo", key: "insurance" },
  { ko: "연체료", roman: "yeoncheryo", key: "lateFee" },
] as const;

export default async function BillsPage({ searchParams }: PageProps<"/bills">) {
  const user = await requireUser();
  const { locale, m } = await getI18n();
  const today = todayIn(user.timezone);
  const { status = "UPCOMING" } = readFilters(billQuerySchema, await searchParams);
  const all = (await listBills(user.id, today)).map(sampleTranslator(user.email, locale));
  const count = (value: typeof status) => all.filter((bill) => bill.status === value).length;
  const bills = all.filter((bill) => bill.status === status);
  if (status === "PAID") bills.reverse();

  return (
    <>
      <PageHeader title={m.bills.title} action={<AddBill floating />}>
        {m.bills.intro}
      </PageHeader>

      <FilterTabs
        label={m.bills.byStatus}
        name="status"
        value={status}
        options={BILL_STATUSES.map((value) => ({
          value,
          label: m.bills.status[value],
          count: count(value),
        }))}
      />

      {bills.length === 0 ? (
        <div className="mt-6">
          <EmptyState title={m.bills.empty[status].title}>{m.bills.empty[status].text}</EmptyState>
        </div>
      ) : (
        <MotionList className="relative mt-4">
          {bills.map((bill) => (
            <BillRow key={bill.id} bill={bill} today={today} timezone={user.timezone} />
          ))}
        </MotionList>
      )}

      {locale !== "ko" && (
        <KoreanTerms
          title={m.bills.termsTitle}
          terms={TERMS.map(({ key, ...term }) => ({ ...term, meaning: m.bills.terms[key] }))}
        />
      )}
    </>
  );
}
