import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";
import { getI18n } from "@/i18n/server";
import { canSendEmail } from "@/server/email";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).m.auth.resetTitle };
}
export const dynamic = "force-dynamic";

export default async function ForgotPasswordPage() {
  const { m } = await getI18n();
  return (
    <>
      <h1 className="mb-3 text-3xl">{m.auth.resetTitle}</h1>
      {canSendEmail() ? (
        <>
          <p className="mb-6 text-ink-soft">{m.auth.resetIntro}</p>
          <ForgotPasswordForm />
        </>
      ) : (
        <p>{m.auth.resetUnavailable}</p>
      )}
      <p className="mt-8">
        <Link href="/sign-in" className="link">
          {m.auth.backToSignIn}
        </Link>
      </p>
    </>
  );
}
