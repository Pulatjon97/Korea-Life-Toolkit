import { z } from "zod";
import type { ErrorKey } from "@/i18n/messages";

// Messages are keys into `errors` in src/i18n/messages.
const key = (name: ErrorKey) => name;

export const MIN_PASSWORD = 10;

export const email = z.email(key("emailInvalid"));
export const newPassword = z
  .string()
  .min(MIN_PASSWORD, key("passwordShort"))
  .max(128, key("passwordLong"));
export const currentPassword = z.string().min(1, key("passwordMissing"));
export const personName = z.string().trim().min(1, key("nameMissing")).max(80, key("max80"));
