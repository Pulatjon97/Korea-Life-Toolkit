"use client";

import { Check, Globe } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useI18n } from "@/i18n/client";
import { type Locale, LOCALE_NAMES, LOCALES } from "@/i18n/config";
import { cx } from "@/lib/cx";
import { saveLocale, toggleTheme } from "@/lib/preferences";

/**
 * Language and day or night, at the top right of every page. One above the other on a computer, side
 * by side in the narrow bar of a phone.
 */
export function Preferences() {
  return (
    <div className="flex items-center gap-1.5 lg:flex-col lg:items-stretch lg:gap-2">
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
          "inline-flex h-11 w-18 items-center justify-center gap-2 rounded-xl border bg-surface text-sm font-semibold transition-colors hover:border-field",
          open ? "border-field" : "border-rule",
        )}
      >
        <Globe
          size={18}
          aria-hidden
          className={cx("transition-transform duration-500", (open || pending) && "rotate-90")}
        />
        <span aria-hidden>{locale.toUpperCase()}</span>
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

/** How far the knob travels, in pixels: the switch is 56 wide and the knob, with its gaps, 28. */
const TRAVEL = 28;

/** Night on the left, day on the right. Tap it, or slide the knob across. */
function ThemeSwitch() {
  const { m } = useI18n();
  const knob = useRef<HTMLSpanElement>(null);
  const drag = useRef({ startX: 0, from: 0, x: 0, active: false, moved: false });

  function flip(button: HTMLElement) {
    const box = button.getBoundingClientRect();
    toggleTheme({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
  }

  function start(event: React.PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    const from = document.documentElement.dataset.theme === "light" ? TRAVEL : 0;
    drag.current = { startX: event.clientX, from, x: from, active: true, moved: false };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function move(event: React.PointerEvent) {
    const now = drag.current;
    const distance = event.clientX - now.startX;
    if (!now.active || (!now.moved && Math.abs(distance) < 4)) return;
    now.moved = true;
    now.x = Math.min(TRAVEL, Math.max(0, now.from + distance));
    knob.current!.style.transition = "none";
    knob.current!.style.translate = `${now.x}px`;
  }

  function end(event: React.PointerEvent<HTMLButtonElement>) {
    const now = drag.current;
    if (!now.active) return;
    now.active = false;
    if (!now.moved) return; // A tap. The click that follows handles it.
    const side = event.type === "pointerup" && now.x > TRAVEL / 2 ? TRAVEL : 0;
    const target = event.type === "pointerup" ? side : now.from;
    knob.current!.style.transition = "";
    knob.current!.style.translate = `${target}px`;
    if (target !== now.from) flip(event.currentTarget);
  }

  return (
    <button
      type="button"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onClick={(event) => {
        // A slide ends in a click too, and has already done its work. Keys have no `detail`.
        if (drag.current.moved && event.detail !== 0) return;
        knob.current!.style.translate = "";
        flip(event.currentTarget);
      }}
      // The invisible edge keeps it easy to hit with a thumb.
      className="own-colors relative h-7 w-14 shrink-0 cursor-pointer touch-pan-y rounded-full border border-[#8cc4de] bg-[#c9e9f8] transition-colors duration-300 select-none before:absolute before:-inset-x-1 before:-inset-y-2 max-lg:mx-1 lg:self-center dark:border-field dark:bg-[#1c2036]"
    >
      <span
        ref={knob}
        aria-hidden
        className="absolute top-0.5 left-0.5 grid size-5.5 translate-x-7 place-items-center rounded-full bg-white shadow-sm transition-[translate,background-color] duration-300 ease-out dark:translate-x-0 dark:bg-[#343a5c]"
      >
        <span className="col-start-1 row-start-1 transition-opacity duration-300 dark:opacity-0">
          <SunAndCloud />
        </span>
        <span className="col-start-1 row-start-1 opacity-0 transition-opacity duration-300 dark:opacity-100">
          <Crescent />
        </span>
      </span>
      <span className="sr-only dark:hidden">{m.common.nightMode}</span>
      <span className="sr-only hidden dark:block">{m.common.dayMode}</span>
    </button>
  );
}

function SunAndCloud() {
  return (
    <svg viewBox="0 0 32 28" className="h-4 w-4.5 overflow-visible">
      <g>
        <circle cx="20" cy="11" r="5.5" fill="#ffb700" />
        <path
          d="M20 2.6V.8M25.9 5.1l1.3-1.3M28.4 11h1.8M25.9 16.9l1.3 1.3M14.1 5.1l-1.3-1.3"
          stroke="#ffb700"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M8.5 25a5.5 5.5 0 0 1-.6-10.97 7 7 0 0 1 13.2 1.6A4.75 4.75 0 0 1 20.75 25Z"
        fill="#fff"
        stroke="#10111b"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Crescent() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 drop-shadow-[0_0_4px_rgb(255_233_92/0.6)]">
      <path d="M20.5 14.6A9 9 0 1 1 9.4 3.5a7.2 7.2 0 0 0 11.1 11.1Z" fill="#ffe95c" />
    </svg>
  );
}
