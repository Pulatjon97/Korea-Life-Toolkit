import "server-only";
import type { Locale } from "@/i18n/config";
import { messages } from "@/i18n/messages";

/** In development, emails go to the terminal, so password reset works with no email account. */
export function canSendEmail(): boolean {
  return process.env.NODE_ENV !== "production" || isProviderConfigured();
}

function isProviderConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendPasswordResetEmail(
  to: string,
  url: string,
  locale: Locale,
): Promise<void> {
  const { resetEmail } = messages[locale];
  const text = resetEmail.text(url);

  if (isProviderConfigured()) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to,
        subject: resetEmail.subject,
        text,
      }),
    });
    if (!response.ok) console.error(`Password reset email failed with status ${response.status}`);
    return;
  }

  // A reset link is a credential, so it is never written to production logs.
  if (process.env.NODE_ENV === "production") {
    console.error("Password reset requested, but no email provider is configured.");
    return;
  }
  console.info(`\n--- Development email to ${to} ---\n${text}\n---\n`);
}
