import { type Locale, LOCALE_COOKIE, type Theme, THEME_COLORS, THEME_COOKIE } from "@/i18n/config";
import { prefersStill } from "./motion";

const ONE_YEAR = 31_536_000;

/** Cookies rather than localStorage, so the server can send the right page the first time. */
function save(name: string, value: string) {
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${name}=${value}; path=/; max-age=${ONE_YEAR}; samesite=lax${secure}`;
}

export const saveLocale = (locale: Locale) => save(LOCALE_COOKIE, locale);

/**
 * Switches between day and night, starting from what is on screen now. Where the browser can, the
 * new theme spreads out from `origin`, the middle of the button that was pressed.
 */
export function toggleTheme(origin?: { x: number; y: number }): Theme {
  const root = document.documentElement;
  const current =
    root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const next: Theme = current === "dark" ? "light" : "dark";
  save(THEME_COOKIE, next);

  const apply = () => {
    root.dataset.theme = next;
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
      meta.setAttribute("content", THEME_COLORS[next]);
    }
  };
  if (!origin || !document.startViewTransition || prefersStill()) {
    apply();
    return next;
  }
  root.style.setProperty("--reveal-x", `${origin.x}px`);
  root.style.setProperty("--reveal-y", `${origin.y}px`);
  document.startViewTransition(apply);
  return next;
}
