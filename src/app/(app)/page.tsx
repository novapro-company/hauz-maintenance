import type { TaskStatus } from "@/db/schema";
import { getTasksPage } from "@/lib/queries";
import { PageHeader, Segmented, StatsBand } from "@/components/ui";
import { TaskList } from "@/components/task-list";
import { TaskPanel } from "@/components/task-panel";

export const metadata = { title: "Tasks" };

function tabFrom(v: string | undefined): TaskStatus {
  return v === "scheduled" || v === "done" ? v : "open";
}
const isId = (s?: string) => !!s && /^[0-9a-f-]{36}$/i.test(s);

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ tab?: string; task?: string }> }) {
  const sp = await searchParams;
  const tab = tabFrom(sp.tab);
  const taskId = isId(sp.task) ? sp.task : undefined;
  const data = await getTasksPage(tab);
  const tabHref = (k: TaskStatus) => (k === "open" ? "/" : `/?tab=${k}`);
  const base = tabHref(tab);
  const withTask = (id: string) => `${base}${base.includes("?") ? "&" : "?"}task=${id}`;

  return (
    <div className={taskId ? "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(380px,460px)] lg:gap-6" : "mx-auto max-w-5xl"}>
      <div className="min-w-0">
        <PageHeader title="Tasks" />
        <StatsBand
          stats={[
            { label: "Open", value: data.counts.open },
            { label: "Scheduled", value: data.counts.scheduled },
            { label: "Done this month", value: data.doneThisMonth },
            {
              label: "Avg. time to fix",
              value: data.avgDaysToFix == null ? "—" : data.avgDaysToFix.toFixed(1),
              suffix: data.avgDaysToFix == null ? undefined : "days",
            },
          ]}
        />
        <div className="mb-3 mt-6">
          <Segmented
            active={tab}
            items={(["open", "scheduled", "done"] as const).map((k) => ({
              key: k,
              label: k === "open" ? "Open" : k === "scheduled" ? "Scheduled" : "Done",
              count: data.counts[k],
              href: tabHref(k),
            }))}
          />
        </div>
        <section className="card overflow-hidden">
          <TaskList
            rows={data.rows}
            tab={tab}
            hrefFor={withTask}
            selectedId={taskId}
            emptyText={tab === "open" ? "Nothing open. Nice." : tab === "scheduled" ? "No jobs booked in." : "No finished jobs yet."}
          />
        </section>
      </div>
      {taskId && <TaskPanel key={taskId} id={taskId} closeHref={base} />}
    </div>
  );
}
