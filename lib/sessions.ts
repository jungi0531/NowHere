import { NOTE_MAX } from "@/lib/constants";
import { isDemoMode } from "@/lib/config";
import { createSupabaseBrowser } from "@/lib/supabase/browser";
import type { MeditationSession, NewSession } from "@/lib/types";

const DEMO_SESSIONS_KEY = "nowhere.demo.sessions";

type SessionRow = {
  id: string;
  planned_seconds: number;
  actual_seconds: number;
  started_at: string;
  ended_at: string;
  note: string | null;
  created_at: string;
};

function isSession(value: unknown): value is MeditationSession {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === "string" &&
    typeof row.plannedSeconds === "number" &&
    typeof row.actualSeconds === "number" &&
    typeof row.startedAt === "string" &&
    typeof row.endedAt === "string" &&
    (row.note === null || typeof row.note === "string") &&
    typeof row.createdAt === "string"
  );
}

function sortNewest(sessions: MeditationSession[]) {
  return [...sessions].sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1));
}

function validate(input: NewSession) {
  if (
    !Number.isInteger(input.plannedSeconds) ||
    input.plannedSeconds < 60 ||
    input.plannedSeconds > 180 * 60
  ) {
    throw new Error("시간을 다시 확인해 주세요");
  }
  if (
    !Number.isInteger(input.actualSeconds) ||
    input.actualSeconds < 0 ||
    input.actualSeconds > input.plannedSeconds
  ) {
    throw new Error("시간을 다시 확인해 주세요");
  }
  if (input.note && input.note.trim().length > NOTE_MAX) {
    throw new Error("한 줄은 80자까지 남길 수 있어요");
  }
  if (Date.parse(input.endedAt) < Date.parse(input.startedAt)) {
    throw new Error("시간을 다시 확인해 주세요");
  }
}

function readDemoSessions() {
  try {
    const raw = localStorage.getItem(DEMO_SESSIONS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortNewest(parsed.filter(isSession));
  } catch {
    return [];
  }
}

function mapRow(row: SessionRow): MeditationSession {
  return {
    id: row.id,
    plannedSeconds: row.planned_seconds,
    actualSeconds: row.actual_seconds,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    note: row.note,
    createdAt: row.created_at,
  };
}

function isRow(value: unknown): value is SessionRow {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === "string" &&
    typeof row.planned_seconds === "number" &&
    typeof row.actual_seconds === "number" &&
    typeof row.started_at === "string" &&
    typeof row.ended_at === "string" &&
    (row.note === null || typeof row.note === "string") &&
    typeof row.created_at === "string"
  );
}

export async function listSessions() {
  if (isDemoMode()) return readDemoSessions();

  const supabase = createSupabaseBrowser();
  const { data, error } = await supabase
    .from("sessions")
    .select("id, planned_seconds, actual_seconds, started_at, ended_at, note, created_at")
    .order("started_at", { ascending: false });

  if (error) {
    console.error(error);
    throw new Error("기록을 불러오지 못했어요");
  }

  const rows = Array.isArray(data) ? data.filter(isRow) : [];
  return rows.map(mapRow);
}

export async function addSession(input: NewSession) {
  const note = input.note?.trim() ? input.note.trim() : null;
  const next = { ...input, note };
  validate(next);

  if (isDemoMode()) {
    const session: MeditationSession = {
      id: crypto.randomUUID(),
      ...next,
      createdAt: new Date().toISOString(),
    };
    const sessions = [session, ...readDemoSessions()];
    try {
      localStorage.setItem(DEMO_SESSIONS_KEY, JSON.stringify(sessions));
    } catch {
      throw new Error("이 브라우저에는 기록을 저장할 수 없어요.");
    }
    return;
  }

  const supabase = createSupabaseBrowser();
  const { data, error: userError } = await supabase.auth.getUser();
  if (userError || !data.user) {
    throw new Error("로그인이 필요해요");
  }

  const { error } = await supabase.from("sessions").insert({
    user_id: data.user.id,
    planned_seconds: next.plannedSeconds,
    actual_seconds: next.actualSeconds,
    started_at: next.startedAt,
    ended_at: next.endedAt,
    note: next.note,
  });

  if (error) {
    console.error(error);
    throw new Error("저장하지 못했어요. 연결을 확인하고 다시 시도해 주세요.");
  }
}
