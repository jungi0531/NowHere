type BellHint = "idle" | "replay";

let audio: AudioContext | null = null;
let hint: BellHint = "idle";
const listeners = new Set<() => void>();

function context() {
  if (typeof window === "undefined") return null;
  const extended = window as Window & { webkitAudioContext?: typeof AudioContext };
  const Ctor = window.AudioContext ?? extended.webkitAudioContext;
  if (!Ctor) return null;
  audio ??= new Ctor();
  return audio;
}

export function unlockBell() {
  const current = context();
  if (current?.state === "suspended") {
    void current.resume();
  }
}

export function playBell() {
  try {
    const current = context();
    if (!current) return false;
    if (current.state === "suspended") {
      void current.resume();
      return false;
    }

    const now = current.currentTime;
    const master = current.createGain();
    master.gain.setValueAtTime(0.42, now);
    master.connect(current.destination);

    const fundamental = 174.6;
    const partials = [
      { ratio: 1, gain: 0.22, duration: 4.4 },
      { ratio: 2.76, gain: 0.08, duration: 3.4 },
      { ratio: 5.04, gain: 0.035, duration: 2.5 },
      { ratio: 8.15, gain: 0.016, duration: 1.7 },
    ];

    for (const partial of partials) {
      const osc = current.createOscillator();
      const gain = current.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(fundamental * partial.ratio, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(partial.gain, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + partial.duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + partial.duration + 0.05);
    }

    const length = Math.floor(current.sampleRate * 0.18);
    const buffer = current.createBuffer(1, length, current.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / data.length);
    }
    const noise = current.createBufferSource();
    const filter = current.createBiquadFilter();
    const noiseGain = current.createGain();
    noise.buffer = buffer;
    filter.type = "bandpass";
    filter.frequency.value = 620;
    filter.Q.value = 0.7;
    noiseGain.gain.setValueAtTime(0.08, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(master);
    noise.start(now);
    noise.stop(now + 0.2);
    return true;
  } catch {
    return false;
  }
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
