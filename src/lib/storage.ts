import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

export const LOCAL_UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");

function safeName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80) || "file";
}

/**
 * Stores an uploaded file and returns its public URL.
 * Supabase Storage when SUPABASE_SERVICE_ROLE_KEY is set, otherwise ./.data/uploads (local dev).
 */
export async function saveUpload(file: File, folder: string): Promise<string> {
  const key = `${folder}/${randomUUID()}-${safeName(file.name)}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && serviceKey) {
    const bucket = process.env.SUPABASE_BUCKET ?? "hauz-files";
    const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
    const { error } = await supabase.storage.from(bucket).upload(key, bytes, {
      contentType: file.type || "application/octet-stream",
    });
    if (error) throw new Error(`Upload failed: ${error.message}`);
    return supabase.storage.from(bucket).getPublicUrl(key).data.publicUrl;
  }
  const dest = path.join(LOCAL_UPLOAD_DIR, key);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, bytes);
  return `/api/files/${key}`;
}

export function realFiles(list: FormDataEntryValue[]): File[] {
  return list.filter((f): f is File => typeof f !== "string" && f.size > 0);
}
