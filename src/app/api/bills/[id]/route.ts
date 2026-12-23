import { todayIn } from "@/domain/dates";
import { billStatusSchema } from "@/domain/schemas";
import { ok, readJson, withUser } from "@/server/http/handler";
import { parse } from "@/server/http/parse";
import { deleteBill, getBill, setBillStatus, updateBill } from "@/server/services/bills";

type Params = { id: string };

export const GET = withUser<Params>(async ({ user, params }) =>
  ok(await getBill(user.id, params.id, todayIn(user.timezone))),
);

/** Send either `{ "status": "PAID" | "UPCOMING" }` alone, or the details to edit. Never both. */
export const PATCH = withUser<Params>(async ({ request, user, params }) => {
  const today = todayIn(user.timezone);
  const changes = await readJson(request);
  if ("status" in changes) {
    const { status } = parse(billStatusSchema, changes);
    return ok(await setBillStatus(user.id, params.id, status, today));
  }
  return ok(await updateBill(user.id, params.id, changes, today));
});

export const DELETE = withUser<Params>(async ({ user, params }) => {
  await deleteBill(user.id, params.id);
  return ok({ id: params.id });
});
