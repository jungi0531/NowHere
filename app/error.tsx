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
    <Frame footer={<div className="lg:max-w-[22rem]"><Button onClick={reset}>다시 시도</Button></div>}>
      <div className="pt-16 lg:grid lg:min-h-[58vh] lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-end lg:pt-[18vh]">
        <div>
          <h1 className="serif text-[28px] leading-[1.45] lg:text-[48px]">잠시 흐려졌어요</h1>
          <p className="mt-3 text-[15px] text-[var(--muted)]">화면을 다시 불러와 주세요.</p>
        </div>
      </div>
    </Frame>
  );
}
