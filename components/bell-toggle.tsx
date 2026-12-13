"use client";

import { useSyncExternalStore } from "react";
import { SoundIcon } from "@/components/icons";
import { playBell, unlockBell } from "@/lib/bell";
import { tickle } from "@/lib/haptics";
import { getMuteServerSnapshot, getMuteSnapshot, subscribeMute, writeMuted } from "@/lib/persist";

export function BellToggle({ preview = false }: { preview?: boolean }) {
  const muted = useSyncExternalStore(subscribeMute, getMuteSnapshot, getMuteServerSnapshot);

  return (
    <button
      type="button"
      aria-pressed={muted}
      aria-label={muted ? "종소리 켜기" : "종소리 끄기"}
      className="press grid h-11 w-11 place-items-center rounded-full text-[var(--ink)]"
      onClick={() => {
        const next = !muted;
        writeMuted(next);
        tickle();
        if (!next && preview) {
          unlockBell();
          playBell();
        }
      }}
    >
      <SoundIcon muted={muted} />
    </button>
  );
}
