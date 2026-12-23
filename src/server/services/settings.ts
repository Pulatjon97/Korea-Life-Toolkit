import type { SettingsInput } from "@/domain/schemas";
import { db } from "@/server/db";

const select = {
  name: true,
  email: true,
  timezone: true,
  currency: true,
  showReminders: true,
} as const;

export const getSettings = (userId: string) =>
  db.user.findUniqueOrThrow({ where: { id: userId }, select });

export const updateSettings = (userId: string, data: SettingsInput) =>
  db.user.update({ where: { id: userId }, data, select });
