import Link from "next/link";
import { NavLinks } from "./nav-links";
import { signOut } from "@/app/actions/auth";

export function SiteHeader({ userName, canSignOut }: { userName: string; canSignOut: boolean }) {
  return (
    <header
      className="sticky top-0 z-30 border-b border-line bg-cream/95 backdrop-blur"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 sm:gap-8 sm:px-6">
        <Link href="/" className="flex items-center gap-2 py-3" aria-label="Hauz Maintenance home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/hauz-logo.svg" alt="Hauz" className="h-6 w-auto" />
          <span className="hidden text-[13px] font-medium uppercase tracking-[0.14em] text-muted sm:inline">
            Maintenance
          </span>
        </Link>
        <NavLinks />
        <div className="ml-auto hidden items-center gap-3 text-sm text-muted md:flex">
          <span>{userName}</span>
          {canSignOut && (
            <form action={signOut}>
              <button className="link text-sm">Sign out</button>
            </form>
          )}
        </div>
      </div>
    </header>
  );
}
