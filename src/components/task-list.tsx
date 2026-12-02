import Link from "next/link";
import type { TaskStatus } from "@/db/schema";
import type { TaskRow } from "@/lib/queries";
import { shortDate, todayISO } from "@/lib/dates";
import { HoverTarget } from "./floor-plan";
import { Empty, StatusDot } from "./ui";

export const DATE_HEADER: Record<TaskStatus, string> = { open: "Logged", scheduled: "Scheduled for", done: "Completed" };

/** Compact task rows. Columns drop away as the list gets narrower (e.g. when a panel is open). */
export function TaskList({
  rows,
  tab,
  hrefFor,
  selectedId,
  showProperty = true,
  emptyText,
  hover = false,
}: {
  rows: TaskRow[];
  tab: TaskStatus;
  hrefFor: (id: string) => string;
  selectedId?: string;
  showProperty?: boolean;
  emptyText: string;
  hover?: boolean;
}) {
  if (rows.length === 0) return <Empty>{emptyText}</Empty>;
  const today = todayISO();
  return (
    <div className="@container">
      <div className="hidden grid-cols-[20px_1fr_150px_92px] gap-3 border-b border-line px-4 py-2 text-[11px] font-medium uppercase tracking-[0.1em] text-muted @lg:grid">
        <span />
        <span>Task</span>
        <span>Contractor</span>
        <span className="text-right">{DATE_HEADER[tab]}</span>
      </div>
      <ul className="divide-y divide-line">
        {rows.map((t) => {
          const date = tab === "open" ? todayISO(t.loggedAt) : tab === "scheduled" ? t.scheduledFor : t.completedAt;
          const overdue = tab === "scheduled" && t.scheduledFor && t.scheduledFor < today;
          const on = selectedId === t.id;
          const row = (
            <Link
              href={hrefFor(t.id)}
              scroll={false}
              aria-current={on ? "true" : undefined}
              className={`relative grid grid-cols-[20px_1fr_auto] items-center gap-3 px-4 py-3 transition-colors @lg:grid-cols-[20px_1fr_150px_92px] ${
                on ? "bg-scheduled-bg/45" : "hover:bg-cream/60"
              }`}
            >
              {on && <span className="absolute inset-y-0 left-0 w-[3px] bg-brand" />}
              <StatusDot status={t.status} />
              <span className="min-w-0">
                <span className={`block truncate text-[15px] ${on ? "font-medium" : ""}`}>{t.title}</span>
                <span className="block truncate text-[13px] text-muted">
                  {t.room}
                  {showProperty && ` · ${t.propertyName}`}
                  <span className="@lg:hidden"> · {t.contractorName ?? "No contractor"}</span>
                </span>
              </span>
              <span className="hidden truncate text-sm @lg:block">
                {t.contractorName ?? <span className="text-muted/70">Not assigned</span>}
              </span>
              <span className={`text-right text-[13px] tabular-nums ${overdue ? "font-medium text-open-text" : "text-muted"}`}>
                {shortDate(date)}
              </span>
            </Link>
          );
          return <li key={t.id}>{hover ? <HoverTarget id={t.id}>{row}</HoverTarget> : row}</li>;
        })}
      </ul>
    </div>
  );
}
