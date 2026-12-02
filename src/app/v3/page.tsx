import Link from "next/link";
import type { TaskStatus } from "@/db/schema";
import { getContractorsPage, getPropertiesPage, getPropertyDetail, getShellData, getTasksPage, sortForTab, type TaskRow } from "@/lib/queries";
import { shortDate } from "@/lib/dates";
import { LogIssueButton } from "@/components/log-issue";
import { StatusDot } from "@/components/ui";
import { CalendarIcon, CheckCircleIcon, ComposeIcon, HomeIcon, InboxIcon, PeopleIcon, SearchIcon } from "@/components/icons";
import { MailRow, PANE, PaneHeader } from "@/components/v3/parts";
import { TaskDetailV3 } from "@/components/v3/task-detail";
import { ContractorDetailV3, EquipmentDetailV3, PropertyOverviewV3 } from "@/components/v3/details";

type Folder = TaskStatus | "properties" | "property" | "contractors";
type SP = { f?: string; pid?: string; task?: string; item?: string; c?: string; q?: string; view?: string };

const isId = (s?: string) => !!s && /^[0-9a-f-]{36}$/i.test(s);
const FOLDERS: Folder[] = ["open", "scheduled", "done", "properties", "property", "contractors"];
const TITLE: Record<TaskStatus, string> = { open: "Open", scheduled: "Scheduled", done: "Done" };

function qs(params: Record<string, string | undefined>) {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();
  return s ? `/v3?${s}` : "/v3";
}

function taskDate(t: TaskRow) {
  if (t.status === "open") return shortDate(t.loggedAt);
  if (t.status === "scheduled") return t.scheduledFor ? shortDate(t.scheduledFor) : "Not booked";
  return shortDate(t.completedAt);
}

function taskPreview(t: TaskRow) {
  return `${t.room} · ${t.contractorName ?? "No contractor"}${t.details ? ` — ${t.details}` : ""}`;
}

function matches(q: string, ...s: (string | null | undefined)[]) {
  const n = q.trim().toLowerCase();
  return !n || s.some((x) => x?.toLowerCase().includes(n));
}

