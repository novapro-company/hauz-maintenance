import Link from "next/link";
import { notFound } from "next/navigation";
import { getContractorOptions, getTaskDetail } from "@/lib/queries";
import { dateTime, longDate } from "@/lib/dates";
import { StatusTag } from "@/components/ui";
import { EquipmentIcon } from "@/components/icons";
import {
  AddNoteForm,
  CategorySelect,
  ContractorField,
  CostField,
  DateField,
  FilesSection,
  StatusSwitch,
} from "@/components/task-controls";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const data = await getTaskDetail((await params).id).catch(() => null);
  return { title: data?.task.title ?? "Task" };
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line px-5 py-4 first:border-t-0">
      <div className="text-[13px] font-medium text-muted">{label}</div>
      {hint && <div className="text-xs text-muted/80">{hint}</div>}
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [data, contractorOptions] = await Promise.all([getTaskDetail(id), getContractorOptions()]);
  if (!data) notFound();
  const { task, property, contractor, equipment, files, notes } = data;

  return (
    <>
      <nav className="mb-4 text-sm text-muted">
        <Link href={task.status === "open" ? "/" : `/?tab=${task.status}`} className="link">
          Tasks
        </Link>
        <span className="mx-1.5">/</span>
        <Link href={`/properties/${property.id}`} className="link">
          {property.name}
        </Link>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <StatusTag status={task.status} />
              {task.category && <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs text-muted">{task.category}</span>}
            </div>
            <h1 className="text-[26px] font-semibold leading-tight tracking-tight">{task.title}</h1>
            <p className="mt-1 text-muted">
              <Link href={`/properties/${property.id}`} className="link">
                {property.name}
              </Link>{" "}
              · {task.room}
            </p>
            {equipment && (
              <Link
                href={`/properties/${property.id}?item=${equipment.id}`}
                className="mt-3 inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-sm hover:border-brand"
              >
                <EquipmentIcon type={equipment.type} className="size-4" />
                {equipment.name}
                {equipment.model && <span className="text-muted">· {equipment.model}</span>}
              </Link>
            )}
            <div className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed">
              {task.details || <span className="text-muted">No description.</span>}
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="mb-3 text-lg font-semibold">Photos and documents</h2>
            <FilesSection taskId={task.id} files={files} />
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="mb-3 text-lg font-semibold">Notes</h2>
            {notes.length === 0 ? (
              <p className="mb-4 text-sm text-muted">No notes yet.</p>
            ) : (
              <ol className="mb-4 space-y-3">
                {notes.map((n) => (
                  <li key={n.id} className="rounded-xl bg-cream/70 px-4 py-3">
                    <div className="flex items-baseline justify-between gap-3 text-[13px] text-muted">
                      <span className="font-medium text-ink">{n.author}</span>
                      <span>{dateTime(n.createdAt)}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-[15px]">{n.text}</p>
                  </li>
                ))}
              </ol>
            )}
            <AddNoteForm taskId={task.id} />
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <section className="card overflow-hidden">
            <div className="px-5 pb-1 pt-5">
              <div className="mb-2 text-[13px] font-medium text-muted">Status</div>
              <StatusSwitch taskId={task.id} status={task.status} />
            </div>
            <div className="mt-4">
              <Row label="Logged">
                {dateTime(task.loggedAt)} <span className="text-muted">by {task.loggedBy}</span>
              </Row>
              <Row label="Contractor">
                <ContractorField taskId={task.id} category={task.category} contractor={contractor} options={contractorOptions} />
              </Row>
              <Row label="Scheduled for" hint="The day the contractor will do the job">
                <DateField taskId={task.id} value={task.scheduledFor} kind="scheduled" />
              </Row>
              {task.status === "done" && (
                <Row label="Completed">
                  <DateField taskId={task.id} value={task.completedAt} kind="completed" />
                  <div className="mt-1 text-xs text-muted">{longDate(task.completedAt)}</div>
                </Row>
              )}
              <Row label="Cost" hint="From the invoice, counts toward spend">
                <CostField taskId={task.id} value={task.cost} />
              </Row>
              <Row label="Trade" hint="Filters the contractor list">
                <CategorySelect taskId={task.id} value={task.category} />
              </Row>
            </div>
          </section>
          {property.accessNotes && (
            <section className="card p-5">
              <div className="text-[13px] font-medium text-muted">Access notes</div>
              <p className="mt-1.5 whitespace-pre-wrap text-sm">{property.accessNotes}</p>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
