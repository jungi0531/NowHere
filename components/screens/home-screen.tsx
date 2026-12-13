"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth-provider";
import { BellToggle } from "@/components/bell-toggle";
import { DurationPicker } from "@/components/duration-picker";
import { Splash } from "@/components/splash";
import { Button, Frame } from "@/components/ui";
import { setBellHint, unlockBell } from "@/lib/bell";
import { useNow } from "@/lib/clock";
import {
  DEFAULT_CUSTOM_MINUTES,
  DEFAULT_MINUTES,
  MAX_MINUTES,
  MIN_MINUTES,
} from "@/lib/constants";
import { useHydrated } from "@/lib/hydrate";
import {
  getPendingServerSnapshot,
  getPendingSnapshot,
  getTimerServerSnapshot,
  getTimerSnapshot,
  subscribePending,
  subscribeTimer,
  writePending,
  writeTimer,
} from "@/lib/persist";
import { useSessions } from "@/lib/session-cache";
import { summarize, remainingMs } from "@/lib/time";

export function HomeScreen() {
  const auth = useAuth();
  const hydrated = useHydrated();
  const router = useRouter();
  const sessions = useSessions();
  const timer = useSyncExternalStore(subscribeTimer, getTimerSnapshot, getTimerServerSnapshot);
  const pending = useSyncExternalStore(subscribePending, getPendingSnapshot, getPendingServerSnapshot);
  const now = useNow(Boolean(timer?.status === "running"));
  const [mode, setMode] = useState<"preset" | "custom">("preset");
  const [preset, setPreset] = useState(DEFAULT_MINUTES);
  const [customText, setCustomText] = useState(String(DEFAULT_CUSTOM_MINUTES));

  useEffect(() => {
    if (hydrated && auth.ready && !auth.userId) router.replace("/");
  }, [hydrated, auth.ready, auth.userId, router]);

  if (!hydrated || !auth.ready || !auth.userId) return <Splash />;
  if (timer?.status === "running" && now <= 0) return <Splash />;

  const customValue = Number(customText);
  const customValid =
    Number.isInteger(customValue) && customValue >= MIN_MINUTES && customValue <= MAX_MINUTES;
  const selectedMinutes = mode === "preset" ? preset : customValid ? customValue : null;
  const clockNow = timer?.pausedAt ?? now;
  const resumable = Boolean(
    timer && timer.status !== "done" && clockNow > 0 && remainingMs(timer, clockNow) > 0,
  );
  const summary = sessions.status === "ready" ? summarize(sessions.sessions) : null;

  function begin(minutes: number) {
    unlockBell();
    setBellHint("idle");
    writeTimer({
      plannedSeconds: minutes * 60,
      startedAt: Date.now(),
      accumulatedPauseMs: 0,
      pausedAt: null,
      status: "running",
      endedAt: null,
      actualSeconds: null,
    });
    writePending(null);
    router.push(`/timer?m=${minutes}`);
  }

  let footer = (
    <Button onClick={() => selectedMinutes && begin(selectedMinutes)} disabled={!selectedMinutes}>
      앉기
    </Button>
  );

  if (pending) {
    footer = (
      <div className="flex flex-col">
        <Button onClick={() => router.push("/record")}>한 줄 남기기</Button>
        <Button variant="ghost" onClick={() => selectedMinutes && begin(selectedMinutes)} disabled={!selectedMinutes}>
          새로 앉기
        </Button>
      </div>
    );
  } else if (resumable && timer) {
    footer = (
      <div className="flex flex-col">
        <Button
          onClick={() => {
            unlockBell();
            router.push(`/timer?m=${timer.plannedSeconds / 60}`);
          }}
        >
          이어서
        </Button>
        <Button variant="ghost" onClick={() => selectedMinutes && begin(selectedMinutes)} disabled={!selectedMinutes}>
          새로 앉기
        </Button>
      </div>
    );
  }

  return (
    <Frame footer={footer}>
      <div className="chrome flex items-center justify-end gap-1">
        <BellToggle preview />
        <Link href="/history" className="press rounded-full px-3 py-2 text-[14px] text-[var(--muted)]">
          기록
        </Link>
      </div>
      <div className="mt-16">
        {summary && summary.streak >= 2 ? (
          <p className="mb-5 text-[13px] text-[var(--clay)]">{summary.streak}일째</p>
        ) : null}
        {summary && summary.streak === 1 ? (
          <p className="mb-5 text-[13px] text-[var(--clay)]">오늘도</p>
        ) : null}
        <h1 className="serif text-[40px] leading-tight">오늘의 숨</h1>
        {auth.demo ? <p className="mt-3 text-[13px] text-[var(--faint)]">데모 · 이 기기에만</p> : null}
      </div>
      <div className="mt-auto pb-2">
        <DurationPicker
          mode={mode}
          preset={preset}
          customText={customText}
          onPreset={(minutes) => {
            setMode("preset");
            setPreset(minutes);
          }}
          onCustom={() => setMode("custom")}
          onCustomText={setCustomText}
        />
      </div>
    </Frame>
  );
}
