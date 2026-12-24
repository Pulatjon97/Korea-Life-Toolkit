"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { addDays, dDay, type IsoDate } from "@/domain/dates";
import type { Stop } from "@/domain/route";
import { useI18n } from "@/i18n/client";
import { cx } from "@/lib/cx";
import { prefersStill } from "@/lib/motion";
import { buildScale, DAYS_AHEAD, type Mark } from "./scale";

const AUTOPLAY_MS = 2600;
const TRAVEL_MS = 550;
/** Labels closer together than this many days would touch. */
const LABEL_GAP = 5;
/** Where the line runs inside its box, leaving room for labels above and the glow below. */
const TOP = 16;
const BOTTOM = 82;

const tone = (stop: Stop) => (stop.overdue ? "alert" : stop.type === "bill" ? "bill" : "date");
const TEXT = { alert: "text-alert", bill: "text-bill", date: "text-date" };
const RING = { alert: "border-glow-1", bill: "border-glow-3", date: "border-glow-2" };
const FILL = { alert: "bg-glow-1", bill: "bg-glow-3", date: "bg-glow-2" };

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
 * The next 60 days as one line, drawn to scale, that rises where more is due. Move along it, or
 * choose a stop from the list, and the large text says what that day holds. The line is a second way
 * to reach the list, so screen readers get the list alone.
 */
