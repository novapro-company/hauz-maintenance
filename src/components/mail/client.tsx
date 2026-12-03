"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { TaskStatus } from "@/db/schema";
import { setTaskStatus } from "@/app/actions/tasks";

import { NAV_COOKIE } from "@/lib/constants";

/** Shows or hides the folder labels (Mail's "Hide sidebar"). Saved in a cookie so the server renders it right. */
export function NavToggle({ pref, className = "" }: { pref?: string; className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      title="Show or hide folder names"
      aria-label="Show or hide folder names"
      onClick={() => {
        // With no saved choice, folders are collapsed below 1280px wide and expanded above.
        const collapsed = pref === "collapsed" || (pref !== "expanded" && window.innerWidth < 1280);
        document.cookie = `${NAV_COOKIE}=${collapsed ? "expanded" : "collapsed"}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
      }}
      className={`grid size-9 place-items-center rounded-lg text-muted hover:bg-cream hover:text-ink ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
        <path d="M9.5 4.5v15" />
      </svg>
    </button>
  );
}

const ACTIONS: Record<TaskStatus, { to: TaskStatus; label: string; cls: string }[]> = {
  open: [
    { to: "scheduled", label: "Scheduled", cls: "bg-scheduled-dot text-white" },
    { to: "done", label: "Done", cls: "bg-[#5F7361] text-white" },
  ],
  scheduled: [
    { to: "open", label: "Open", cls: "bg-open-dot text-white" },
    { to: "done", label: "Done", cls: "bg-[#5F7361] text-white" },
  ],
  done: [{ to: "open", label: "Reopen", cls: "bg-open-dot text-white" }],
};
const ACTION_W = 84;

/**
 * Swipe a task row left on a touch screen to reveal status buttons, like Mail on iPhone.
 * Mouse and keyboard users are unaffected.
 */
export function SwipeRow({ taskId, status, children }: { taskId: string; status: TaskStatus; children: React.ReactNode }) {
  const actions = ACTIONS[status];
  const max = actions.length * ACTION_W;
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [pending, start] = useTransition();
  const startRef = useRef<{ x: number; y: number; base: number; locked: "h" | "v" | null } | null>(null);
  const moved = useRef(false);

  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-y-0.5 right-2 flex overflow-hidden rounded-xl" style={{ width: max }} aria-hidden={x === 0}>
        {actions.map((a) => (
          <button
            key={a.to}
            type="button"
            tabIndex={x === 0 ? -1 : 0}
            disabled={pending}
            onClick={() =>
              start(async () => {
                await setTaskStatus(taskId, a.to);
                setX(0);
              })
            }
            className={`flex-1 text-[13px] font-medium ${a.cls}`}
          >
            {a.label}
          </button>
        ))}
      </div>
      <div
        className={`relative bg-white ${dragging ? "" : "transition-transform duration-200"} ${pending ? "opacity-60" : ""}`}
        style={{ transform: `translateX(${-x}px)`, touchAction: "pan-y" }}
        onTouchStart={(e) => {
          const t = e.touches[0];
          startRef.current = { x: t.clientX, y: t.clientY, base: x, locked: null };
          moved.current = false;
        }}
        onTouchMove={(e) => {
          const s = startRef.current;
          if (!s) return;
          const t = e.touches[0];
          const dx = s.x - t.clientX;
          const dy = t.clientY - s.y;
          if (!s.locked) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            s.locked = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
          }
          if (s.locked !== "h") return;
          moved.current = true;
          setDragging(true);
          setX(Math.max(0, Math.min(max + 24, s.base + dx)));
        }}
        onTouchEnd={() => {
          setDragging(false);
          if (startRef.current?.locked === "h") setX((cur) => (cur > max / 2 ? max : 0));
          startRef.current = null;
        }}
        onClickCapture={(e) => {
          // A swipe (or tapping an open row) shouldn't also open the task.
          if (moved.current || x > 0) {
            e.preventDefault();
            e.stopPropagation();
            moved.current = false;
            if (x > 0) setX(0);
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
