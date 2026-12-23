import type { Metadata } from "next";
import { AddDeadline } from "@/components/deadlines/add-deadline";
import { DeadlineCard } from "@/components/deadlines/deadline-card";
import { FilterChips, FilterTabs } from "@/components/ui/filters";
import { MotionList } from "@/components/ui/motion-list";
import { KoreanTerms } from "@/components/ui/korean-terms";
import { EmptyState, PageHeader } from "@/components/ui/page-header";
import { todayIn } from "@/domain/dates";
import { DEADLINE_KINDS } from "@/domain/deadlines";
import { deadlineQuerySchema } from "@/domain/schemas";
import { readFilters } from "@/lib/search-params";
import { listDeadlines } from "@/server/services/deadlines";
import { sampleTranslator } from "@/i18n/demo";
import { getI18n } from "@/i18n/server";
import { requireUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).m.deadlines.title };
}

const TERMS = [
  { ko: "접수 기간", roman: "jeopsu gigan", key: "registration" },
  { ko: "시험일", roman: "siheomil", key: "examDate" },
  { ko: "수험표", roman: "suheompyo", key: "slip" },
  { ko: "성적 발표", roman: "seongjeok balpyo", key: "results" },
  {
    ko: "사회통합프로그램",
    roman: "sahoe tonghap program",
    key: "kiip",
  },
  { ko: "사전평가", roman: "sajeon pyeongga", key: "levelTest" },
] as const;

export default async function DeadlinesPage({ searchParams }: PageProps<"/deadlines">) {
  const user = await requireUser();
  const { locale, m } = await getI18n();
  const today = todayIn(user.timezone);
  const { when = "upcoming", kind } = readFilters(deadlineQuerySchema, await searchParams);
  const deadlines = (await listDeadlines(user.id, today, { when, kind })).map(
    sampleTranslator(user.email, locale),
  );

  return (
    <>
      <PageHeader title={m.deadlines.title} action={<AddDeadline today={today} floating />}>
        {m.deadlines.intro}
      </PageHeader>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <FilterTabs
          label={m.deadlines.byDate}
          name="when"
          value={when}
          options={[
            { value: "upcoming", label: m.deadlines.upcoming },
            { value: "past", label: m.deadlines.past },
          ]}
        />
        <FilterChips
          label={m.filters.type}
          name="kind"
          value={kind ?? ""}
          options={[
            { value: "", label: m.common.all },
            ...DEADLINE_KINDS.map((value) => ({ value, label: m.kinds[value] })),
          ]}
        />
      </div>

      {deadlines.length === 0 ? (
        <div className="mt-6">
          <EmptyState title={when === "past" ? m.deadlines.noPast : m.deadlines.noUpcoming}>
            {when === "past" ? m.deadlines.noPastText : m.deadlines.noUpcomingText}
          </EmptyState>
        </div>
      ) : (
        <MotionList as="div" className="relative mt-2">
          {deadlines.map((deadline) => (
            <DeadlineCard key={deadline.id} deadline={deadline} today={today} />
          ))}
        </MotionList>
      )}

      {locale !== "ko" && (
        <KoreanTerms
          title={m.deadlines.termsTitle}
          terms={TERMS.map(({ key, ...term }) => ({ ...term, meaning: m.deadlines.terms[key] }))}
        />
      )}
    </>
  );
}
