"use client";

import { useSyncExternalStore } from "react";

const LABELS: Record<string, string> = {
  dawn: "새벽",
  day: "낮",
  dusk: "해 질 녘",
  night: "밤",
};

function readMeta() {
  const sky = document.documentElement.dataset.sky ?? "day";
  const date = new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric" }).format(new Date());
  return `${date} · ${LABELS[sky] ?? "낮"}`;
}

export function MetaLine({ className = "" }: { className?: string }) {
  const text = useSyncExternalStore(
    () => () => {},
    readMeta,
    () => "",
  );

  return <p className={`min-h-4 text-[12px] text-[var(--muted)] ${className}`}>{text}</p>;
}
