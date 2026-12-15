import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatClock, formatDayHeading, formatSessionLength } from "./format";
import {
  activeElapsedMs,
  consecutiveStreak,
  dayKeyFromDate,
  previousDayKey,
  remainingMs,
  summarize,
  type TimerSnapshot,
} from "./time";

function timer(overrides: Partial<TimerSnapshot> = {}): TimerSnapshot {
  return {
    plannedSeconds: 600,
    startedAt: 1_000_000,
    accumulatedPauseMs: 0,
    pausedAt: null,
    ...overrides,
  };
}

describe("remaining time", () => {
  it("counts down from the start timestamp instead of a tick counter", () => {
    const running = timer();
    assert.equal(remainingMs(running, running.startedAt), 600_000);
    assert.equal(remainingMs(running, running.startedAt + 90_000), 510_000);
    assert.equal(remainingMs(running, running.startedAt + 600_000), 0);
    assert.equal(remainingMs(running, running.startedAt + 900_000), 0);
  });

  it("stays frozen while paused, even if the screen was locked", () => {
    const paused = timer({ pausedAt: 1_000_000 + 60_000 });
    assert.equal(remainingMs(paused, paused.startedAt + 60_000), 540_000);
    assert.equal(remainingMs(paused, paused.startedAt + 60 * 60_000), 540_000);
  });

  it("continues after a pause without counting the paused gap", () => {
    const resumed = timer({ accumulatedPauseMs: 120_000 });
    const now = resumed.startedAt + 120_000 + 30_000;
    assert.equal(activeElapsedMs(resumed, now), 30_000);
    assert.equal(remainingMs(resumed, now), 570_000);
  });
});

describe("streak", () => {
  it("counts today and the days directly before it", () => {
    assert.equal(consecutiveStreak(["2026-12-11", "2026-12-12", "2026-12-13"], "2026-12-13"), 3);
  });

  it("keeps the streak when today is still empty but yesterday is not", () => {
    assert.equal(consecutiveStreak(["2026-12-11", "2026-12-12"], "2026-12-13"), 2);
  });

  it("breaks when the most recent day is older than yesterday", () => {
    assert.equal(consecutiveStreak(["2026-12-11"], "2026-12-13"), 0);
  });

  it("does not bridge a missing day", () => {
    assert.equal(consecutiveStreak(["2026-12-13", "2026-12-11"], "2026-12-13"), 1);
  });

  it("steps across month boundaries and leap days", () => {
    assert.equal(previousDayKey("2026-03-01"), "2026-02-28");
    assert.equal(previousDayKey("2024-03-01"), "2024-02-29");
    assert.equal(consecutiveStreak(["2026-02-28", "2026-03-01"], "2026-03-01"), 2);
  });
});

describe("summary and labels", () => {
  it("uses the local calendar day and rounds total minutes", () => {
    const sessions = [
      { startedAt: new Date(2026, 11, 13, 8).toISOString(), actualSeconds: 600 },
      { startedAt: new Date(2026, 11, 13, 21).toISOString(), actualSeconds: 300 },
      { startedAt: new Date(2026, 11, 12, 9).toISOString(), actualSeconds: 600 },
    ];
    const result = summarize(sessions, new Date(2026, 11, 13, 22));
    assert.equal(result.streak, 2);
    assert.equal(result.totalSessions, 3);
    assert.equal(result.totalMinutes, 25);
    assert.equal(dayKeyFromDate(new Date(2026, 11, 13, 23, 30)), "2026-12-13");
  });

  it("formats the clock by rounding up partial seconds", () => {
    assert.equal(formatClock(600_000), "10:00");
    assert.equal(formatClock(599_001), "10:00");
    assert.equal(formatClock(59_001), "01:00");
    assert.equal(formatClock(0), "00:00");
  });

  it("labels a completed sitting with the planned minutes", () => {
    assert.equal(formatSessionLength(600, 600), "10분");
    assert.equal(formatSessionLength(599, 600), "10분");
    assert.equal(formatSessionLength(90, 600), "2분");
    assert.equal(formatSessionLength(12, 600), "1분 미만");
  });

  it("names today, yesterday, and older days", () => {
    assert.equal(formatDayHeading("2026-12-13", "2026-12-13"), "오늘");
    assert.equal(formatDayHeading("2026-12-12", "2026-12-13"), "어제");
    assert.match(formatDayHeading("2026-12-01", "2026-12-13"), /12월 1일/);
    assert.match(formatDayHeading("2025-12-01", "2026-12-13"), /2025년/);
  });
});
