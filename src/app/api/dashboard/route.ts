import { monthOf, todayIn } from "@/domain/dates";
import { monthQuerySchema } from "@/domain/schemas";
import { ok, readQuery, withUser } from "@/server/http/handler";
import { getDashboard } from "@/server/services/summary";

export const GET = withUser(async ({ request, user }) => {
  const today = todayIn(user.timezone);
  const { month = monthOf(today) } = readQuery(request, monthQuerySchema);
  return ok(await getDashboard(user.id, month, today, user));
});
