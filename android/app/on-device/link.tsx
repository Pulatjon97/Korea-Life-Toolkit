import type { ComponentProps } from "react";
import { navigate } from "./router";

type Props = ComponentProps<"a"> & { href: string; scroll?: boolean };

/** Stands in for next/link: a real link that changes the screen without loading a page. */
export default function Link({ href, scroll = true, onClick, ...props }: Props) {
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        navigate(href, { scroll });
      }}
    />
  );
}
