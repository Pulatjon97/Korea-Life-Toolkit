import { expenseQuerySchema, expenseSchema } from "@/domain/schemas";
import { created, ok, readBody, readQuery, withUser } from "@/server/http/handler";
import { createExpense, listExpenses } from "@/server/services/expenses";

export const GET = withUser(async ({ request, user }) => {
  const { items, meta } = await listExpenses(user.id, readQuery(request, expenseQuerySchema));
  return ok(items, { meta });
});

export const POST = withUser(async ({ request, user }) =>
  created(await createExpense(user.id, await readBody(request, expenseSchema))),
);
