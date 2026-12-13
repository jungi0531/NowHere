"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth-provider";
import { BellToggle } from "@/components/bell-toggle";
import { Mark } from "@/components/mark";
import { DurationPicker } from "@/components/duration-picker";
import { MetaLine } from "@/components/meta-line";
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
      <div className="flex h-11 items-center justify-between">
        <Mark className="w-7" />
        <div className="flex items-center">
          <BellToggle preview />
          <Link href="/history" className="press grid h-11 items-center px-3 text-[14px] leading-6 text-[var(--muted)]">
            기록
          </Link>
        </div>
      </div>
      <div className="mt-8">
        <MetaLine />
        <h1 className="serif mt-6 text-[32px] leading-[1.45]">오늘의 숨</h1>
        <p className="mt-2 min-h-5 text-[13px] text-[var(--muted)]">
          {summary && summary.streak >= 2 ? `${summary.streak}일째` : summary?.streak === 1 ? "오늘도" : ""}
          {auth.demo ? `${summary && summary.streak > 0 ? " · " : ""}이 기기에만` : ""}
        </p>
      </div>
      <div className="mt-10 pb-4">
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
