import { errorText, type Messages } from "@/i18n/messages";

/** `message` is either a key into `errors` in src/i18n/messages, or text from the server. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** Calls the JSON API and returns `data`, or throws an ApiError. */
export async function api<T = unknown>(
  method: "POST" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("offline", 0);
  }
  const json = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(json?.error?.message ?? "generic", response.status, json?.error?.fields);
  }
  return json.data as T;
}

/** What to show for an error, in the reader's language. */
export const messageOf = (error: unknown, m: Messages) =>
  errorText(m, error instanceof ApiError ? error.message : "generic");
