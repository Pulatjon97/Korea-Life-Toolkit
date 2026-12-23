"use client";

import { Check, Globe, Moon, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import { type Locale, LOCALE_NAMES, LOCALES } from "@/i18n/config";
import { cx } from "@/lib/cx";
import { saveLocale, toggleTheme } from "@/lib/preferences";

/** Language and day or night. Sits at the top right of every page. */
export function Preferences() {
  return (
    <div className="flex items-center gap-1.5">
      <LanguageMenu />
      <ThemeSwitch />
    </div>
  );
}

function LanguageMenu() {
  const router = useRouter();
  const { locale, m } = useI18n();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    root.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (!open) return;
    const items = [...root.current!.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
    const index = items.indexOf(document.activeElement as HTMLElement);
    const target = {
      ArrowDown: items[(index + 1) % items.length],
      ArrowUp: items[(index - 1 + items.length) % items.length],
      Home: items[0],
      End: items[items.length - 1],
    }[event.key];
    if (target) {
      event.preventDefault();
      target.focus();
    } else if (event.key === "Escape") {
      close();
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-busy={pending || undefined}
        aria-label={`${m.common.language}: ${LOCALE_NAMES[locale]}`}
        onClick={() => setOpen(!open)}
        className={cx(
          "inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-lg px-2.5 text-sm font-medium transition-colors hover:bg-ink/7",
          open && "bg-ink/7",
        )}
      >
        <Globe
          size={18}
          aria-hidden
          className={cx("transition-transform duration-500", (open || pending) && "rotate-90")}
        />
        <span aria-hidden className="max-sm:hidden">
          {LOCALE_NAMES[locale]}
        </span>
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={m.common.language}
          className="menu-in absolute top-full right-0 z-50 mt-2 w-44 rounded-lg border border-rule bg-surface p-1 shadow-[0_12px_32px_-12px_rgb(8_15_35/0.45)]"
        >
          {LOCALES.map((value) => (
            <button
              key={value}
              type="button"
              role="menuitemradio"
              aria-checked={value === locale}
              tabIndex={-1}
              lang={value}
              onClick={() => {
                close();
                if (value === locale) return;
                saveLocale(value as Locale);
                startTransition(() => router.refresh());
              }}
              className="flex min-h-11 w-full items-center justify-between rounded-md px-3 text-left hover:bg-accent-wash aria-checked:font-semibold"
            >
              {LOCALE_NAMES[value]}
              {value === locale && <Check size={17} aria-hidden className="text-accent" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Both labels are in the page and CSS shows the right one. The server can't know whether a device
 * is set to dark, so this avoids a switch in the wrong position on the first paint.
 */
function ThemeSwitch() {
  const { m } = useI18n();
  return (
    <button
      type="button"
      onClick={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        toggleTheme({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
      }}
      className="inline-flex h-10 items-center rounded-full"
    >
      <span
        aria-hidden
        className="relative block h-7 w-13 rounded-full bg-accent-soft transition-colors duration-300"
      >
        <span className="absolute top-0.5 left-0.5 flex size-6 items-center justify-center rounded-full bg-surface text-ink transition-transform duration-300 ease-out dark:translate-x-6">
          <Sun size={14} className="dark:hidden" />
          <Moon size={14} className="hidden dark:block" />
        </span>
      </span>
      <span className="sr-only dark:hidden">{m.common.nightMode}</span>
      <span className="sr-only hidden dark:block">{m.common.dayMode}</span>
    </button>
  );
}
