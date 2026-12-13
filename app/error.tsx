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
        <h1 className="text-[22px] font-semibold">잠시 문제가 생겼어요</h1>
        <p className="mt-2 text-[15px] text-stone">화면을 다시 불러와 주세요.</p>
      </div>
    </Frame>
  );
}
