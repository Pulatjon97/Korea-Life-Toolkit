import { daysBetween, type IsoDate, type IsoMonth, toDbDate, todayIn } from "@/domain/dates";
import { formatKrwCompact } from "@/domain/money";
import type { Locale } from "./config";
import { plural } from "./messages/ru";

/**
 * Dates in words. The names are written out here rather than taken from Intl, because browsers and
 * Node ship different language data (Uzbek is often missing), and then the page the server sends
 * wouldn't match the one the browser draws.
 */
const list = (names: string) => names.split(" ");

const NAMES: Record<Locale, { weekdays: string[]; months: string[]; short: string[] }> = {
  en: {
    weekdays: list("Sun Mon Tue Wed Thu Fri Sat"),
    months: list(
      "January February March April May June July August September October November December",
    ),
    short: list("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec"),
  },
  ko: {
    weekdays: list("일 월 화 수 목 금 토"),
    months: list("1월 2월 3월 4월 5월 6월 7월 8월 9월 10월 11월 12월"),
    short: list("1월 2월 3월 4월 5월 6월 7월 8월 9월 10월 11월 12월"),
  },
  uz: {
    weekdays: list("yak dush sesh chor pay jum shan"),
    months: list("yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr"),
    short: list("yan fev mar apr may iyn iyl avg sen okt noy dek"),
  },
  ru: {
    weekdays: list("вс пн вт ср чт пт сб"),
    months: list("январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь"),
    // As they appear after a day number: 24 дек.
    short: list("янв. февр. мар. апр. мая июн. июл. авг. сент. окт. нояб. дек."),
  },
};

/** Large won amounts are counted in thousands, except in Korean, where it's 만, ten thousands. */
const KRW_UNITS: Record<Locale, { size: number; label: string }> = {
  en: { size: 1_000, label: "K" },
  ko: { size: 10_000, label: "만" },
  uz: { size: 1_000, label: " ming" },
  ru: { size: 1_000, label: " тыс." },
};

function parts(date: IsoDate) {
  const value = toDbDate(date);
  return {
    year: value.getUTCFullYear(),
    month: value.getUTCMonth(),
    day: value.getUTCDate(),
    weekday: value.getUTCDay(),
  };
}

export function formatters(locale: Locale) {
  const names = NAMES[locale];

  /** "24 Dec" */
  function dateShort(date: IsoDate): string {
    const { month, day } = parts(date);
    if (locale === "ko") return `${names.short[month]} ${day}일`;
    // A non-breaking hyphen, so the day and month stay on one line.
    if (locale === "uz") return `${day}\u2011${names.short[month]}`;
    return `${day} ${names.short[month]}`;
  }

  /** "24 Dec 2026" */
  function dateYear(date: IsoDate): string {
    const { year } = parts(date);
    if (locale === "ko") return `${year}년 ${dateShort(date)}`;
    if (locale === "uz") return `${dateShort(date)}, ${year}`;
    return `${dateShort(date)} ${year}`;
  }

  return {
    dateShort,

    /** "Thu 24 Dec 2026" */
    date(date: IsoDate): string {
      const weekday = names.weekdays[parts(date).weekday];
      if (locale === "ko") return `${dateYear(date)} (${weekday})`;
      return locale === "en" ? `${weekday} ${dateYear(date)}` : `${weekday}, ${dateYear(date)}`;
    },

    /** "December 2026" */
    month(month: IsoMonth): string {
      const { year, month: index } = parts(`${month}-01`);
      if (locale === "ko") return `${year}년 ${names.months[index]}`;
      if (locale === "uz") return `${year}-yil ${names.months[index]}`;
      return `${names.months[index]} ${year}`;
    },

    /** "December" */
    monthName: (month: IsoMonth) => names.months[parts(`${month}-01`).month],

    /** "Dec", for chart labels */
    monthShort: (month: IsoMonth) =>
      locale === "ru"
        ? names.months[parts(`${month}-01`).month].slice(0, 3)
        : names.short[parts(`${month}-01`).month],

    /** "24 Dec 2026, 10:24" in the given timezone */
    moment(iso: string, timezone: string): string {
      const value = new Date(iso);
      const time = new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(value);
      return `${dateYear(todayIn(timezone, value))}, ${time}`;
    },

    /** The D-day count in words, for running text and screen readers. */
    countdown(today: IsoDate, target: IsoDate): string {
      const days = daysBetween(today, target);
      const count = Math.abs(days);
      const past = days < 0;
      switch (locale) {
        case "ko":
          if (count <= 1) return days === 0 ? "오늘" : past ? "어제" : "내일";
          return past ? `${count}일 전` : `${count}일 후`;
        case "uz":
          if (count <= 1) return days === 0 ? "bugun" : past ? "kecha" : "ertaga";
          return past ? `${count} kun oldin` : `${count} kundan keyin`;
        case "ru": {
          if (count <= 1) return days === 0 ? "сегодня" : past ? "вчера" : "завтра";
          const unit = plural(count, "день", "дня", "дней");
          return past ? `${count} ${unit} назад` : `через ${count} ${unit}`;
        }
        default:
          if (count <= 1) return days === 0 ? "today" : past ? "yesterday" : "tomorrow";
          return past ? `${count} days ago` : `in ${count} days`;
      }
    },

    krwCompact: (amount: number) => formatKrwCompact(amount, KRW_UNITS[locale]),
  };
}
export type Formatters = ReturnType<typeof formatters>;
