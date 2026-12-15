"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/components/auth-provider";
import { playPulse, playStrike, syncSessionSound, unlockBell } from "@/lib/bell";
import { tickle } from "@/lib/haptics";
import {
  getSoundServerSnapshot,
  getSoundSnapshot,
  subscribeSound,
  writeSoundMode,
  type SoundMode,
} from "@/lib/persist";
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  subscribeTheme,
  writeThemeChoice,
  type ThemeChoice,
} from "@/lib/theme";

const THEMES: { id: ThemeChoice; label: string }[] = [
  { id: "system", label: "시스템" },
  { id: "light", label: "밝게" },
  { id: "dark", label: "어둡게" },
];

const SOUNDS: { id: SoundMode; label: string }[] = [
  { id: "silent", label: "조용히" },
  { id: "end", label: "끝날 때 한 번" },
  { id: "session", label: "명상 내내" },
];

export function SettingsButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="press grid h-11 items-center px-3 text-[14px] leading-6 text-[var(--muted)]"
        onClick={() => setOpen(true)}
      >
        설정
      </button>
      <SettingsSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const auth = useAuth();
  const sound = useSyncExternalStore(subscribeSound, getSoundSnapshot, getSoundServerSnapshot);
  const choice = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeServerSnapshot);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center lg:px-8">
      <button type="button" className="absolute inset-0 bg-black/35" aria-label="닫기" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={panelRef}
        tabIndex={-1}
        className="sheet-up relative w-full max-w-[480px] rounded-none border-t border-[var(--line)] bg-[var(--paper)] px-7 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] outline-none lg:max-w-[440px] lg:border lg:border-[var(--line)] lg:pb-8"
      >
        <div className="mb-8 flex items-center justify-between">
          <h2 id={titleId} className="serif text-[26px] leading-[1.45]">
            설정
          </h2>
          <button type="button" className="press h-11 px-2 text-[13px] text-[var(--faint)]" onClick={onClose}>
            닫기
          </button>
        </div>

        <p className="eyebrow text-[12px] text-[var(--faint)]">소리</p>
        <div role="radiogroup" aria-label="소리" className="mt-1 border-t border-[var(--line)]">
          {SOUNDS.map((mode) => {
            const selected = sound === mode.id;
            return (
              <div key={mode.id} className="flex items-center justify-between border-b border-[var(--line)]">
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`press h-14 flex-1 text-left text-[15px] ${selected ? "text-[var(--ink)]" : "text-[var(--faint)]"}`}
                  onClick={() => {
                    writeSoundMode(mode.id);
                    syncSessionSound();
                    tickle();
                  }}
                >
                  {mode.label}
                </button>
                <button
                  type="button"
                  className="press h-11 px-2 text-[13px] text-[var(--muted)]"
                  onClick={() => {
                    unlockBell();
                    if (mode.id === "end") playStrike();
                    if (mode.id === "session") playPulse();
                    tickle();
                  }}
                >
                  들어보기
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-8">
          <p className="eyebrow text-[12px] text-[var(--faint)]">화면</p>
          <div role="radiogroup" aria-label="화면" className="mt-1 flex gap-6">
            {THEMES.map((theme) => {
              const selected = choice === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`press h-11 text-[15px] ${selected ? "border-b border-[var(--ink)] text-[var(--ink)]" : "text-[var(--faint)]"}`}
                  onClick={() => {
                    writeThemeChoice(theme.id);
                    tickle();
                  }}
                >
                  {theme.label}
                </button>
              );
            })}
          </div>
        </div>

        {auth.demo ? <p className="mt-10 text-[12px] text-[var(--faint)]">이 기기에만 남아요</p> : null}
      </div>
    </div>,
    document.body,
  );
}
