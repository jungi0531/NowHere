"use client";

import { useSyncExternalStore } from "react";

let nowValue = 0;
let intervalId: number | null = null;
const listeners = new Set<() => void>();

function publish() {
  nowValue = Date.now();
  listeners.forEach((listener) => listener());
}

export function subscribeNow(listener: () => void) {
  listeners.add(listener);
  if (intervalId == null) {
    nowValue = Date.now();
    intervalId = window.setInterval(publish, 200);
    document.addEventListener("visibilitychange", publish);
    window.addEventListener("pageshow", publish);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && intervalId != null) {
      window.clearInterval(intervalId);
      intervalId = null;
      document.removeEventListener("visibilitychange", publish);
      window.removeEventListener("pageshow", publish);
    }
  };
}

export function getNowSnapshot() {
  return nowValue;
}

export function getNowServerSnapshot() {
  return 0;
}

export function useNow(active: boolean) {
  return useSyncExternalStore(
    (listener) => (active ? subscribeNow(listener) : () => {}),
    () => (active ? nowValue : 0),
    getNowServerSnapshot,
  );
}
