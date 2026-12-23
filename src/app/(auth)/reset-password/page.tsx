import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { buttonClass } from "@/components/ui/button";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: (await getI18n()).m.auth.chooseNew,
    // The address holds a one-time token, so it must not leak to other sites.
    referrer: "no-referrer",
  };
}

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { m } = await getI18n();
  const { token, error } = await searchParams;
  if (typeof token !== "string" || error) {
    return (
      <>
        <h1 className="mb-3 text-3xl">{m.auth.linkDead}</h1>
        <p className="mb-6">{m.auth.linkDeadText}</p>
        <Link href="/forgot-password" className={buttonClass("primary", "w-full")}>
          {m.auth.newLink}
        </Link>
      </>
    );
  }
  return (
    <>
      <h1 className="mb-6 text-3xl">{m.auth.chooseNew}</h1>
      <ResetPasswordForm token={token} />
    </>
  );
}
