import Link from "next/link";
import { notFound } from "next/navigation";
import type { TaskStatus } from "@/db/schema";
import { getPropertyDetail, getPropertyOptions, sortForTab } from "@/lib/queries";
import { addDays, monthLabel, shortDate, todayISO } from "@/lib/dates";
import { Empty, money, StatusDot, Tabs } from "@/components/ui";
import { LogIssueButton } from "@/components/log-issue";
import { PropertyPlan, type PlanEquipment } from "@/components/property-plan";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const data = await getPropertyDetail((await params).id).catch(() => null);
  return { title: data?.property.name ?? "Property" };
}

const DATE_HEADER: Record<TaskStatus, string> = { open: "Logged", scheduled: "Scheduled for", done: "Completed" };

export default async function PropertyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; item?: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sp = await searchParams;
  const tab: TaskStatus = sp.tab === "scheduled" || sp.tab === "done" ? sp.tab : "open";
  const [data, propertyOptions] = await Promise.all([getPropertyDetail(id), getPropertyOptions()]);
  if (!data) notFound();
  const { property, rows, byMonth, byRoom, counts } = data;
  const today = todayISO();
  const soon = addDays(today, 30);

  const items: PlanEquipment[] = data.equipment.map((e) => ({
    id: e.id,
    type: e.type,
    name: e.name,
    room: e.room,
    x: e.posX,
    y: e.posY,
    model: e.model,
    installedOn: e.installedOn,
    serviceMonths: e.serviceMonths,
    nextServiceOn: e.nextServiceOn,
    notes: e.notes,
    flag: !e.nextServiceOn ? null : e.nextServiceOn < today ? "overdue" : e.nextServiceOn <= soon ? "soon" : null,
    history: data.history[e.id] ?? [],
  }));
  const dots = rows.map((t) => ({ id: t.id, status: t.status, title: t.title, room: t.room, x: t.posX, y: t.posY }));
  const list = sortForTab(rows, tab);
  const maxRoom = Math.max(1, ...byRoom.map((r) => r.count));
  const maxMonth = Math.max(1, ...byMonth.map((m) => m.jobs));
  const yearSpend = byMonth.reduce((s, m) => s + m.spend, 0);
  const base = `/properties/${property.id}`;

  return (
    <>
      <nav className="mb-4 text-sm text-muted">
        <Link href="/properties" className="link">
          Properties
        </Link>
      </nav>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight">{property.name}</h1>
          <p className="mt-0.5 text-sm text-muted">
            {property.address}, {property.suburb} · {property.type} · {property.bedrooms} {property.bedrooms === 1 ? "bed" : "beds"}
          </p>
        </div>
        <LogIssueButton properties={propertyOptions} defaults={{ propertyId: property.id }} />
      </div>

      <PropertyPlan
        property={{ id: property.id, rooms: property.rooms, floorPlanUrl: property.floorPlanUrl }}
        dots={dots}
        items={items}
        propertyOptions={propertyOptions}
        initialItemId={sp.item}
      />

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="card p-5">
          <h2 className="text-lg font-semibold">Issues by room</h2>
          <p className="mb-4 text-xs text-muted">Logged in the last 12 months</p>
          {byRoom.length === 0 ? (
            <p className="text-sm text-muted">No issues logged.</p>
          ) : (
            <ul className="space-y-2.5">
              {byRoom.map((r) => (
                <li key={r.room} className="grid grid-cols-[110px_1fr_24px] items-center gap-3 text-sm sm:grid-cols-[140px_1fr_24px]">
                  <span className="truncate text-muted">{r.room}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-cream">
                    <span className="block h-full rounded-full bg-sky" style={{ width: `${(r.count / maxRoom) * 100}%` }} />
                  </span>
                  <span className="text-right tabular-nums">{r.count}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">Maintenance, last 12 months</h2>
            <span className="text-sm tabular-nums text-muted">{money(yearSpend)}</span>
          </div>
          <p className="mb-4 text-xs text-muted">Jobs completed each month</p>
          <div className="flex h-40 items-end gap-1.5">
            {byMonth.map((m) => (
              <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${m.jobs} jobs · ${money(m.spend)}`}>
                <span className="text-[11px] tabular-nums text-muted">{m.jobs || ""}</span>
                <span
                  className={`w-full rounded-t-md ${m.month === today.slice(0, 7) ? "bg-brand" : "bg-ink"}`}
                  style={{ height: `${(m.jobs / maxMonth) * 100}%`, minHeight: m.jobs ? 4 : 2, opacity: m.jobs ? 1 : 0.12 }}
                />
                <span className="text-[10px] text-muted sm:text-[11px]">{monthLabel(m.month).slice(0, 3)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card mt-6 overflow-hidden">
        <div className="px-2 pt-1">
          <Tabs
            active={tab}
            tabs={(["open", "scheduled", "done"] as const).map((k) => ({
              key: k,
              label: k === "open" ? "Open" : k === "scheduled" ? "Scheduled" : "Done",
              count: counts[k],
              href: k === "open" ? base : `${base}?tab=${k}`,
            }))}
          />
        </div>
        {list.length === 0 ? (
          <Empty>Nothing here.</Empty>
        ) : (
          <table className="w-full text-[15px]">
            <thead className="hidden border-b border-line sm:table-header-group">
              <tr>
                <th className="th w-8" aria-label="Status" />
                <th className="th">Task</th>
                <th className="th">Contractor</th>
                <th className="th text-right">{DATE_HEADER[tab]}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((t) => {
                const date = tab === "open" ? todayISO(t.loggedAt) : tab === "scheduled" ? t.scheduledFor : t.completedAt;
                return (
                  <tr key={t.id} className="group relative hover:bg-cream/50">
                    <td className="td w-8 pr-0">
                      <StatusDot status={t.status} />
                    </td>
                    <td className="td">
                      <Link href={`/tasks/${t.id}`} className="font-medium after:absolute after:inset-0 group-hover:text-brand">
                        {t.title}
                      </Link>
                      <div className="text-[13px] text-muted">
                        {t.room}
                        <span className="sm:hidden">
                          {" "}
                          · {t.contractorName ?? "No contractor"} · {shortDate(date)}
                        </span>
                      </div>
                    </td>
                    <td className="td hidden sm:table-cell">{t.contractorName ?? <span className="text-muted/70">Not assigned</span>}</td>
                    <td className="td hidden whitespace-nowrap text-right tabular-nums text-muted sm:table-cell">{shortDate(date)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      {property.accessNotes && (
        <section className="card mt-6 p-5">
          <h2 className="text-[13px] font-medium text-muted">Access notes</h2>
          <p className="mt-1.5 whitespace-pre-wrap text-sm">{property.accessNotes}</p>
        </section>
      )}
    </>
  );
}
