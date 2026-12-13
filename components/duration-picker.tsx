"use client";

import { MAX_MINUTES, MIN_MINUTES, PRESET_MINUTES } from "@/lib/constants";
import { tickle } from "@/lib/haptics";

type Props = {
  mode: "preset" | "custom";
  preset: number;
  customText: string;
  onPreset: (minutes: number) => void;
  onCustom: () => void;
  onCustomText: (value: string) => void;
};

export function DurationPicker({ mode, preset, customText, onPreset, onCustom, onCustomText }: Props) {
  const customValue = Number(customText);
  const customValid =
    Number.isInteger(customValue) && customValue >= MIN_MINUTES && customValue <= MAX_MINUTES;

  function bump(delta: number) {
    const base = customValid ? customValue : MIN_MINUTES;
    const next = Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, base + delta));
    onCustomText(String(next));
    tickle();
  }

  return (
    <div role="group" aria-label="명상 시간" className="border-t border-[var(--line)]">
      {PRESET_MINUTES.map((minutes) => {
        const selected = mode === "preset" && preset === minutes;
        return (
          <button
            key={minutes}
            type="button"
            aria-pressed={selected}
            aria-label={`${minutes}분`}
            onClick={() => {
              onPreset(minutes);
              tickle();
            }}
            className="press flex h-14 w-full items-baseline justify-between border-b border-[var(--line)]"
          >
            <span className={`num leading-none ${selected ? "text-[32px] text-[var(--ink)]" : "text-[22px] text-[var(--faint)]"}`}>
              {minutes}
            </span>
            <span className="text-[13px] leading-6 text-[var(--faint)]">분</span>
          </button>
        );
      })}
      <button
        type="button"
        aria-pressed={mode === "custom"}
        onClick={() => {
          onCustom();
          tickle();
        }}
        className="press flex h-14 w-full items-baseline justify-between border-b border-[var(--line)]"
      >
        <span className={mode === "custom" && customValid ? "num text-[32px] leading-none text-[var(--ink)]" : "serif text-[22px] leading-[1.45] text-[var(--faint)]"}>
          {mode === "custom" && customValid ? customValue : "직접"}
        </span>
        <span className="text-[13px] leading-6 text-[var(--faint)]">{mode === "custom" ? "분" : ""}</span>
      </button>
      {mode === "custom" ? (
        <div className="flex items-center justify-between py-4">
          <button
            type="button"
            aria-label="5분 줄이기"
            disabled={!customValid || customValue <= MIN_MINUTES}
            onClick={() => bump(-5)}
            className="press num grid h-11 w-11 place-items-center text-[28px] text-[var(--ink)] disabled:opacity-30"
          >
            −
          </button>
          <label>
            <span className="sr-only">직접 입력, 분</span>
            <input
              inputMode="numeric"
              value={customText}
              onChange={(event) => onCustomText(event.target.value.replace(/\D/g, "").slice(0, 3))}
              className="num w-24 bg-transparent text-center text-[32px] text-[var(--ink)] outline-none"
            />
          </label>
          <button
            type="button"
            aria-label="5분 늘리기"
            disabled={customValid && customValue >= MAX_MINUTES}
            onClick={() => bump(5)}
            className="press num grid h-11 w-11 place-items-center text-[28px] text-[var(--ink)] disabled:opacity-30"
          >
            +
          </button>
        </div>
      ) : null}
    </div>
  );
}
