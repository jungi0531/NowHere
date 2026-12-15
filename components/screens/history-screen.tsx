"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authActions, useAuth } from "@/components/auth-provider";
import { MetaLine } from "@/components/meta-line";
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

  function again() {
    return <Button onClick={() => router.push("/home")}>{empty ? "앉기" : "다시 앉기"}</Button>;
  }

  return (
    <Frame footer={again()} footerClassName="lg:hidden">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <BackLink href="/home" />
          <h1 className="serif text-[28px] leading-[1.45] lg:text-[40px]">그동안</h1>
        </div>
        <button
          type="button"
          className="press h-11 px-2 text-[13px] text-[var(--faint)]"
          onClick={() => setLogoutOpen(true)}
        >
          로그아웃
        </button>
      </div>

      {cache.status === "error" ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="serif text-[22px]">기록을 열지 못했어요</p>
          <div className="mt-8 w-full">
            <Button onClick={() => void refreshSessions()}>다시 시도</Button>
          </div>
        </div>
      ) : null}

      {cache.status === "idle" || cache.status === "loading" ? (
        <div className="mt-16 animate-pulse" aria-hidden>
          <div className="h-px w-24 bg-[var(--line)]" />
          <div className="mt-10 h-px w-full bg-[var(--line)]" />
          <div className="mt-8 h-px w-full bg-[var(--line)]" />
        </div>
      ) : null}

      {empty ? (
        <div className="pt-16 lg:grid lg:min-h-[52vh] lg:grid-cols-[minmax(220px,320px)_minmax(0,1fr)] lg:items-end lg:gap-x-20 lg:pt-24">
          <div>
            <div className="mb-8 h-px w-8 bg-[var(--ink)]" />
            <h2 className="serif text-[32px] leading-[1.45] lg:text-[48px]">아직 비어 있어요</h2>
            <p className="mt-3 text-[15px] text-[var(--muted)]">첫 숨을 골라 볼까요</p>
          </div>
          <div className="hidden lg:block lg:max-w-[22rem] lg:justify-self-end">{again()}</div>
        </div>
      ) : null}

      {summary && !empty ? (
        <div className="mt-10 lg:mt-20 lg:grid lg:grid-cols-[minmax(180px,240px)_minmax(0,1fr)] lg:items-start lg:gap-x-24">
          <div className="lg:sticky lg:top-10">
            <MetaLine />
            <p className="num mt-6 text-[40px] leading-none lg:text-[64px]">
              {summary.streak}
              <span className="ml-1 text-[16px] text-[var(--muted)]">일</span>
            </p>
            <p className="mt-3 text-[13px] tracking-wide text-[var(--muted)]">
              {summary.totalSessions}번 · {summary.totalMinutes}분
            </p>
            <div className="mt-12 hidden lg:block lg:max-w-[16rem]">{again()}</div>
          </div>
          <div className="mt-10 lg:mt-0 lg:border-l lg:border-[var(--line)] lg:pl-12">
            {groups.map((group) => (
              <section key={group.day} className="mb-8">
                <h2 className="eyebrow text-[12px] text-[var(--faint)]">{group.label}</h2>
                <ul>
                  {group.items.map((session) => (
                    <li key={session.id} className="border-b border-[var(--line)] py-6">
                      <div className="flex items-baseline justify-between gap-6">
                        <p className={`serif text-[20px] leading-8 lg:text-[24px] ${session.note ? "" : "text-[var(--faint)]"}`}>
                          {session.note ?? "말없이 앉아 있었어요"}
                        </p>
                        <p className="num shrink-0 text-[15px] text-[var(--muted)]">
                          {formatSessionLength(session.actualSeconds, session.plannedSeconds)}
                        </p>
                      </div>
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
        title="나갈까요?"
        description={
          auth.demo ? "다시 들어오면 이 기기의 기록은 그대로예요." : "기록은 계정에 남아 있어요."
        }
        primaryLabel="남을게요"
        secondaryLabel="나가기"
        onPrimary={() => setLogoutOpen(false)}
        onSecondary={() => void logout()}
      />
    </Frame>
  );
}
