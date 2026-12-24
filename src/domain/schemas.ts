import { z } from "zod";
import type { ErrorKey } from "@/i18n/messages";
import { BILL_STATUSES } from "./bills";
import { isIsoDate, isIsoMonth, isTimezone } from "./dates";
import { DEADLINE_KINDS } from "./deadlines";
import { EXPENSE_CATEGORIES } from "./expenses";
import { MAX_KRW } from "./money";

/**
 * Input rules, shared by the forms (instant feedback) and the API (the real gate).
 * Unknown keys such as a `userId` sent by the browser are dropped by zod.
 *
 * Messages are keys into `errors` in src/i18n/messages, translated where they're shown.
 */
const key = (name: ErrorKey) => name;

const date = z.string(key("dateMissing")).refine(isIsoDate, key("dateInvalid"));
const optionalDate = date.nullish().transform((value) => value ?? null);

const amount = z
  .number(key("amountMissing"))
  .int(key("amountWhole"))
  .positive(key("amountPositive"))
  .max(MAX_KRW, key("amountMax"));

const text = (max: 200 | 2000) =>
  z
    .string()
    .trim()
    .max(max, key(`max${max}`))
    .nullish()
    .transform((value) => value || null);

const title = (missing: ErrorKey) =>
  z.string(missing).trim().min(1, missing).max(120, key("max120"));

/** Only http(s). This value becomes a link, so "javascript:" must never get through. */
const url = z
  .string()
  .trim()
  .max(500, key("urlLong"))
  .refine((value) => {
    if (value === "") return true;
    try {
      const { protocol, hostname } = new URL(value);
      return (protocol === "https:" || protocol === "http:") && hostname.includes(".");
    } catch {
      return false;
    }
  }, key("urlInvalid"))
  .nullish()
  .transform((value) => value || null);

export const expenseSchema = z.object({
  occurredOn: date,
  amountKrw: amount,
  category: z.enum(EXPENSE_CATEGORIES, key("categoryMissing")),
  memo: text(200),
});
export type ExpenseInput = z.output<typeof expenseSchema>;

const deadlineFields = z.object({
  title: title("deadlineName"),
  kind: z.enum(DEADLINE_KINDS, key("kindMissing")),
  eventDate: optionalDate,
  registrationStart: optionalDate,
  registrationEnd: optionalDate,
  officialUrl: url,
  verifiedOn: optionalDate,
  notes: text(2000),
  remindOn: optionalDate,
});

export const deadlineSchema = deadlineFields.superRefine((value, ctx) => {
  const { registrationStart: start, registrationEnd: end, eventDate, remindOn } = value;
  if (start && end && end < start) {
    ctx.addIssue({
      code: "custom",
      path: ["registrationEnd"],
      message: key("registrationOrder"),
    });
  }
  if (!eventDate && !start && !end) {
    ctx.addIssue({
      code: "custom",
      path: ["eventDate"],
      message: key("deadlineDates"),
    });
  }
  if (remindOn && eventDate && remindOn > eventDate) {
    ctx.addIssue({
      code: "custom",
      path: ["remindOn"],
      message: key("remindAfterEvent"),
    });
  }
});
export type DeadlineInput = z.output<typeof deadlineSchema>;

export const billSchema = z
  .object({
    title: title("billName"),
    amountKrw: amount.nullish().transform((value) => value ?? null),
    dueDate: date,
    remindOn: optionalDate,
  })
  .superRefine((value, ctx) => {
    if (value.remindOn && value.remindOn > value.dueDate) {
      ctx.addIssue({
        code: "custom",
        path: ["remindOn"],
        message: key("remindAfterDue"),
      });
    }
  });
export type BillInput = z.output<typeof billSchema>;

/** Marking a bill paid or unpaid is its own request, so an edit can never change it by accident. */
export const billStatusSchema = z.strictObject({
  status: z.enum(["UPCOMING", "PAID"], key("paidOrUnpaid")),
});

export const settingsSchema = z.object({
  name: title("nameMissing").max(80, key("max80")),
  timezone: z.string().refine(isTimezone, key("timezoneInvalid")),
  showReminders: z.boolean(),
});
export type SettingsInput = z.output<typeof settingsSchema>;

/** In the Android app nobody has to give a name. */
export const deviceSettingsSchema = settingsSchema.extend({
  name: z.string().trim().max(80, key("max80")),
});

const month = z.string().refine(isIsoMonth, key("monthFormat"));

export const monthQuerySchema = z.object({ month: month.optional() });
export const reportQuerySchema = z.object({
  month: month.optional(),
  category: z.enum(EXPENSE_CATEGORIES).optional(),
});
export const expenseQuerySchema = reportQuerySchema.extend({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
export type ExpenseQuery = z.output<typeof expenseQuerySchema>;
export const deadlineQuerySchema = z.object({
  when: z.enum(["upcoming", "past"]).optional(),
  kind: z.enum(DEADLINE_KINDS).optional(),
});
export const billQuerySchema = z.object({ status: z.enum(BILL_STATUSES).optional() });

/** The first message key for each field. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) fields[issue.path.join(".") || "form"] ??= issue.message;
  return fields;
}
