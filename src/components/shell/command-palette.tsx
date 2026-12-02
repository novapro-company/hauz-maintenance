"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ShellData } from "@/lib/queries";
import { openLogIssue } from "../log-issue";
import { DOT } from "../ui";
import { HomeIcon, PeopleIcon, PlusIcon, SearchIcon } from "../icons";

const EVENT = "hauz:search";
export function openSearch() {
  window.dispatchEvent(new Event(EVENT));
}

type Result = { key: string; group: string; label: string; sub?: string; icon: React.ReactNode; run: () => void };

function isTyping(el: EventTarget | null) {
  const t = el as HTMLElement | null;
  return !!t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));
}

/** ⌘K quick search over tasks, properties and contractors, plus global shortcuts (N = log issue). */
export function CommandPalette({ data }: { data: ShellData }) {
  const router = useRouter();
  const v3 = usePathname().startsWith("/v3");
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const onOpen = () => {
      setQ("");
      setSel(0);
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpen();
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === "n" && !isTyping(e.target) && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        openLogIssue();
      }
    };
    window.addEventListener(EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 0);
  }, [open]);

  const results = useMemo<Result[]>(() => {
    const needle = q.trim().toLowerCase();
    const match = (...s: (string | null | undefined)[]) => !needle || s.some((x) => x?.toLowerCase().includes(needle));
    const go = (href: string) => () => {
      setOpen(false);
      router.push(href);
    };
    const out: Result[] = [];
    if (match("log issue", "new issue", "report")) {
      out.push({ key: "a-log", group: "Actions", label: "Log issue", sub: "N", icon: <PlusIcon />, run: () => (setOpen(false), openLogIssue()) });
    }
    data.searchTasks
      .filter((t) => match(t.title, t.room, t.propertyName))
      .slice(0, needle ? 8 : 5)
      .forEach((t) =>
        out.push({
          key: "t-" + t.id,
          group: "Tasks",
          label: t.title,
          sub: `${t.propertyName} · ${t.room}`,
          icon: <span className={`m-1 size-2.5 rounded-full ${DOT[t.status]}`} />,
          run: go(v3 ? `/v3?f=${t.status}&task=${t.id}` : `/?tab=${t.status}&task=${t.id}`),
        }),
      );
    data.properties
      .filter((p) => match(p.name, p.suburb))
      .slice(0, needle ? 6 : 4)
      .forEach((p) => out.push({ key: "p-" + p.id, group: "Properties", label: p.name, sub: p.suburb, icon: <HomeIcon className="size-4" />, run: go(v3 ? `/v3?f=property&pid=${p.id}` : `/properties/${p.id}`) }));
    data.contractors
      .filter((c) => match(c.business, ...c.categories))
      .slice(0, needle ? 6 : 3)
      .forEach((c) =>
        out.push({ key: "c-" + c.id, group: "Contractors", label: c.business, sub: c.categories.join(", "), icon: <PeopleIcon className="size-4" />, run: go(v3 ? `/v3?f=contractors&c=${c.id}` : `/contractors?c=${c.id}`) }),
      );
    return out;
  }, [q, data, router, v3]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  if (!open) return null;
  let lastGroup = "";
  return (
    <div data-palette className="fixed inset-0 z-[60] flex items-start justify-center bg-ink/40 px-3 pt-[12vh]" onMouseDown={() => setOpen(false)}>
      <div className="w-full max-w-xl overflow-hidden rounded-[16px] border border-line bg-white shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <SearchIcon className="size-5 text-muted" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
              else if (e.key === "ArrowDown") {
                e.preventDefault();
                setSel((s) => Math.min(results.length - 1, s + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSel((s) => Math.max(0, s - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                results[sel]?.run();
              }
            }}
            placeholder="Search tasks, properties, contractors…"
            className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-muted/70"
          />
          <kbd className="rounded border border-line px-1.5 text-[11px] text-muted">esc</kbd>
        </div>
        <ul ref={listRef} className="max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted">Nothing matches “{q}”.</li>}
          {results.map((r, i) => {
            const header = r.group !== lastGroup ? r.group : null;
            lastGroup = r.group;
            return (
              <li key={r.key}>
                {header && <div className="px-3 pb-1 pt-3 text-[11px] font-medium uppercase tracking-[0.12em] text-muted/80 first:pt-1">{header}</div>}
                <button
                  type="button"
                  data-i={i}
                  onMouseMove={() => setSel(i)}
                  onClick={r.run}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left ${i === sel ? "bg-cream" : ""}`}
                >
                  <span className="grid w-5 place-items-center text-muted">{r.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px]">{r.label}</span>
                  </span>
                  {r.sub && <span className="max-w-[45%] truncate text-xs text-muted">{r.sub}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
