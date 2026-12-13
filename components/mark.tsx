type Mood = "idle" | "meditating" | "done";

export function Mark({ mood = "idle", className = "" }: { mood?: Mood; className?: string }) {
  const smiling = mood === "done";

  return (
    <svg viewBox="0 0 64 64" className={`h-auto text-[var(--ink)] ${className}`} aria-hidden>
      <circle cx="32" cy="32" r="22" fill="currentColor" />
      <path
        d="M23.2 31.2c1.5-2.1 3.4-2.1 4.9 0"
        stroke="var(--eye)"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M35.9 31.2c1.5-2.1 3.4-2.1 4.9 0"
        stroke="var(--eye)"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M27.2 38.4c2.8 2.1 6.8 2.1 9.6 0"
        stroke="var(--eye)"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
        className={`transition-opacity duration-700 ${smiling ? "opacity-100" : "opacity-0"}`}
      />
    </svg>
  );
}
