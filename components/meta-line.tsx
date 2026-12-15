"use client";

import { useSyncExternalStore } from "react";

function periodWord(date: Date) {
  const hour = date.getHours();
  if (hour < 5 || hour >= 20) return "밤";
  if (hour < 7) return "새벽";
  if (hour < 17) return "낮";
  return "해 질 녘";
}

function readMeta() {
  const now = new Date();
  const date = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric" }).format(now);
  return `${date} · ${periodWord(now)}`;
}

export function MetaLine({ className = "" }: { className?: string }) {
  const text = useSyncExternalStore(
    () => () => {},
    readMeta,
    () => "",
  );

  return <p className={`eyebrow min-h-4 text-[12px] text-[var(--muted)] ${className}`}>{text}</p>;
}
