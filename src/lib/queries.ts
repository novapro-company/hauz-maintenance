import "server-only";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { contractors, equipment, properties, taskFiles, taskNotes, tasks, type TaskStatus } from "@/db/schema";
import { addDays, daysBetween, last12Months, todayISO } from "./dates";

export type TaskRow = {
  id: string;
  title: string;
  room: string;
  status: TaskStatus;
  propertyId: string;
  propertyName: string;
  contractorName: string | null;
  loggedAt: Date;
  scheduledFor: string | null;
  completedAt: string | null;
  category: string | null;
  cost: string | null;
  equipmentId: string | null;
  posX: number;
  posY: number;
  loggedBy: string;
  details: string | null;
};

async function allTasks(propertyId?: string): Promise<TaskRow[]> {
  const db = await getDb();
  const q = db
    .select({
      id: tasks.id,
      title: tasks.title,
      room: tasks.room,
      status: tasks.status,
      propertyId: tasks.propertyId,
      propertyName: properties.name,
      contractorName: contractors.business,
      loggedAt: tasks.loggedAt,
      scheduledFor: tasks.scheduledFor,
      completedAt: tasks.completedAt,
      category: tasks.category,
      cost: tasks.cost,
      equipmentId: tasks.equipmentId,
      posX: tasks.posX,
      posY: tasks.posY,
      loggedBy: tasks.loggedBy,
      details: tasks.details,
    })
    .from(tasks)
    .innerJoin(properties, eq(tasks.propertyId, properties.id))
    .leftJoin(contractors, eq(tasks.contractorId, contractors.id));
  return propertyId ? q.where(eq(tasks.propertyId, propertyId)) : q;
}

export function sortForTab(rows: TaskRow[], tab: TaskStatus) {
  const list = rows.filter((t) => t.status === tab);
  if (tab === "open") return list.sort((a, b) => b.loggedAt.getTime() - a.loggedAt.getTime());
  if (tab === "scheduled")
    return list.sort((a, b) => (a.scheduledFor ?? "9999").localeCompare(b.scheduledFor ?? "9999"));
  return list.sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
}

export function counts(rows: TaskRow[]) {
  return {
    open: rows.filter((t) => t.status === "open").length,
    scheduled: rows.filter((t) => t.status === "scheduled").length,
    done: rows.filter((t) => t.status === "done").length,
  };
}

/** Average days from logged to completed, over jobs completed in the last 12 months. */
function avgDaysToFix(rows: TaskRow[], today: string) {
  const from = addDays(today, -365);
  const done = rows.filter((t) => t.status === "done" && t.completedAt && t.completedAt >= from);
  if (done.length === 0) return null;
  const total = done.reduce((s, t) => s + Math.max(0, daysBetween(todayISO(t.loggedAt), t.completedAt!)), 0);
  return total / done.length;
}

export async function getTasksPage(tab: TaskStatus) {
  const rows = await allTasks();
  const today = todayISO();
  const month = today.slice(0, 7);
  const avg = avgDaysToFix(rows, today);
  return {
    counts: counts(rows),
    doneThisMonth: rows.filter((t) => t.status === "done" && t.completedAt?.startsWith(month)).length,
    avgDaysToFix: avg,
    rows: sortForTab(rows, tab),
  };
}

export async function getPropertiesPage() {
  const db = await getDb();
  const [props, rows] = await Promise.all([
    db.select().from(properties).orderBy(asc(properties.name)),
    allTasks(),
  ]);
  const today = todayISO();
  const year = today.slice(0, 4);
  const list = props.map((p) => {
    const mine = rows.filter((t) => t.propertyId === p.id);
    const upcoming = mine
      .filter((t) => t.status === "scheduled" && t.scheduledFor)
      .sort((a, b) => a.scheduledFor!.localeCompare(b.scheduledFor!))[0];
    return {
      ...p,
      open: mine.filter((t) => t.status === "open").length,
      scheduled: mine.filter((t) => t.status === "scheduled").length,
      fixedThisYear: mine.filter((t) => t.status === "done" && t.completedAt?.startsWith(year)).length,
      nextJob: upcoming ? { date: upcoming.scheduledFor!, title: upcoming.title, id: upcoming.id } : null,
    };
  });
  const spend = rows
    .filter((t) => t.status === "done" && t.completedAt?.startsWith(year) && t.cost)
    .reduce((s, t) => s + Number(t.cost), 0);
  return {
    list,
    stats: {
      properties: props.length,
      open: rows.filter((t) => t.status === "open").length,
      scheduled: rows.filter((t) => t.status === "scheduled").length,
      spend,
    },
  };
}

export async function getPropertyDetail(id: string) {
  const db = await getDb();
  const [property] = await db.select().from(properties).where(eq(properties.id, id));
  if (!property) return null;
  const [rows, items] = await Promise.all([
    allTasks(id),
    db.select().from(equipment).where(eq(equipment.propertyId, id)).orderBy(asc(equipment.name)),
  ]);
  const today = todayISO();
  const months = last12Months(today);
  const byMonth = months.map((m) => {
    const done = rows.filter((t) => t.status === "done" && t.completedAt?.startsWith(m));
    return {
      month: m,
      jobs: done.length,
      spend: done.reduce((s, t) => s + (t.cost ? Number(t.cost) : 0), 0),
    };
  });
  const since = months[0] + "-01";
  const roomCounts = new Map<string, number>();
  for (const t of rows) {
    if (t.loggedAt && todayISO(t.loggedAt) < since) continue;
    roomCounts.set(t.room, (roomCounts.get(t.room) ?? 0) + 1);
  }
  const byRoom = [...roomCounts.entries()].map(([room, count]) => ({ room, count })).sort((a, b) => b.count - a.count);
  const history = Object.fromEntries(
    items.map((e) => [
      e.id,
      rows
        .filter((t) => t.equipmentId === e.id && t.status === "done")
        .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""))
        .map((t) => ({ id: t.id, title: t.title, completedAt: t.completedAt, contractorName: t.contractorName, cost: t.cost })),
    ]),
  );
  return { property, rows, equipment: items, history, byMonth, byRoom, counts: counts(rows) };
}

