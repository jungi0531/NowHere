"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authActions, useAuth } from "@/components/auth-provider";
import { Monk } from "@/components/monk";
import { Splash } from "@/components/splash";
import { BackLink, Button, Frame, Sheet } from "@/components/ui";
import { formatSessionLength, groupByLocalDay } from "@/lib/format";
import { useHydrated } from "@/lib/hydrate";
import { refreshSessions, useSessions } from "@/lib/session-cache";
import { summarize } from "@/lib/time";

export function HistoryScreen() {
  const auth = useAuth();
  const hydrated = useHydrated();
  const router = useRouter();
  const cache = useSessions();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (hydrated && auth.ready && !auth.userId) router.replace("/");
  }, [hydrated, auth.ready, auth.userId, router]);

  if (!hydrated || !auth.ready || !auth.userId) return <Splash />;

  const ready = cache.status === "ready";
  const empty = ready && cache.sessions.length === 0;
  const summary = ready ? summarize(cache.sessions) : null;
  const groups = ready ? groupByLocalDay(cache.sessions) : [];

  async function logout() {
    if (leaving) return;
    setLeaving(true);
    try {
      await authActions.signOut();
      router.replace("/");
    } catch (error) {
      console.error(error);
      setLeaving(false);
      setLogoutOpen(false);
    }
  }

  return (
    <Frame
      footer={
        <Button onClick={() => router.push("/home")}>{empty ? "시작하기" : "다시 머무르기"}</Button>
      }
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <BackLink href="/home" />
          <h1 className="text-[22px] font-semibold tracking-tight">기록</h1>
        </div>
        <button
          type="button"
          className="press px-2 text-[14px] font-medium text-pebble"
          onClick={() => setLogoutOpen(true)}
        >
          로그아웃
        </button>
      </div>

      {cache.status === "error" ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="text-[18px] font-semibold">기록을 불러오지 못했어요</p>
          <div className="mt-6 w-full">
            <Button onClick={() => void refreshSessions()}>다시 시도</Button>
          </div>
        </div>
      ) : null}

      {cache.status === "idle" || cache.status === "loading" ? (
        <div className="mt-8 animate-pulse" aria-hidden>
          <div className="h-[92px] rounded-3xl bg-canvas" />
          <div className="mt-8 h-4 w-16 rounded-full bg-canvas" />
          <div className="mt-4 h-16 rounded-2xl bg-canvas" />
          <div className="mt-3 h-16 rounded-2xl bg-canvas" />
          <div className="mt-3 h-16 rounded-2xl bg-canvas" />
        </div>
      ) : null}

      {empty ? (
        <div className="flex flex-1 flex-col items-center justify-center pb-8 text-center">
          <Monk mood="idle" className="w-[120px]" />
          <h2 className="mt-6 text-[22px] font-semibold">아직 기록이 없어요</h2>
          <p className="mt-2 text-[15px] leading-6 text-stone">오늘 처음으로 앉아 볼까요</p>
        </div>
      ) : null}

      {summary && !empty ? (
        <div className="mt-6">
          <div className="grid grid-cols-3 rounded-3xl bg-mist px-2 py-5">
            <Stat value={summary.streak} unit="일" label="연속" />
            <Stat value={summary.totalSessions} unit="번" label="기록" />
            <Stat value={summary.totalMinutes} unit="분" label="머문 시간" />
          </div>
          <div className="mt-6">
            {groups.map((group) => (
              <section key={group.day} className="mb-2">
                <h2 className="pt-4 pb-1 text-[13px] font-medium text-pebble">{group.label}</h2>
                <ul className="divide-y divide-[#f2f4f6]">
                  {group.items.map((session) => (
                    <li key={session.id} className="flex items-start justify-between gap-4 py-4">
                      <p className={`text-[16px] leading-6 ${session.note ? "text-ink" : "text-pebble"}`}>
                        {session.note ?? "조용히만 머물었어요"}
                      </p>
                      <p className="shrink-0 text-[15px] font-medium text-bark">
                        {formatSessionLength(session.actualSeconds, session.plannedSeconds)}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      ) : null}

      <Sheet
        open={logoutOpen}
        title="로그아웃할까요?"
        description={
          auth.demo
            ? "다시 들어오면 이 브라우저의 기록은 그대로예요."
            : "기록은 계정에 남아 있어요."
        }
        primaryLabel="돌아갈게요"
        secondaryLabel="로그아웃"
        onPrimary={() => setLogoutOpen(false)}
        onSecondary={() => void logout()}
      />
    </Frame>
  );
}

function Stat({ value, unit, label }: { value: number; unit: string; label: string }) {
  return (
    <div className="text-center">
      <p className="text-[26px] font-semibold tabular-nums tracking-tight">
        {value}
        <span className="ml-0.5 text-[14px] font-medium text-stone">{unit}</span>
      </p>
      <p className="mt-1 text-[12px] text-bark">{label}</p>
    </div>
  );
}
