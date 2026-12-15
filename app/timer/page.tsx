import { Suspense } from "react";
import type { Metadata } from "next";
import { Splash } from "@/components/splash";
import { TimerScreen } from "@/components/screens/timer-screen";

export const metadata: Metadata = { title: "머무는 중" };

export default function TimerPage() {
  return (
    <Suspense fallback={<Splash />}>
      <TimerScreen />
    </Suspense>
  );
}
