"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Mark } from "@/components/mark";
import { MetaLine } from "@/components/meta-line";
import { GoogleMark } from "@/components/icons";
import { Splash } from "@/components/splash";
import { Button, Frame } from "@/components/ui";
import { authActions, useAuth } from "@/components/auth-provider";
import { useHydrated } from "@/lib/hydrate";

export function WelcomeScreen() {
  const auth = useAuth();
  const hydrated = useHydrated();
  const router = useRouter();
  const params = useSearchParams();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(
    params.get("error") === "auth" ? "들어오지 못했어요. 잠시 후 다시 시도해 주세요." : null,
  );

  useEffect(() => {
    if (hydrated && auth.ready && auth.userId) router.replace("/home");
  }, [hydrated, auth.ready, auth.userId, router]);

  if (!hydrated || !auth.ready || auth.userId) return <Splash />;

  async function continueWithGoogle() {
    setPending(true);
    setMessage(null);
    const error = await authActions.signInWithGoogle();
    if (error) {
      setMessage(error);
      setPending(false);
    }
  }

  function continueDemo() {
    try {
      authActions.enterDemo();
      router.push("/home");
    } catch {
      setMessage("이 브라우저에는 기록을 남길 수 없어요.");
    }
  }

  return (
    <Frame
      footer={
        <div>
          {auth.demo ? (
            <Button onClick={continueDemo}>조용히 둘러보기</Button>
          ) : (
            <Button onClick={() => void continueWithGoogle()} disabled={pending}>
              <span className="inline-flex items-center justify-center gap-2">
                <GoogleMark />
                Google로 들어오기
              </span>
            </Button>
          )}
          <p className="mt-4 text-center text-[12px] leading-5 text-[var(--muted)]">
            {auth.demo ? "이 기기에만 잠시 남아요." : "기록은 나에게만 남아요."}
          </p>
          {message ? <p className="mt-2 text-center text-[13px] leading-5 text-[var(--clay)]">{message}</p> : null}
        </div>
      }
    >
      <div className="pt-16">
        <MetaLine />
        <Mark className="mt-16 w-8" />
        <h1 className="serif mt-6 text-[32px] leading-[1.45]">지금여기</h1>
        <p className="mt-3 max-w-[16rem] text-[15px] leading-[1.7] text-[var(--muted)]">숨 한 번, 지금 여기</p>
      </div>
    </Frame>
  );
}
