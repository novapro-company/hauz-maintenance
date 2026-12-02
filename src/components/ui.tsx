import Link from "next/link";
import type { TaskStatus } from "@/db/schema";

export const STATUS_LABEL: Record<TaskStatus, string> = { open: "Open", scheduled: "Scheduled", done: "Done" };

const TAG: Record<TaskStatus, string> = {
  open: "bg-open-bg text-open-text",
  scheduled: "bg-scheduled-bg text-scheduled-text",
  done: "bg-done-bg text-done-text",
};
export const DOT: Record<TaskStatus, string> = {
  open: "bg-open-dot",
  scheduled: "bg-scheduled-dot",
  done: "bg-done-dot",
};
export const DOT_HEX: Record<TaskStatus, string> = { open: "#E7A62D", scheduled: "#1958A9", done: "#8FA08F" };

export function StatusDot({ status, className = "" }: { status: TaskStatus; className?: string }) {
  return <span aria-hidden className={`inline-block size-2.5 shrink-0 rounded-full ${DOT[status]} ${className}`} />;
}

export function StatusTag({ status, children }: { status: TaskStatus; children?: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${TAG[status]}`}>
      <span className={`size-1.5 rounded-full ${DOT[status]}`} />
      {children ?? STATUS_LABEL[status]}
    </span>
  );
}

export type Stat = { label: string; value: string | number; suffix?: string; hint?: string };

export function StatsBand({ stats }: { stats: Stat[] }) {
  return (
    <section className="grid grid-cols-2 gap-px overflow-hidden rounded-[16px] bg-[#2f3d30] sm:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className="bg-ink px-4 py-3 sm:px-5">
          <div className="text-[11px] font-medium uppercase leading-tight tracking-[0.12em] text-sky">{s.label}</div>
          <div className="mt-0.5 flex items-baseline gap-1.5 text-cream">
            <span className="text-[24px] font-semibold leading-tight tabular-nums">{s.value}</span>
            {s.suffix && <span className="text-sm text-cream/70">{s.suffix}</span>}
          </div>
          {s.hint && <div className="text-xs text-cream/60">{s.hint}</div>}
        </div>
      ))}
    </section>
  );
}

export function PageHeader({ title, sub, actions }: { title: string; sub?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight">{title}</h1>
        {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Segmented({
  items,
  active,
}: {
  items: { key: string; label: string; count?: number; href: string }[];
  active: string;
}) {
  return (
    <div className="inline-flex rounded-full border border-line bg-white p-1" role="tablist">
      {items.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            scroll={false}
            role="tab"
            aria-selected={on}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm transition-colors ${
              on ? "bg-ink font-medium text-cream" : "text-muted hover:text-ink"
            }`}
          >
            {t.label}
            {t.count != null && <span className={`text-xs tabular-nums ${on ? "text-sky" : "text-muted/80"}`}>{t.count}</span>}
          </Link>
        );
      })}
    </div>
  );
}

export function Tabs({
  tabs,
  active,
}: {
  tabs: { key: string; label: string; count?: number; href: string }[];
  active: string;
}) {
  return (
    <div className="flex gap-1 border-b border-line" role="tablist">
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            scroll={false}
            role="tab"
            aria-selected={on}
            className={`-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-[15px] transition-colors ${
              on ? "border-brand font-medium text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label}
            {t.count != null && (
              <span
                className={`rounded-full px-2 text-xs tabular-nums ${on ? "bg-ink text-cream" : "bg-line text-muted"}`}
              >
                {t.count}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="px-4 py-10 text-center text-sm text-muted">{children}</div>;
}

export function money(n: number) {
  return n.toLocaleString("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
}
