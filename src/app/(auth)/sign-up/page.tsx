import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/auth/auth-forms";
import { getI18n } from "@/i18n/server";
import { getUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).m.auth.signUp };
}

export default async function SignUpPage() {
  if (await getUser()) redirect("/dashboard");
  const { m } = await getI18n();
  return (
    <>
      <h1 className="mb-6 text-4xl">{m.auth.signUp}</h1>
      <SignUpForm />
      <p className="mt-6 text-sm text-ink-soft">
        {m.auth.neverAsked} {m.privacyLink.before}
        <Link href="/privacy" className="link">
          {m.privacyLink.link}
        </Link>
        {m.privacyLink.after}
      </p>
      <p className="mt-6">
        {m.auth.haveAccount}{" "}
        <Link href="/sign-in" className="link">
          {m.auth.signIn}
        </Link>
      </p>
    </>
  );
}
