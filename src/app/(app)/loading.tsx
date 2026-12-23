"use client";

import { useI18n } from "@/i18n/client";

export default function Loading() {
  const { m } = useI18n();
  return (
    <div role="status" className="space-y-6 motion-safe:animate-pulse">
      <span className="sr-only">{m.common.loading}</span>
      <div className="h-10 w-56 rounded-lg bg-ink/10" />
      <div className="h-80 rounded-2xl bg-ink/7" />
      <div className="h-16 rounded-lg bg-ink/7" />
      <div className="h-16 rounded-lg bg-ink/7" />
      <div className="h-16 rounded-lg bg-ink/7" />
    </div>
  );
}
