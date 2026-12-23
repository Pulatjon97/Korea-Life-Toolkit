import { todayIn } from "@/domain/dates";
import { deadlineQuerySchema, deadlineSchema } from "@/domain/schemas";
import { created, ok, readBody, readQuery, withUser } from "@/server/http/handler";
import { createDeadline, listDeadlines } from "@/server/services/deadlines";

export const GET = withUser(async ({ request, user }) =>
  ok(await listDeadlines(user.id, todayIn(user.timezone), readQuery(request, deadlineQuerySchema))),
);

export const POST = withUser(async ({ request, user }) =>
  created(await createDeadline(user.id, await readBody(request, deadlineSchema))),
);
