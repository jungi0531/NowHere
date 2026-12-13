export type TimerStatus = "running" | "paused" | "done";

export type TimerPersist = {
  plannedSeconds: number;
  startedAt: number;
  accumulatedPauseMs: number;
  pausedAt: number | null;
  status: TimerStatus;
  endedAt: string | null;
  actualSeconds: number | null;
};

export type PendingRecord = {
  plannedSeconds: number;
  actualSeconds: number;
  startedAt: string;
  endedAt: string;
  noteDraft: string;
};

export type MeditationSession = {
  id: string;
  plannedSeconds: number;
  actualSeconds: number;
  startedAt: string;
  endedAt: string;
  note: string | null;
  createdAt: string;
};

export type NewSession = {
  plannedSeconds: number;
  actualSeconds: number;
  startedAt: string;
  endedAt: string;
  note: string | null;
};
