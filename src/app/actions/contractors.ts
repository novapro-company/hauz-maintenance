"use server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { contractors } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import type { ActionResult } from "./tasks";

const str = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");

export async function createContractor(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  await requireUser();
  const business = str(form.get("business"));
  if (!business) return { error: "Business name is required." };
  const db = await getDb();
  const [row] = await db
    .insert(contractors)
    .values({
      business,
      contact: str(form.get("contact")) || null,
      phone: str(form.get("phone")) || null,
      email: str(form.get("email")) || null,
      categories: form.getAll("categories").map((c) => str(c)).filter(Boolean),
      notes: str(form.get("notes")) || null,
    })
    .returning({ id: contractors.id });
  revalidatePath("/contractors");
  return { ok: true, id: row.id };
}
