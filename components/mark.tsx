export function Mark({ className = "" }: { mood?: "idle" | "meditating" | "done"; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`h-auto text-[var(--ink)] ${className}`} aria-hidden>
      <circle cx="32" cy="32" r="18" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
