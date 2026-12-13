import Link from "next/link";
import { Frame } from "@/components/ui";

export default function NotFound() {
  return (
    <Frame
      footer={
        <Link
          href="/"
          className="serif press flex h-14 w-full items-center border-t border-[var(--ink)] text-[22px] leading-[1.45] text-[var(--ink)] lg:max-w-[22rem]"
        >
          돌아가기
        </Link>
      }
    >
      <div className="pt-16 lg:min-h-[58vh] lg:pt-[18vh]">
        <h1 className="serif text-[28px] leading-[1.45] lg:text-[48px]">없는 길이에요</h1>
      </div>
    </Frame>
  );
}
