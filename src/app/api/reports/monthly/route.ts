import { monthOf, todayIn } from "@/domain/dates";
import { reportQuerySchema } from "@/domain/schemas";
import { ok, readQuery, withUser } from "@/server/http/handler";
import { getMonthlyReport } from "@/server/services/summary";

export const GET = withUser(async ({ request, user }) => {
  const { month = monthOf(todayIn(user.timezone)), category } = readQuery(
    request,
    reportQuerySchema,
  );
  return ok(await getMonthlyReport(user.id, month, category));
});
