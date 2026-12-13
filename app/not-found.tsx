import Link from "next/link";

export default function NotFound() {
  return (
    <div className="stage items-center justify-center px-7 text-center">
      <h1 className="serif text-[28px]">없는 길이에요</h1>
      <Link href="/" className="serif press mt-8 inline-flex h-14 w-full items-center border-t border-[var(--ink)] text-[22px] text-[var(--ink)]">
        돌아가기
      </Link>
    </div>
  );
}
