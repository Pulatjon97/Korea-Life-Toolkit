"use client";

import { useLayoutEffect, useRef } from "react";
import { EASE_OUT, prefersStill } from "@/lib/motion";

/**
 * A list that shows what changed: a new row fades in, and the others slide to where they now belong
 * when one is added, paid or deleted. Each child needs a `data-id`.
 */
export function MotionList({
  as: Tag = "ul",
  ...props
}: React.ComponentProps<"ul"> & { as?: "ul" | "div" }) {
  const ref = useRef<HTMLElement>(null);
  const tops = useRef<Map<string, number> | null>(null);

  useLayoutEffect(() => {
    const before = tops.current;
    const after = new Map<string, number>();
    const still = prefersStill();
    for (const child of ref.current!.children as HTMLCollectionOf<HTMLElement>) {
      const id = child.dataset.id;
      if (!id) continue;
      after.set(id, child.offsetTop);
      if (!before || still || !child.animate) continue;
      const from = before.get(id);
      if (from === undefined) {
        child.animate([{ opacity: 0, transform: "scale(0.98)" }, {}], {
          duration: 320,
          easing: EASE_OUT,
        });
      } else if (from !== child.offsetTop) {
        child.animate([{ transform: `translateY(${from - child.offsetTop}px)` }, {}], {
          duration: 380,
          easing: EASE_OUT,
        });
      }
    }
    tops.current = after;
  });

  return <Tag ref={ref as never} {...(props as object)} />;
}
