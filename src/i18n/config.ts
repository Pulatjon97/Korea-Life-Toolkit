/**
 * Languages and preferences. No framework here, so pages, components, route handlers and tests can
 * all use it.
 */
export const LOCALES = ["en", "ko", "uz", "ru"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Each language in its own words, so people can find theirs whatever is on screen. */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  ko: "한국어",
  uz: "Oʻzbekcha",
  ru: "Русский",
};

export const LOCALE_COOKIE = "locale";
export const THEME_COOKIE = "theme";

export type Theme = "light" | "dark";
/** The design was drawn at night, so that is what people see until they choose. */
export const DEFAULT_THEME: Theme = "dark";
export const THEME_COLORS: Record<Theme, string> = { light: "#f7f7fb", dark: "#0a0b12" };

export const isLocale = (value: unknown): value is Locale =>
  (LOCALES as readonly unknown[]).includes(value);

export const isTheme = (value: unknown): value is Theme => value === "light" || value === "dark";

/** The saved choice, or else the first language the browser asks for that we have. */
export function pickLocale(saved?: string | null, acceptLanguage?: string | null): Locale {
  if (isLocale(saved)) return saved;
  const wanted = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((param) => param.trim().startsWith("q="));
      return { language: tag.split("-")[0].toLowerCase(), q: q ? Number(q.trim().slice(2)) : 1 };
    })
    .filter(({ q }) => q > 0)
    .sort((a, b) => b.q - a.q);
  for (const { language } of wanted) if (isLocale(language)) return language;
  return DEFAULT_LOCALE;
}

/** For code that has a plain Request, such as route handlers and auth callbacks. */
export function localeOf(headers: Headers): Locale {
  const saved = headers.get("cookie")?.match(/(?:^|;\s*)locale=([^;]*)/)?.[1];
  return pickLocale(saved, headers.get("accept-language"));
}
