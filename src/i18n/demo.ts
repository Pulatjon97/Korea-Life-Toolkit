import { DEMO_EMAIL } from "@/lib/demo";
import { type Locale, LOCALES } from "./config";

/**
 * The demo account's sample records, in every language. They're saved once, in English, but everyone
 * shares the account, so they're translated when shown. Real accounts are never touched: what people
 * type stays exactly as they typed it.
 */
const SAMPLES: Record<Locale, string>[] = [
  // Expense memos
  {
    en: "To campus and back",
    ko: "학교 왕복",
    uz: "Universitetga borib-kelish",
    ru: "В университет и обратно",
  },
  {
    en: "Home after the last train",
    ko: "막차 끊긴 뒤 귀가",
    uz: "Oxirgi poyezddan keyin uyga",
    ru: "Домой после последнего поезда",
  },
  { en: "Han River", ko: "한강", uz: "Xan daryosi", ru: "Река Ханган" },
  { en: "KTX to Busan", ko: "부산행 KTX", uz: "Pusanga KTX", ru: "KTX до Пусана" },
  { en: "To Gangneung", ko: "강릉행", uz: "Kanningga", ru: "В Каннын" },
  // Bills
  { en: "Internet", ko: "인터넷", uz: "Internet", ru: "Интернет" },
  { en: "Phone plan", ko: "휴대폰 요금", uz: "Telefon tarifi", ru: "Мобильная связь" },
  { en: "Electricity", ko: "전기요금", uz: "Elektr", ru: "Электричество" },
  { en: "City gas", ko: "도시가스", uz: "Shahar gazi", ru: "Городской газ" },
  {
    en: "Building maintenance fee",
    ko: "관리비",
    uz: "Uy xizmati toʻlovi",
    ru: "Обслуживание дома",
  },
  {
    en: "Phone plan, last month",
    ko: "지난달 휴대폰 요금",
    uz: "Telefon tarifi, oʻtgan oy",
    ru: "Мобильная связь, прошлый месяц",
  },
  {
    en: "Electricity, last month",
    ko: "지난달 전기요금",
    uz: "Elektr, oʻtgan oy",
    ru: "Электричество, прошлый месяц",
  },
  {
    en: "Building maintenance fee, last month",
    ko: "지난달 관리비",
    uz: "Uy xizmati toʻlovi, oʻtgan oy",
    ru: "Обслуживание дома, прошлый месяц",
  },
  // Deadlines
  {
    en: "KIIP level test",
    ko: "KIIP 사전평가",
    uz: "KIIP daraja testi",
    ru: "Тест на уровень KIIP",
  },
  {
    en: "Speech contest for international students",
    ko: "유학생 말하기 대회",
    uz: "Xorijiy talabalar uchun nutq tanlovi",
    ru: "Конкурс выступлений для иностранных студентов",
  },
  {
    en: "Sample date for the demo. Aiming for level 4.\nBring: ID card, admission slip.",
    ko: "데모용 예시 날짜입니다. 목표는 4급.\n준비물: 신분증, 수험표.",
    uz: "Demo uchun namunaviy sana. Maqsad: 4-daraja.\nOlib borish kerak: shaxsiy guvohnoma, imtihon ruxsatnomasi.",
    ru: "Пример даты для демо. Цель: 4-й уровень.\nВзять с собой: удостоверение личности, пропуск на экзамен.",
  },
  {
    en: "Sample date for the demo. Speaking part is with an examiner.",
    ko: "데모용 예시 날짜입니다. 말하기 시험은 시험관과 함께 봅니다.",
    uz: "Demo uchun namunaviy sana. Ogʻzaki qismi imtihon oluvchi bilan oʻtadi.",
    ru: "Пример даты для демо. Устная часть проходит с экзаменатором.",
  },
  {
    en: "The contest date hasn't been announced yet.",
    ko: "대회 날짜는 아직 발표되지 않았습니다.",
    uz: "Tanlov sanasi hali eʼlon qilinmagan.",
    ru: "Дата конкурса ещё не объявлена.",
  },
  { en: "Passed level 2.", ko: "2급 합격.", uz: "2-darajadan oʻtdim.", ru: "Сдан 2-й уровень." },
];

/** By the text in any language, because an edit in the demo saves the text that was on screen. */
const BY_TEXT = new Map(
  SAMPLES.flatMap((sample) => LOCALES.map((locale) => [sample[locale], sample] as const)),
);

type Texts = { title?: string; memo?: string | null; notes?: string | null };

/** Returns a function that translates the texts of a record, if this is the demo account. */
export function sampleTranslator(email: string, locale: Locale) {
  const translate = <V extends string | null | undefined>(text: V) =>
    ((text && BY_TEXT.get(text)?.[locale]) || text) as V;

  return <R extends Texts>(record: R): R => {
    if (email !== DEMO_EMAIL) return record;
    const result = { ...record };
    if ("title" in record) result.title = translate(record.title);
    if ("memo" in record) result.memo = translate(record.memo);
    if ("notes" in record) result.notes = translate(record.notes);
    return result;
  };
}
