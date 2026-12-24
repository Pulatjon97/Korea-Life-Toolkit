import * as bill from "@/app/api/bills/[id]/route";
import * as bills from "@/app/api/bills/route";
import * as deadline from "@/app/api/deadlines/[id]/route";
import * as deadlines from "@/app/api/deadlines/route";
import * as expense from "@/app/api/expenses/[id]/route";
import * as expenses from "@/app/api/expenses/route";
import { deviceSettingsSchema } from "@/domain/schemas";
import { ok, readBody, withUser } from "@/server/http/handler";
import { saveUser } from "./db";
import { getLocale } from "./i18n";

type Handler = (request: Request, context: { params: Promise<never> }) => Promise<Response>;

const settings = {
  PATCH: withUser(async ({ request }) => {
    const input = await readBody(request, deviceSettingsSchema);
    saveUser(input);
    return ok(input);
  }),
};

const routes: Record<string, object> = {
  expenses,
  "expenses/:id": expense,
  deadlines,
  "deadlines/:id": deadline,
  bills,
  "bills/:id": bill,
  settings,
};

/** Answers the screens' calls to /api with the website's own route handlers, on the device. */
export function answerApiCalls() {
  window.fetch = async (input, init) => {
    const request = new Request(input, init);
    request.headers.set("accept-language", getLocale());
    const [, api, name, id] = new URL(request.url).pathname.split("/");
    const route = api === "api" && routes[id ? `${name}/:id` : name];
    const handler = route && (route as Record<string, Handler | undefined>)[request.method];
    if (!handler) throw new TypeError(`This app has no ${request.method} ${request.url}`);
    return handler(request, { params: Promise.resolve({ id } as never) });
  };
}
