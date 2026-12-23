import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { Preferences } from "@/components/preferences";
import { getI18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getI18n()).m.privacy.title };
}

export default async function PrivacyPage() {
  const { privacy } = (await getI18n()).m;
  const sections = [
    [privacy.keepOut, privacy.keepOutText],
    [privacy.who, privacy.whoText],
    [privacy.deleting, privacy.deletingText],
    [privacy.demo, privacy.demoText],
  ];
  return (
    <div className="mx-auto max-w-2xl px-4 pb-16 sm:px-8">
      <div className="flex h-16 items-center justify-between gap-2">
        <Link href="/" className="inline-flex min-h-11 items-center rounded">
          <Logo />
        </Link>
        <Preferences />
      </div>
      <main className="mt-10 space-y-8 [&_h2]:mb-2 [&_h2]:text-xl [&_li]:mt-1 [&_ul]:list-disc [&_ul]:pl-5">
        <h1 className="text-4xl">{privacy.title}</h1>
        <section>
          <h2>{privacy.stored}</h2>
          <ul>
            {privacy.storedItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        {sections.map(([title, text]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </section>
        ))}
      </main>
    </div>
  );
}
