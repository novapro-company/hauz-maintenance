"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { equipment, properties, tasks } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { equipmentCategory, EQUIPMENT_TYPES } from "@/lib/constants";
import { addMonths } from "@/lib/dates";
import { realFiles, saveUpload } from "@/lib/storage";
import type { ActionResult } from "./tasks";

const str = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export async function createProperty(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireUser();
  const address = str(form.get("address"));
  const suburb = str(form.get("suburb"));
  if (!address || !suburb) return { error: "Address and suburb are required." };
  const rooms = Array.from(new Set(form.getAll("rooms").map((r) => str(r)).filter(Boolean)));
  const db = await getDb();
  const [row] = await db
    .insert(properties)
    .values({
      name: str(form.get("name")) || address,
      address,
      suburb,
      type: str(form.get("type")) || "Apartment",
      bedrooms: Math.max(0, Math.round(Number(form.get("bedrooms")) || 0)),
      rooms,
      accessNotes: str(form.get("accessNotes")) || null,
    })
    .returning({ id: properties.id });
  const [plan] = realFiles(form.getAll("floorPlan"));
  if (plan) {
    const url = await saveUpload(plan, `properties/${row.id}`);
    await db.update(properties).set({ floorPlanUrl: url }).where(eq(properties.id, row.id));
  }
  revalidatePath("/properties");
  return { ok: true, id: row.id };
}

export async function updateFloorPlan(propertyId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireUser();
  const [plan] = realFiles(form.getAll("floorPlan"));
  if (!plan) return { error: "Choose an image." };
  const db = await getDb();
  const url = await saveUpload(plan, `properties/${propertyId}`);
  await db.update(properties).set({ floorPlanUrl: url }).where(eq(properties.id, propertyId));
  revalidatePath(`/properties/${propertyId}`);
  return { ok: true };
}

export async function createEquipment(propertyId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireUser();
  const type = str(form.get("type"));
  const preset = EQUIPMENT_TYPES.find((t) => t.value === type);
  if (!preset) return { error: "Pick an equipment type." };
  const installedOn = str(form.get("installedOn"));
  const serviceMonths = Number(str(form.get("serviceMonths"))) || null;
  let nextServiceOn = str(form.get("nextServiceOn"));
  if (!isDate(nextServiceOn)) nextServiceOn = isDate(installedOn) && serviceMonths ? addMonths(installedOn, serviceMonths) : "";
  const db = await getDb();
  await db.insert(equipment).values({
    propertyId,
    type,
    name: str(form.get("name")) || preset.label,
    room: str(form.get("room")) || null,
    model: str(form.get("model")) || null,
    installedOn: isDate(installedOn) ? installedOn : null,
    serviceMonths,
    nextServiceOn: nextServiceOn || null,
    posX: Math.min(100, Math.max(0, Number(form.get("posX")) || 50)),
    posY: Math.min(100, Math.max(0, Number(form.get("posY")) || 50)),
    notes: str(form.get("notes")) || null,
  });
  revalidatePath(`/properties/${propertyId}`);
  return { ok: true };
}

/** "Schedule service" on an equipment card: creates an Open service task for that item. */
export async function scheduleService(equipmentId: string): Promise<ActionResult> {
  const user = await requireUser();
  const db = await getDb();
  const [item] = await db.select().from(equipment).where(eq(equipment.id, equipmentId));
  if (!item) return { error: "Equipment not found." };
  const [row] = await db
    .insert(tasks)
    .values({
      propertyId: item.propertyId,
      room: item.room ?? "Whole property",
      title: `Service: ${item.name}`,
      details: item.nextServiceOn ? `Routine service, due ${item.nextServiceOn}.` : "Routine service.",
      category: equipmentCategory(item.type),
      equipmentId: item.id,
      loggedBy: user.name,
      posX: item.posX,
      posY: item.posY,
    })
    .returning({ id: tasks.id });
  revalidatePath("/");
  revalidatePath(`/properties/${item.propertyId}`);
  return { ok: true, id: row.id };
}
