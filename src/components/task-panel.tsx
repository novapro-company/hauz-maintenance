import Link from "next/link";
import { getContractorOptions, getTaskDetail } from "@/lib/queries";
import { dateTime } from "@/lib/dates";
import { SidePanel } from "./panel";
import { EquipmentIcon } from "./icons";
import {
  AddNoteForm,
  CategorySelect,
  ContractorField,
  CostField,
  DateField,
  FilesSection,
  StatusSwitch,
} from "./task-controls";

function Fact({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[104px_1fr] items-start gap-3 py-2.5">
      <div className="pt-1.5 text-[13px] text-muted">
        {label}
        {hint && <div className="text-[11px] leading-snug text-muted/75">{hint}</div>}
      </div>
      <div className="min-w-0 pt-1">{children}</div>
    </div>
  );
}

export async function TaskPanel({
  id,
  closeHref,
  backLabel,
  onPropertyPage = false,
}: {
  id: string;
  closeHref: string;
  backLabel?: string;
  onPropertyPage?: boolean;
}) {
  const [data, contractorOptions] = await Promise.all([getTaskDetail(id), getContractorOptions()]);
  if (!data) {
    return (
      <SidePanel closeHref={closeHref} backLabel={backLabel}>
        <p className="p-6 text-sm text-muted">This task no longer exists.</p>
      </SidePanel>
    );
  }
  const { task, property, contractor, equipment, files, notes } = data;
  const planHref = `/properties/${property.id}?task=${task.id}`;

  return (
    <SidePanel closeHref={closeHref} backLabel={backLabel}>
      <div className="space-y-5 p-5">
        <div>
          <h2 className="text-[22px] font-semibold leading-tight tracking-tight">{task.title}</h2>
          <p className="mt-1 text-sm text-muted">
            {onPropertyPage ? property.name : <Link href={planHref} className="link">{property.name}</Link>} · {task.room}
          </p>
          {!onPropertyPage && (
            <Link href={planHref} className="mt-1 inline-block text-xs text-brand hover:underline">
              Show on floor plan →
            </Link>
          )}
        </div>

        <StatusSwitch taskId={task.id} status={task.status} />

        <div className="divide-y divide-line border-y border-line">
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
          <Fact label="Logged">
            <span className="text-sm">
              {dateTime(task.loggedAt)} <span className="text-muted">by {task.loggedBy}</span>
            </span>
          </Fact>
          {equipment && (
            <Fact label="Equipment">
              <Link
                href={`/properties/${property.id}?item=${equipment.id}`}
                className="inline-flex items-center gap-1.5 text-sm text-brand hover:underline"
              >
                <EquipmentIcon type={equipment.type} className="size-4" />
                {equipment.name}
              </Link>
            </Fact>
          )}
        </div>

        <div>
          <h3 className="mb-1.5 text-[13px] font-medium text-muted">Description</h3>
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{task.details || <span className="text-muted">No description.</span>}</p>
        </div>

        <div>
          <h3 className="mb-2 text-[13px] font-medium text-muted">Photos and documents</h3>
          <FilesSection taskId={task.id} files={files} />
        </div>

        <div>
          <h3 className="mb-2 text-[13px] font-medium text-muted">Notes</h3>
          {notes.length > 0 && (
            <ol className="mb-3 space-y-2">
              {notes.map((n) => (
                <li key={n.id} className="rounded-xl bg-cream/70 px-3.5 py-2.5">
                  <div className="flex items-baseline justify-between gap-3 text-xs text-muted">
                    <span className="font-medium text-ink">{n.author}</span>
                    <span>{dateTime(n.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap text-sm">{n.text}</p>
                </li>
              ))}
            </ol>
          )}
          <AddNoteForm taskId={task.id} />
        </div>

        {property.accessNotes && (
          <div className="rounded-xl border border-line px-3.5 py-3">
            <h3 className="text-[13px] font-medium text-muted">Access notes</h3>
            <p className="mt-1 whitespace-pre-wrap text-sm">{property.accessNotes}</p>
          </div>
        )}
      </div>
    </SidePanel>
  );
}
