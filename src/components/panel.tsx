"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ChevronLeftIcon, CloseIcon } from "./icons";

/**
 * A detail panel that sits beside the list (desktop) or slides up as a sheet (phone).
 * Its open state lives in the URL, so Back closes it and links can be shared.
 */
export function SidePanel({
  closeHref,
  backLabel,
  children,
}: {
  closeHref: string;
  backLabel?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]") && !document.querySelector("[data-palette]")) {
        router.push(closeHref, { scroll: false });
      }
    };
    window.addEventListener("keydown", onKey);
    const mobile = window.matchMedia("(max-width: 1023px)").matches;
    if (mobile) document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [closeHref, router]);

  return (
    <>
      <Link href={closeHref} scroll={false} aria-label="Close" className="fixed inset-0 z-40 bg-ink/40 lg:hidden" />
      <section
        className="panel-in fixed inset-x-0 bottom-0 top-[6dvh] z-50 flex flex-col overflow-hidden rounded-t-[20px] border border-line bg-white shadow-2xl lg:sticky lg:inset-auto lg:top-6 lg:z-auto lg:max-h-[calc(100dvh-3rem)] lg:rounded-[16px] lg:shadow-none"
      >
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line lg:hidden" />
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          {backLabel ? (
            <Link href={closeHref} scroll={false} className="flex min-w-0 items-center gap-1 text-sm text-muted hover:text-ink">
              <ChevronLeftIcon className="size-4 shrink-0" />
              <span className="truncate">{backLabel}</span>
            </Link>
          ) : (
            <span />
          )}
          <Link href={closeHref} scroll={false} aria-label="Close panel" className="grid size-8 place-items-center rounded-full text-muted hover:bg-cream hover:text-ink">
            <CloseIcon />
          </Link>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
          {children}
        </div>
      </section>
    </>
  );
}
