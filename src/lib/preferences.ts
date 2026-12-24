import {
  DEFAULT_THEME,
  type Locale,
  LOCALE_COOKIE,
  type Theme,
  THEME_COLORS,
  THEME_COOKIE,
} from "@/i18n/config";
import { prefersStill } from "./motion";

const ONE_YEAR = 31_536_000;

/** Cookies rather than localStorage, so the server can send the right page the first time. */
function save(name: string, value: string) {
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${name}=${value}; path=/; max-age=${ONE_YEAR}; samesite=lax${secure}`;
}

export const saveLocale = (locale: Locale) => save(LOCALE_COOKIE, locale);

/** A little longer than `--sky-time` in globals.css. */
const TURN_MS = 3900;
let turning: ReturnType<typeof setTimeout> | undefined;

/**
 * Switches between day and night, starting from what is on screen now. The sky turns slowly, and the
 * sun or the moon climbs up to `target`, the middle of the switch.
 */
export function toggleTheme(target?: { x: number; y: number }): Theme {
  const root = document.documentElement;
  const current = root.dataset.theme ?? DEFAULT_THEME;
  const next: Theme = current === "dark" ? "light" : "dark";
  save(THEME_COOKIE, next);

  if (target && !prefersStill()) {
    root.style.setProperty("--switch-x", `${target.x}px`);
    root.style.setProperty("--switch-y", `${target.y}px`);
    root.dataset.turning = next;
    clearTimeout(turning);
    turning = setTimeout(() => delete root.dataset.turning, TURN_MS);
  }
  root.dataset.theme = next;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[next]);
  return next;
}
