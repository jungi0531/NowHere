"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Monk } from "@/components/monk";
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
    params.get("error") === "auth" ? "로그인하지 못했어요. 잠시 후 다시 시도해 주세요." : null,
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
      setMessage("이 브라우저에는 기록을 저장할 수 없어요.");
    }
  }

  return (
    <Frame
      footer={
        <div>
          {auth.demo ? (
            <Button variant="ink" onClick={continueDemo}>
              데모로 둘러보기
            </Button>
          ) : (
            <Button variant="ink" onClick={() => void continueWithGoogle()} disabled={pending}>
              <span className="inline-flex items-center justify-center gap-2">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-white">
                  <GoogleMark />
                </span>
                Google로 시작하기
              </span>
            </Button>
          )}
          <p className="mt-3 text-center text-[12px] leading-5 text-pebble">
            {auth.demo ? "지금은 이 브라우저에만 저장돼요." : "기록은 나에게만 보여요."}
          </p>
          {message ? <p className="mt-2 text-center text-[13px] leading-5 text-bark">{message}</p> : null}
        </div>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center pb-8 text-center">
        <Monk mood="idle" className="w-[158px]" />
        <h1 className="mt-8 text-[36px] font-semibold tracking-tight">지금여기</h1>
        <p className="mt-3 text-[16px] leading-6 text-stone">안내 없이, 스스로 머무는 시간</p>
      </div>
    </Frame>
  );
}
