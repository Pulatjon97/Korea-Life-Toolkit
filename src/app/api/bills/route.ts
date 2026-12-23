import { todayIn } from "@/domain/dates";
import { billQuerySchema, billSchema } from "@/domain/schemas";
import { created, ok, readBody, readQuery, withUser } from "@/server/http/handler";
import { createBill, listBills } from "@/server/services/bills";

export const GET = withUser(async ({ request, user }) => {
  const { status } = readQuery(request, billQuerySchema);
  return ok(await listBills(user.id, todayIn(user.timezone), status));
});

export const POST = withUser(async ({ request, user }) =>
  created(await createBill(user.id, await readBody(request, billSchema), todayIn(user.timezone))),
);
