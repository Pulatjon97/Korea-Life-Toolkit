import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import {
  DEFAULT_THEME,
  isTheme,
  LOCALE_COOKIE,
  pickLocale,
  type Theme,
  THEME_COOKIE,
} from "./config";
import { formatters } from "./format";
import { messages } from "./messages";

/** Words (`m`) and date formats (`f`) for pages and layouts, read once per request. */
export const getI18n = cache(async () => {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = pickLocale(saved, (await headers()).get("accept-language"));
  return { locale, m: messages[locale], f: formatters(locale) };
});

export async function getTheme(): Promise<Theme> {
  const saved = (await cookies()).get(THEME_COOKIE)?.value;
  return isTheme(saved) ? saved : DEFAULT_THEME;
}
