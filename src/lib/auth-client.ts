import { createAuthClient } from "better-auth/react";
import type { ErrorKey } from "@/i18n/messages";

export const authClient = createAuthClient();

type AuthError = { code?: string; status?: number; message?: string } | null;

/** Auth errors in this app's words: a key into `errors` in src/i18n/messages. */
export function authMessage(error: AuthError): ErrorKey | (string & {}) {
  if (error?.status === 429) return "tooManyAttempts";
  switch (error?.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "wrongSignIn";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "emailTaken";
    case "INVALID_PASSWORD":
      return "wrongPassword";
    case "INVALID_TOKEN":
      return "resetExpired";
    case "DEMO_LOCKED":
      return "demoLocked";
    default:
      return error?.message || "generic";
  }
}
