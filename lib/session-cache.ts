"use client";

import { useSyncExternalStore } from "react";
import { listSessions } from "@/lib/sessions";
import type { MeditationSession } from "@/lib/types";

export type SessionCache = {
  status: "idle" | "loading" | "ready" | "error";
  sessions: MeditationSession[];
  error: string | null;
};

const EMPTY: SessionCache = { status: "idle", sessions: [], error: null };
let cache: SessionCache = EMPTY;
let ticket = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeSessions(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSessionsSnapshot() {
  return cache;
}

export function getSessionsServerSnapshot() {
  return EMPTY;
}

export function clearSessionCache() {
  ticket += 1;
  cache = EMPTY;
  emit();
}

export async function refreshSessions() {
  const current = ticket + 1;
  ticket = current;
  if (cache.status !== "ready") {
    cache = { status: "loading", sessions: cache.sessions, error: null };
    emit();
  }
  try {
    const sessions = await listSessions();
    if (current !== ticket) return;
    cache = { status: "ready", sessions, error: null };
    emit();
  } catch (error) {
    console.error(error);
    if (current !== ticket) return;
    cache = {
      status: "error",
      sessions: [],
      error: "기록을 불러오지 못했어요",
    };
    emit();
  }
}

export function useSessions() {
  return useSyncExternalStore(subscribeSessions, getSessionsSnapshot, getSessionsServerSnapshot);
}
