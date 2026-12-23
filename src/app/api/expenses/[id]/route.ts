import { ok, readJson, withUser } from "@/server/http/handler";
import { deleteExpense, getExpense, updateExpense } from "@/server/services/expenses";

type Params = { id: string };

export const GET = withUser<Params>(async ({ user, params }) =>
  ok(await getExpense(user.id, params.id)),
);

export const PATCH = withUser<Params>(async ({ request, user, params }) =>
  ok(await updateExpense(user.id, params.id, await readJson(request))),
);

export const DELETE = withUser<Params>(async ({ user, params }) => {
  await deleteExpense(user.id, params.id);
  return ok({ id: params.id });
});
