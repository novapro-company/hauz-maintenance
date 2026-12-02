import Link from "next/link";
import { notFound } from "next/navigation";
import type { TaskStatus } from "@/db/schema";
import { getPropertyDetail, sortForTab } from "@/lib/queries";
import { addDays, monthLabel, shortDate, todayISO } from "@/lib/dates";
import { equipmentLabel } from "@/lib/constants";
import { money, Segmented } from "@/components/ui";
import { LogIssueButton } from "@/components/log-issue";
import { PlanHoverProvider, HoverTarget } from "@/components/floor-plan";
import { EquipmentActions, PropertyPlanCard } from "@/components/property-plan";
import { TaskList } from "@/components/task-list";
import { TaskPanel } from "@/components/task-panel";
import { SidePanel } from "@/components/panel";
import { ChevronRightIcon, EquipmentIcon } from "@/components/icons";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const data = await getPropertyDetail((await params).id).catch(() => null);
  return { title: data?.property.name ?? "Property" };
}

const isId = (s?: string) => !!s && /^[0-9a-f-]{36}$/i.test(s);

type Flag = "overdue" | "soon" | null;
function FlagTag({ flag }: { flag: Flag }) {
  if (flag === "overdue") return <span className="rounded-full bg-[#FBE1D6] px-2 py-0.5 text-xs font-medium text-[#8A2C07]">Overdue</span>;
  if (flag === "soon") return <span className="rounded-full bg-open-bg px-2 py-0.5 text-xs font-medium text-open-text">Due soon</span>;
  return null;
}

