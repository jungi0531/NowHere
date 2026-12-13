"use client";

import { useEffect, useRef } from "react";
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
  const scroller = useRef<HTMLDivElement>(null);
  const customValue = Number(customText);
  const customValid =
    Number.isInteger(customValue) && customValue >= MIN_MINUTES && customValue <= MAX_MINUTES;

  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const id = mode === "custom" ? "dur-custom" : `dur-${preset}`;
    const target = root.querySelector<HTMLElement>(`#${id}`);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target?.scrollIntoView({ inline: "center", block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, [mode, preset]);

  function bump(delta: number) {
    const base = customValid ? customValue : MIN_MINUTES;
    const next = Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, base + delta));
    onCustomText(String(next));
    tickle();
  }

  return (
    <div>
      <div
        ref={scroller}
        className="durations flex snap-x snap-mandatory overflow-x-auto scroll-px-[29vw] px-[29vw]"
        role="group"
        aria-label="명상 시간"
      >
        {PRESET_MINUTES.map((minutes) => {
          const selected = mode === "preset" && preset === minutes;
          return (
            <button
              key={minutes}
              id={`dur-${minutes}`}
              type="button"
              aria-pressed={selected}
              aria-label={`${minutes}분`}
              onClick={() => {
                onPreset(minutes);
                tickle();
              }}
              className="press flex w-[42vw] shrink-0 snap-center flex-col items-center py-4"
            >
              <span className={`num text-[68px] leading-none ${selected ? "text-[var(--ink)]" : "text-[var(--faint)]"}`}>
                {minutes}
              </span>
              <span className={`mt-3 h-1 w-1 rounded-full ${selected ? "bg-[var(--sage)]" : "bg-transparent"}`} />
            </button>
          );
        })}
        <button
          id="dur-custom"
          type="button"
          aria-pressed={mode === "custom"}
          onClick={() => {
            onCustom();
            tickle();
          }}
          className="press flex w-[42vw] shrink-0 snap-center flex-col items-center py-4"
        >
          <span
            className={`num text-[68px] leading-none ${mode === "custom" ? "text-[var(--ink)]" : "text-[var(--faint)]"}`}
          >
            {mode === "custom" && customValid ? customValue : "·"}
          </span>
          <span className="mt-2 text-[12px] text-[var(--muted)]">직접</span>
        </button>
      </div>
      {mode === "custom" ? (
        <div className="mt-2 flex items-center justify-center gap-8">
          <button
            type="button"
            aria-label="5분 줄이기"
            disabled={!customValid || customValue <= MIN_MINUTES}
            onClick={() => bump(-5)}
            className="press num h-12 w-12 text-[32px] text-[var(--muted)] disabled:opacity-30"
          >
            −
          </button>
          <label className="text-center">
            <span className="sr-only">직접 입력, 분</span>
            <input
              inputMode="numeric"
              value={customText}
              onChange={(event) => onCustomText(event.target.value.replace(/\D/g, "").slice(0, 3))}
              className="num w-24 bg-transparent text-center text-[40px] text-[var(--ink)] outline-none"
            />
          </label>
          <button
            type="button"
            aria-label="5분 늘리기"
            disabled={customValid && customValue >= MAX_MINUTES}
            onClick={() => bump(5)}
            className="press num h-12 w-12 text-[32px] text-[var(--muted)] disabled:opacity-30"
          >
            +
          </button>
        </div>
      ) : (
        <p className="mt-1 text-center text-[13px] text-[var(--muted)]">분</p>
      )}
    </div>
  );
}
