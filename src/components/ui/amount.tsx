"use client";

import { useLayoutEffect, useRef } from "react";
import { formatKrw } from "@/domain/money";
import { prefersStill } from "@/lib/motion";

const DURATION = 600;

/** A won amount that counts to its new value when it changes, so a saved ride is seen to add up. */
export function Amount({ value, ...props }: React.ComponentProps<"span"> & { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);

  useLayoutEffect(() => {
    const from = shown.current;
    if (from === value) return;
    const element = ref.current!;
    if (prefersStill()) {
      shown.current = value;
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min(1, Math.max(0, now - start) / DURATION);
      const eased = 1 - (1 - progress) ** 4;
      shown.current = progress === 1 ? value : Math.round(from + (value - from) * eased);
      element.textContent = formatKrw(shown.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    element.textContent = formatKrw(from);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span ref={ref} {...props}>
      {formatKrw(value)}
    </span>
  );
}
