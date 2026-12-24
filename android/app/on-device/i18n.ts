import { DEFAULT_THEME, isTheme, LOCALE_COOKIE, pickLocale, THEME_COOKIE } from "@/i18n/config";
import { formatters } from "@/i18n/format";
import { messages } from "@/i18n/messages";

const cookie = (name: string) =>
  document.cookie
    .split("; ")
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);

/** The language chosen in the app, or else the device's own. */
export const getLocale = () => pickLocale(cookie(LOCALE_COOKIE), navigator.languages.join(","));

export async function getI18n() {
  const locale = getLocale();
  return { locale, m: messages[locale], f: formatters(locale) };
}

export async function getTheme() {
  const saved = cookie(THEME_COOKIE);
  return isTheme(saved) ? saved : DEFAULT_THEME;
}