export default async function V3({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const explicitFolder = FOLDERS.includes(sp.f as Folder);
  const folder: Folder = explicitFolder ? (sp.f as Folder) : "open";
  const pid = isId(sp.pid) ? sp.pid : undefined;
  const taskId = isId(sp.task) ? sp.task : undefined;
  const itemId = !taskId && isId(sp.item) ? sp.item : undefined;
  const cId = isId(sp.c) ? sp.c : undefined;
  const q = sp.q ?? "";
  const shell = await getShellData();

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

  // ---- Middle column data ----
  const listBase: Record<string, string | undefined> = { f: folder, pid: folder === "property" ? pid : undefined, q: q || undefined };
  const listHref = qs(listBase);
  let listTitle = "";
  let listSub = "";
  let rows: React.ReactNode = null;

  if (folder === "open" || folder === "scheduled" || folder === "done") {
    const data = await getTasksPage(folder);
    const list = data.rows.filter((t) => matches(q, t.title, t.room, t.propertyName, t.contractorName, t.details));
    listTitle = TITLE[folder];
    listSub = `${list.length} ${list.length === 1 ? "task" : "tasks"}`;
    rows = list.map((t) => (
      <MailRow
        key={t.id}
        href={qs({ ...listBase, task: t.id })}
        selected={t.id === taskId}
        dot={<StatusDot status={t.status} className="size-2" />}
        from={t.propertyName}
        date={taskDate(t)}
        subject={t.title}
        preview={taskPreview(t)}
      />
    ));
  } else if (folder === "properties") {
    const { list } = await getPropertiesPage();
    const filtered = list.filter((p) => matches(q, p.name, p.suburb, p.address));
    listTitle = "Properties";
    listSub = `${filtered.length} properties`;
    rows = filtered.map((p) => (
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
    const all = data ? [...sortForTab(data.rows, "open"), ...sortForTab(data.rows, "scheduled"), ...sortForTab(data.rows, "done")] : [];
    const list = all.filter((t) => matches(q, t.title, t.room, t.contractorName, t.details));
    listTitle = data?.property.name ?? "Property";
    listSub = data ? `${data.counts.open} open · ${data.counts.scheduled} scheduled · ${data.counts.done} done` : "";
    rows = (
      <>
        <MailRow
          href={qs({ f: "property", pid, view: "plan" })}
          selected={detail === "property" && !itemId}
          dot={<HomeIcon className="size-3.5" />}
          from="Floor plan and equipment"
          subject={data ? `${data.equipment.length} items · ${data.property.suburb}` : ""}
        />
        {list.map((t) => (
          <MailRow
            key={t.id}
            href={qs({ ...listBase, task: t.id })}
            selected={t.id === taskId}
            dot={<StatusDot status={t.status} className="size-2" />}
            from={t.title}
            date={taskDate(t)}
            subject={`${t.room} · ${t.contractorName ?? "No contractor"}`}
            preview={t.details ?? undefined}
          />
        ))}
      </>
    );
  } else if (folder === "contractors") {
    const list = (await getContractorsPage()).filter((c) => matches(q, c.business, c.contact, ...c.categories));
    listTitle = "Contractors";
    listSub = `${list.length} contractors`;
    rows = list.map((c) => (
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

  // ---- Left column ----
  const folderLink = (f: Folder, label: string, icon: React.ReactNode, count?: number, extra?: Record<string, string>) => {
    const active = f === "property" ? folder === "property" && extra?.pid === pid : folder === f;
    return (
      <Link
        key={f + (extra?.pid ?? "")}
        href={qs({ f, ...extra })}
        scroll={false}
        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[14px] ${active ? "bg-[#E4DDD2] font-medium text-ink" : "text-ink/85 hover:bg-[#ECE6DD]"}`}
      >
        <span className={active ? "text-brand" : "text-brand/80"}>{icon}</span>
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {count != null && count > 0 && <span className="text-xs tabular-nums text-muted">{count}</span>}
      </Link>
    );
  };

  const back1 = { href: "/v3", label: "Folders" };
  const detailBack = { href: listHref, label: listTitle || "Back" };

  return (
    <div className="flex h-dvh overflow-hidden bg-cream" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      {/* Folders */}
      <nav className={`${depth === 1 ? "flex" : "hidden"} ${PANE} w-full shrink-0 bg-[#F1EDE7] lg:flex lg:w-[236px] lg:border-r lg:border-line`}>
        <div className="flex items-center gap-2 px-4 pb-3 pt-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/hauz-logo.svg" alt="Hauz" className="h-5 w-auto" />
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Maintenance</span>
          <LogIssueButton className="ml-auto grid size-8 place-items-center rounded-lg text-muted hover:bg-white hover:text-ink" icon={<ComposeIcon />} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          <div className="px-2.5 pb-1 pt-2 text-[11px] font-semibold text-muted">Tasks</div>
          {folderLink("open", "Open", <InboxIcon />, shell.counts.open)}
          {folderLink("scheduled", "Scheduled", <CalendarIcon />, shell.counts.scheduled)}
          {folderLink("done", "Done", <CheckCircleIcon />)}
          <div className="px-2.5 pb-1 pt-5 text-[11px] font-semibold text-muted">Properties</div>
          {folderLink("properties", "All properties", <HomeIcon />)}
          {shell.properties.map((p) =>
            folderLink(
              "property",
              p.name,
              <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
              </svg>,
              p.open,
              { pid: p.id },
            ),
          )}
          <div className="px-2.5 pb-1 pt-5 text-[11px] font-semibold text-muted">People</div>
          {folderLink("contractors", "Contractors", <PeopleIcon />)}
        </div>
        <div className="border-t border-line px-4 py-3 text-xs text-muted" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 12px)" }}>
          Version 3 ·{" "}
          <Link href="/" className="link">
            Switch to V2
          </Link>
        </div>
      </nav>

      {/* List */}
      <section className={`${depth === 2 ? "flex" : "hidden"} ${PANE} w-full shrink-0 border-line bg-white lg:flex lg:w-[372px] lg:border-r`}>
        <PaneHeader
          back={back1}
          title={listTitle}
          sub={listSub}
          actions={
            <LogIssueButton
              className="grid size-9 place-items-center rounded-lg text-muted hover:bg-cream hover:text-ink"
              icon={<ComposeIcon />}
              defaults={folder === "property" && pid ? { propertyId: pid } : undefined}
            />
          }
        />
        <form action="/v3" className="shrink-0 px-3 py-2">
          <input type="hidden" name="f" value={folder} />
          {folder === "property" && pid && <input type="hidden" name="pid" value={pid} />}
          <label className="flex items-center gap-2 rounded-lg bg-cream px-3 py-1.5 text-sm text-muted">
            <SearchIcon className="size-4" />
            <input name="q" defaultValue={q} placeholder="Search" className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-muted/70" />
          </label>
        </form>
        <div className="min-h-0 flex-1 overflow-y-auto pb-6" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 24px)" }}>
          {rows && (Array.isArray(rows) ? rows.length > 0 : true) ? rows : <p className="px-6 py-10 text-center text-sm text-muted">Nothing here{q ? ` for “${q}”` : ""}.</p>}
        </div>
      </section>

      {/* Detail */}
      <main className={`${depth === 3 ? "flex" : "hidden"} ${PANE} min-w-0 flex-1 bg-white lg:flex`}>
        {detail === "task" && taskId ? (
          <TaskDetailV3 key={taskId} id={taskId} backHref={detailBack.href} backLabel={detailBack.label} />
        ) : detail === "item" && pid && itemId ? (
          <EquipmentDetailV3 key={itemId} propertyId={pid} itemId={itemId} backHref={detailBack.href} backLabel={detailBack.label} />
        ) : detail === "contractor" && cId ? (
          <ContractorDetailV3 key={cId} id={cId} backHref={detailBack.href} />
        ) : detail === "property" && pid ? (
          <PropertyOverviewV3 key={pid} id={pid} backHref={detailBack.href} backLabel={detailBack.label} />
        ) : (
          <div className="grid flex-1 place-items-center p-8 text-center">
            <div>
              <ComposeIcon className="mx-auto size-8 text-muted/50" />
              <p className="mt-3 text-sm text-muted">Select {folder === "contractors" ? "a contractor" : folder === "properties" ? "a property" : "a task"} to see it here.</p>
              <p className="mt-1 text-xs text-muted/80">
                Press <kbd className="rounded border border-line px-1">N</kbd> to log an issue · <kbd className="rounded border border-line px-1">⌘K</kbd> to search
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
