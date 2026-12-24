"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Slides a marker to whichever item is current. Put `ref` on the list, `data-indicator` on an empty
 * element inside it, and `aria-current` on the item. `current` says when to look again.
 */
export function useIndicator<T extends HTMLElement>(current: string) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const list = ref.current!;
    const marker = list.querySelector<HTMLElement>("[data-indicator]")!;
    const place = () => {
      const item = list.querySelector<HTMLElement>('[aria-current="page"]');
      marker.style.opacity = item ? "1" : "0";
      if (!item) return;
      const from = list.getBoundingClientRect();
      const to = item.getBoundingClientRect();
      marker.style.width = `${to.width}px`;
      marker.style.setProperty("--height", `${to.height}px`);
      marker.style.transform = `translate(${to.left - from.left + list.scrollLeft}px, ${to.top - from.top}px)`;
    };
    place();
    // Text changes width with the language, and when the font arrives.
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(place);
    observer.observe(list);
    for (const item of list.querySelectorAll("a")) observer.observe(item);
    return () => observer.disconnect();
  }, [current]);
  return ref;
}
