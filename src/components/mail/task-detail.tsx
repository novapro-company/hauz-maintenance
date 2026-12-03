import Link from "next/link";
import { getContractorOptions, getPropertyDetail, getTaskDetail } from "@/lib/queries";
import { addDays, todayISO } from "@/lib/dates";
import { dateTime, longDate } from "@/lib/dates";
import { PropertyPlanCard } from "../property-plan";
import { EquipmentIcon, MailIcon, PhoneIcon } from "../icons";
import { StatusTag } from "../ui";
import {
  AddNoteForm,
  CategorySelect,
  ContractorField,
  CostField,
  DateField,
  FilesSection,
  StatusSwitch,
} from "../task-controls";
import { initials, PaneHeader } from "./parts";

function Fact({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[110px_1fr] items-start gap-3 px-4 py-2.5 sm:grid-cols-[130px_1fr]">
      <div className="pt-1.5 text-[13px] text-muted">
        {label}
        {hint && <div className="text-[11px] leading-snug text-muted/75">{hint}</div>}
      </div>
      <div className="min-w-0 pt-1">{children}</div>
    </div>
  );
}

/** The "open email": full task detail in the right-hand pane. */
export async function TaskDetail({ id, backHref, backLabel, planBase }: { id: string; backHref: string; backLabel: string; planBase: string }) {
  const [data, contractorOptions] = await Promise.all([getTaskDetail(id), getContractorOptions()]);
  const propertyData = data ? await getPropertyDetail(data.task.propertyId) : null;
  if (!data) return <div className="grid flex-1 place-items-center text-sm text-muted">This task no longer exists.</div>;
  const { task, property, contractor, equipment, files, notes } = data;

  return (
    <>
      <PaneHeader
        back={{ href: backHref, label: backLabel }}
        actions={
          <>
            {contractor?.phone && (
              <a href={`tel:${contractor.phone.replace(/\s+/g, "")}`} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-cream hover:text-ink" title={`Call ${contractor.business}`}>
                <PhoneIcon className="size-[18px]" />
              </a>
            )}
            {contractor?.email && (
              <a href={`mailto:${contractor.email}?subject=${encodeURIComponent(`${task.title} – ${property.name}`)}`} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-cream hover:text-ink" title={`Email ${contractor.business}`}>
                <MailIcon className="size-[18px]" />
              </a>
            )}
          </>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <article className="mx-auto max-w-3xl px-5 pb-16 pt-5 sm:px-8">
          <header className="flex items-start gap-3 border-b border-line pb-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-sm font-medium text-cream">{initials(property.name)}</span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <Link href={`/?f=property&pid=${property.id}`} scroll={false} className="truncate font-semibold hover:text-brand">
                  {property.name}
                </Link>
                <span className="ml-auto shrink-0 text-xs text-muted">{dateTime(task.loggedAt)}</span>
              </div>
              <div className="text-sm text-muted">
                {task.room} · logged by {task.loggedBy}
              </div>
            </div>
          </header>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <StatusTag status={task.status} />
            {task.category && <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs text-muted">{task.category}</span>}
            {task.status === "scheduled" && task.scheduledFor && <span className="text-xs text-muted">for {longDate(task.scheduledFor)}</span>}
          </div>
          <h1 className="mt-2 text-[28px] font-semibold leading-tight tracking-tight">{task.title}</h1>
          <p className="mt-3 whitespace-pre-wrap text-[16px] leading-relaxed">{task.details || <span className="text-muted">No description.</span>}</p>

          <div className="mt-6 max-w-md">
            <StatusSwitch taskId={task.id} status={task.status} />
          </div>

          <section className="mt-6">
            <h2 className="mb-2 text-[13px] font-medium text-muted">Where at {property.name}</h2>
            <PropertyPlanCard
              property={{ id: property.id, rooms: property.rooms, floorPlanUrl: property.floorPlanUrl }}
              dots={(propertyData?.rows ?? [{ ...task, propertyName: property.name, contractorName: null, cost: null }]).map((t) => ({
                id: t.id,
                status: t.status,
                title: t.title,
                room: t.room,
                x: t.posX,
                y: t.posY,
              }))}
              items={(propertyData?.equipment ?? []).map((e) => ({
                id: e.id,
                type: e.type,
                name: e.name,
                x: e.posX,
                y: e.posY,
                flag: !e.nextServiceOn ? null : e.nextServiceOn < todayISO() ? "overdue" : e.nextServiceOn <= addDays(todayISO(), 30) ? "soon" : null,
              }))}
              selectedId={task.id}
              baseHref={planBase.includes("f=property") ? planBase : `/?f=property&pid=${property.id}`}
            />
          </section>

          <div className="mt-5 divide-y divide-line rounded-[16px] border border-line">
            <Fact label="Contractor">
              <ContractorField taskId={task.id} category={task.category} contractor={contractor} options={contractorOptions} />
            </Fact>
            <Fact label="Scheduled for" hint="Day the job is done">
              <DateField taskId={task.id} value={task.scheduledFor} kind="scheduled" />
            </Fact>
            {task.status === "done" && (
              <Fact label="Completed">
                <DateField taskId={task.id} value={task.completedAt} kind="completed" />
              </Fact>
            )}
            <Fact label="Cost">
              <CostField taskId={task.id} value={task.cost} />
            </Fact>
            <Fact label="Trade">
              <CategorySelect taskId={task.id} value={task.category} />
            </Fact>
            {equipment && (
              <Fact label="Equipment">
                <Link href={`/?f=property&pid=${property.id}&item=${equipment.id}`} scroll={false} className="inline-flex items-center gap-1.5 text-sm text-brand hover:underline">
                  <EquipmentIcon type={equipment.type} className="size-4" />
                  {equipment.name}
                </Link>
              </Fact>
            )}
          </div>

          <section className="mt-6">
            <h2 className="mb-2 text-[13px] font-medium text-muted">Photos and documents</h2>
            <FilesSection taskId={task.id} files={files} />
          </section>

          <section className="mt-6">
            <h2 className="mb-2 text-[13px] font-medium text-muted">Notes</h2>
            {notes.length > 0 && (
              <ol className="mb-3 space-y-2">
                {notes.map((n) => (
                  <li key={n.id} className="flex gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-cream text-xs font-medium">{initials(n.author)}</span>
                    <div className="min-w-0 flex-1 rounded-xl bg-cream/70 px-3.5 py-2.5">
                      <div className="flex items-baseline justify-between gap-3 text-xs text-muted">
                        <span className="font-medium text-ink">{n.author}</span>
                        <span>{dateTime(n.createdAt)}</span>
                      </div>
                      <p className="mt-0.5 whitespace-pre-wrap text-sm">{n.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
            <AddNoteForm taskId={task.id} />
          </section>

          {property.accessNotes && (
            <section className="mt-6 rounded-xl border border-line px-4 py-3">
              <h2 className="text-[13px] font-medium text-muted">Access notes</h2>
              <p className="mt-1 whitespace-pre-wrap text-sm">{property.accessNotes}</p>
            </section>
          )}
        </article>
      </div>
    </>
  );
}
