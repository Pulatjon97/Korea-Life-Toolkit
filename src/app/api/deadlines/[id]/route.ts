import { ok, readJson, withUser } from "@/server/http/handler";
import { deleteDeadline, getDeadline, updateDeadline } from "@/server/services/deadlines";

type Params = { id: string };

export const GET = withUser<Params>(async ({ user, params }) =>
  ok(await getDeadline(user.id, params.id)),
);

export const PATCH = withUser<Params>(async ({ request, user, params }) =>
  ok(await updateDeadline(user.id, params.id, await readJson(request))),
);

export const DELETE = withUser<Params>(async ({ user, params }) => {
  await deleteDeadline(user.id, params.id);
  return ok({ id: params.id });
});
