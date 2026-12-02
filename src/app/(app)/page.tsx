import Link from "next/link";
import type { TaskStatus } from "@/db/schema";
import { getPropertyOptions, getTasksPage } from "@/lib/queries";
import { shortDate, todayISO } from "@/lib/dates";
import { Empty, PageHeader, StatsBand, StatusDot, Tabs } from "@/components/ui";
import { LogIssueButton } from "@/components/log-issue";

export const metadata = { title: "Tasks" };

const DATE_HEADER: Record<TaskStatus, string> = { open: "Logged", scheduled: "Scheduled for", done: "Completed" };

function tabFrom(v: string | string[] | undefined): TaskStatus {
  return v === "scheduled" || v === "done" ? v : "open";
}

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const tab = tabFrom((await searchParams).tab);
  const [data, propertyOptions] = await Promise.all([getTasksPage(tab), getPropertyOptions()]);
  const today = todayISO();

  return (
    <>
      <PageHeader
        title="Tasks"
        sub="Everything that needs fixing across our properties"
        actions={<LogIssueButton properties={propertyOptions} />}
      />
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

      <section className="card mt-6 overflow-hidden">
        <div className="px-2 pt-1">
          <Tabs
            active={tab}
            tabs={(["open", "scheduled", "done"] as const).map((k) => ({
              key: k,
              label: k === "open" ? "Open" : k === "scheduled" ? "Scheduled" : "Done",
              count: data.counts[k],
              href: k === "open" ? "/" : `/?tab=${k}`,
            }))}
          />
        </div>
        {data.rows.length === 0 ? (
          <Empty>{tab === "open" ? "Nothing open. Nice." : tab === "scheduled" ? "No jobs booked in." : "No finished jobs yet."}</Empty>
        ) : (
          <table className="w-full text-[15px]">
            <thead className="hidden border-b border-line sm:table-header-group">
              <tr>
                <th className="th w-8" aria-label="Status" />
                <th className="th">Task</th>
                <th className="th">Property</th>
                <th className="th">Contractor</th>
                <th className="th text-right">{DATE_HEADER[tab]}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.rows.map((t) => {
                const date = tab === "open" ? todayISO(t.loggedAt) : tab === "scheduled" ? t.scheduledFor : t.completedAt;
                const overdue = tab === "scheduled" && t.scheduledFor && t.scheduledFor < today;
                return (
                  <tr key={t.id} className="group relative hover:bg-cream/50">
                    <td className="td w-8 pr-0 align-top sm:align-middle">
                      <StatusDot status={t.status} className="mt-1.5 sm:mt-0" />
                    </td>
                    <td className="td">
                      <Link href={`/tasks/${t.id}`} className="font-medium text-ink after:absolute after:inset-0 group-hover:text-brand">
                        {t.title}
                      </Link>
                      <div className="text-[13px] text-muted">
                        {t.room}
                        <span className="sm:hidden"> · {t.propertyName}</span>
                      </div>
                      <div className="mt-0.5 text-[13px] text-muted sm:hidden">
                        {t.contractorName ?? "No contractor"} · {DATE_HEADER[tab]} {shortDate(date)}
                      </div>
                    </td>
                    <td className="td hidden text-muted sm:table-cell">{t.propertyName}</td>
                    <td className="td hidden sm:table-cell">
                      {t.contractorName ?? <span className="text-muted/70">Not assigned</span>}
                    </td>
                    <td className={`td hidden whitespace-nowrap text-right tabular-nums sm:table-cell ${overdue ? "font-medium text-open-text" : "text-muted"}`}>
                      {shortDate(date)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
