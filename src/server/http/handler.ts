import type { z } from "zod";
import { localeOf } from "@/i18n/config";
import { errorText, messages } from "@/i18n/messages";
import { siteOrigins } from "@/lib/dev-network";
import { auth, type SessionUser } from "@/server/auth";
import { HttpError } from "./errors";
import { parse } from "./parse";

type Context<P> = { params: Promise<P> };
type Args<P> = { request: Request; user: SessionUser; params: P };

/**
 * Wraps a route handler: checks the request's origin, finds the user, runs the handler, and turns
 * errors into one consistent JSON shape.
 *
 *   success  { "data": ... }             200 or 201
 *   failure  { "error": { code, message, fields? } }
 */
export function withUser<P = Record<string, never>>(
  handler: (args: Args<P>) => Promise<Response>,
): (request: Request, context: Context<P>) => Promise<Response> {
  return async (request, context) => {
    try {
      checkOrigin(request);
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) throw new HttpError(401, "UNAUTHENTICATED", "signInFirst");
      return await handler({ request, user: session.user, params: await context.params });
    } catch (error) {
      return toErrorResponse(error, request);
    }
  };
}

export function ok(data: unknown, init: { status?: number; meta?: object } = {}) {
  const body = init.meta ? { data, meta: init.meta } : { data };
  return Response.json(body, { status: init.status ?? 200, headers: NO_STORE });
}

export const created = (data: unknown) => ok(data, { status: 201 });

/** Reads and validates a JSON body. */
export async function readBody<T extends z.ZodType>(request: Request, schema: T) {
  return parse(schema, await readJson(request));
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, "INVALID_JSON", "invalidJson");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(400, "INVALID_INPUT", "notAnObject");
  }
  return body as Record<string, unknown>;
}

export function readQuery<T extends z.ZodType>(request: Request, schema: T) {
  return parse(schema, Object.fromEntries(new URL(request.url).searchParams));
}

const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * CSRF defence in depth. The session cookie is already SameSite=Lax; this also refuses any write
 * whose Origin isn't this site. Clients that send no Origin (curl, tests) carry no ambient cookies.
 */
function checkOrigin(request: Request) {
  if (request.method === "GET" || request.method === "HEAD") return;
  const origin = request.headers.get("origin");
  if (!origin) return;
  if (!siteOrigins(process.env.BETTER_AUTH_URL ?? request.url).includes(origin)) {
    throw new HttpError(403, "BAD_ORIGIN", "otherSite");
  }
}

function toErrorResponse(error: unknown, request: Request): Response {
  const m = messages[localeOf(request.headers)];
  if (error instanceof HttpError) {
    const { status, code, key } = error;
    const fields =
      error.fields &&
      Object.fromEntries(
        Object.entries(error.fields).map(([field, text]) => [field, errorText(m, text)]),
      );
    return Response.json(
      { error: { code, message: m.errors[key], fields } },
      { status, headers: NO_STORE },
    );
  }
  // Name and message only: no request body, cookies or headers.
  console.error("Unexpected API error:", error instanceof Error ? error.message : "unknown");
  return Response.json(
    { error: { code: "SERVER_ERROR", message: m.errors.server } },
    { status: 500, headers: NO_STORE },
  );
}
