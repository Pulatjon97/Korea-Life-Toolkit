import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { getI18n } from "@/i18n/server";

export default async function NotFound() {
  const { m } = await getI18n();
  return (
    <main className="mx-auto max-w-lg px-4 py-24">
      <h1 className="text-4xl">{m.notFound.title}</h1>
      <p className="mt-3 text-ink-soft">{m.notFound.text}</p>
      <Link href="/" className={buttonClass("primary", "mt-6")}>
        {m.notFound.action}
      </Link>
    </main>
  );
}
