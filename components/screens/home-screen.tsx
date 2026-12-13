"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth-provider";
import { DurationPicker } from "@/components/duration-picker";
import { MetaLine } from "@/components/meta-line";
import { SettingsButton } from "@/components/settings-sheet";
import { Splash } from "@/components/splash";
import { Button, Frame } from "@/components/ui";
import { beginSessionSound, setBellHint, unlockBell } from "@/lib/bell";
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

  const resumeSeconds = resumable && timer ? timer.plannedSeconds : null;

  return (
    <Frame
      footer={
        <HomeDock pending={Boolean(pending)} selectedMinutes={selectedMinutes} resumeSeconds={resumeSeconds} />
      }
      footerClassName="lg:hidden"
    >
      <div className="flex h-11 items-center justify-end">
        <SettingsButton />
        <Link href="/history" className="press grid h-11 items-center px-3 text-[14px] leading-6 text-[var(--muted)]">
          기록
        </Link>
      </div>
      <div className="mt-8 lg:mt-20 lg:grid lg:min-h-[62vh] lg:grid-cols-[minmax(0,1fr)_minmax(280px,400px)] lg:items-center lg:gap-x-20">
        <div>
          <MetaLine />
          <h1 className="serif mt-6 text-[32px] leading-[1.45] lg:text-[56px]">오늘의 숨</h1>
          {summary && summary.streak > 0 ? (
            <p className="mt-2 min-h-4 text-[12px] leading-4 text-[var(--faint)]">
              {summary.streak >= 2 ? `${summary.streak}일째` : "오늘도"}
            </p>
          ) : null}
        </div>
        <div className="mt-10 pb-4 lg:mt-0 lg:pb-0">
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
          <div className="mt-8 hidden lg:block">
            <HomeDock pending={Boolean(pending)} selectedMinutes={selectedMinutes} resumeSeconds={resumeSeconds} />
          </div>
        </div>
      </div>
    </Frame>
  );
}

function HomeDock({
  pending,
  selectedMinutes,
  resumeSeconds,
}: {
  pending: boolean;
  selectedMinutes: number | null;
  resumeSeconds: number | null;
}) {
  const router = useRouter();

  function begin(minutes: number) {
    unlockBell();
    beginSessionSound();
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

  if (pending) {
    return (
      <div className="flex flex-col">
        <Button onClick={() => router.push("/record")}>한 줄 남기기</Button>
        <Button variant="ghost" onClick={() => selectedMinutes && begin(selectedMinutes)} disabled={!selectedMinutes}>
          새로 앉기
        </Button>
      </div>
    );
  }

  if (resumeSeconds != null) {
    return (
      <div className="flex flex-col">
        <Button
          onClick={() => {
            unlockBell();
            router.push(`/timer?m=${resumeSeconds / 60}`);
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
    <Button onClick={() => selectedMinutes && begin(selectedMinutes)} disabled={!selectedMinutes}>
      앉기
    </Button>
  );
}
