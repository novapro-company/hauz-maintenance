import "server-only";
import { and, eq, ilike, inArray, isNotNull, lte, notExists } from "drizzle-orm";
import type { DB } from "@/db";
import { equipment, tasks } from "@/db/schema";
import { addDays, addMonths, todayISO } from "./dates";
import { equipmentCategory } from "./constants";

export const SERVICE_LEAD_DAYS = 14;

/**
 * Rule: marking a task linked to equipment as Done adds it to that item's history (history is the
 * list of its done tasks) and sets next_service_on = completed date + service_months.
 */
export async function applyEquipmentDoneRule(db: DB, equipmentId: string, completedOn: string) {
  const [item] = await db.select().from(equipment).where(eq(equipment.id, equipmentId));
  if (!item?.serviceMonths) return;
  await db
    .update(equipment)
    .set({ nextServiceOn: addMonths(completedOn, item.serviceMonths) })
    .where(eq(equipment.id, equipmentId));
}

/**
 * Daily job: creates a "Service due" task 14 days before next_service_on, unless the item
 * already has an unfinished task with "service" in its title. Safe to run more than once a day.
 */
export async function runServiceDueJob(db: DB, today = todayISO()) {
  const cutoff = addDays(today, SERVICE_LEAD_DAYS);
  const due = await db
    .select()
    .from(equipment)
    .where(
      and(
        isNotNull(equipment.nextServiceOn),
        lte(equipment.nextServiceOn, cutoff),
        notExists(
          db
            .select({ id: tasks.id })
            .from(tasks)
            .where(
              and(
                eq(tasks.equipmentId, equipment.id),
                inArray(tasks.status, ["open", "scheduled"]),
                ilike(tasks.title, "%service%"),
              ),
            ),
        ),
      ),
    );
  const created: string[] = [];
  for (const item of due) {
    const [row] = await db
      .insert(tasks)
      .values({
        propertyId: item.propertyId,
        room: item.room ?? "Whole property",
        title: `Service due: ${item.name}`,
        details: `Routine service due ${item.nextServiceOn}.${item.model ? ` Model: ${item.model}.` : ""}`,
        category: equipmentCategory(item.type),
        status: "open",
        equipmentId: item.id,
        loggedBy: "System",
        posX: item.posX,
        posY: item.posY,
      })
      .returning({ id: tasks.id });
    created.push(row.id);
  }
  return { checked: today, created: created.length, taskIds: created };
}
