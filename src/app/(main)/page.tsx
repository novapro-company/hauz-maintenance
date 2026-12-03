import Link from "next/link";
import { cookies } from "next/headers";
import type { TaskStatus } from "@/db/schema";
import {
  getContractorsPage,
  getPropertiesPage,
  getPropertyDetail,
  getShellData,
  getTasksPage,
  sortForTab,
  type TaskRow,
} from "@/lib/queries";
import { shortDate } from "@/lib/dates";
import { groupByDate, type Group } from "@/lib/grouping";
import { LogIssueButton } from "@/components/log-issue";
import { AddPropertyButton } from "@/components/add-property";
import { AddContractorButton } from "@/components/add-contractor";
import { StatusDot } from "@/components/ui";
import { CalendarIcon, CheckCircleIcon, ComposeIcon, HomeIcon, InboxIcon, PeopleIcon, PlusIcon, SearchIcon } from "@/components/icons";
import { initials, MailRow, PANE, PaneHeader } from "@/components/mail/parts";
import { NavToggle, SwipeRow } from "@/components/mail/client";
import { NAV_COOKIE } from "@/lib/constants";
import { TaskDetail } from "@/components/mail/task-detail";
import { ContractorDetail, EquipmentDetail, Overview, PropertyOverview } from "@/components/mail/details";

type Folder = TaskStatus | "properties" | "property" | "contractors";
type SP = { f?: string; pid?: string; task?: string; item?: string; c?: string; q?: string; view?: string };

const isId = (s?: string) => !!s && /^[0-9a-f-]{36}$/i.test(s);
const FOLDERS: Folder[] = ["open", "scheduled", "done", "properties", "property", "contractors"];
const TITLE: Record<TaskStatus, string> = { open: "Open", scheduled: "Scheduled", done: "Done" };

function qs(params: Record<string, string | undefined>) {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
  return s ? `/?${s}` : "/";
}

function taskDate(t: TaskRow) {
  if (t.status === "open") return shortDate(t.loggedAt);
  if (t.status === "scheduled") return t.scheduledFor ? shortDate(t.scheduledFor) : "Not booked";
  return shortDate(t.completedAt);
}

function matches(q: string, ...s: (string | null | undefined)[]) {
  const n = q.trim().toLowerCase();
  return !n || s.some((x) => x?.toLowerCase().includes(n));
}

function GroupHeader({ label }: { label: string }) {
  return <div className="sticky top-0 z-10 bg-white/95 px-6 pb-1 pt-3 text-[12px] font-semibold text-muted backdrop-blur">{label}</div>;
}

