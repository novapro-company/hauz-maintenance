import "server-only";
import { redirect } from "next/navigation";
import { supabaseConfigured, supabaseServer } from "./supabase";

export type Staff = { name: string; email: string | null };

/** The signed-in staff member. Without Supabase configured (local dev) everyone is "Dev user". */
export async function getCurrentUser(): Promise<Staff | null> {
  if (!supabaseConfigured()) return { name: process.env.DEV_USER_NAME ?? "Dev user", email: null };
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const meta = user.user_metadata as { name?: string; full_name?: string } | undefined;
  return { name: meta?.name ?? meta?.full_name ?? user.email?.split("@")[0] ?? "Staff", email: user.email ?? null };
}

export async function requireUser(): Promise<Staff> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
