type Mood = "idle" | "meditating" | "done";

export function Monk({ mood = "idle", className = "" }: { mood?: Mood; className?: string }) {
  const eyesClosed = mood !== "idle";
  const smiling = mood !== "meditating";

  return (
    <svg viewBox="0 0 200 232" className={`h-auto ${className}`} aria-hidden>
      <ellipse cx="100" cy="214" rx="58" ry="12" fill="#c5dccb" />
      <ellipse cx="100" cy="206" rx="50" ry="10" fill="#dcefe3" />
      <ellipse cx="56" cy="104" rx="10" ry="13" fill="#f0c4a4" />
      <ellipse cx="144" cy="104" rx="10" ry="13" fill="#f0c4a4" />
      <path
        d="M48 168c-4-44 108-44 104 0l10 34c-18 16-106 16-124 0z"
        fill="#8d6848"
      />
      <path d="M100 140v52" stroke="#6e5036" strokeWidth="2.5" strokeLinecap="round" opacity="0.45" />
      <path
        d="M82 146q18 16 36 0"
        stroke="#6e5036"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      <ellipse cx="100" cy="174" rx="14" ry="8" fill="#f6d3b4" />
      <circle cx="100" cy="98" r="44" fill="#f6d3b4" />
      <ellipse cx="78" cy="112" rx="8" ry="4.5" fill="#e8a090" opacity="0.38" />
      <ellipse cx="122" cy="112" rx="8" ry="4.5" fill="#e8a090" opacity="0.38" />
      <g className={`transition-opacity duration-300 ${eyesClosed ? "opacity-0" : "opacity-100"}`}>
        <ellipse cx="82" cy="96" rx="4.3" ry="4.7" fill="#3f2e24" />
        <ellipse cx="118" cy="96" rx="4.3" ry="4.7" fill="#3f2e24" />
        <circle cx="83.6" cy="94.4" r="1.3" fill="#fff" />
        <circle cx="119.6" cy="94.4" r="1.3" fill="#fff" />
      </g>
      <g className={`transition-opacity duration-300 ${eyesClosed ? "opacity-100" : "opacity-0"}`}>
        <path
          d="M70 96q12-9 24 0"
          stroke="#3f2e24"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M106 96q12-9 24 0"
          stroke="#3f2e24"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      </g>
      <path
        d={mood === "done" ? "M84 114q16 14 32 0" : "M90 114q10 8 20 0"}
        className={`transition-opacity duration-300 ${smiling ? "opacity-100" : "opacity-0"}`}
        stroke="#3f2e24"
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
