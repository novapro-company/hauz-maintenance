import { requireUser } from "@/lib/auth";
import { getShellData } from "@/lib/queries";
import { LogIssueHost } from "@/components/log-issue";
import { CommandPalette } from "@/components/shell/command-palette";

export const dynamic = "force-dynamic";
export const metadata = { title: "V3" };

// V3: a Mail-style three-column layout (folders · list · detail), kept beside V2 for comparison.
export default async function V3Layout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const data = await getShellData();
  return (
    <>
      {children}
      <LogIssueHost properties={data.propertyOptions} />
      <CommandPalette data={data} />
    </>
  );
}
