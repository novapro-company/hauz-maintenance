import { notFound, redirect } from "next/navigation";
import { getTaskDetail } from "@/lib/queries";

// Old deep links: tasks now open in the side panel on the Tasks page.
export default async function TaskRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getTaskDetail(id);
  if (!data) notFound();
  const { status } = data.task;
  redirect(status === "open" ? `/?task=${id}` : `/?tab=${status}&task=${id}`);
}
