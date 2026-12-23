import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { LOCALES, pickLocale } from "@/i18n/config";
import { sampleTranslator } from "@/i18n/demo";
import { formatters } from "@/i18n/format";
import { errorText, messages } from "@/i18n/messages";
import { plural } from "@/i18n/messages/ru";
import { DEMO_EMAIL } from "@/lib/demo";

describe("choosing a language", () => {
  test.each([
    ["ko", "ru", "ko"],
    [undefined, "ru-RU,ru;q=0.9,en;q=0.8", "ru"],
    [undefined, "fr-FR,uz;q=0.5,ko;q=0.7", "ko"],
    [undefined, "fr-FR", "en"],
    ["klingon", null, "en"],
  ])("saved %s and browser %s gives %s", (saved, header, expected) =>
    expect(pickLocale(saved, header)).toBe(expected),
  );
});

/** Every text by its path, with functions called on sample values. */
function flatten(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  if (typeof value === "function") {
    const sample = path.endsWith("comparison")
      ? [{ more: true, month: "X", inProgress: true, percent: 5 }]
      : ["X", "Y"];
    return flatten(value(...sample), path);
  }
  return Object.entries(value as object).flatMap(([key, item]) =>
    flatten(item, path ? `${path}.${key}` : key),
  );
}

test.each(LOCALES)("%s has every text, and none is blank", (locale) => {
  const texts = new Map(flatten(messages[locale]));
  for (const [path] of flatten(messages.en)) {
    // The halves of a sentence around a link or an amount may be empty.
    if (/\.(before|after)$/.test(path)) expect(texts.has(path), path).toBe(true);
    else expect(texts.get(path)?.trim(), path).toBeTruthy();
  }
});

test("dates read naturally in each language", () => {
  const date = LOCALES.map((locale) => formatters(locale).date("2026-12-24"));
  expect(date).toEqual([
    "Thu 24 Dec 2026",
    "2026년 12월 24일 (목)",
    "pay, 24\u2011dek, 2026",
    "чт, 24 дек. 2026",
  ]);
  const month = LOCALES.map((locale) => formatters(locale).month("2026-12"));
  expect(month).toEqual(["December 2026", "2026년 12월", "2026-yil dekabr", "декабрь 2026"]);
});

test("a payment time is shown in the user's timezone", () => {
  const { moment } = formatters("en");
  expect(moment("2026-12-24T15:30:00Z", "Asia/Seoul")).toBe("25 Dec 2026, 00:30");
  expect(moment("2026-12-24T15:30:00Z", "America/New_York")).toBe("24 Dec 2026, 10:30");
});

test("Russian counts agree with the number", () => {
  const { countdown } = formatters("ru");
  expect(countdown("2026-12-01", "2026-12-22")).toBe("через 21 день");
  expect(countdown("2026-12-01", "2026-12-04")).toBe("через 3 дня");
  expect(countdown("2026-12-13", "2026-12-01")).toBe("12 дней назад");
  expect(plural(111, "a", "b", "c")).toBe("c");
});

test("Korean charts count in 만", () => {
  expect(formatters("ko").krwCompact(125_000)).toBe("₩12.5만");
  expect(formatters("en").krwCompact(125_000)).toBe("₩125K");
});

test("an error key is translated, and any other text is left alone", () => {
  expect(errorText(messages.ko, "dateMissing")).toBe("날짜를 입력하세요.");
  expect(errorText(messages.ko, "Something else")).toBe("Something else");
});

describe("the demo's sample records", () => {
  const bill = { id: "b1", title: "Electricity" };

  test("are shown in the reader's language, also after an edit in another one", () => {
    expect(sampleTranslator(DEMO_EMAIL, "ru")(bill)).toEqual({ id: "b1", title: "Электричество" });
    const saved = { ...bill, title: "전기요금" };
    expect(sampleTranslator(DEMO_EMAIL, "uz")(saved).title).toBe("Elektr");
  });

  test("a real account's text is never changed", () =>
    expect(sampleTranslator("mina@example.com", "ru")(bill)).toEqual(bill));

  test("every text in the seed has a translation", () => {
    const seed = readFileSync("prisma/seed.ts", "utf8");
    const texts = [...seed.matchAll(/(?:title|notes):\s*"((?:[^"\\]|\\.)*)"|, "([^"]+)"\);/g)]
      .map((match) => JSON.parse(`"${match[1] ?? match[2]}"`) as string)
      .filter((text) => !/^TOPIK I+$/.test(text));
    expect(texts.length).toBeGreaterThanOrEqual(18);
    for (const title of texts) {
      expect(sampleTranslator(DEMO_EMAIL, "ko")({ title }).title, title).not.toBe(title);
    }
  });
});
