import { requireUser } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/supabase";
import { getShellData } from "@/lib/queries";
import { MobileBar, MobileTabs, Sidebar } from "@/components/shell/sidebar";
import { CommandPalette } from "@/components/shell/command-palette";
import { LogIssueHost } from "@/components/log-issue";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const data = await getShellData();
  return (
    <div className="flex min-h-dvh">
      <Sidebar data={data} userName={user.name} canSignOut={supabaseConfigured()} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileBar />
        <main className="w-full flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-7">{children}</main>
      </div>
      <MobileTabs openCount={data.counts.open} />
      <LogIssueHost properties={data.propertyOptions} />
      <CommandPalette data={data} />
    </div>
  );
}
