"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth-provider";
import { BellToggle } from "@/components/bell-toggle";
import { Monk } from "@/components/monk";
import { Splash } from "@/components/splash";
import { Button, Frame, Sheet } from "@/components/ui";
import {
  getBellHint,
  getBellHintServer,
  playBell,
  setBellHint,
  subscribeBellHint,
  unlockBell,
} from "@/lib/bell";
import { useNow } from "@/lib/clock";
import { MAX_MINUTES, MIN_MINUTES, SHORT_SESSION_SECONDS } from "@/lib/constants";
import { formatClock } from "@/lib/format";
import { useHydrated } from "@/lib/hydrate";
import {
  getMuteServerSnapshot,
  getMuteSnapshot,
  getTimerServerSnapshot,
  getTimerSnapshot,
  subscribeMute,
  subscribeTimer,
  writePending,
  writeTimer,
} from "@/lib/persist";
import { activeElapsedMs, remainingMs } from "@/lib/time";
import { requestWakeLock } from "@/lib/wake-lock";

export function TimerScreen() {
  const params = useSearchParams();
  const minutes = Number(params.get("m"));
  const valid = Number.isInteger(minutes) && minutes >= MIN_MINUTES && minutes <= MAX_MINUTES;
  const plannedSeconds = valid ? minutes * 60 : 0;
  const auth = useAuth();
  const hydrated = useHydrated();
  const router = useRouter();
  const timer = useSyncExternalStore(subscribeTimer, getTimerSnapshot, getTimerServerSnapshot);
  const muted = useSyncExternalStore(subscribeMute, getMuteSnapshot, getMuteServerSnapshot);
  const bellHint = useSyncExternalStore(subscribeBellHint, getBellHint, getBellHintServer);
  const matched = Boolean(timer && timer.plannedSeconds === plannedSeconds);
  const running = Boolean(matched && timer?.status === "running");
  const now = useNow(running);
  const [confirm, setConfirm] = useState(false);
  const pausedForSheet = useRef(false);

  useEffect(() => {
    if (hydrated && auth.ready && !auth.userId) router.replace("/");
  }, [hydrated, auth.ready, auth.userId, router]);

  useEffect(() => {
    if (hydrated && !valid) router.replace("/home");
  }, [hydrated, valid, router]);

  useEffect(() => {
    if (!running) return;
    let cancelled = false;
    let sentinel: Awaited<ReturnType<typeof requestWakeLock>> = null;
    const acquire = () => {
      void requestWakeLock().then((lock) => {
        if (cancelled) {
          void lock?.release();
          return;
        }
        sentinel = lock;
      });
    };
    acquire();
    const onVisible = () => {
      if (document.visibilityState === "visible") acquire();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void sentinel?.release();
    };
  }, [running]);

  const clockNow = timer?.pausedAt ?? now;
  const remaining =
    matched && timer
      ? timer.status === "done"
        ? 0
        : clockNow > 0
          ? remainingMs(timer, clockNow)
          : plannedSeconds * 1000
      : plannedSeconds * 1000;
  const minuteBucket = Math.ceil(remaining / 60_000);
  const status = !matched || !timer ? "ready" : timer.status;
  const live =
    status === "done"
      ? "명상이 끝났어요"
      : status === "paused"
        ? `일시정지. ${minuteBucket}분 남음`
        : status === "running"
          ? `${minuteBucket}분 남음`
          : "";

  if (!hydrated || !auth.ready || !auth.userId || !valid) return <Splash />;
  if (running && now <= 0) return <Splash />;

  function pause() {
    if (!timer || timer.status !== "running") return;
    writeTimer({ ...timer, status: "paused", pausedAt: Date.now() });
  }

  function resume() {
    if (!timer || timer.status !== "paused" || timer.pausedAt == null) return;
    unlockBell();
    writeTimer({
      ...timer,
      status: "running",
      accumulatedPauseMs: timer.accumulatedPauseMs + (Date.now() - timer.pausedAt),
      pausedAt: null,
    });
  }

  function askStop() {
    if (!timer || timer.status === "done") return;
    if (timer.status === "running") {
      pausedForSheet.current = true;
      writeTimer({ ...timer, status: "paused", pausedAt: Date.now() });
    } else {
      pausedForSheet.current = false;
    }
    setConfirm(true);
  }

  function keepGoing() {
    setConfirm(false);
    if (!pausedForSheet.current) return;
    pausedForSheet.current = false;
    const current = getTimerSnapshot();
    if (!current || current.pausedAt == null) return;
    unlockBell();
    writeTimer({
      ...current,
      status: "running",
      accumulatedPauseMs: current.accumulatedPauseMs + (Date.now() - current.pausedAt),
      pausedAt: null,
    });
  }

  function finishEarly() {
    const current = getTimerSnapshot();
    setConfirm(false);
    if (!current) return;
    const elapsed = activeElapsedMs(current, current.pausedAt ?? Date.now());
    const actual = Math.min(current.plannedSeconds, Math.max(0, Math.round(elapsed / 1000)));
    if (actual < SHORT_SESSION_SECONDS) {
      writeTimer(null);
      writePending(null);
      router.replace("/home");
      return;
    }
    writePending({
      plannedSeconds: current.plannedSeconds,
      actualSeconds: actual,
      startedAt: new Date(current.startedAt).toISOString(),
      endedAt: new Date().toISOString(),
      noteDraft: "",
    });
    writeTimer(null);
    router.replace("/record");
  }

  function startHere() {
    unlockBell();
    setBellHint("idle");
    writeTimer({
      plannedSeconds,
      startedAt: Date.now(),
      accumulatedPauseMs: 0,
      pausedAt: null,
      status: "running",
      endedAt: null,
      actualSeconds: null,
    });
    writePending(null);
  }

  const elapsedAnchor = timer?.pausedAt ?? (now > 0 ? now : timer?.startedAt ?? 0);
  const short =
    timer != null &&
    Math.round(activeElapsedMs(timer, elapsedAnchor) / 1000) < SHORT_SESSION_SECONDS;
  const progress = plannedSeconds === 0 ? 0 : 1 - remaining / (plannedSeconds * 1000);

  if (status === "ready") {
    return (
      <Frame
        footer={
          <Button onClick={startHere}>시작하기</Button>
        }
      >
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <Monk mood="idle" className="w-[120px]" />
          <h1 className="mt-8 text-[28px] font-semibold tracking-tight">{minutes}분 앉아 볼까요</h1>
          <p className="mt-3 text-[15px] text-stone">시작하면 이 화면에서 시간이 흘러요</p>
        </div>
      </Frame>
    );
  }

  const caption = status === "done" ? "잘 머무셨어요" : status === "paused" ? "쉬어 가는 중" : "남음";
  const detail = status === "done" ? `${minutes}분을 채웠어요` : `${minutes}분 중`;

  return (
    <Frame
      footer={
        status === "done" ? (
          <div>
            <Button onClick={() => router.push("/record")}>한 줄 남기기</Button>
            {bellHint === "replay" && !muted ? (
              <Button
                variant="ghost"
                onClick={() => {
                  unlockBell();
                  if (playBell()) setBellHint("idle");
                }}
              >
                종소리 듣기
              </Button>
            ) : null}
          </div>
        ) : (
          <div>
            {status === "paused" ? (
              <Button onClick={resume}>이어하기</Button>
            ) : (
              <Button onClick={pause}>일시정지</Button>
            )}
            <Button variant="ghost" onClick={askStop}>
              종료
            </Button>
          </div>
        )
      }
    >
      <div className="flex items-center justify-between">
        <p className="text-[15px] font-semibold text-pebble">지금여기</p>
        <BellToggle />
      </div>
      <div
        className="flex flex-1 flex-col items-center justify-center"
        onPointerDown={() => unlockBell()}
      >
        <div className={status === "running" || status === "paused" ? "breathe w-[88px]" : "w-[88px]"}>
          <Monk mood={status === "done" ? "done" : "meditating"} className="w-full" />
        </div>
        <div className="relative mt-6 grid w-[min(62vw,220px)] place-items-center">
          <Ring progress={status === "done" ? 1 : progress} paused={status === "paused"} />
          <p
            className={`absolute text-[clamp(44px,12vw,56px)] font-medium tabular-nums tracking-tight ${
              status === "paused" ? "text-pebble" : "text-ink"
            }`}
            aria-hidden
          >
            {formatClock(remaining)}
          </p>
        </div>
        <p className="mt-6 text-[18px] font-semibold">{caption}</p>
        <p className="mt-1 text-[14px] text-stone">{detail}</p>
        <p className="sr-only" aria-live="polite">
          {live}
        </p>
      </div>
      <Sheet
        open={confirm}
        title={short ? "아직 10초가 되지 않았어요" : "여기서 마칠까요?"}
        description={short ? "지금 나가면 기록에 남지 않아요." : "머문 시간은 한 줄과 함께 남아요."}
        primaryLabel="계속 머물기"
        secondaryLabel={short ? "나가기" : "마치기"}
        onPrimary={keepGoing}
        onSecondary={finishEarly}
      />
    </Frame>
  );
}

function Ring({ progress, paused }: { progress: number; paused: boolean }) {
  const amount = Math.min(1, Math.max(0, progress)) * 100;
  return (
    <svg viewBox="0 0 100 100" className="h-auto w-full -rotate-90" aria-hidden>
      <circle cx="50" cy="50" r="44" fill="none" stroke="#e6eee8" strokeWidth="5" />
      <circle
        cx="50"
        cy="50"
        r="44"
        fill="none"
        stroke={paused ? "#6b4e38" : "#2f5d45"}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="100"
        strokeDashoffset={100 - amount}
        pathLength={100}
        opacity={amount < 1.2 ? 0 : 1}
        className="transition-[stroke-dashoffset] duration-200 ease-linear"
      />
    </svg>
  );
}
