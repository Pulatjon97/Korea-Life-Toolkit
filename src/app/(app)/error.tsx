"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const { m } = useI18n();
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="rounded-2xl bg-surface px-6 py-12 sm:px-10">
      <h1 className="text-2xl">{m.pageError.title}</h1>
      <p className="mt-2 max-w-prose text-ink-soft">{m.pageError.text}</p>
      <Button className="mt-5" onClick={() => retry()}>
        {m.common.tryAgain}
      </Button>
    </div>
  );
}
