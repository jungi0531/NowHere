"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth-provider";
import { Splash } from "@/components/splash";
import { BackLink, Button, Frame } from "@/components/ui";
import { NOTE_MAX } from "@/lib/constants";
import { formatSessionLength } from "@/lib/format";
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
import { refreshSessions } from "@/lib/session-cache";
import { addSession } from "@/lib/sessions";

export function RecordScreen() {
  const auth = useAuth();
  const hydrated = useHydrated();
  const router = useRouter();
  const pending = useSyncExternalStore(subscribePending, getPendingSnapshot, getPendingServerSnapshot);
  const timer = useSyncExternalStore(subscribeTimer, getTimerSnapshot, getTimerServerSnapshot);
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const savingRef = useRef(false);

  useEffect(() => {
    if (hydrated && auth.ready && !auth.userId) router.replace("/");
  }, [hydrated, auth.ready, auth.userId, router]);

  useEffect(() => {
    if (hydrated && auth.ready && auth.userId && !pending) router.replace("/home");
  }, [hydrated, auth.ready, auth.userId, pending, router]);

  if (!hydrated || !auth.ready || !auth.userId || !pending) return <Splash />;

  const note = draft ?? pending.noteDraft;
  const length = formatSessionLength(pending.actualSeconds, pending.plannedSeconds);
  const backHref = timer?.status === "done" ? `/timer?m=${timer.plannedSeconds / 60}` : "/home";

  async function save(allowEmpty: boolean) {
    if (savingRef.current || !pending) return;
    const trimmed = (draft ?? pending.noteDraft).trim();
    if (!allowEmpty && trimmed.length === 0) {
      setError("한 줄을 적거나, 없이 남겨 두세요.");
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      await addSession({
        plannedSeconds: pending.plannedSeconds,
        actualSeconds: pending.actualSeconds,
        startedAt: pending.startedAt,
        endedAt: pending.endedAt,
        note: trimmed.length > 0 ? trimmed : null,
      });
      writePending(null);
      writeTimer(null);
      await refreshSessions();
      router.replace("/history");
    } catch (caught) {
      console.error(caught);
      savingRef.current = false;
      setSaving(false);
      setError(caught instanceof Error ? caught.message : "남기지 못했어요. 연결을 확인하고 다시 시도해 주세요.");
    }
  }

  function actions() {
    return (
      <div>
        <Button onClick={() => void save(false)} disabled={saving}>
          남겨 두기
        </Button>
        <Button variant="ghost" onClick={() => void save(true)} disabled={saving}>
          그냥 일어나기
        </Button>
      </div>
    );
  }

  return (
    <Frame footer={actions()} footerClassName="lg:hidden">
      <div className="lg:mx-auto lg:flex lg:min-h-[70vh] lg:w-full lg:max-w-[40rem] lg:flex-col lg:justify-center">
        <div className="flex items-center">
          <BackLink href={backHref} />
        </div>
        <h1 className="serif mt-10 text-[32px] leading-[1.45] lg:text-[48px]">한 줄</h1>
        <p className="mt-3 text-[13px] text-[var(--muted)]">{length}, 여기 있었어요</p>
        <form
          className="mt-10"
          onSubmit={(event) => {
            event.preventDefault();
            void save(false);
          }}
        >
          <label htmlFor="note" className="eyebrow text-[12px] text-[var(--muted)]">
            오늘 마음에 남은 것
          </label>
          <input
            id="note"
            value={note}
            maxLength={NOTE_MAX}
            enterKeyHint="done"
            autoComplete="off"
            placeholder="오늘 고마웠던 것"
            onChange={(event) => {
              const next = event.target.value.slice(0, NOTE_MAX);
              setError(null);
              setDraft(next);
              writePending({ ...pending, noteDraft: next });
            }}
            className="serif mt-4 w-full border-y border-[var(--line)] bg-transparent py-6 text-[24px] leading-9 text-[var(--ink)] outline-none placeholder:text-[var(--faint)] lg:py-8 lg:text-[32px] lg:leading-[1.45]"
          />
          <div className="mt-3 flex items-center justify-between text-[12px] text-[var(--faint)]">
            <span>{error ?? ""}</span>
            <span className="num">
              {note.length}/{NOTE_MAX}
            </span>
          </div>
        </form>
        <div className="mt-10 hidden lg:block">{actions()}</div>
      </div>
    </Frame>
  );
}
