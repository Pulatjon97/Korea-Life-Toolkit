"use client";

import { createContext, useContext, useMemo } from "react";
import { DEFAULT_LOCALE, type Locale } from "./config";
import { formatters } from "./format";
import { messages } from "./messages";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

/** Words (`m`) and date formats (`f`) for client components. */
export function useI18n() {
  const locale = useContext(LocaleContext);
  return useMemo(() => ({ locale, m: messages[locale], f: formatters(locale) }), [locale]);
}
