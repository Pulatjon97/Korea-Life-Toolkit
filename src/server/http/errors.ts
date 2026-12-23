import type { ErrorKey } from "@/i18n/messages";

/** An error the browser is allowed to see. Anything else becomes a plain 500. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    /** Translated when the response is written. */
    readonly key: ErrorKey,
    readonly fields?: Record<string, string>,
  ) {
    super(key);
  }
}

/**
 * Used both when a record doesn't exist and when it belongs to someone else. Answering 404 in both
 * cases avoids confirming that another user's record is there.
 */
export const notFound = (what: "expense" | "deadline" | "bill") =>
  new HttpError(404, "NOT_FOUND", `${what}NotFound`);
