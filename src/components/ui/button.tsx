import { cx } from "@/lib/cx";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-base font-medium whitespace-nowrap transition-[background-color,border-color,color,scale] duration-150 active:scale-97 disabled:opacity-60 disabled:active:scale-100";

const variants = {
  primary: "bg-accent text-on-accent hover:bg-accent-strong",
  secondary: "border border-rule bg-surface text-ink hover:border-field",
  danger: "bg-alert text-on-alert hover:brightness-110",
  quiet: "text-ink hover:bg-ink/7",
};
export type ButtonVariant = keyof typeof variants;

/** The same look for links that act as buttons. */
export const buttonClass = (variant: ButtonVariant = "primary", extra?: string) =>
  cx(base, variants[variant], extra);

type Props = React.ComponentProps<"button"> & { variant?: ButtonVariant; busy?: boolean };

export function Button({ variant = "primary", busy, className, disabled, ...props }: Props) {
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={buttonClass(variant, className)}
    />
  );
}

export function IconButton({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-ink/7 hover:text-ink",
        className,
      )}
    />
  );
}
