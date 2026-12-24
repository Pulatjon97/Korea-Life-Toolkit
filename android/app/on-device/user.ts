import type { SettingsInput } from "@/domain/schemas";
import { readUser } from "./db";

export type SessionUser = SettingsInput & { id: string; email: string };

/** One person per device, always signed in. */
export const requireUser = async (): Promise<SessionUser> => readUser();
export const auth = { api: { getSession: async () => ({ user: readUser() }) } };
