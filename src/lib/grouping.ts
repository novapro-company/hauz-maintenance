import type { TaskRow } from "./queries";
import { addDays, daysBetween, todayISO } from "./dates";

export type Group = { label: string; rows: TaskRow[] };

function monthName(iso: string) {
  const [y, m] = iso.split("-").map(Number);
  const label = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-AU", { month: "long", year: "numeric", timeZone: "UTC" });
  return iso.slice(0, 4) === todayISO().slice(0, 4) ? label.replace(/ \d{4}$/, "") : label;
}

/** Past dates (logged / completed): Today, Yesterday, This week, then by month. Rows must be newest first. */
function pastLabel(iso: string, today: string) {
  const ago = daysBetween(iso, today);
  if (ago <= 0) return "Today";
  if (ago === 1) return "Yesterday";
  if (ago < 7) return "Previous 7 days";
  if (ago < 30) return "Previous 30 days";
  return monthName(iso);
}

/** Future dates (scheduled for): Overdue, Today, Tomorrow, This week, Later, Not booked. */
function futureLabel(iso: string | null, today: string) {
  if (!iso) return "Not booked";
  if (iso < today) return "Overdue";
  if (iso === today) return "Today";
  if (iso === addDays(today, 1)) return "Tomorrow";
  if (iso <= addDays(today, 7)) return "Next 7 days";
  return "Later";
}

export function groupByDate(rows: TaskRow[], mode: "logged" | "scheduled" | "completed"): Group[] {
  const today = todayISO();
  const groups: Group[] = [];
  for (const t of rows) {
    const label =
      mode === "scheduled"
        ? futureLabel(t.scheduledFor, today)
        : pastLabel(mode === "logged" ? todayISO(t.loggedAt) : (t.completedAt ?? today), today);
    const g = groups.find((x) => x.label === label);
    if (g) g.rows.push(t);
    else groups.push({ label, rows: [t] });
  }
  if (mode === "scheduled") {
    const order = ["Overdue", "Today", "Tomorrow", "Next 7 days", "Later", "Not booked"];
    groups.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));
  }
  return groups;
}
