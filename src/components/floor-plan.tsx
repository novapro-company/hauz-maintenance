"use client";
import Link from "next/link";
import { createContext, useContext, useState } from "react";
import type { TaskStatus } from "@/db/schema";
import { layoutRooms, PLAN_H, PLAN_W } from "@/lib/floorplan";
import { DOT_HEX } from "./ui";
import { EquipmentIcon } from "./icons";

export type PlanDot = { id: string; status: TaskStatus; title: string; room: string; x: number; y: number };
export type PlanItem = { id: string; type: string; name: string; x: number; y: number; flag?: "overdue" | "soon" | null };

/** Neutral generated plan, used when a property has no uploaded floor plan. */
export function GeneratedPlan({ rooms }: { rooms: string[] }) {
  const rects = layoutRooms(rooms);
  return (
    <svg viewBox={`0 0 ${PLAN_W} ${PLAN_H}`} className="block h-auto w-full" role="img" aria-label="Floor plan">
      <rect x="0" y="0" width={PLAN_W} height={PLAN_H} fill="#FAF8F5" />
      {rects.map((r) => {
        const x = (r.x / 100) * PLAN_W;
        const y = (r.y / 100) * PLAN_H;
        const w = (r.w / 100) * PLAN_W;
        const h = (r.h / 100) * PLAN_H;
        return (
          <g key={r.name}>
            <rect x={x} y={y} width={w} height={h} fill="#EFEBE5" stroke="#B9B0A3" strokeWidth="5" />
            <text x={x + 14} y={y + 34} fontSize="24" fill="#8A8378" fontFamily="inherit">
              {r.name}
            </text>
          </g>
        );
      })}
      {rects.length === 0 && (
        <text x={PLAN_W / 2} y={PLAN_H / 2} textAnchor="middle" fontSize="22" fill="#8A8378">
          No rooms or floor plan yet
        </text>
      )}
    </svg>
  );
}

const HoverCtx = createContext<{ hovered: string | null; setHovered: (id: string | null) => void }>({
  hovered: null,
  setHovered: () => {},
});

/** Links rows in a list to their dot on the plan: hovering one highlights the other. */
export function PlanHoverProvider({ children }: { children: React.ReactNode }) {
  const [hovered, setHovered] = useState<string | null>(null);
  return <HoverCtx.Provider value={{ hovered, setHovered }}>{children}</HoverCtx.Provider>;
}

export function HoverTarget({ id, children, className }: { id: string; children: React.ReactNode; className?: string }) {
  const { setHovered } = useContext(HoverCtx);
  return (
    <div className={className} onMouseEnter={() => setHovered(id)} onMouseLeave={() => setHovered(null)}>
      {children}
    </div>
  );
}

export function FloorPlan({
  rooms,
  floorPlanUrl,
  dots = [],
  items = [],
  hrefFor,
  selectedId,
  pick,
  onPick,
}: {
  rooms: string[];
  floorPlanUrl: string | null;
  dots?: PlanDot[];
  items?: PlanItem[];
  /** Where a dot or equipment icon goes when clicked (e.g. "?task=…"). No href = not clickable. */
  hrefFor?: (kind: "task" | "item", id: string) => string;
  selectedId?: string | null;
  pick?: { x: number; y: number } | null;
  onPick?: (x: number, y: number) => void;
}) {
  const { hovered, setHovered } = useContext(HoverCtx);
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-line bg-[#FAF8F5] ${onPick ? "cursor-crosshair" : ""}`}
      onClick={(e) => {
        if (!onPick) return;
        const r = e.currentTarget.getBoundingClientRect();
        onPick(
          Math.round(((e.clientX - r.left) / r.width) * 1000) / 10,
          Math.round(((e.clientY - r.top) / r.height) * 1000) / 10,
        );
      }}
    >
      {floorPlanUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={floorPlanUrl} alt="Floor plan" className="block h-auto w-full select-none" draggable={false} />
      ) : (
        <GeneratedPlan rooms={rooms} />
      )}

      {items.map((it) => {
        const on = selectedId === it.id || hovered === it.id;
        const cls = `absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-lg border bg-white text-ink shadow-sm transition sm:size-8 ${
          on ? "z-10 scale-110 border-ink ring-4 ring-ink/15" : "border-[#CFC7BB] hover:scale-110"
        }`;
        const inner = (
          <>
            <EquipmentIcon type={it.type} className="size-4" />
            {it.flag && (
              <span className={`absolute -right-1 -top-1 size-2.5 rounded-full ring-2 ring-white ${it.flag === "overdue" ? "bg-[#C2410C]" : "bg-open-dot"}`} />
            )}
          </>
        );
        const style = { left: `${it.x}%`, top: `${it.y}%` };
        return hrefFor ? (
          <Link
            key={it.id}
            href={hrefFor("item", it.id)}
            scroll={false}
            title={it.name}
            aria-label={it.name}
            className={cls}
            style={style}
            onMouseEnter={() => setHovered(it.id)}
            onMouseLeave={() => setHovered(null)}
          >
            {inner}
          </Link>
        ) : (
          <span key={it.id} title={it.name} className={cls} style={style}>
            {inner}
          </span>
        );
      })}

      {dots.map((d) => {
        const on = selectedId === d.id || hovered === d.id;
        const dot = (
          <span
            className={`block rounded-full shadow ring-2 ring-white transition-all ${on ? "size-5 ring-4" : "size-3.5 hover:scale-125 sm:size-4"}`}
            style={{ background: DOT_HEX[d.status], boxShadow: on ? `0 0 0 7px ${DOT_HEX[d.status]}33` : undefined }}
          />
        );
        const cls = `absolute -translate-x-1/2 -translate-y-1/2 p-1 ${on ? "z-20" : ""}`;
        const style = { left: `${d.x}%`, top: `${d.y}%` };
        return hrefFor ? (
          <Link
            key={d.id}
            href={hrefFor("task", d.id)}
            scroll={false}
            title={`${d.title} · ${d.room}`}
            className={cls}
            style={style}
            onClick={(e) => e.stopPropagation()}
            onMouseEnter={() => setHovered(d.id)}
            onMouseLeave={() => setHovered(null)}
          >
            {dot}
          </Link>
        ) : (
          <span key={d.id} title={d.title} className={cls} style={style}>
            {dot}
          </span>
        );
      })}

      {pick && (
        <span className="pointer-events-none absolute -translate-x-1/2 -translate-y-full" style={{ left: `${pick.x}%`, top: `${pick.y}%` }}>
          <svg viewBox="0 0 24 32" className="h-8 w-6 drop-shadow">
            <path d="M12 0C5.4 0 0 5.2 0 11.7 0 20.5 12 32 12 32s12-11.5 12-20.3C24 5.2 18.6 0 12 0z" fill="#E7A62D" />
            <circle cx="12" cy="11.5" r="4.5" fill="#fff" />
          </svg>
        </span>
      )}
    </div>
  );
}
