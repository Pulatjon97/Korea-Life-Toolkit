import { settingsSchema } from "@/domain/schemas";
import { ok, readJson, withUser } from "@/server/http/handler";
import { parse } from "@/server/http/parse";
import { getSettings, updateSettings } from "@/server/services/settings";

export const GET = withUser(async ({ user }) => ok(await getSettings(user.id)));

export const PATCH = withUser(async ({ request, user }) => {
  const changes = await readJson(request);
  const input = parse(settingsSchema, { ...(await getSettings(user.id)), ...changes });
  return ok(await updateSettings(user.id, input));
});
