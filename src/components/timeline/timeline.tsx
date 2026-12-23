"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, dDay, type IsoDate } from "@/domain/dates";
import type { Stop } from "@/domain/route";
import { useI18n } from "@/i18n/client";
import { cx } from "@/lib/cx";
import { prefersStill } from "@/lib/motion";
import { buildScale, type Mark } from "./scale";

const AUTOPLAY_MS = 2600;
const HOVER_REACH = 5;

const tone = (stop: Stop) => (stop.overdue ? "alert" : stop.type === "bill" ? "bill" : "date");
const TEXT = { alert: "text-panel-alert", bill: "text-panel-bill", date: "text-panel-date" };
const FILL = { alert: "bg-panel-alert", bill: "bg-panel-bill", date: "bg-panel-date" };

type Props = {
  stops: Stop[];
  today: IsoDate;
  title?: string;
  /** Steps through the stops by itself until someone touches it. For the example. */
  autoPlay?: boolean;
  /** A little shorter, for the side of the sign-in page. */
  small?: boolean;
};

/**
 * The next 60 days, drawn to scale. Move along the ruler, or choose a stop from the list, and the
 * large text says what that day holds. The ruler is a second way to reach the list, so screen
 * readers get the list alone.
 */
export function Timeline({ stops, today, title, autoPlay, small }: Props) {
  const { m, f } = useI18n();
  const scale = useMemo(() => buildScale(stops, today), [stops, today]);
  const { marks, days, percent, place, dayAt } = scale;
  const [chosen, setChosen] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const active = chosen ?? marks[0]?.day ?? 0;
  const onDay = marks.filter((mark) => mark.day === active);
  const date = addDays(today, active);
  const list = useRef<HTMLOListElement>(null);

  // Every place the arrows stop at, in order: each day with something on it, and today.
  const places = useMemo(
    () => [...new Set([...marks.map((mark) => mark.day), 0])].sort((a, b) => a - b),
    [marks],
  );
  const previous = places.findLast((day) => day < active);
  const next = places.find((day) => day > active);

  function choose(day: number) {
    setTouched(true);
    setChosen(day);
  }

  useEffect(() => {
    if (!autoPlay || touched || prefersStill()) return;
    const timer = setInterval(
      () =>
        setChosen((current) => {
          const from = current ?? places[0];
          return places.find((day) => day > from) ?? places[0];
        }),
      AUTOPLAY_MS,
    );
    return () => clearInterval(timer);
  }, [autoPlay, touched, places]);

  // Keep the chosen stop in view inside its own strip, without moving the page.
  useEffect(() => {
    const strip = list.current;
    const item = strip?.querySelector<HTMLElement>('[data-active="true"]');
    if (!strip?.scrollTo || !item) return;
    const left = item.offsetLeft - (strip.clientWidth - item.clientWidth) / 2;
    strip.scrollTo({ left, behavior: prefersStill() ? "auto" : "smooth" });
  }, [active]);

  function scrub(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" && event.type === "pointermove" && !event.buttons) return;
    const box = event.currentTarget.getBoundingClientRect();
    const day = dayAt((event.clientX - box.left) / box.width);
    if (day !== chosen || !touched) choose(day);
  }

  return (
    <div className="rounded-2xl bg-panel text-on-panel [--color-accent:var(--color-panel-date)]">
      <div className={cx("px-5 pt-5 sm:px-8 sm:pt-7", small && "sm:px-7")}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          {title && (
            <h2 id="ahead" className="text-lg font-medium text-on-panel-soft">
              {title}
            </h2>
          )}
          <Key />
        </div>

        <div className="mt-5 sm:mt-7">
          <div className={cx("min-w-0", small ? "min-h-40" : "min-h-40 sm:min-h-36")}>
            <p
              key={active}
              aria-hidden
              className={cx(
                "swap-in tnum leading-none font-semibold tracking-tighter",
                small ? "text-6xl" : "text-6xl sm:text-8xl",
                onDay[0] ? TEXT[tone(onDay[0])] : "text-on-panel",
              )}
            >
              {active === 0 ? m.route.today : dDay(today, date)}
            </p>
            <div aria-hidden className="mt-3 sm:mt-4">
              {onDay.length > 0 ? (
                onDay.map((mark) => (
                  <p key={mark.key} className="flex flex-wrap items-baseline gap-x-3">
                    <span className="text-lg font-medium wrap-anywhere sm:text-xl">
                      {mark.title}
                    </span>
                    <span className="text-sm text-on-panel-soft">{describe(mark)}</span>
                  </p>
                ))
              ) : (
                <p className="text-on-panel-soft">
                  {f.date(date)}
                  {active !== 0 && <span className="block text-sm">{m.route.free}</span>}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 items-center gap-y-3 sm:grid-cols-[auto_1fr_auto] sm:gap-x-6">
          <Step label={m.route.previous} day={previous} onChoose={choose}>
            <ChevronLeft size={20} aria-hidden />
          </Step>
          <div
            aria-hidden
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture?.(event.pointerId);
              scrub(event);
            }}
            onPointerMove={scrub}
            className="relative order-first col-span-2 h-24 sm:order-none sm:col-span-1 cursor-ew-resize touch-pan-y select-none"
          >
            {days.map(({ day, date: tick, isMonthStart }) => {
              const near = Math.max(0, 1 - Math.abs(day - place(active)) / HOVER_REACH);
              const found = marks.filter((mark) => place(mark.day) === day);
              const height = found.length > 0 ? 30 : isMonthStart ? 22 : 10;
              return (
                <span
                  key={tick}
                  className="absolute bottom-8 h-12 w-px origin-bottom"
                  style={{ left: `${percent(day)}%` }}
                >
                  <span
                    className={cx(
                      "absolute bottom-0 left-1/2 h-full origin-bottom -translate-x-1/2 rounded-full transition-transform duration-200 ease-out",
                      found.length > 0
                        ? cx("w-[3px]", FILL[tone(found[0])])
                        : cx("w-px", isMonthStart ? "bg-on-panel-soft" : "bg-panel-rule"),
                    )}
                    style={{ scale: `1 ${(height + near * near * 18) / 48}` }}
                  />
                </span>
              );
            })}
            <span
              className="absolute top-0 bottom-6 w-px bg-on-panel transition-[left] duration-200 ease-out"
              style={{ left: `${percent(active)}%` }}
            >
              <span className="absolute -top-0.5 left-1/2 size-2.5 -translate-x-1/2 rounded-full bg-on-panel" />
            </span>
            {days
              .filter(({ day, isMonthStart }) => day === 0 || (isMonthStart && Math.abs(day) >= 9))
              .filter(({ day }) => day <= 56)
              .map(({ day, month }) => (
                <span
                  key={day}
                  className={cx(
                    "absolute bottom-0 -translate-x-1/2 text-xs whitespace-nowrap",
                    day === 0 ? "font-semibold text-on-panel" : "text-on-panel-soft",
                  )}
                  style={{ left: `max(1.25rem, ${percent(day)}%)` }}
                >
                  {day === 0 ? m.route.today : f.monthShort(month)}
                </span>
              ))}
          </div>
          <Step label={m.route.next} day={next} onChoose={choose} className="justify-self-end">
            <ChevronRight size={20} aria-hidden />
          </Step>
        </div>
      </div>

      <ol
        ref={list}
        className="relative mt-4 flex snap-x items-start overflow-x-auto border-t border-panel-rule/60 px-3 py-3 [scrollbar-width:none] sm:px-6"
      >
        {withToday(marks).map((entry) => {
          const day = entry === "today" ? 0 : entry.day;
          const isActive = day === active;
          return (
            <li
              key={entry === "today" ? "today" : entry.key}
              aria-current={entry === "today" ? "date" : undefined}
              data-active={isActive}
              className="w-40 shrink-0 snap-center sm:w-44"
            >
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => choose(day)}
                onFocus={(event) => event.target.matches(":focus-visible") && choose(day)}
                className={cx(
                  "flex w-full flex-col items-start rounded-lg px-3 py-2.5 text-left transition-colors duration-200",
                  isActive ? "bg-panel-raised" : "hover:bg-panel-raised/60",
                )}
              >
                {entry === "today" ? (
                  <>
                    <span className="font-semibold">{m.route.today}</span>
                    <span className="text-sm text-on-panel-soft">{f.date(today)}</span>
                  </>
                ) : (
                  <>
                    <span className={cx("tnum text-sm font-semibold", TEXT[tone(entry)])}>
                      <span aria-hidden>{dDay(today, entry.date)}</span>
                      <span className="sr-only">
                        {entry.overdue && m.route.overdue}
                        {f.countdown(today, entry.date)}
                      </span>
                    </span>
                    <span className="leading-snug font-medium wrap-anywhere">{entry.title}</span>
                    <span className="mt-0.5 text-xs text-on-panel-soft">{describe(entry)}</span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );

  function describe(mark: Mark) {
    return (mark.overdue ? m.route.overdueSince : m.route[mark.type])(f.dateShort(mark.date));
  }
}

function withToday(marks: Mark[]): (Mark | "today")[] {
  const index = marks.findIndex((mark) => mark.day >= 0);
  const at = index === -1 ? marks.length : index;
  return [...marks.slice(0, at), "today", ...marks.slice(at)];
}

function Step({
  label,
  day,
  onChoose,
  className,
  children,
}: {
  label: string;
  day: number | undefined;
  onChoose: (day: number) => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={day === undefined}
      onClick={() => onChoose(day!)}
      className={cx(
        "inline-flex size-11 items-center justify-center rounded-full border border-panel-rule transition-[background-color,scale] hover:bg-panel-raised active:scale-92 disabled:opacity-35",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Explains the colours. Each stop also says what it is in words. */
function Key() {
  const { m } = useI18n();
  return (
    <p className="flex flex-wrap gap-x-5 text-sm text-on-panel-soft">
      <span className="flex items-center gap-2">
        <span aria-hidden className="h-3.5 w-[3px] rounded-full bg-panel-date" />
        {m.route.keyDate}
      </span>
      <span className="flex items-center gap-2">
        <span aria-hidden className="h-3.5 w-[3px] rounded-full bg-panel-bill" />
        {m.route.keyBill}
      </span>
    </p>
  );
}
