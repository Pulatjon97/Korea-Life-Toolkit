import { ChevronDown } from "lucide-react";

export type Term = { ko: string; roman: string; meaning: string };

/** Words to recognise when an official page is only in Korean. */
export function KoreanTerms({ terms, title }: { terms: Term[]; title: string }) {
  return (
    <details className="group mt-12 border-t border-rule">
      <summary className="flex min-h-14 list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown
          size={20}
          aria-hidden
          className="shrink-0 transition-transform duration-300 group-open:rotate-180"
        />
      </summary>
      <dl className="grid gap-x-10 gap-y-4 pb-6 sm:grid-cols-2">
        {terms.map((term) => (
          <div key={term.ko}>
            <dt>
              <span lang="ko" className="text-lg font-medium">
                {term.ko}
              </span>{" "}
              <span className="text-sm text-ink-soft">{term.roman}</span>
            </dt>
            <dd className="text-sm">{term.meaning}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
