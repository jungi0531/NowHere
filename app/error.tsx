"use client";

import { useEffect } from "react";
import { Button, Frame } from "@/components/ui";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Frame
      footer={
        <Button onClick={reset}>다시 시도</Button>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <h1 className="serif text-[28px]">잠시 흐려졌어요</h1>
        <p className="mt-3 text-[15px] text-[var(--muted)]">화면을 다시 불러와 주세요.</p>
      </div>
    </Frame>
  );
}
