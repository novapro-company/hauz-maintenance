import Link from "next/link";
import { getContractorDetail, getPropertiesPage, getPropertyDetail, getTasksPage } from "@/lib/queries";
import { addDays, monthLabel, shortDate, todayISO } from "@/lib/dates";
import { equipmentLabel } from "@/lib/constants";
import { EquipmentActions, PropertyPlanCard } from "../property-plan";
import { ComposeIcon, EquipmentIcon, MailIcon, PhoneIcon } from "../icons";
import { LogIssueButton } from "../log-issue";
import { money, StatusDot } from "../ui";
import { initials, PaneHeader } from "./parts";

type Flag = "overdue" | "soon" | null;
function flagOf(d: string | null): Flag {
  const today = todayISO();
  return !d ? null : d < today ? "overdue" : d <= addDays(today, 30) ? "soon" : null;
}
function FlagTag({ flag }: { flag: Flag }) {
  if (flag === "overdue") return <span className="rounded-full bg-[#FBE1D6] px-2 py-0.5 text-xs font-medium text-[#8A2C07]">Overdue</span>;
  if (flag === "soon") return <span className="rounded-full bg-open-bg px-2 py-0.5 text-xs font-medium text-open-text">Due soon</span>;
  return null;
}

/** Property overview: a large floor plan first, then equipment and numbers. */
export async function PropertyOverview({ id, backHref, backLabel }: { id: string; backHref: string; backLabel: string }) {
  const data = await getPropertyDetail(id);
  if (!data) return <div className="grid flex-1 place-items-center text-sm text-muted">Property not found.</div>;
  const { property, counts, byMonth, byRoom } = data;
  const base = `/?f=property&pid=${property.id}`;
  const spend = byMonth.reduce((s, m) => s + m.spend, 0);
  const maxRoom = Math.max(1, ...byRoom.map((r) => r.count));
  const maxMonth = Math.max(1, ...byMonth.map((m) => m.jobs));
  const thisMonth = todayISO().slice(0, 7);
  return (
    <>
      <PaneHeader
        back={{ href: backHref, label: backLabel }}
        actions={<LogIssueButton className="btn btn-sm" label="Log issue here" defaults={{ propertyId: property.id }} />}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-5 sm:px-8">
          <header className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-sm font-medium text-cream">{initials(property.name)}</span>
            <div className="min-w-0">
              <h1 className="text-[26px] font-semibold leading-tight tracking-tight">{property.name}</h1>
              <p className="text-sm text-muted">
                {property.address}, {property.suburb} · {property.type} · {property.bedrooms} {property.bedrooms === 1 ? "bed" : "beds"}
              </p>
            </div>
          </header>

          <div className="mt-5">
            <PropertyPlanCard
              property={{ id: property.id, rooms: property.rooms, floorPlanUrl: property.floorPlanUrl }}
              dots={data.rows.map((t) => ({ id: t.id, status: t.status, title: t.title, room: t.room, x: t.posX, y: t.posY }))}
              items={data.equipment.map((e) => ({ id: e.id, type: e.type, name: e.name, x: e.posX, y: e.posY, flag: flagOf(e.nextServiceOn) }))}
              baseHref={base}
            />
            <p className="mt-2 text-xs text-muted">Click a dot to open its task, or an icon for equipment.</p>
          </div>

          <div className="mt-5 grid grid-cols-2 overflow-hidden rounded-[16px] bg-ink text-cream sm:grid-cols-4">
            {[
              ["Open", counts.open],
              ["Scheduled", counts.scheduled],
              ["Done", counts.done],
              ["Spend 12 mo", money(spend)],
            ].map(([k, v]) => (
              <div key={k} className="px-4 py-3">
                <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-sky">{k}</div>
                <div className="text-lg font-semibold tabular-nums">{v}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <section>
              <h2 className="mb-2 text-[13px] font-medium text-muted">Equipment</h2>
              {data.equipment.length === 0 ? (
                <p className="text-sm text-muted">None yet. Use “Add equipment” on the plan.</p>
              ) : (
                <ul className="divide-y divide-line rounded-[16px] border border-line">
                  {data.equipment.map((e) => (
                    <li key={e.id}>
                      <Link href={`${base}&item=${e.id}`} scroll={false} className="flex items-center gap-3 px-4 py-2.5 hover:bg-cream/60">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-white">
                          <EquipmentIcon type={e.type} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm">{e.name}</span>
                          <span className="block text-xs text-muted">Next service {shortDate(e.nextServiceOn)}</span>
                        </span>
                        <FlagTag flag={flagOf(e.nextServiceOn)} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {property.accessNotes && (
                <div className="mt-4 rounded-xl border border-line px-4 py-3">
                  <h2 className="text-[13px] font-medium text-muted">Access notes</h2>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{property.accessNotes}</p>
                </div>
              )}
            </section>
            <div className="space-y-6">
              <section className="rounded-[16px] border border-line p-4">
                <h2 className="text-sm font-semibold">Issues by room</h2>
                <p className="mb-3 text-xs text-muted">Logged in the last 12 months</p>
                {byRoom.length === 0 ? (
                  <p className="text-sm text-muted">No issues logged.</p>
                ) : (
                  <ul className="space-y-2">
                    {byRoom.map((r) => (
                      <li key={r.room} className="grid grid-cols-[110px_1fr_20px] items-center gap-3 text-sm">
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
              <section className="rounded-[16px] border border-line p-4">
                <div className="flex items-baseline justify-between">
                  <h2 className="text-sm font-semibold">Last 12 months</h2>
                  <span className="text-sm tabular-nums text-muted">{money(spend)}</span>
                </div>
                <p className="mb-3 text-xs text-muted">Jobs completed each month</p>
                <div className="flex h-28 items-end gap-1">
                  {byMonth.map((m) => (
                    <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${m.jobs} jobs · ${money(m.spend)}`}>
                      <span className="text-[10px] tabular-nums text-muted">{m.jobs || ""}</span>
                      <span
                        className={`w-full rounded-t ${m.month === thisMonth ? "bg-brand" : "bg-ink"}`}
                        style={{ height: `${(m.jobs / maxMonth) * 100}%`, minHeight: m.jobs ? 4 : 2, opacity: m.jobs ? 1 : 0.12 }}
                      />
                      <span className="text-[10px] text-muted">{monthLabel(m.month).slice(0, 1)}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/** Shown in the right pane when nothing is selected: the folder's numbers, like the brief's stats bands. */
export async function Overview({ folder }: { folder: string }) {
  const props = folder === "properties" || folder === "property";
  const stats: [string, string | number, string?][] = [];
  if (props) {
    const { stats: s } = await getPropertiesPage();
    stats.push(["Properties", s.properties], ["Open tasks", s.open], ["Scheduled tasks", s.scheduled], ["Spend this year", money(s.spend)]);
  } else {
    const d = await getTasksPage("open");
    stats.push(
      ["Open", d.counts.open],
      ["Scheduled", d.counts.scheduled],
      ["Done this month", d.doneThisMonth],
      ["Avg. time to fix", d.avgDaysToFix == null ? "—" : d.avgDaysToFix.toFixed(1), d.avgDaysToFix == null ? undefined : "days"],
    );
  }
  const what = folder === "contractors" ? "a contractor" : props ? "a property" : "a task";
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 p-8">
      {folder !== "contractors" && (
        <div className="grid w-full max-w-2xl grid-cols-2 gap-px overflow-hidden rounded-[16px] bg-[#2f3d30] sm:grid-cols-4">
          {stats.map(([label, value, suffix]) => (
            <div key={label} className="bg-ink px-4 py-3">
              <div className="text-[10px] font-medium uppercase leading-tight tracking-[0.12em] text-sky">{label}</div>
              <div className="mt-0.5 flex items-baseline gap-1 text-cream">
                <span className="text-[22px] font-semibold tabular-nums">{value}</span>
                {suffix && <span className="text-xs text-cream/70">{suffix}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="text-center">
        <ComposeIcon className="mx-auto size-8 text-muted/40" />
        <p className="mt-3 text-sm text-muted">Select {what} to see it here.</p>
        <p className="mt-1 text-xs text-muted/80">
          Press <kbd className="rounded border border-line px-1">N</kbd> to log an issue · <kbd className="rounded border border-line px-1">⌘K</kbd> to search
        </p>
      </div>
    </div>
  );
}

export async function EquipmentDetail({ propertyId, itemId, backHref, backLabel }: { propertyId: string; itemId: string; backHref: string; backLabel: string }) {
  const data = await getPropertyDetail(propertyId);
  const item = data?.equipment.find((e) => e.id === itemId);
  if (!data || !item) return <div className="grid flex-1 place-items-center text-sm text-muted">Equipment not found.</div>;
  const base = `/?f=property&pid=${propertyId}`;
  const history = data.history[item.id] ?? [];
  return (
    <>
      <PaneHeader back={{ href: backHref, label: backLabel }} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-5 pb-16 pt-5 sm:px-8">
          <header className="flex items-start gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-line bg-cream">
              <EquipmentIcon type={item.type} className="size-6" />
            </span>
            <div className="min-w-0">
              <h1 className="text-[26px] font-semibold leading-tight tracking-tight">{item.name}</h1>
              <p className="text-sm text-muted">
                {data.property.name} · {equipmentLabel(item.type)}
                {item.room && ` · ${item.room}`}
              </p>
            </div>
          </header>
          <dl className="mt-5 divide-y divide-line rounded-[16px] border border-line text-sm">
            {[
              ["Model", item.model ?? "—"],
              ["Installed", shortDate(item.installedOn)],
              ["Service every", item.serviceMonths ? `${item.serviceMonths} months` : "—"],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[130px_1fr] gap-3 px-4 py-2.5">
                <dt className="text-muted">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
            <div className="grid grid-cols-[130px_1fr] gap-3 px-4 py-2.5">
              <dt className="text-muted">Next service</dt>
              <dd className="flex items-center gap-2">
                {shortDate(item.nextServiceOn)} <FlagTag flag={flagOf(item.nextServiceOn)} />
              </dd>
            </div>
          </dl>
          {item.notes && <p className="mt-4 text-sm text-muted">{item.notes}</p>}
          <div className="mt-5">
            <EquipmentActions equipmentId={item.id} propertyId={propertyId} room={item.room} baseHref={base} />
          </div>
          <section className="mt-6">
            <h2 className="mb-2 text-[13px] font-medium text-muted">Repair history</h2>
            {history.length === 0 ? (
              <p className="text-sm text-muted">Nothing done yet.</p>
            ) : (
              <ul className="divide-y divide-line rounded-[16px] border border-line">
                {history.map((h) => (
                  <li key={h.id}>
                    <Link href={`${base}&task=${h.id}`} scroll={false} className="flex items-center gap-3 px-4 py-2.5 hover:bg-cream/60">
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
          </section>
        </div>
      </div>
    </>
  );
}

export async function ContractorDetail({ id, backHref }: { id: string; backHref: string }) {
  const detail = await getContractorDetail(id);
  if (!detail) return <div className="grid flex-1 place-items-center text-sm text-muted">Contractor not found.</div>;
  const c = detail.contractor;
  const row = (t: (typeof detail.active)[number], date: string) => (
    <li key={t.id}>
      <Link href={`/?f=${t.status}&task=${t.id}`} scroll={false} className="flex items-center gap-3 px-4 py-2.5 hover:bg-cream/60">
        <StatusDot status={t.status} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm">{t.title}</span>
          <span className="block truncate text-xs text-muted">{t.propertyName}</span>
        </span>
        <span className="text-xs tabular-nums text-muted">{date}</span>
      </Link>
    </li>
  );
  return (
    <>
      <PaneHeader back={{ href: backHref, label: "Contractors" }} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-5 pb-16 pt-5 sm:px-8">
          <header className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-sm font-medium text-cream">{initials(c.business)}</span>
            <div className="min-w-0">
              <h1 className="text-[26px] font-semibold leading-tight tracking-tight">{c.business}</h1>
              <p className="text-sm text-muted">{[c.contact, c.categories.join(", ")].filter(Boolean).join(" · ")}</p>
            </div>
          </header>
          <div className="mt-4 flex flex-wrap gap-2">
            {c.phone && (
              <a className="btn btn-sm" href={`tel:${c.phone.replace(/\s+/g, "")}`}>
                <PhoneIcon className="size-3.5" /> {c.phone}
              </a>
            )}
            {c.email && (
              <a className="btn-secondary btn-sm" href={`mailto:${c.email}`}>
                <MailIcon className="size-3.5" /> {c.email}
              </a>
            )}
          </div>
          {c.notes && <p className="mt-4 rounded-xl bg-cream/70 px-4 py-3 text-sm">{c.notes}</p>}
          <section className="mt-6">
            <h2 className="mb-2 text-[13px] font-medium text-muted">Active jobs ({detail.active.length})</h2>
            {detail.active.length === 0 ? (
              <p className="text-sm text-muted">Nothing on right now.</p>
            ) : (
              <ul className="divide-y divide-line rounded-[16px] border border-line">{detail.active.map((t) => row(t, t.scheduledFor ? shortDate(t.scheduledFor) : "Not booked"))}</ul>
            )}
          </section>
          <section className="mt-6">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-[13px] font-medium text-muted">Recently done</h2>
              <span className="text-xs text-muted">{money(detail.spendThisYear)} this year</span>
            </div>
            {detail.done.length === 0 ? (
              <p className="text-sm text-muted">No finished jobs yet.</p>
            ) : (
              <ul className="divide-y divide-line rounded-[16px] border border-line">{detail.done.map((t) => row(t, shortDate(t.completedAt)))}</ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
