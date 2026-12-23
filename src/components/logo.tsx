/** A line, a stop. The same drawing as the favicon. `compact` hides the name on narrow phones. */
export function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-base leading-none font-semibold tracking-tight whitespace-nowrap">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="7" fill="#0b57b0" />
        <path d="M0 16h32" stroke="#fff" strokeWidth="5" />
        <circle cx="16" cy="16" r="7" fill="#ffc72c" stroke="#fff" strokeWidth="3" />
      </svg>
      <span className={compact ? "max-[30rem]:sr-only" : undefined}>Korea Life Toolkit</span>
    </span>
  );
}
