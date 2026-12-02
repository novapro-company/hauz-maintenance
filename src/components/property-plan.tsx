"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import type { TaskStatus } from "@/db/schema";
import type { PropertyOption } from "@/lib/queries";
import { createEquipment, scheduleService, updateFloorPlan } from "@/app/actions/properties";
import type { ActionResult } from "@/app/actions/tasks";
import { EQUIPMENT_TYPES, equipmentLabel } from "@/lib/constants";
import { shortDate } from "@/lib/dates";
import { FloorPlan, type PlanDot } from "./floor-plan";
import { EquipmentIcon, PlusIcon } from "./icons";
import { LogIssueModal, type LogIssueDefaults } from "./log-issue";
import { FormError, Modal } from "./modal";
import { DOT, money, STATUS_LABEL } from "./ui";

export type PlanEquipment = {
  id: string;
  type: string;
  name: string;
  room: string | null;
  x: number;
  y: number;
  model: string | null;
  installedOn: string | null;
  serviceMonths: number | null;
  nextServiceOn: string | null;
  notes: string | null;
  flag: "overdue" | "soon" | null;
  history: { id: string; title: string; completedAt: string | null; contractorName: string | null; cost: string | null }[];
};

export function PropertyPlan({
  property,
  dots,
  items,
  propertyOptions,
  initialItemId,
}: {
  property: { id: string; rooms: string[]; floorPlanUrl: string | null };
  dots: PlanDot[];
  items: PlanEquipment[];
  propertyOptions: PropertyOption[];
  initialItemId?: string;
}) {
  const router = useRouter();
  const [show, setShow] = useState<Record<TaskStatus, boolean>>({ open: true, scheduled: true, done: false });
  const [activeId, setActiveId] = useState<string | null>(initialItemId ?? null);
  const [logDefaults, setLogDefaults] = useState<LogIssueDefaults | null>(null);
  const [logKey, setLogKey] = useState(0);
  const [addOpen, setAddOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [pending, start] = useTransition();
  const active = items.find((i) => i.id === activeId) ?? null;

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
        <h2 className="text-lg font-semibold">Floor plan</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {(["open", "scheduled", "done"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setShow({ ...show, [s]: !show[s] })}
              className={`chip ${show[s] ? "" : "opacity-50"}`}
              aria-pressed={show[s]}
            >
              <span className={`size-2 rounded-full ${DOT[s]}`} />
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-0 md:grid-cols-[1fr_300px]">
        <div className="p-4">
          <FloorPlan
            rooms={property.rooms}
            floorPlanUrl={property.floorPlanUrl}
            dots={dots.filter((d) => show[d.status])}
            items={items.map((i) => ({ id: i.id, type: i.type, name: i.name, x: i.x, y: i.y, flag: i.flag }))}
            activeItemId={activeId}
            onItemClick={(id) => setActiveId(id === activeId ? null : id)}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>Tap a dot to open the task, or an icon for equipment.</span>
            <span className="flex gap-3">
              <button type="button" className="link text-xs" onClick={() => setAddOpen(true)}>
                Add equipment
              </button>
              <button type="button" className="link text-xs" onClick={() => setPlanOpen(true)}>
                {property.floorPlanUrl ? "Replace floor plan" : "Upload floor plan"}
              </button>
            </span>
          </div>
        </div>

        <div className="border-t border-line p-4 md:border-l md:border-t-0">
          {active ? (
            <EquipmentCard
              item={active}
              pending={pending}
              onClose={() => setActiveId(null)}
              onSchedule={() =>
                start(async () => {
                  const res = await scheduleService(active.id);
                  if (res?.id) router.push(`/tasks/${res.id}`);
                })
              }
              onLogIssue={() => {
                setLogKey((k) => k + 1);
                setLogDefaults({ propertyId: property.id, room: active.room ?? "Whole property", equipmentId: active.id });
              }}
            />
          ) : (
            <EquipmentList items={items} onPick={setActiveId} />
          )}
        </div>
      </div>

      <LogIssueModal
        key={logKey}
        open={logDefaults != null}
        onClose={() => setLogDefaults(null)}
        properties={propertyOptions}
        defaults={logDefaults ?? undefined}
      />
      <AddEquipmentModal open={addOpen} onClose={() => setAddOpen(false)} property={property} />
      <FloorPlanModal open={planOpen} onClose={() => setPlanOpen(false)} propertyId={property.id} />
    </section>
  );
}

function flagText(item: PlanEquipment) {
  if (item.flag === "overdue") return <span className="rounded-full bg-[#FBE1D6] px-2 py-0.5 text-xs font-medium text-[#8A2C07]">Overdue</span>;
  if (item.flag === "soon") return <span className="rounded-full bg-open-bg px-2 py-0.5 text-xs font-medium text-open-text">Due soon</span>;
  return null;
}

function EquipmentList({ items, onPick }: { items: PlanEquipment[]; onPick: (id: string) => void }) {
  if (items.length === 0) return <p className="text-sm text-muted">No equipment recorded. Use “Add equipment” to place the hot water system, air-con and smoke alarms.</p>;
  return (
    <div>
      <div className="mb-2 text-[13px] font-medium text-muted">Equipment</div>
      <ul className="space-y-1">
        {items.map((i) => (
          <li key={i.id}>
            <button type="button" onClick={() => onPick(i.id)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-cream">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-white">
                <EquipmentIcon type={i.type} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{i.name}</span>
                <span className="block text-xs text-muted">Service {shortDate(i.nextServiceOn)}</span>
              </span>
              {flagText(i)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function EquipmentCard({
  item,
  pending,
  onClose,
  onSchedule,
  onLogIssue,
}: {
  item: PlanEquipment;
  pending: boolean;
  onClose: () => void;
  onSchedule: () => void;
  onLogIssue: () => void;
}) {
  return (
    <div>
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-cream">
          <EquipmentIcon type={item.type} className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-semibold leading-tight">{item.name}</div>
          <div className="text-xs text-muted">
            {equipmentLabel(item.type)}
            {item.room && ` · ${item.room}`}
          </div>
        </div>
        <button type="button" onClick={onClose} className="text-sm text-muted hover:text-ink" aria-label="Back to equipment list">
          ✕
        </button>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
        <div className="col-span-2">
          <dt className="text-xs text-muted">Model</dt>
          <dd>{item.model ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Installed</dt>
          <dd>{shortDate(item.installedOn)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Service every</dt>
          <dd>{item.serviceMonths ? `${item.serviceMonths} months` : "—"}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-xs text-muted">Next service</dt>
          <dd className="flex items-center gap-2">
            {shortDate(item.nextServiceOn)} {flagText(item)}
          </dd>
        </div>
      </dl>
      {item.notes && <p className="mt-3 text-sm text-muted">{item.notes}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn btn-sm" onClick={onSchedule} disabled={pending}>
          {pending ? "Creating…" : "Schedule service"}
        </button>
        <button type="button" className="btn-secondary btn-sm" onClick={onLogIssue}>
          Log issue for this item
        </button>
      </div>
      <div className="mt-5">
        <div className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted">Repair history</div>
        {item.history.length === 0 ? (
          <p className="text-sm text-muted">Nothing done yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {item.history.map((h) => (
              <li key={h.id} className="py-2">
                <Link href={`/tasks/${h.id}`} className="link">
                  {h.title}
                </Link>
                <div className="text-xs text-muted">
                  {shortDate(h.completedAt)}
                  {h.contractorName && ` · ${h.contractorName}`}
                  {h.cost && ` · ${money(Number(h.cost))}`}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function AddEquipmentModal({
  open,
  onClose,
  property,
}: {
  open: boolean;
  onClose: () => void;
  property: { id: string; rooms: string[]; floorPlanUrl: string | null };
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ActionResult, FormData>(createEquipment.bind(null, property.id), null);
  const [type, setType] = useState<string>("hot_water");
  const [pick, setPick] = useState<{ x: number; y: number } | null>(null);
  const preset = EQUIPMENT_TYPES.find((t) => t.value === type);
  useEffect(() => {
    if (state?.ok) {
      onClose();
      setPick(null);
      router.refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return (
    <Modal open={open} onClose={onClose} title="Add equipment" wide>
      <form action={action} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">Type</span>
            <select name="type" className="input" value={type} onChange={(e) => setType(e.target.value)}>
              {EQUIPMENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">Name</span>
            <input name="name" className="input" placeholder={preset?.label} />
          </label>
          <label className="block">
            <span className="field-label">Room</span>
            <select name="room" className="input" defaultValue="">
              <option value="">Whole property</option>
              {property.rooms.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">Model</span>
            <input name="model" className="input" placeholder="e.g. Rheem Stellar 330L" />
          </label>
          <label className="block">
            <span className="field-label">Installed</span>
            <input name="installedOn" type="date" className="input" />
          </label>
          <label className="block">
            <span className="field-label">Service every (months)</span>
            <input name="serviceMonths" type="number" min={1} className="input" key={type} defaultValue={preset?.serviceMonths ?? ""} />
          </label>
          <label className="block sm:col-span-2">
            <span className="field-label">Next service (leave blank to work it out from installed date)</span>
            <input name="nextServiceOn" type="date" className="input" />
          </label>
        </div>
        <div>
          <span className="field-label">Tap the plan to place it</span>
          <FloorPlan rooms={property.rooms} floorPlanUrl={property.floorPlanUrl} pick={pick} onPick={(x, y) => setPick({ x, y })} />
          <input type="hidden" name="posX" value={pick?.x ?? 50} />
          <input type="hidden" name="posY" value={pick?.y ?? 50} />
        </div>
        <label className="block">
          <span className="field-label">Notes</span>
          <textarea name="notes" rows={2} className="input" />
        </label>
        <FormError error={state?.error} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" disabled={pending}>
            <PlusIcon /> {pending ? "Saving…" : "Add equipment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function FloorPlanModal({ open, onClose, propertyId }: { open: boolean; onClose: () => void; propertyId: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ActionResult, FormData>(updateFloorPlan.bind(null, propertyId), null);
  useEffect(() => {
    if (state?.ok) {
      onClose();
      router.refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return (
    <Modal open={open} onClose={onClose} title="Floor plan">
      <form action={action} className="space-y-4">
        <p className="text-sm text-muted">
          Upload a PNG or JPG of the plan. Existing task dots and equipment keep their positions, so check they still line up.
        </p>
        <input type="file" name="floorPlan" accept="image/*" required className="text-sm" />
        <FormError error={state?.error} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" disabled={pending}>
            {pending ? "Uploading…" : "Upload"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
