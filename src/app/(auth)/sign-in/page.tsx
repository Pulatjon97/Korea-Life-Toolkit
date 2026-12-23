import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DemoButton, SignInForm } from "@/components/auth/auth-forms";
import { getI18n } from "@/i18n/server";
import { getUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).m.auth.signIn };
}

export default async function SignInPage() {
  if (await getUser()) redirect("/dashboard");
  const { m } = await getI18n();
  return (
    <>
      <h1 className="mb-6 text-4xl">{m.auth.signIn}</h1>
      <SignInForm />
      {process.env.DEMO_MODE === "true" && (
        <div className="mt-3">
          <DemoButton />
        </div>
      )}
      <p className="mt-8">
        {m.auth.newHere}{" "}
        <Link href="/sign-up" className="link">
          {m.auth.signUp}
        </Link>
      </p>
    </>
  );
}
