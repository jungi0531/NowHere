"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth-provider";
import { BellToggle } from "@/components/bell-toggle";
import { Mark } from "@/components/mark";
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
  const [quiet, setQuiet] = useState(false);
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

  useEffect(() => {
    if (!running || confirm) return;
    const id = window.setTimeout(() => setQuiet(true), 2600);
    return () => window.clearTimeout(id);
  }, [running, confirm, quiet]);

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
    setQuiet(false);
    writeTimer({ ...timer, status: "paused", pausedAt: Date.now() });
  }

  function resume() {
    if (!timer || timer.status !== "paused" || timer.pausedAt == null) return;
    unlockBell();
    setQuiet(false);
    writeTimer({
      ...timer,
      status: "running",
      accumulatedPauseMs: timer.accumulatedPauseMs + (Date.now() - timer.pausedAt),
      pausedAt: null,
    });
  }

  function askStop() {
    if (!timer || timer.status === "done") return;
    setQuiet(false);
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
  const hidden = status === "running" && quiet && !confirm;

  if (status === "ready") {
    return (
      <Frame footer={<Button onClick={startHere}>앉기</Button>}>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="num text-[88px] leading-none">{minutes}</p>
          <p className="mt-4 text-[15px] text-[var(--muted)]">한 번의 숨</p>
        </div>
      </Frame>
    );
  }

  const caption = status === "done" ? "여기까지" : status === "paused" ? "잠시" : "";
  const detail = status === "done" ? `${minutes}분, 여기 있었어요` : status === "paused" ? `${minutes}분 중` : "";

  return (
    <Frame
      quiet={hidden}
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
              <Button onClick={resume}>이어가기</Button>
            ) : (
              <Button onClick={pause}>잠시</Button>
            )}
            <Button variant="ghost" onClick={askStop}>
              일어나기
            </Button>
          </div>
        )
      }
    >
      <div className={`flex items-center justify-between ${hidden ? "chrome is-quiet" : "chrome"}`}>
        <p className="serif text-[15px] text-[var(--muted)]">지금여기</p>
        <BellToggle />
      </div>
      <div
        className="flex flex-1 flex-col items-center justify-center"
        onPointerDown={(event) => {
          unlockBell();
          if (status !== "running") return;
          const target = event.target;
          if (target instanceof Element && target.closest("button, a")) return;
          setQuiet((value) => !value);
        }}
      >
        <div className="relative grid place-items-center">
          <div className={status === "running" ? "orb" : "orb is-still"} aria-hidden />
          <Arc progress={status === "done" ? 1 : progress} />
          <div className="absolute flex flex-col items-center">
            <Mark mood={status === "done" ? "done" : "meditating"} className="mb-3 w-9" />
            <p className={`num text-[64px] leading-none ${status === "paused" ? "text-[var(--muted)]" : ""}`} aria-hidden>
              {formatClock(remaining)}
            </p>
          </div>
        </div>
        {caption ? <p className="serif mt-8 text-[22px]">{caption}</p> : <div className="mt-8 h-8" />}
        <p className="mt-2 h-5 text-[14px] text-[var(--muted)]">{detail}</p>
        <p className="sr-only" aria-live="polite">
          {live}
        </p>
      </div>
      <Sheet
        open={confirm}
        title={short ? "숨이 너무 짧아요" : "여기서 일어날까요?"}
        description={short ? "10초가 지나야 기록에 남아요." : "앉은 시간은 한 줄과 함께 남아요."}
        primaryLabel="조금 더"
        secondaryLabel={short ? "나가기" : "일어나기"}
        onPrimary={keepGoing}
        onSecondary={finishEarly}
      />
    </Frame>
  );
}

function Arc({ progress }: { progress: number }) {
  const amount = Math.min(1, Math.max(0, progress)) * 100;
  return (
    <svg viewBox="0 0 100 100" className="pointer-events-none absolute h-full w-full -rotate-90" aria-hidden>
      <circle cx="50" cy="50" r="47" fill="none" stroke="var(--line)" strokeWidth="0.6" />
      <circle
        cx="50"
        cy="50"
        r="47"
        fill="none"
        stroke="var(--sage)"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeDasharray="100"
        strokeDashoffset={100 - amount}
        pathLength={100}
        opacity={amount < 0.4 ? 0 : 1}
      />
    </svg>
  );
}