export async function getTaskDetail(id: string) {
  const db = await getDb();
  const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
  if (!task) return null;
  const [[property], contractor, item, files, notes] = await Promise.all([
    db.select().from(properties).where(eq(properties.id, task.propertyId)),
    task.contractorId
      ? db.select().from(contractors).where(eq(contractors.id, task.contractorId)).then((r) => r[0] ?? null)
      : Promise.resolve(null),
    task.equipmentId
      ? db.select().from(equipment).where(eq(equipment.id, task.equipmentId)).then((r) => r[0] ?? null)
      : Promise.resolve(null),
    db.select().from(taskFiles).where(eq(taskFiles.taskId, id)).orderBy(asc(taskFiles.createdAt)),
    db.select().from(taskNotes).where(eq(taskNotes.taskId, id)).orderBy(asc(taskNotes.createdAt)),
  ]);
  return { task, property, contractor, equipment: item, files, notes };
}

export async function getContractorsPage() {
  const db = await getDb();
  const [list, taskRows] = await Promise.all([
    db.select().from(contractors).orderBy(asc(contractors.business)),
    db.select({ contractorId: tasks.contractorId, status: tasks.status, completedAt: tasks.completedAt }).from(tasks),
  ]);
  const year = todayISO().slice(0, 4);
  return list.map((c) => {
    const mine = taskRows.filter((t) => t.contractorId === c.id);
    return {
      ...c,
      activeJobs: mine.filter((t) => t.status !== "done").length,
      doneThisYear: mine.filter((t) => t.status === "done" && t.completedAt?.startsWith(year)).length,
    };
  });
}

/** Contractors with their active job counts, for the picker modal. */
export async function getContractorOptions() {
  const list = await getContractorsPage();
  return list.map((c) => ({
    id: c.id,
    business: c.business,
    contact: c.contact,
    phone: c.phone,
    categories: c.categories,
    activeJobs: c.activeJobs,
  }));
}

/** Properties with rooms, plan and equipment, for the Log issue modal. */
export async function getPropertyOptions() {
  const db = await getDb();
  const [props, items] = await Promise.all([
    db.select().from(properties).orderBy(asc(properties.name)),
    db.select({ id: equipment.id, propertyId: equipment.propertyId, name: equipment.name, room: equipment.room }).from(equipment),
  ]);
  return props.map((p) => ({
    id: p.id,
    name: p.name,
    suburb: p.suburb,
    rooms: p.rooms,
    floorPlanUrl: p.floorPlanUrl,
    equipment: items.filter((e) => e.propertyId === p.id),
  }));
}
export type PropertyOption = Awaited<ReturnType<typeof getPropertyOptions>>[number];
export type ContractorOption = Awaited<ReturnType<typeof getContractorOptions>>[number];


/** Everything the app shell needs: sidebar counts, property list, and the quick-search index. */
export async function getShellData() {
  const db = await getDb();
  const [rows, propertyOptions, cons] = await Promise.all([
    allTasks(),
    getPropertyOptions(),
    db.select({ id: contractors.id, business: contractors.business, categories: contractors.categories }).from(contractors).orderBy(asc(contractors.business)),
  ]);
  const c = counts(rows);
  const openByProperty = new Map<string, number>();
  for (const t of rows) if (t.status === "open") openByProperty.set(t.propertyId, (openByProperty.get(t.propertyId) ?? 0) + 1);
  const searchTasks = [...sortForTab(rows, "open"), ...sortForTab(rows, "scheduled"), ...sortForTab(rows, "done").slice(0, 60)].map((t) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    room: t.room,
    propertyName: t.propertyName,
  }));
  return {
    counts: c,
    propertyOptions,
    properties: propertyOptions.map((p) => ({ id: p.id, name: p.name, suburb: p.suburb, open: openByProperty.get(p.id) ?? 0 })),
    contractors: cons,
    searchTasks,
  };
}
export type ShellData = Awaited<ReturnType<typeof getShellData>>;

export async function getContractorDetail(id: string) {
  const db = await getDb();
  const [c] = await db.select().from(contractors).where(eq(contractors.id, id));
  if (!c) return null;
  const [all, mine] = await Promise.all([allTasks(), db.select({ id: tasks.id }).from(tasks).where(eq(tasks.contractorId, id))]);
  const ids = new Set(mine.map((m) => m.id));
  const list = all.filter((t) => ids.has(t.id));
  const year = todayISO().slice(0, 4);
  return {
    contractor: c,
    active: [...sortForTab(list, "scheduled"), ...sortForTab(list, "open")],
    done: sortForTab(list, "done").slice(0, 8),
    spendThisYear: list.filter((t) => t.status === "done" && t.completedAt?.startsWith(year) && t.cost).reduce((s, t) => s + Number(t.cost), 0),
  };
}
