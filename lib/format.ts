import { dayKeyFromDate, previousDayKey } from "@/lib/time";

export function formatClock(remaining: number) {
  const totalSeconds = Math.max(0, Math.ceil(remaining / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatSessionLength(actualSeconds: number, plannedSeconds: number) {
  if (actualSeconds < 30) return "1분 미만";
  if (Math.abs(actualSeconds - plannedSeconds) <= 2) {
    return `${Math.round(plannedSeconds / 60)}분`;
  }
  return `${Math.max(1, Math.round(actualSeconds / 60))}분`;
}

export function formatDayHeading(day: string, today: string) {
  if (day === today) return "오늘";
  if (day === previousDayKey(today)) return "어제";
  const [year, month, date] = day.split("-").map(Number);
  const value = new Date(year, month - 1, date);
  const dayPart = new Intl.DateTimeFormat("ko-KR", {
    month: "long",
    day: "numeric",
  }).format(value);
  const weekday = new Intl.DateTimeFormat("ko-KR", { weekday: "short" }).format(value);
  if (day.slice(0, 4) !== today.slice(0, 4)) {
    return `${year}년 ${dayPart} ${weekday}`;
  }
  return `${dayPart} ${weekday}`;
}

export function groupByLocalDay<T extends { startedAt: string }>(sessions: T[], now = new Date()) {
  const today = dayKeyFromDate(now);
  const groups: { day: string; label: string; items: T[] }[] = [];
  for (const session of sessions) {
    const day = dayKeyFromDate(new Date(session.startedAt));
    const last = groups[groups.length - 1];
    if (last && last.day === day) {
      last.items.push(session);
    } else {
      groups.push({ day, label: formatDayHeading(day, today), items: [session] });
    }
  }
  return groups;
}
