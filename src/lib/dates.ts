// All "today" logic uses Gold Coast time (Australia/Brisbane, no daylight saving).
export const TZ = "Australia/Brisbane";

export function todayISO(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now); // YYYY-MM-DD
}

export function toISODate(d: Date): string {
  return todayISO(d);
}

function parse(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fmt(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = parse(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return fmt(d);
}

export function addMonths(iso: string, months: number): string {
  const d = parse(iso);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return fmt(d);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000);
}

/** "2 Dec" this year, "2 Dec 2025" otherwise. */
export function shortDate(iso: string | Date | null | undefined): string {
  if (!iso) return "—";
  const s = typeof iso === "string" ? iso.slice(0, 10) : todayISO(iso);
  const d = parse(s);
  const sameYear = s.slice(0, 4) === todayISO().slice(0, 4);
  return d.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
    timeZone: "UTC",
  });
}

export function longDate(iso: string | Date | null | undefined): string {
  if (!iso) return "—";
  const s = typeof iso === "string" ? iso.slice(0, 10) : todayISO(iso);
  return parse(s).toLocaleDateString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function dateTime(d: Date): string {
  return d.toLocaleString("en-AU", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: TZ,
  });
}

export function monthKey(iso: string) {
  return iso.slice(0, 7);
}

/** The last 12 month keys (YYYY-MM), oldest first, ending with the current month. */
export function last12Months(today = todayISO()): string[] {
  const out: string[] = [];
  const first = today.slice(0, 7) + "-01";
  for (let i = 11; i >= 0; i--) out.push(addMonths(first, -i).slice(0, 7));
  return out;
}

export function monthLabel(key: string) {
  return parse(key + "-01").toLocaleDateString("en-AU", { month: "short", timeZone: "UTC" });
}
