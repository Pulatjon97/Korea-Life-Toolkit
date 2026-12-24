import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { MIN_PASSWORD } from "@/components/auth/rules";
import { DEMO_EMAIL } from "@/lib/demo";
import { siteOrigins } from "@/lib/dev-network";
import { DEFAULT_LOCALE, localeOf } from "@/i18n/config";
import { DEFAULT_TIMEZONE } from "@/domain/dates";
import { db } from "./db";
import { sendPasswordResetEmail } from "./email";

/** The browser turns this code into a sentence in its own language. */
const DEMO_LOCKED = { code: "DEMO_LOCKED", message: "The demo account is shared." };

/**
 * Better Auth handles password hashing (scrypt), database sessions, signed HttpOnly cookies,
 * origin checks on its own endpoints, and rate limits on sign-in, sign-up and reset.
 */
export const auth = betterAuth({
  appName: "Korea Life Toolkit",
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins: process.env.BETTER_AUTH_URL ? siteOrigins(process.env.BETTER_AUTH_URL) : [],
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql" }),
  telemetry: { enabled: false },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }, request) => {
      if (user.email === DEMO_EMAIL) return;
      await sendPasswordResetEmail(
        user.email,
        url,
        request ? localeOf(request.headers) : DEFAULT_LOCALE,
      );
    },
  },
  user: {
    // `input: false` means sign-up can't set these. They change only through /api/settings.
    additionalFields: {
      timezone: { type: "string", input: false, defaultValue: DEFAULT_TIMEZONE },
      currency: { type: "string", input: false, defaultValue: "KRW" },
      showReminders: { type: "boolean", input: false, defaultValue: true },
    },
    // Asks for the password again. Every record goes with the account (ON DELETE CASCADE).
    deleteUser: {
      enabled: true,
      beforeDelete: async (user) => {
        if (user.email === DEMO_EMAIL) throw new APIError("FORBIDDEN", DEMO_LOCKED);
      },
    },
  },
  rateLimit: {
    // On in production. End-to-end tests turn it off because they sign up many users quickly.
    enabled: process.env.NODE_ENV === "production" && process.env.AUTH_RATE_LIMIT !== "off",
    storage: "database",
    window: 60,
    max: 100,
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/change-password") return;
      const session = await auth.api.getSession({ headers: ctx.headers! });
      if (session?.user.email === DEMO_EMAIL) {
        throw new APIError("FORBIDDEN", DEMO_LOCKED);
      }
    }),
  },
});

export type SessionUser = typeof auth.$Infer.Session.user;