export default async function Home({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const explicitFolder = FOLDERS.includes(sp.f as Folder);
  const folder: Folder = explicitFolder ? (sp.f as Folder) : "open";
  const pid = isId(sp.pid) ? sp.pid : undefined;
  const taskId = isId(sp.task) ? sp.task : undefined;
  const itemId = !taskId && isId(sp.item) ? sp.item : undefined;
  const cId = isId(sp.c) ? sp.c : undefined;
  const q = sp.q ?? "";
  const [shell, cookieStore] = await Promise.all([getShellData(), cookies()]);
  const navPref = cookieStore.get(NAV_COOKIE)?.value; // "collapsed" | "expanded" | undefined (auto)

  // What the right-hand pane shows.
  const detail: "task" | "item" | "property" | "contractor" | null = taskId
    ? "task"
    : itemId && pid
      ? "item"
      : folder === "contractors" && cId
        ? "contractor"
        : (folder === "properties" || folder === "property") && pid
          ? "property"
          : null;
  // On phones only one column shows at a time, like Mail on iPhone.
  const depth = detail && !(folder === "property" && detail === "property" && sp.view !== "plan") ? 3 : explicitFolder ? 2 : 1;

  // ---- Middle column ----
  const listBase: Record<string, string | undefined> = { f: folder, pid: folder === "property" ? pid : undefined, q: q || undefined };
  const listHref = qs(listBase);
  let listTitle = "";
  let listSub = "";
  let listAction: React.ReactNode = (
    <LogIssueButton
      className="grid size-9 place-items-center rounded-lg text-muted hover:bg-cream hover:text-ink"
      icon={<ComposeIcon />}
      defaults={folder === "property" && pid ? { propertyId: pid } : undefined}
    />
  );
  let count = 0;
  let body: React.ReactNode = null;

  const taskRow = (t: TaskRow, opts: { fromProperty?: boolean } = {}) => (
    <SwipeRow key={t.id} taskId={t.id} status={t.status}>
      <MailRow
        href={qs({ ...listBase, task: t.id })}
        selected={t.id === taskId}
        dot={<StatusDot status={t.status} className="size-2" />}
        from={opts.fromProperty ? t.title : t.propertyName}
        date={taskDate(t)}
        subject={opts.fromProperty ? `${t.room} · ${t.contractorName ?? "No contractor"}` : t.title}
        preview={opts.fromProperty ? (t.details ?? undefined) : `${t.room} · ${t.contractorName ?? "No contractor"}${t.details ? ` — ${t.details}` : ""}`}
      />
    </SwipeRow>
  );
  const renderGroups = (groups: Group[], fromProperty = false) =>
    groups.map((g) => (
      <div key={g.label}>
        <GroupHeader label={g.label} />
        {g.rows.map((t) => taskRow(t, { fromProperty }))}
      </div>
    ));

  if (folder === "open" || folder === "scheduled" || folder === "done") {
    const data = await getTasksPage(folder);
    const list = data.rows.filter((t) => matches(q, t.title, t.room, t.propertyName, t.contractorName, t.details));
    listTitle = TITLE[folder];
    listSub = `${list.length} ${list.length === 1 ? "task" : "tasks"}`;
    count = list.length;
    body = renderGroups(groupByDate(list, folder === "open" ? "logged" : folder === "scheduled" ? "scheduled" : "completed"));
  } else if (folder === "properties") {
    const { list } = await getPropertiesPage();
    const filtered = list.filter((p) => matches(q, p.name, p.suburb, p.address));
    listTitle = "Properties";
    listSub = `${filtered.length} properties`;
    listAction = <AddPropertyButton className="grid size-9 place-items-center rounded-lg text-muted hover:bg-cream hover:text-ink" icon={<PlusIcon className="size-[18px]" />} />;
    count = filtered.length;
    body = filtered.map((p) => (
      <MailRow
        key={p.id}
        href={qs({ f: "properties", pid: p.id, q: q || undefined })}
        selected={p.id === pid}
        dot={p.open > 0 ? <StatusDot status="open" className="size-2" /> : undefined}
        from={p.name}
        date={p.open > 0 ? `${p.open} open` : undefined}
        subject={`${p.suburb} · ${p.type} · ${p.bedrooms} ${p.bedrooms === 1 ? "bed" : "beds"}`}
        preview={`${p.scheduled} scheduled · ${p.fixedThisYear} fixed this year${p.nextJob ? ` · next job ${shortDate(p.nextJob.date)}` : ""}`}
      />
    ));
  } else if (folder === "property" && pid) {
    const data = await getPropertyDetail(pid);
    const pick = (s: TaskStatus) => sortForTab(data?.rows ?? [], s).filter((t) => matches(q, t.title, t.room, t.contractorName, t.details));
    const groups: Group[] = [
      { label: "Open", rows: pick("open") },
      { label: "Scheduled", rows: pick("scheduled") },
      { label: "Done", rows: pick("done") },
    ].filter((g) => g.rows.length > 0);
    listTitle = data?.property.name ?? "Property";
    listSub = data ? `${data.counts.open} open · ${data.counts.scheduled} scheduled · ${data.counts.done} done` : "";
    count = 1;
    body = (
      <>
        <MailRow
          href={qs({ f: "property", pid, view: "plan" })}
          selected={detail === "property"}
          dot={<HomeIcon className="size-3.5" />}
          from="Floor plan and equipment"
          subject={data ? `${data.equipment.length} items · ${data.property.address}` : ""}
        />
        {renderGroups(groups, true)}
      </>
    );
  } else if (folder === "contractors") {
    const list = (await getContractorsPage()).filter((c) => matches(q, c.business, c.contact, ...c.categories));
    listTitle = "Contractors";
    listSub = `${list.length} contractors`;
    listAction = <AddContractorButton className="grid size-9 place-items-center rounded-lg text-muted hover:bg-cream hover:text-ink" icon={<PlusIcon className="size-[18px]" />} />;
    count = list.length;
    body = list.map((c) => (
      <MailRow
        key={c.id}
        href={qs({ f: "contractors", c: c.id, q: q || undefined })}
        selected={c.id === cId}
        from={c.business}
        date={c.activeJobs ? `${c.activeJobs} active` : undefined}
        subject={c.categories.join(", ")}
        preview={[c.contact, c.phone].filter(Boolean).join(" · ")}
      />
    ));
  }

  // ---- Folder column ----
  // Labels: always on phones; on desktop hidden when collapsed, and auto-hidden below 1280px unless expanded.
  const labelCls = navPref === "collapsed" ? "lg:hidden" : navPref === "expanded" ? "" : "lg:hidden xl:inline";
  const blockLabelCls = navPref === "collapsed" ? "lg:hidden" : navPref === "expanded" ? "" : "lg:hidden xl:block";
  const navWidth = navPref === "collapsed" ? "lg:w-[64px]" : navPref === "expanded" ? "lg:w-[236px]" : "lg:w-[64px] xl:w-[236px]";

  const folderLink = (f: Folder, label: string, icon: React.ReactNode, n?: number, extra?: Record<string, string>) => {
    const active = f === "property" ? folder === "property" && extra?.pid === pid : folder === f;
    return (
      <Link
        key={f + (extra?.pid ?? "")}
        href={qs({ f, ...extra })}
        scroll={false}
        title={label}
        className={`relative flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[14px] ${active ? "bg-[#E4DDD2] font-medium text-ink" : "text-ink/85 hover:bg-[#ECE6DD]"}`}
      >
        <span className="shrink-0 text-brand">{icon}</span>
        <span className={`min-w-0 flex-1 truncate ${labelCls}`}>{label}</span>
        {n != null && n > 0 && (
          <>
            <span className={`text-xs tabular-nums text-muted ${labelCls}`}>{n}</span>
            <span className={`absolute right-1 top-0.5 hidden rounded-full bg-open-dot px-1 text-[9px] font-semibold leading-[14px] text-white ${navPref === "collapsed" ? "lg:block" : navPref === "expanded" ? "" : "lg:block xl:hidden"}`}>
              {n}
            </span>
          </>
        )}
      </Link>
    );
  };
  const folderIcon = (name: string) => (
    <span className="grid size-[18px] place-items-center rounded-[5px] bg-[#DCD4C8] text-[8px] font-bold text-ink/80">{initials(name)}</span>
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-cream" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      {/* Folders */}
      <nav className={`${depth === 1 ? "flex" : "hidden"} ${PANE} w-full shrink-0 bg-[#F1EDE7] lg:flex ${navWidth} lg:border-r lg:border-line`}>
        <div className="flex items-center gap-2 px-4 pb-3 pt-4 lg:px-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/hauz-logo.svg" alt="Hauz" className={`h-5 w-auto ${labelCls}`} />
          <span className={`text-[11px] font-medium uppercase tracking-[0.14em] text-muted ${labelCls}`}>Maintenance</span>
          <NavToggle pref={navPref} className={`ml-auto hidden lg:grid ${navPref === "collapsed" ? "lg:mx-auto" : navPref === "expanded" ? "" : "lg:mx-auto xl:ml-auto xl:mr-0"}`} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          <div className={`px-2.5 pb-1 pt-2 text-[11px] font-semibold text-muted ${blockLabelCls}`}>Tasks</div>
          {folderLink("open", "Open", <InboxIcon />, shell.counts.open)}
          {folderLink("scheduled", "Scheduled", <CalendarIcon />, shell.counts.scheduled)}
          {folderLink("done", "Done", <CheckCircleIcon />)}
          <div className={`px-2.5 pb-1 pt-5 text-[11px] font-semibold text-muted ${blockLabelCls}`}>Properties</div>
          <div className={`my-3 hidden border-t border-line ${navPref === "collapsed" ? "lg:block" : navPref === "expanded" ? "" : "lg:block xl:hidden"}`} />
          {folderLink("properties", "All properties", <HomeIcon />)}
          {shell.properties.map((p) => folderLink("property", p.name, folderIcon(p.name), p.open, { pid: p.id }))}
          <div className={`px-2.5 pb-1 pt-5 text-[11px] font-semibold text-muted ${blockLabelCls}`}>People</div>
          <div className={`my-3 hidden border-t border-line ${navPref === "collapsed" ? "lg:block" : navPref === "expanded" ? "" : "lg:block xl:hidden"}`} />
          {folderLink("contractors", "Contractors", <PeopleIcon />)}
        </div>
        <div className={`border-t border-line px-4 py-3 text-xs text-muted ${blockLabelCls}`} style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}>
          <kbd className="rounded border border-line bg-white px-1">N</kbd> log issue · <kbd className="rounded border border-line bg-white px-1">⌘K</kbd> search
        </div>
      </nav>

      {/* List */}
      <section className={`${depth === 2 ? "flex" : "hidden"} ${PANE} w-full shrink-0 border-line bg-white lg:flex lg:w-[360px] lg:border-r xl:w-[380px]`}>
        <PaneHeader back={{ href: "/", label: "Folders" }} title={listTitle} sub={listSub} actions={listAction} />
        <form action="/" className="shrink-0 px-3 py-2">
          <input type="hidden" name="f" value={folder} />
          {folder === "property" && pid && <input type="hidden" name="pid" value={pid} />}
          <label className="flex items-center gap-2 rounded-lg bg-cream px-3 py-1.5 text-sm text-muted">
            <SearchIcon className="size-4" />
            <input name="q" defaultValue={q} placeholder="Search" className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-muted/70" />
          </label>
        </form>
        <div key={`${folder}:${pid ?? ""}:${q}`} className="relative min-h-0 flex-1 overflow-y-auto" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 24px)" }}>
          {count > 0 ? body : <p className="px-6 py-10 text-center text-sm text-muted">Nothing here{q ? ` for “${q}”` : ""}.</p>}
        </div>
      </section>

      {/* Detail */}
      <main className={`${depth === 3 ? "flex" : "hidden"} ${PANE} min-w-0 flex-1 bg-white lg:flex`}>
        {detail === "task" && taskId ? (
          <TaskDetail key={taskId} id={taskId} backHref={listHref} backLabel={listTitle} planBase={qs(listBase)} />
        ) : detail === "item" && pid && itemId ? (
          <EquipmentDetail key={itemId} propertyId={pid} itemId={itemId} backHref={listHref} backLabel={listTitle} />
        ) : detail === "contractor" && cId ? (
          <ContractorDetail key={cId} id={cId} backHref={listHref} />
        ) : detail === "property" && pid ? (
          <PropertyOverview key={pid} id={pid} backHref={listHref} backLabel={listTitle} />
        ) : (
          <Overview folder={folder} />
        )}
      </main>
    </div>
  );
}
