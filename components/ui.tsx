"use client";

import Link from "next/link";
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft } from "@/components/icons";
import { tickle } from "@/lib/haptics";

export function Frame({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-white md:border-x md:border-line">
      <div className="flex flex-1 flex-col px-6 pt-[max(0.75rem,env(safe-area-inset-top))]">{children}</div>
      {footer ? (
        <div className="sticky bottom-0 bg-gradient-to-t from-white from-60% to-transparent px-6 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {footer}
        </div>
      ) : (
        <div className="pb-[max(1rem,env(safe-area-inset-bottom))]" />
      )}
    </div>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ink" | "ghost";
};

const variants = {
  primary: "h-14 bg-leaf text-white active:bg-leaf-press disabled:bg-line disabled:text-[#8b95a1]",
  ink: "h-14 bg-ink text-white active:bg-ink-press disabled:bg-line disabled:text-[#8b95a1]",
  ghost: "h-12 bg-transparent font-medium text-stone",
};

export function Button({ variant = "primary", className = "", onClick, children, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      onClick={(event) => {
        if (!props.disabled) tickle();
        onClick?.(event);
      }}
      className={`press w-full rounded-2xl text-[17px] font-semibold disabled:pointer-events-none ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function BackLink({ href, label = "뒤로" }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="press -ml-2 grid h-11 w-11 place-items-center rounded-full text-ink"
    >
      <ChevronLeft />
    </Link>
  );
}

type SheetProps = {
  open: boolean;
  title: string;
  description: string;
  primaryLabel: string;
  secondaryLabel: string;
  onPrimary: () => void;
  onSecondary: () => void;
};

export function Sheet({
  open,
  title,
  description,
  primaryLabel,
  secondaryLabel,
  onPrimary,
  onSecondary,
}: SheetProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onPrimaryRef = useRef(onPrimary);

  useEffect(() => {
    onPrimaryRef.current = onPrimary;
  });

  useEffect(() => {
    if (!open) return;
    const button = panelRef.current?.querySelector("button");
    if (button instanceof HTMLButtonElement) button.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onPrimaryRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button type="button" className="absolute inset-0 bg-ink/40" aria-label="닫기" onClick={onPrimary} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        ref={panelRef}
        className="sheet-up relative w-full max-w-[480px] rounded-t-3xl bg-white px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-line" />
        <h2 id={titleId} className="text-[22px] font-semibold tracking-tight">
          {title}
        </h2>
        <p id={descriptionId} className="mt-2 text-[15px] leading-6 text-stone">
          {description}
        </p>
        <div className="mt-6 flex flex-col">
          <Button onClick={onPrimary}>{primaryLabel}</Button>
          <Button variant="ghost" onClick={onSecondary}>
            {secondaryLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
