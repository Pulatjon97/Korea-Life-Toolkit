import { auth } from "@/server/auth";
import { db } from "@/server/db";

const ORIGIN = process.env.BETTER_AUTH_URL!;

export type TestUser = { id: string; email: string; cookie: string };

/** Signs up through the real auth library, so tests use the same session cookie as a browser. */
export async function signUp(name: string): Promise<TestUser> {
  const email = `${name}-${crypto.randomUUID()}@test.example`;
  const { headers, response } = await auth.api.signUpEmail({
    body: { name, email, password: "a-long-test-password" },
    returnHeaders: true,
  });
  const cookie = headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  return { id: response.user.id, email, cookie };
}

export const removeUsers = (...users: TestUser[]) =>
  db.user.deleteMany({ where: { id: { in: users.map((user) => user.id) } } });

type Handler<P> = (request: Request, context: { params: Promise<P> }) => Promise<Response>;

/** Calls a route handler the way Next.js would. */
export async function call<P extends object>(
  handler: Handler<P>,
  {
    user,
    method = "GET",
    path = "/api/test",
    body,
    params = {} as P,
    origin = ORIGIN,
  }: {
    user?: TestUser;
    method?: string;
    path?: string;
    body?: unknown;
    params?: P;
    origin?: string;
  } = {},
) {
  const headers = new Headers({ origin });
  if (user) headers.set("cookie", user.cookie);
  const request = new Request(new URL(path, ORIGIN), {
    method,
    headers,
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  const response = await handler(request, { params: Promise.resolve(params) });
  return { status: response.status, body: await response.json() };
}
