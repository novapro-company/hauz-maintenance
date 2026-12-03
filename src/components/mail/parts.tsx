import Link from "next/link";

export const PANE = "flex min-h-0 flex-col";

/** Column header, like Mail's list/toolbar header. */
export function PaneHeader({ back, title, sub, actions }: { back?: { href: string; label: string }; title?: string; sub?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-line px-4 py-2.5" style={{ minHeight: 56 }}>
      <div className="min-w-0 flex-1">
        {back && (
          <Link href={back.href} scroll={false} className="flex items-center gap-1 text-sm text-brand lg:hidden">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m15 5-7 7 7 7" />
            </svg>
            {back.label}
          </Link>
        )}
        {title && <div className="truncate text-[15px] font-semibold leading-tight">{title}</div>}
        {sub && <div className="truncate text-xs text-muted">{sub}</div>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </div>
  );
}

export function ToolButton({ href, label, children }: { href?: string; label: string; children: React.ReactNode }) {
  const cls = "grid size-9 place-items-center rounded-lg text-muted hover:bg-cream hover:text-ink";
  return href ? (
    <Link href={href} scroll={false} className={cls} title={label} aria-label={label}>
      {children}
    </Link>
  ) : (
    <span className={cls} title={label} aria-label={label}>
      {children}
    </span>
  );
}

export function initials(name: string) {
  const words = name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "H";
}

/** One row in the middle column, styled like a Mail message preview. */
export function MailRow({
  href,
  selected,
  dot,
  from,
  date,
  subject,
  preview,
}: {
  href: string;
  selected: boolean;
  dot?: React.ReactNode;
  from: string;
  date?: string;
  subject: string;
  preview?: string;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={selected ? "true" : undefined}
      className={`relative mx-2 my-0.5 block rounded-xl px-4 py-2.5 pl-7 transition-colors ${
        selected ? "bg-brand text-white" : "hover:bg-cream/70"
      }`}
    >
      {dot && <span className="absolute left-2.5 top-[15px]">{dot}</span>}
      <div className="flex items-baseline gap-2">
        <span className={`min-w-0 flex-1 truncate text-[14px] font-semibold ${selected ? "" : "text-ink"}`}>{from}</span>
        {date && <span className={`shrink-0 text-xs tabular-nums ${selected ? "text-white/85" : "text-muted"}`}>{date}</span>}
      </div>
      <div className={`truncate text-[13.5px] ${selected ? "" : "text-ink"}`}>{subject}</div>
      {preview && <div className={`line-clamp-2 text-[13px] leading-snug ${selected ? "text-white/80" : "text-muted"}`}>{preview}</div>}
    </Link>
  );
}
