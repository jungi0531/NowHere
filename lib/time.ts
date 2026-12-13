export type TimerSnapshot = {
  plannedSeconds: number;
  startedAt: number;
  accumulatedPauseMs: number;
  pausedAt: number | null;
};

// Remaining time comes from timestamps. A locked iOS screen can freeze JS
// intervals, but it cannot change the clock this function reads.
export function activeElapsedMs(timer: TimerSnapshot, now: number) {
  const end = timer.pausedAt ?? now;
  return Math.max(0, end - timer.startedAt - timer.accumulatedPauseMs);
}

export function remainingMs(timer: TimerSnapshot, now: number) {
  return Math.max(0, timer.plannedSeconds * 1000 - activeElapsedMs(timer, now));
}

export function dayKeyFromDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function previousDayKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  utc.setUTCDate(utc.getUTCDate() - 1);
  const nextYear = utc.getUTCFullYear();
  const nextMonth = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const nextDay = String(utc.getUTCDate()).padStart(2, "0");
  return `${nextYear}-${nextMonth}-${nextDay}`;
}

export function consecutiveStreak(dayKeys: string[], today: string) {
  const days = new Set(dayKeys);
  let cursor = days.has(today) ? today : previousDayKey(today);
  if (!days.has(cursor)) return 0;
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor = previousDayKey(cursor);
  }
  return count;
}

export function summarize(
  sessions: { startedAt: string; actualSeconds: number }[],
  now = new Date(),
) {
  const streak = consecutiveStreak(
    sessions.map((session) => dayKeyFromDate(new Date(session.startedAt))),
    dayKeyFromDate(now),
  );
  const totalMinutes = Math.round(
    sessions.reduce((sum, session) => sum + session.actualSeconds, 0) / 60,
  );
  return {
    streak,
    totalSessions: sessions.length,
    totalMinutes,
  };
}
