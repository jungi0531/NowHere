import { ensureSessionSound, playStrike, setBellHint, stopSessionSound } from "@/lib/bell";
import { getNowSnapshot, subscribeNow } from "@/lib/clock";
import { getPendingSnapshot, getTimerSnapshot, readSoundMode, writePending, writeTimer } from "@/lib/persist";
import { remainingMs } from "@/lib/time";
import type { TimerPersist } from "@/lib/types";

const handled = new Set<number>();
let stopClock: (() => void) | null = null;
let armed = false;
let finishing = false;

function finishNaturally(timer: TimerPersist, now: number) {
  if (handled.has(timer.startedAt)) return;
  handled.add(timer.startedAt);
  const endedAt = new Date(now).toISOString();
  const startedAt = new Date(timer.startedAt).toISOString();
  writeTimer({
    ...timer,
    status: "done",
    pausedAt: null,
    endedAt,
    actualSeconds: timer.plannedSeconds,
  });
  const existing = getPendingSnapshot();
  if (!existing || existing.startedAt !== startedAt) {
    writePending({
      plannedSeconds: timer.plannedSeconds,
      actualSeconds: timer.plannedSeconds,
      startedAt,
      endedAt,
      noteDraft: "",
    });
  }
  stopSessionSound();
  if (readSoundMode() !== "silent" && !playStrike()) {
    setBellHint("replay");
  }
}

function disarm() {
  stopClock?.();
  stopClock = null;
  armed = false;
}

function tick() {
  if (finishing) return;
  const timer = getTimerSnapshot();
  if (!timer || timer.status !== "running") {
    if (timer?.status !== "done") stopSessionSound();
    disarm();
    return;
  }
  ensureSessionSound();
  const now = getNowSnapshot();
  if (now <= 0 || remainingMs(timer, now) > 0) return;
  finishing = true;
  finishNaturally(timer, now);
  finishing = false;
  disarm();
}

export function armTimer() {
  const timer = getTimerSnapshot();
  if (!timer || timer.status !== "running") {
    if (timer?.status !== "done") stopSessionSound();
    if (armed) disarm();
    return;
  }
  ensureSessionSound();
  if (armed) return;
  armed = true;
  stopClock = subscribeNow(() => tick());
  tick();
}
