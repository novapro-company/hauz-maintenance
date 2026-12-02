"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ShellData } from "@/lib/queries";
import { signOut } from "@/app/actions/auth";
import { openLogIssue } from "../log-issue";
import { openSearch } from "./command-palette";
import { HomeIcon, PeopleIcon, PlusIcon, SearchIcon, TasksIcon } from "../icons";

function useActive() {
  const pathname = usePathname();
  return {
    pathname,
    tasks: pathname === "/" || pathname.startsWith("/tasks"),
    properties: pathname === "/properties",
    contractors: pathname.startsWith("/contractors"),
  };
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border border-line bg-white px-1.5 font-sans text-[11px] text-muted">{children}</kbd>;
}

export function Sidebar({ data, userName, canSignOut }: { data: ShellData; userName: string; canSignOut: boolean }) {
  const a = useActive();
  const item = (href: string, on: boolean, icon: React.ReactNode, label: string, count?: number) => (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-lg px-2.5 py-2 text-[15px] transition-colors ${
        on ? "bg-white font-medium text-ink shadow-[0_0_0_1px_#E8E2D9]" : "text-muted hover:bg-white/60 hover:text-ink"
      }`}
    >
      <span className={on ? "text-brand" : ""}>{icon}</span>
      <span className="flex-1">{label}</span>
      {count != null && count > 0 && <span className="text-xs tabular-nums text-muted">{count}</span>}
    </Link>
  );

  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-cream lg:flex" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <div className="flex items-center gap-2 px-5 pb-4 pt-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/hauz-logo.svg" alt="Hauz" className="h-6 w-auto" />
        <span className="text-[12px] font-medium uppercase tracking-[0.14em] text-muted">Maintenance</span>
      </div>

      <div className="space-y-2 px-3">
        <button type="button" onClick={() => openLogIssue()} className="btn w-full justify-between">
          <span className="flex items-center gap-2">
            <PlusIcon /> Log issue
          </span>
          <kbd className="rounded bg-white/15 px-1.5 font-sans text-[11px] text-white/80">N</kbd>
        </button>
        <button
          type="button"
          onClick={() => openSearch()}
          className="flex w-full items-center gap-2 rounded-full border border-line bg-white px-3 py-2 text-sm text-muted hover:border-brand"
        >
          <SearchIcon />
          <span className="flex-1 text-left">Search</span>
          <Kbd>⌘K</Kbd>
        </button>
      </div>

      <nav className="mt-4 space-y-0.5 px-3">
        {item("/", a.tasks, <TasksIcon />, "Tasks", data.counts.open)}
        {item("/properties", a.properties, <HomeIcon />, "Properties")}
        {item("/contractors", a.contractors, <PeopleIcon />, "Contractors")}
      </nav>

      <div className="mt-6 min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        <div className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-muted/80">Properties</div>
        <ul className="space-y-0.5">
          {data.properties.map((p) => {
            const on = a.pathname === `/properties/${p.id}`;
            return (
              <li key={p.id}>
                <Link
                  href={`/properties/${p.id}`}
                  className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors ${
                    on ? "bg-white font-medium text-ink shadow-[0_0_0_1px_#E8E2D9]" : "text-muted hover:bg-white/60 hover:text-ink"
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                  {p.open > 0 && (
                    <span className="flex items-center gap-1 text-xs tabular-nums text-open-text">
                      <span className="size-1.5 rounded-full bg-open-dot" />
                      {p.open}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <Link href="/v3" className="mx-3 mb-2 rounded-lg px-2.5 py-1.5 text-xs text-muted hover:bg-white/60 hover:text-ink">
        Try V3 (Mail-style layout) →
      </Link>
      <div className="flex items-center gap-2 border-t border-line px-5 py-3 text-sm" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}>
        <span className="grid size-7 place-items-center rounded-full bg-ink text-xs font-medium text-cream">
          {userName.slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1 truncate">{userName}</span>
        {canSignOut && (
          <form action={signOut}>
            <button className="text-xs text-muted hover:text-ink">Sign out</button>
          </form>
        )}
      </div>
    </aside>
  );
}

export function MobileBar() {
  return (
    <header
      className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-cream/95 px-4 backdrop-blur lg:hidden"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <Link href="/" className="flex items-center gap-2 py-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/hauz-logo.svg" alt="Hauz" className="h-5 w-auto" />
        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Maintenance</span>
      </Link>
      <button type="button" onClick={() => openSearch()} className="ml-auto grid size-9 place-items-center rounded-full text-ink hover:bg-white" aria-label="Search">
        <SearchIcon className="size-5" />
      </button>
    </header>
  );
}

export function MobileTabs({ openCount }: { openCount: number }) {
  const a = useActive();
  const tab = (href: string, on: boolean, icon: React.ReactNode, label: string, badge?: number) => (
    <Link href={href} className={`relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${on ? "text-brand" : "text-muted"}`}>
      {icon}
      {label}
      {badge != null && badge > 0 && (
        <span className="absolute left-1/2 top-1 ml-2 rounded-full bg-open-dot px-1.5 text-[10px] font-medium leading-4 text-white">{badge}</span>
      )}
    </Link>
  );
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 flex items-end border-t border-line bg-white/95 backdrop-blur lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {tab("/", a.tasks, <TasksIcon className="size-5" />, "Tasks", openCount)}
      {tab("/properties", a.properties || a.pathname.startsWith("/properties/"), <HomeIcon className="size-5" />, "Properties")}
      <div className="flex flex-1 justify-center">
        <button
          type="button"
          onClick={() => openLogIssue()}
          aria-label="Log issue"
          className="-mt-5 grid size-12 place-items-center rounded-full bg-brand text-white shadow-lg ring-4 ring-cream hover:bg-brand-dark"
        >
          <PlusIcon className="size-5" />
        </button>
      </div>
      {tab("/contractors", a.contractors, <PeopleIcon className="size-5" />, "Contractors")}
      <button type="button" onClick={() => openSearch()} className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] text-muted">
        <SearchIcon className="size-5" />
        Search
      </button>
    </nav>
  );
}
