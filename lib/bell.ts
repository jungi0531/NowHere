import { getTimerSnapshot, readSoundMode } from "@/lib/persist";

type BellHint = "idle" | "replay";
type Clip = "strike" | "pulse";

const PULSE_EVERY_MS = 52_000;

let audio: AudioContext | null = null;
let hint: BellHint = "idle";
const listeners = new Set<() => void>();
const clips = new Map<Clip, Promise<AudioBuffer | null>>();
const bedSources = new Set<{ source: AudioBufferSourceNode; gain: GainNode }>();
let bedTimer: number | null = null;
let bedOn = false;

function context() {
  if (typeof window === "undefined") return null;
  const extended = window as Window & { webkitAudioContext?: typeof AudioContext };
  const Ctor = window.AudioContext ?? extended.webkitAudioContext;
  if (!Ctor) return null;
  audio ??= new Ctor();
  return audio;
}

function clipUrl(clip: Clip) {
  const probe = document.createElement("audio");
  const ogg = probe.canPlayType("audio/ogg; codecs=vorbis");
  return ogg === "" ? `/sounds/${clip}.m4a` : `/sounds/${clip}.ogg`;
}

function loadClip(clip: Clip) {
  const current = context();
  if (!current) return Promise.resolve(null);
  const cached = clips.get(clip);
  if (cached) return cached;
  const pending = fetch(clipUrl(clip))
    .then((response) => response.arrayBuffer())
    .then((bytes) => current.decodeAudioData(bytes))
    .catch(() => null);
  clips.set(clip, pending);
  return pending;
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeBellHint(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getBellHint() {
  return hint;
}

export function getBellHintServer(): BellHint {
  return "idle";
}

export function setBellHint(next: BellHint) {
  if (hint === next) return;
  hint = next;
  emit();
}

export function unlockBell() {
  const current = context();
  if (!current) return;
  if (current.state === "suspended") void current.resume();
  const buffer = current.createBuffer(1, 1, current.sampleRate);
  const source = current.createBufferSource();
  source.buffer = buffer;
  source.connect(current.destination);
  try {
    source.start();
  } catch {
    // A second unlock in the same gesture can start before the context is ready.
  }
  void loadClip("strike");
  void loadClip("pulse");
}

function playClip(clip: Clip, gainValue: number, resume: boolean, track: boolean) {
  const current = context();
  if (!current) return false;
  if (current.state === "suspended") {
    if (!resume) return false;
    void current.resume().then(() => playClip(clip, gainValue, false, track));
    return true;
  }
  const pending = clips.get(clip) ?? loadClip(clip);
  void pending.then((buffer) => {
    if (!buffer || !audio || audio.state !== "running") return;
    if (track && !bedOn) return;
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = buffer;
    gain.gain.setValueAtTime(gainValue, audio.currentTime);
    source.connect(gain);
    gain.connect(audio.destination);
    source.start();
    if (!track) return;
    const node = { source, gain };
    bedSources.add(node);
    source.onended = () => bedSources.delete(node);
  });
  return true;
}

export function playStrike() {
  return playClip("strike", 0.9, true, false);
}

export function playPulse() {
  return playClip("pulse", 0.7, true, false);
}

function clearBedTimer() {
  if (bedTimer == null) return;
  window.clearInterval(bedTimer);
  bedTimer = null;
}

function fadeBed() {
  const current = audio;
  clearBedTimer();
  if (!current) {
    bedSources.clear();
    return;
  }
  const now = current.currentTime;
  for (const node of bedSources) {
    node.gain.gain.cancelScheduledValues(now);
    node.gain.gain.setValueAtTime(Math.max(node.gain.gain.value, 0.0001), now);
    node.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    try {
      node.source.stop(now + 0.22);
    } catch {
      // The node may already have ended.
    }
  }
  bedSources.clear();
}

export function stopSessionSound() {
  bedOn = false;
  fadeBed();
}

function schedulePulses() {
  clearBedTimer();
  bedTimer = window.setInterval(() => {
    if (!bedOn || readSoundMode() !== "session") {
      stopSessionSound();
      return;
    }
    const timer = getTimerSnapshot();
    if (!timer || timer.status !== "running") {
      stopSessionSound();
      return;
    }
    playClip("pulse", 0.7, false, true);
  }, PULSE_EVERY_MS);
}

export function beginSessionSound() {
  if (readSoundMode() !== "session") {
    stopSessionSound();
    return;
  }
  const current = context();
  stopSessionSound();
  bedOn = true;
  const go = () => {
    if (!bedOn || readSoundMode() !== "session") return;
    playClip("strike", 0.9, false, true);
    schedulePulses();
  };
  if (current?.state === "suspended") {
    void current.resume().then(go);
    return;
  }
  go();
}

export function ensureSessionSound() {
  if (readSoundMode() !== "session") {
    stopSessionSound();
    return;
  }
  const timer = getTimerSnapshot();
  if (!timer || timer.status !== "running") {
    stopSessionSound();
    return;
  }
  if (bedOn) return;
  bedOn = true;
  schedulePulses();
}

export function syncSessionSound() {
  ensureSessionSound();
}
