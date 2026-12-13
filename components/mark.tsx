type Mood = "idle" | "meditating" | "done";

export function Mark({ mood = "idle", className = "" }: { mood?: Mood; className?: string }) {
  const pressed = mood === "done";

  return (
    <svg viewBox="0 0 64 64" className={`h-auto text-[var(--clay)] ${className}`} aria-hidden>
      <circle cx="32" cy="32" r="18" fill={pressed ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}
