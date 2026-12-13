"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth-provider";
import { Monk } from "@/components/monk";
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
  const backHref =
    timer?.status === "done" ? `/timer?m=${timer.plannedSeconds / 60}` : "/home";

  async function save(allowEmpty: boolean) {
    if (savingRef.current || !pending) return;
    const trimmed = (draft ?? pending.noteDraft).trim();
    if (!allowEmpty && trimmed.length === 0) {
      setError("한 줄을 적거나, 없이 저장해 주세요.");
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
      setError(caught instanceof Error ? caught.message : "저장하지 못했어요. 연결을 확인하고 다시 시도해 주세요.");
    }
  }

  return (
    <Frame
      footer={
        <div>
          <Button onClick={() => void save(false)} disabled={saving}>
            저장하기
          </Button>
          <Button variant="ghost" onClick={() => void save(true)} disabled={saving}>
            한 줄 없이 저장
          </Button>
        </div>
      }
    >
      <div className="flex items-center">
        <BackLink href={backHref} />
      </div>
      <div className="mt-6 flex items-end justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight">한 줄만 남겨 둘게요</h1>
          <p className="mt-2 text-[15px] text-stone">{length} 동안 여기 있었어요</p>
        </div>
        <Monk mood="done" className="w-[72px]" />
      </div>
      <form
        className="mt-10"
        onSubmit={(event) => {
          event.preventDefault();
          void save(false);
        }}
      >
        <label htmlFor="note" className="text-[15px] font-medium leading-6 text-bark">
          오늘 감사한 것, 또는 나를 칭찬할 것
        </label>
        <input
          id="note"
          value={note}
          maxLength={NOTE_MAX}
          enterKeyHint="done"
          autoComplete="off"
          placeholder="가만히 앉아 있을 수 있었어요"
          onChange={(event) => {
            const next = event.target.value.slice(0, NOTE_MAX);
            setError(null);
            setDraft(next);
            writePending({ ...pending, noteDraft: next });
          }}
          className="mt-3 w-full border-b-2 border-line bg-transparent py-4 text-[22px] font-medium text-ink outline-none placeholder:text-pebble focus:border-leaf"
        />
        <div className="mt-2 flex items-center justify-between text-[12px] text-pebble">
          <span>{error ?? ""}</span>
          <span>
            {note.length}/{NOTE_MAX}
          </span>
        </div>
      </form>
    </Frame>
  );
}
