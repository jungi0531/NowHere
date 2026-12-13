import type { PendingRecord, TimerPersist } from "@/lib/types";

const TIMER_KEY = "nowhere.timer";
const PENDING_KEY = "nowhere.pending";
const OWNER_KEY = "nowhere.owner";
const MUTE_KEY = "nowhere.mute";
const SOUND_KEY = "nowhere.sound";
const SOUND_EVENT = "nowhere-sound";
const DEMO_USER_KEY = "nowhere.demo.user";
const DEMO_EVENT = "nowhere-demo";
const MUTE_EVENT = "nowhere-mute";

const timerListeners = new Set<() => void>();
const pendingListeners = new Set<() => void>();

let timerCache: { raw: string | null; value: TimerPersist | null } | null = null;
let pendingCache: { raw: string | null; value: PendingRecord | null } | null = null;

function emitTimer() {
  timerListeners.forEach((listener) => listener());
}

function emitPending() {
  pendingListeners.forEach((listener) => listener());
}

function isTimer(value: unknown): value is TimerPersist {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.plannedSeconds === "number" &&
    typeof row.startedAt === "number" &&
    typeof row.accumulatedPauseMs === "number" &&
    (row.pausedAt === null || typeof row.pausedAt === "number") &&
    (row.status === "running" || row.status === "paused" || row.status === "done")
  );
}

function isPending(value: unknown): value is PendingRecord {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.plannedSeconds === "number" &&
    typeof row.actualSeconds === "number" &&
    typeof row.startedAt === "string" &&
    typeof row.endedAt === "string" &&
    typeof row.noteDraft === "string"
  );
}

export function subscribeTimer(listener: () => void) {
  timerListeners.add(listener);
  return () => timerListeners.delete(listener);
}

export function getTimerSnapshot(): TimerPersist | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(TIMER_KEY);
  } catch {
    raw = null;
  }
  if (timerCache && timerCache.raw === raw) return timerCache.value;
  let value: TimerPersist | null = null;
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      value = isTimer(parsed) ? parsed : null;
    } catch {
      value = null;
    }
  }
  timerCache = { raw, value };
  return value;
}

export function getTimerServerSnapshot(): TimerPersist | null {
  return null;
}

export function writeTimer(timer: TimerPersist | null) {
  if (typeof window === "undefined") return;
  try {
    if (!timer) {
      sessionStorage.removeItem(TIMER_KEY);
      timerCache = { raw: null, value: null };
    } else {
      const raw = JSON.stringify(timer);
      sessionStorage.setItem(TIMER_KEY, raw);
      timerCache = { raw, value: timer };
    }
  } catch {
    timerCache = { raw: timer ? JSON.stringify(timer) : null, value: timer };
  }
  emitTimer();
}

export function subscribePending(listener: () => void) {
  pendingListeners.add(listener);
  return () => pendingListeners.delete(listener);
}

export function getPendingSnapshot(): PendingRecord | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(PENDING_KEY);
  } catch {
    raw = null;
  }
  if (pendingCache && pendingCache.raw === raw) return pendingCache.value;
  let value: PendingRecord | null = null;
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      value = isPending(parsed) ? parsed : null;
    } catch {
      value = null;
    }
  }
  pendingCache = { raw, value };
  return value;
}

export function getPendingServerSnapshot(): PendingRecord | null {
  return null;
}

let boundOwner: string | null | undefined;

/** Drop this tab's timer and unsaved line when the signed-in person changes. */
export function adoptSessionOwner(userId: string | null) {
  if (typeof window === "undefined") return;
  let stored: string | null = null;
  try {
    stored = sessionStorage.getItem(OWNER_KEY);
  } catch {
    stored = null;
  }

  const first = boundOwner === undefined;
  const changed = !first && boundOwner !== userId;
  const foreign = Boolean(userId && stored && stored !== userId);
  const signedOut = changed && Boolean(boundOwner) && userId === null;

  if (foreign || signedOut) {
    writeTimer(null);
    writePending(null);
  }

  try {
    if (userId) sessionStorage.setItem(OWNER_KEY, userId);
    else if (changed) sessionStorage.removeItem(OWNER_KEY);
  } catch {
    // Storage can be blocked. The in-memory owner still tracks this tab.
  }
  boundOwner = userId;
}

export function writePending(pending: PendingRecord | null) {
  if (typeof window === "undefined") return;
  try {
    if (!pending) {
      sessionStorage.removeItem(PENDING_KEY);
      pendingCache = { raw: null, value: null };
    } else {
      const raw = JSON.stringify(pending);
      sessionStorage.setItem(PENDING_KEY, raw);
      pendingCache = { raw, value: pending };
    }
  } catch {
    pendingCache = { raw: pending ? JSON.stringify(pending) : null, value: pending };
  }
  emitPending();
}

export function subscribeMute(listener: () => void) {
  window.addEventListener(MUTE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(MUTE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function getMuteSnapshot() {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function getMuteServerSnapshot() {
  return false;
}

export function writeMuted(muted: boolean) {
  try {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch {
    // The toggle still updates this tab if storage is blocked.
  }
  window.dispatchEvent(new Event(MUTE_EVENT));
}

export type SoundMode = "silent" | "end" | "session";

export function readSoundMode(): SoundMode {
  if (typeof window === "undefined") return "end";
  try {
    const stored = localStorage.getItem(SOUND_KEY);
    if (stored === "silent" || stored === "end" || stored === "session") return stored;
    if (localStorage.getItem(MUTE_KEY) === "1") return "silent";
  } catch {
    return "end";
  }
  return "end";
}

export function getSoundSnapshot(): SoundMode {
  return readSoundMode();
}

export function getSoundServerSnapshot(): SoundMode {
  return "end";
}

export function writeSoundMode(mode: SoundMode) {
  try {
    localStorage.setItem(SOUND_KEY, mode);
  } catch {
    // The choice still applies in this tab when storage is blocked.
  }
  window.dispatchEvent(new Event(SOUND_EVENT));
}

export function subscribeSound(listener: () => void) {
  window.addEventListener(SOUND_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(SOUND_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function subscribeDemoUser(listener: () => void) {
  window.addEventListener(DEMO_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(DEMO_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function readDemoUserId() {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(DEMO_USER_KEY);
  } catch {
    return null;
  }
}

export function getDemoUserServerSnapshot(): string | null {
  return null;
}

export function enterDemo() {
  localStorage.setItem(DEMO_USER_KEY, "demo");
  window.dispatchEvent(new Event(DEMO_EVENT));
}

export function leaveDemo() {
  localStorage.removeItem(DEMO_USER_KEY);
  window.dispatchEvent(new Event(DEMO_EVENT));
}
