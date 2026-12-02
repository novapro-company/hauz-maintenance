"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { equipment, properties, taskFiles, taskNotes, tasks, TASK_STATUSES, type TaskStatus } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { equipmentCategory, guessCategory } from "@/lib/constants";
import { todayISO } from "@/lib/dates";
import { spotForRoom } from "@/lib/floorplan";
import { applyEquipmentDoneRule } from "@/lib/rules";
import { realFiles, saveUpload } from "@/lib/storage";

export type ActionResult = { ok?: boolean; error?: string; id?: string } | null;

const str = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");

function refresh(taskId?: string, propertyId?: string) {
  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/contractors");
  if (taskId) revalidatePath(`/tasks/${taskId}`);
  if (propertyId) revalidatePath(`/properties/${propertyId}`);
}

export async function createTask(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const propertyId = str(form.get("propertyId"));
  const room = str(form.get("room"));
  const title = str(form.get("title"));
  if (!propertyId || !room || !title) return { error: "Pick a property and room, and give the issue a title." };
  const db = await getDb();
  const [property] = await db.select().from(properties).where(eq(properties.id, propertyId));
  if (!property) return { error: "That property no longer exists." };

  const equipmentId = str(form.get("equipmentId")) || null;
  let item = null;
  if (equipmentId) [item] = await db.select().from(equipment).where(eq(equipment.id, equipmentId));

  const details = str(form.get("details")) || null;
  const px = Number(form.get("posX"));
  const py = Number(form.get("posY"));
  const spot =
    Number.isFinite(px) && Number.isFinite(py) && str(form.get("posX")) !== ""
      ? { x: px, y: py }
      : item
        ? { x: item.posX, y: item.posY }
        : spotForRoom(property.rooms, room, title);

  const category =
    str(form.get("category")) || (item ? equipmentCategory(item.type) : null) || guessCategory(`${title} ${details ?? ""}`);

  const [row] = await db
    .insert(tasks)
    .values({
      propertyId,
      room,
      title,
      details,
      category,
      equipmentId: item?.id ?? null,
      loggedBy: user.name,
      posX: Math.min(100, Math.max(0, spot.x)),
      posY: Math.min(100, Math.max(0, spot.y)),
    })
    .returning({ id: tasks.id });

  for (const file of realFiles(form.getAll("photos"))) {
    const url = await saveUpload(file, `tasks/${row.id}`);
    await db.insert(taskFiles).values({ taskId: row.id, url, name: file.name, kind: "photo" });
  }
  refresh(row.id, propertyId);
  return { ok: true, id: row.id };
}

async function loadTask(taskId: string) {
  const db = await getDb();
  const [task] = await db.select().from(tasks).where(eq(tasks.id, taskId));
  if (!task) throw new Error("Task not found");
  return { db, task };
}

export async function setTaskStatus(taskId: string, status: TaskStatus) {
  await requireUser();
  if (!TASK_STATUSES.includes(status)) throw new Error("Bad status");
  const { db, task } = await loadTask(taskId);
  if (task.status === status) return;
  const completedAt = status === "done" ? (task.completedAt ?? todayISO()) : null;
  await db.update(tasks).set({ status, completedAt }).where(eq(tasks.id, taskId));
  if (status === "done" && task.equipmentId && completedAt) {
    await applyEquipmentDoneRule(db, task.equipmentId, completedAt);
  }
  refresh(taskId, task.propertyId);
}

/** Setting a date on an Open task also moves it to Scheduled. */
export async function setScheduledFor(taskId: string, date: string | null) {
  await requireUser();
  const { db, task } = await loadTask(taskId);
  const value = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
  await db
    .update(tasks)
    .set({ scheduledFor: value, ...(value && task.status === "open" ? { status: "scheduled" as const } : {}) })
    .where(eq(tasks.id, taskId));
  refresh(taskId, task.propertyId);
}

export async function setCompletedAt(taskId: string, date: string) {
  await requireUser();
  const { db, task } = await loadTask(taskId);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  await db.update(tasks).set({ completedAt: date }).where(eq(tasks.id, taskId));
  if (task.status === "done" && task.equipmentId) await applyEquipmentDoneRule(db, task.equipmentId, date);
  refresh(taskId, task.propertyId);
}

export async function setTaskContractor(taskId: string, contractorId: string | null) {
  await requireUser();
  const { db, task } = await loadTask(taskId);
  await db.update(tasks).set({ contractorId }).where(eq(tasks.id, taskId));
  refresh(taskId, task.propertyId);
}

export async function setTaskCategory(taskId: string, category: string | null) {
  await requireUser();
  const { db, task } = await loadTask(taskId);
  await db.update(tasks).set({ category: category || null }).where(eq(tasks.id, taskId));
  refresh(taskId, task.propertyId);
}

export async function setTaskCost(taskId: string, cost: string) {
  await requireUser();
  const { db, task } = await loadTask(taskId);
  const n = Number(cost.replace(/[$,\s]/g, ""));
  await db
    .update(tasks)
    .set({ cost: cost.trim() === "" || !Number.isFinite(n) ? null : n.toFixed(2) })
    .where(eq(tasks.id, taskId));
  refresh(taskId, task.propertyId);
}

export async function updateTaskText(taskId: string, form: FormData) {
  await requireUser();
  const { db, task } = await loadTask(taskId);
  const title = str(form.get("title"));
  if (!title) return;
  await db
    .update(tasks)
    .set({ title, details: str(form.get("details")) || null, room: str(form.get("room")) || task.room })
    .where(eq(tasks.id, taskId));
  refresh(taskId, task.propertyId);
}

export async function addNote(taskId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const text = str(form.get("text"));
  if (!text) return { error: "Write a note first." };
  const { db, task } = await loadTask(taskId);
  await db.insert(taskNotes).values({ taskId, author: user.name, text });
  refresh(taskId, task.propertyId);
  return { ok: true };
}

export async function uploadTaskFiles(taskId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireUser();
  const kindRaw = str(form.get("kind"));
  const files = realFiles(form.getAll("files"));
  if (files.length === 0) return { error: "Choose a file to upload." };
  const { db, task } = await loadTask(taskId);
  for (const file of files) {
    const kind =
      kindRaw === "quote" || kindRaw === "invoice" || kindRaw === "photo"
        ? kindRaw
        : file.type.startsWith("image/")
          ? "photo"
          : "invoice";
    const url = await saveUpload(file, `tasks/${taskId}`);
    await db.insert(taskFiles).values({ taskId, url, name: file.name, kind });
  }
  refresh(taskId, task.propertyId);
  return { ok: true };
}

export async function deleteTaskFile(fileId: string) {
  await requireUser();
  const db = await getDb();
  const [f] = await db.delete(taskFiles).where(eq(taskFiles.id, fileId)).returning();
  if (f) refresh(f.taskId);
}