export default async function PropertyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; task?: string; item?: string }>;
}) {
  const { id } = await params;
  if (!isId(id)) notFound();
  const sp = await searchParams;
  const tab: TaskStatus = sp.tab === "scheduled" || sp.tab === "done" ? sp.tab : "open";
  const taskId = isId(sp.task) ? sp.task : undefined;
  const itemId = !taskId && isId(sp.item) ? sp.item : undefined;
  const data = await getPropertyDetail(id);
  if (!data) notFound();
  const { property, rows, byMonth, byRoom, counts } = data;

  const today = todayISO();
  const soon = addDays(today, 30);
  const flagOf = (d: string | null): Flag => (!d ? null : d < today ? "overdue" : d <= soon ? "soon" : null);
  const path = `/properties/${property.id}`;
  const base = tab === "open" ? path : `${path}?tab=${tab}`;
  const join = base.includes("?") ? "&" : "?";

  const items = data.equipment.map((e) => ({ id: e.id, type: e.type, name: e.name, x: e.posX, y: e.posY, flag: flagOf(e.nextServiceOn) }));
  const dots = rows.map((t) => ({ id: t.id, status: t.status, title: t.title, room: t.room, x: t.posX, y: t.posY }));
  const list = sortForTab(rows, tab);
  const maxRoom = Math.max(1, ...byRoom.map((r) => r.count));
  const maxMonth = Math.max(1, ...byMonth.map((m) => m.jobs));
  const yearSpend = byMonth.reduce((s, m) => s + m.spend, 0);
  const item = itemId ? data.equipment.find((e) => e.id === itemId) : undefined;

  return (
    <PlanHoverProvider>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <Link href="/properties" className="text-sm text-muted hover:text-ink">
            Properties
          </Link>
          <h1 className="text-[26px] font-semibold leading-tight tracking-tight">{property.name}</h1>
          <p className="mt-0.5 text-sm text-muted">
            {property.address}, {property.suburb} · {property.type} · {property.bedrooms} {property.bedrooms === 1 ? "bed" : "beds"}
          </p>
        </div>
        <LogIssueButton className="btn-secondary hidden lg:inline-flex" label="Log issue here" defaults={{ propertyId: property.id }} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,420px)] lg:grid-rows-[auto_1fr]">
        <div className="order-1 min-w-0 lg:order-none lg:col-start-1 lg:row-start-1">
          <PropertyPlanCard
            property={{ id: property.id, rooms: property.rooms, floorPlanUrl: property.floorPlanUrl }}
            dots={dots}
            items={items}
            selectedId={taskId ?? itemId}
            baseHref={base}
          />
        </div>

        <div className="order-3 min-w-0 lg:order-none lg:col-start-1 lg:row-start-2">
          <div className="grid gap-6 xl:grid-cols-2">
            <section className="card p-5">
              <h2 className="font-semibold">Issues by room</h2>
              <p className="mb-4 text-xs text-muted">Logged in the last 12 months</p>
              {byRoom.length === 0 ? (
                <p className="text-sm text-muted">No issues logged.</p>
              ) : (
                <ul className="space-y-2.5">
                  {byRoom.map((r) => (
                    <li key={r.room} className="grid grid-cols-[120px_1fr_20px] items-center gap-3 text-sm">
                      <span className="truncate text-muted">{r.room}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-cream">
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
                <h2 className="font-semibold">Last 12 months</h2>
                <span className="text-sm tabular-nums text-muted">{money(yearSpend)}</span>
              </div>
              <p className="mb-4 text-xs text-muted">Jobs completed each month</p>
              <div className="flex h-32 items-end gap-1">
                {byMonth.map((m) => (
                  <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${m.jobs} jobs · ${money(m.spend)}`}>
                    <span className="text-[10px] tabular-nums text-muted">{m.jobs || ""}</span>
                    <span
                      className={`w-full rounded-t ${m.month === today.slice(0, 7) ? "bg-brand" : "bg-ink"}`}
                      style={{ height: `${(m.jobs / maxMonth) * 100}%`, minHeight: m.jobs ? 4 : 2, opacity: m.jobs ? 1 : 0.12 }}
                    />
                    <span className="text-[10px] text-muted">{monthLabel(m.month).slice(0, 1)}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>

        <div className="order-2 min-w-0 lg:order-none lg:col-start-2 lg:row-span-2 lg:row-start-1">
        {taskId ? (
          <TaskPanel key={taskId} id={taskId} closeHref={base} backLabel={property.name} onPropertyPage />
        ) : item ? (
          <SidePanel key={item.id} closeHref={base} backLabel={property.name}>
            <div className="space-y-5 p-5">
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-cream">
                  <EquipmentIcon type={item.type} className="size-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold leading-tight">{item.name}</h2>
                  <p className="text-sm text-muted">
                    {equipmentLabel(item.type)}
                    {item.room && ` · ${item.room}`}
                  </p>
                </div>
              </div>
              <dl className="divide-y divide-line border-y border-line text-sm">
                {[
                  ["Model", item.model ?? "—"],
                  ["Installed", shortDate(item.installedOn)],
                  ["Service every", item.serviceMonths ? `${item.serviceMonths} months` : "—"],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[104px_1fr] gap-3 py-2.5">
                    <dt className="text-muted">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
                <div className="grid grid-cols-[104px_1fr] gap-3 py-2.5">
                  <dt className="text-muted">Next service</dt>
                  <dd className="flex items-center gap-2">
                    {shortDate(item.nextServiceOn)} <FlagTag flag={flagOf(item.nextServiceOn)} />
                  </dd>
                </div>
              </dl>
              {item.notes && <p className="text-sm text-muted">{item.notes}</p>}
              <EquipmentActions equipmentId={item.id} propertyId={property.id} room={item.room} baseHref={base} />
              <div>
                <h3 className="mb-1.5 text-[13px] font-medium text-muted">Repair history</h3>
                {(data.history[item.id] ?? []).length === 0 ? (
                  <p className="text-sm text-muted">Nothing done yet.</p>
                ) : (
                  <ul className="divide-y divide-line rounded-xl border border-line">
                    {data.history[item.id].map((h) => (
                      <li key={h.id}>
                        <Link href={`${base}${join}task=${h.id}`} scroll={false} className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-cream/60">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm">{h.title}</span>
                            <span className="block text-xs text-muted">
                              {shortDate(h.completedAt)}
                              {h.contractorName && ` · ${h.contractorName}`}
                            </span>
                          </span>
                          {h.cost && <span className="text-sm tabular-nums text-muted">{money(Number(h.cost))}</span>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </SidePanel>
        ) : (
          <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-3">
                <Segmented
                  active={tab}
                  items={(["open", "scheduled", "done"] as const).map((k) => ({
                    key: k,
                    label: k === "open" ? "Open" : k === "scheduled" ? "Scheduled" : "Done",
                    count: counts[k],
                    href: k === "open" ? path : `${path}?tab=${k}`,
                  }))}
                />
              </div>
              <div className="max-h-[420px] overflow-y-auto border-t border-line">
                <TaskList
                  rows={list}
                  tab={tab}
                  hrefFor={(tid) => `${base}${join}task=${tid}`}
                  showProperty={false}
                  hover
                  emptyText={tab === "open" ? "Nothing open here." : tab === "scheduled" ? "Nothing booked in." : "No finished jobs yet."}
                />
              </div>
            </section>

            <section className="card overflow-hidden">
              <h2 className="px-4 pb-1 pt-3 text-[13px] font-medium text-muted">Equipment</h2>
              {data.equipment.length === 0 ? (
                <p className="px-4 pb-4 text-sm text-muted">None yet. Use “Add equipment” on the plan.</p>
              ) : (
                <ul className="pb-1">
                  {data.equipment.map((e) => (
                    <li key={e.id}>
                      <HoverTarget id={e.id}>
                        <Link href={`${base}${join}item=${e.id}`} scroll={false} className="flex items-center gap-3 px-4 py-2 hover:bg-cream/60">
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-white">
                            <EquipmentIcon type={e.type} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm">{e.name}</span>
                            <span className="block text-xs text-muted">Service {shortDate(e.nextServiceOn)}</span>
                          </span>
                          <FlagTag flag={flagOf(e.nextServiceOn)} />
                          <ChevronRightIcon className="size-4 text-muted/60" />
                        </Link>
                      </HoverTarget>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {property.accessNotes && (
              <section className="card p-4">
                <h2 className="text-[13px] font-medium text-muted">Access notes</h2>
                <p className="mt-1 whitespace-pre-wrap text-sm">{property.accessNotes}</p>
              </section>
            )}
          </aside>
        )}
        </div>
      </div>
    </PlanHoverProvider>
  );
}
