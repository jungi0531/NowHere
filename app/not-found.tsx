import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col items-center justify-center bg-white px-6 text-center">
      <h1 className="text-[22px] font-semibold">없는 화면이에요</h1>
      <Link href="/" className="press mt-6 inline-flex h-14 w-full items-center justify-center rounded-2xl bg-leaf text-[17px] font-semibold text-white">
        홈으로
      </Link>
    </div>
  );
}
