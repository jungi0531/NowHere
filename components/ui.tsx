"use client";

import Link from "next/link";
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft } from "@/components/icons";
import { tickle } from "@/lib/haptics";

export function Frame({
  children,
  footer,
  quiet = false,
  footerClassName = "",
}: {
  children: ReactNode;
  footer?: ReactNode;
  quiet?: boolean;
  footerClassName?: string;
}) {
  return (
    <div className="stage">
      <div className="flex flex-1 flex-col px-7 pt-[max(1.25rem,env(safe-area-inset-top))] lg:px-0">{children}</div>
      {footer ? (
        <div className={`dock ${quiet ? "chrome is-quiet" : "chrome"} ${footerClassName}`}>{footer}</div>
      ) : (
        <div className="pb-[max(1.25rem,env(safe-area-inset-bottom))]" />
      )}
    </div>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost";
};

export function Button({ variant = "primary", className = "", onClick, children, ...props }: ButtonProps) {
  const look =
    variant === "ghost"
      ? "h-11 bg-transparent text-[14px] text-[var(--muted)]"
      : "h-14 border-t border-[var(--ink)] bg-transparent text-left text-[22px] leading-[1.45] text-[var(--ink)] disabled:opacity-35";

  return (
    <button
      type="button"
      {...props}
      onClick={(event) => {
        if (!props.disabled) tickle();
        onClick?.(event);
      }}
      className={`press w-full rounded-none disabled:pointer-events-none ${variant === "primary" ? "serif" : ""} ${look} ${className}`}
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
      className="press -ml-2 grid h-11 w-11 place-items-center rounded-full text-[var(--ink)]"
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
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center lg:px-8">
      <button type="button" className="absolute inset-0 bg-black/35" aria-label="닫기" onClick={onPrimary} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        ref={panelRef}
        className="sheet-up relative w-full max-w-[480px] rounded-none border-t border-[var(--line)] bg-[var(--paper)] px-7 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:max-w-[440px] lg:border lg:border-[var(--line)]"
      >
        <div className="mb-6 h-px w-8 bg-[var(--ink)]" />
        <h2 id={titleId} className="serif text-[26px]">
          {title}
        </h2>
        <p id={descriptionId} className="mt-3 text-[15px] leading-7 text-[var(--muted)]">
          {description}
        </p>
        <div className="mt-8 flex flex-col">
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
