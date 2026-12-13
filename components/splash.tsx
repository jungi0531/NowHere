import { Monk } from "@/components/monk";

export function Splash() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col items-center justify-center bg-white">
      <div className="breathe w-[112px]">
        <Monk mood="idle" className="w-full" />
      </div>
      <p className="mt-6 text-[20px] font-semibold tracking-tight">지금여기</p>
    </div>
  );
}
