import type { Locale } from "../config";
import { en, type Messages } from "./en";
import { ko } from "./ko";
import { ru } from "./ru";
import { uz } from "./uz";

export type { ErrorKey, Messages } from "./en";

export const messages: Record<Locale, Messages> = { en, ko, uz, ru };

/** Looks up an error by its key. Text that isn't a key, such as a library's own message, stays. */
export function errorText(m: Messages, keyOrText: string): string {
  return Object.hasOwn(m.errors, keyOrText)
    ? m.errors[keyOrText as keyof Messages["errors"]]
    : keyOrText;
}