export function Timeline({ stops, today, title, autoPlay, small }: Props) {
  const { m, f } = useI18n();
  const gradient = useId();
  const scale = useMemo(() => buildScale(stops, today), [stops, today]);
  const { marks, days, percent, place, dayAt, height } = scale;
  const path = useMemo(() => scale.path(), [scale]);
  const [chosen, setChosen] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const active = chosen ?? marks[0]?.day ?? 0;
  const onDay = marks.filter((mark) => mark.day === active);
  const date = addDays(today, active);
  const list = useRef<HTMLOListElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const lightDay = useRef(active);
  const top = (day: number) => TOP + (1 - height(day)) * (BOTTOM - TOP);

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

  // The light runs along the line to the chosen day, rather than cutting straight across.
  useLayoutEffect(() => {
    const element = light.current!;
    const from = lightDay.current;
    const put = (day: number) => {
      lightDay.current = day;
      const y = TOP + (1 - height(day)) * (BOTTOM - TOP);
      element.style.left = `${percent(day)}%`;
      element.style.setProperty("--y", `${y}%`);
    };
    if (from === active || prefersStill()) return put(active);
    const begin = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min(1, Math.max(0, now - begin) / TRAVEL_MS);
      put(from + (active - from) * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [active, height, percent]);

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

  function describe(mark: Mark) {
    return (mark.overdue ? m.route.overdueSince : m.route[mark.type])(f.dateShort(mark.date));
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        {title && (
          <h2 id="ahead" className="text-lg font-medium text-ink-soft">
            {title}
          </h2>
        )}
        <Key />
      </div>

      <div className="mt-3 flex items-start justify-between gap-4">
        <div
          aria-hidden
          className={cx(
            "flex min-w-0 flex-col gap-x-6 gap-y-2 lg:flex-row lg:items-end",
            small ? "min-h-36 lg:min-h-22" : "min-h-36 sm:min-h-40 lg:min-h-26",
          )}
        >
          <p
            key={active}
            className={cx(
              "swap-in tnum leading-none font-semibold tracking-tighter whitespace-nowrap",
              small ? "text-6xl" : "text-6xl sm:text-8xl",
            )}
          >
            {active === 0 ? m.route.today : dDay(today, date)}
          </p>
          <div className="min-w-0 lg:pb-1.5">
            {onDay.length > 0 ? (
              onDay.map((mark) => (
                <p key={mark.key} className="leading-snug">
                  <span className="text-lg font-medium wrap-anywhere sm:text-xl">{mark.title}</span>
                  <span className={cx("block text-sm", TEXT[tone(mark)])}>{describe(mark)}</span>
                </p>
              ))
            ) : (
              <p className="text-ink-soft">
                {f.date(date)}
                {active !== 0 && <span className="block text-sm">{m.route.free}</span>}
              </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 gap-1.5">
          <Step label={m.route.previous} day={previous} onChoose={choose}>
            <ChevronLeft size={20} aria-hidden />
          </Step>
          <Step label={m.route.next} day={next} onChoose={choose}>
            <ChevronRight size={20} aria-hidden />
          </Step>
        </div>
      </div>

      <div
        aria-hidden
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture?.(event.pointerId);
          scrub(event);
        }}
        onPointerMove={scrub}
        className={cx(
          "relative cursor-ew-resize touch-pan-y select-none",
          small ? "h-56" : "h-56 sm:h-72",
        )}
      >
        <div className="draw-line absolute inset-0">
          <svg
            viewBox="0 0 1000 100"
            preserveAspectRatio="none"
            className="absolute w-full overflow-visible"
            style={{ top: `${TOP}%`, height: `${BOTTOM - TOP}%` }}
          >
            <defs>
              <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="0" x2="1000">
                <stop offset="0" stopColor="var(--color-glow-1)" />
                <stop offset="0.4" stopColor="var(--color-glow-2)" />
                <stop offset="1" stopColor="var(--color-glow-3)" />
              </linearGradient>
            </defs>
            {["blur-md opacity-40 dark:opacity-80", ""].map((look) => (
              <path
                key={look}
                d={path}
                fill="none"
                stroke={`url(#${gradient})`}
                strokeWidth={look ? 9 : 3}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                className={look}
              />
            ))}
          </svg>
        </div>

        {spaced(marks, active).map(({ mark, labelled }) => (
          <span
            key={mark.key}
            className="absolute"
            style={{ left: `${percent(mark.day)}%`, top: `${top(mark.day)}%` }}
          >
            <span
              className={cx(
                "pop-in absolute -top-[7px] -left-[7px] size-3.5 rounded-full border-[3px] bg-ground",
                RING[tone(mark)],
              )}
              style={{ animationDelay: `${(place(mark.day) / DAYS_AHEAD) * 700 + 150}ms` }}
            />
            {labelled && (
              <span
                className={cx(
                  "tnum absolute bottom-4 -translate-x-1/2 text-xs font-semibold whitespace-nowrap",
                  mark.day === active ? "text-ink" : "text-ink-soft max-sm:hidden",
                )}
              >
                {dDay(today, mark.date)}
              </span>
            )}
          </span>
        ))}

        <div ref={light} className="absolute inset-y-0 w-0" style={{ left: `${percent(active)}%` }}>
          <span className="absolute top-(--y) bottom-7 left-0 w-px bg-linear-to-b from-ink/60 to-ink/10" />
          <span className="absolute top-(--y) left-0 size-5 -translate-1/2 rounded-full bg-ink shadow-[0_0_18px_6px_var(--color-glow-2)]" />
        </div>

        <span className="absolute inset-x-0 bottom-7 h-px bg-rule" />
        {days
          .filter(({ day, isMonthStart }) => day === 0 || (isMonthStart && Math.abs(day) >= 9))
          .filter(({ day }) => day <= 56)
          .map(({ day, month }) => (
            <span
              key={day}
              className={cx(
                "absolute bottom-0 text-xs whitespace-nowrap",
                day === 0 ? "font-semibold" : "-translate-x-1/2 text-ink-soft",
              )}
              style={{ left: `${percent(day)}%` }}
            >
              {day === 0 ? m.route.today : f.monthShort(month)}
            </span>
          ))}
      </div>

      <ol
        ref={list}
        className="relative -mx-3 mt-5 flex snap-x items-start overflow-x-auto [scrollbar-width:none]"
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
                  "flex w-full flex-col items-start rounded-xl px-3 py-2.5 text-left -outline-offset-2 transition-colors duration-200",
                  isActive ? "bg-ink/8" : "hover:bg-ink/4",
                )}
              >
                {entry === "today" ? (
                  <>
                    <span className="font-semibold">{m.route.today}</span>
                    <span className="text-sm text-ink-soft">{f.date(today)}</span>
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
                    <span className="mt-0.5 text-xs text-ink-soft">{describe(entry)}</span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Chooses which stops get a label on the line. The chosen one always does, and wins its space. */
function spaced(marks: Mark[], active: number) {
  let last = -Infinity;
  return marks.map((mark) => {
    const isActive = mark.day === active;
    const isClear =
      mark.day - last >= LABEL_GAP && (isActive || Math.abs(mark.day - active) >= LABEL_GAP);
    const labelled = (isActive && last !== mark.day) || isClear;
    if (labelled) last = mark.day;
    return { mark, labelled };
  });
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
  children,
}: {
  label: string;
  day: number | undefined;
  onChoose: (day: number) => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={day === undefined}
      onClick={() => onChoose(day!)}
      className="inline-flex size-11 items-center justify-center rounded-xl border border-rule bg-surface transition-[border-color,scale] hover:border-field active:scale-92 disabled:opacity-40"
    >
      {children}
    </button>
  );
}

/** Explains the colours and the height. Each stop also says what it is in words. */
function Key() {
  const { m } = useI18n();
  return (
    <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
      <span className="max-sm:hidden">{m.route.about}</span>
      {(["date", "bill"] as const).map((name) => (
        <span key={name} className="flex items-center gap-2">
          <span aria-hidden className={cx("size-2.5 rounded-full", FILL[name])} />
          {name === "date" ? m.route.keyDate : m.route.keyBill}
        </span>
      ))}
    </p>
  );
}
