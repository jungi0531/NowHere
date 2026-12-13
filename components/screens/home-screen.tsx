"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth-provider";
import { BellToggle } from "@/components/bell-toggle";
import { DurationPicker } from "@/components/duration-picker";
import { Monk } from "@/components/monk";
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
      시작하기
    </Button>
  );

  if (pending) {
    footer = (
      <div className="flex flex-col">
        <Button onClick={() => router.push("/record")}>한 줄 남기기</Button>
        <Button variant="ghost" onClick={() => selectedMinutes && begin(selectedMinutes)} disabled={!selectedMinutes}>
          새로 시작하기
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
          이어서 머물기
        </Button>
        <Button variant="ghost" onClick={() => selectedMinutes && begin(selectedMinutes)} disabled={!selectedMinutes}>
          새로 시작하기
        </Button>
      </div>
    );
  }

  return (
    <Frame footer={footer}>
      <div className="flex items-center justify-end gap-1">
        <BellToggle preview />
        <Link href="/history" className="press rounded-full px-3 py-2 text-[15px] font-semibold text-stone">
          기록
        </Link>
      </div>
      <div className="mt-8">
        {summary && summary.streak >= 2 ? (
          <p className="mb-4 inline-flex rounded-full bg-sand px-3 py-1.5 text-[13px] font-medium text-bark">
            {summary.streak}일째 이어가고 있어요
          </p>
        ) : null}
        {summary && summary.streak === 1 ? (
          <p className="mb-4 inline-flex rounded-full bg-sand px-3 py-1.5 text-[13px] font-medium text-bark">
            오늘 여기 있었어요
          </p>
        ) : null}
        <h1 className="text-[32px] font-semibold leading-tight tracking-tight">지금, 여기에</h1>
        <p className="mt-3 text-[16px] leading-6 text-stone">머무를 시간을 골라 주세요</p>
        {auth.demo ? <p className="mt-2 text-[13px] text-pebble">데모 · 이 기기에만 저장돼요</p> : null}
      </div>
      <div className="mt-8 flex justify-center">
        <Monk mood="idle" className="w-[104px]" />
      </div>
      <div className="mt-8 pb-4">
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
