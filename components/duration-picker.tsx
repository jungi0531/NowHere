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
    <div>
      <div className="grid grid-cols-2 gap-3" role="group" aria-label="명상 시간">
        {PRESET_MINUTES.map((minutes) => {
          const selected = mode === "preset" && preset === minutes;
          return (
            <button
              key={minutes}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                onPreset(minutes);
                tickle();
              }}
              className={`press h-[72px] rounded-2xl text-[20px] font-semibold ${
                selected ? "bg-mist text-leaf-press ring-1 ring-leaf-soft" : "bg-canvas text-ink"
              }`}
            >
              {minutes}분
            </button>
          );
        })}
      </div>
      <button
        type="button"
        aria-pressed={mode === "custom"}
        onClick={() => {
          onCustom();
          tickle();
        }}
        className={`press mt-3 h-14 w-full rounded-2xl text-[17px] font-semibold ${
          mode === "custom" ? "bg-mist text-leaf-press ring-1 ring-leaf-soft" : "bg-canvas text-ink"
        }`}
      >
        직접 입력
      </button>
      {mode === "custom" ? (
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-mist px-3 py-3">
          <button
            type="button"
            aria-label="5분 줄이기"
            disabled={!customValid || customValue <= MIN_MINUTES}
            onClick={() => bump(-5)}
            className="press grid h-12 w-12 place-items-center rounded-xl bg-white text-[24px] text-ink disabled:text-[#b0b8c1]"
          >
            −
          </button>
          <label className="text-center">
            <span className="sr-only">직접 입력, 분</span>
            <input
              inputMode="numeric"
              value={customText}
              onChange={(event) => onCustomText(event.target.value.replace(/\D/g, "").slice(0, 3))}
              className="w-20 bg-transparent text-center text-[28px] font-semibold outline-none"
            />
            <span className="block text-[12px] text-stone">1–180분</span>
          </label>
          <button
            type="button"
            aria-label="5분 늘리기"
            disabled={customValid && customValue >= MAX_MINUTES}
            onClick={() => bump(5)}
            className="press grid h-12 w-12 place-items-center rounded-xl bg-white text-[24px] text-ink disabled:text-[#b0b8c1]"
          >
            +
          </button>
        </div>
      ) : null}
    </div>
  );
}
