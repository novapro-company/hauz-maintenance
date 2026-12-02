import { requireUser } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/supabase";
import { SiteHeader } from "@/components/site-header";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <SiteHeader userName={user.name} canSignOut={supabaseConfigured()} />
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6">{children}</main>
    </>
  );
}
