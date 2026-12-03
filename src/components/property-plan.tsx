"use client";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import type { TaskStatus } from "@/db/schema";
import { createEquipment, scheduleService, updateFloorPlan } from "@/app/actions/properties";
import type { ActionResult } from "@/app/actions/tasks";
import { EQUIPMENT_TYPES } from "@/lib/constants";
import { FloorPlan, type PlanDot } from "./floor-plan";
import { PlusIcon } from "./icons";
import { openLogIssue } from "./log-issue";
import { FormError, Modal } from "./modal";
import { DOT, STATUS_LABEL } from "./ui";

export type PlanEquipmentMarker = { id: string; type: string; name: string; x: number; y: number; flag: "overdue" | "soon" | null };

/** Floor plan card on the property page. Dots and icons open the side panel via the URL. */
export function PropertyPlanCard({
  property,
  dots,
  items,
  selectedId,
  baseHref,
}: {
  property: { id: string; rooms: string[]; floorPlanUrl: string | null };
  dots: PlanDot[];
  items: PlanEquipmentMarker[];
  selectedId?: string | null;
  baseHref: string;
}) {
  const [show, setShow] = useState<Record<TaskStatus, boolean>>({ open: true, scheduled: true, done: false });
  const [addOpen, setAddOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const join = baseHref.includes("?") ? "&" : "?";
  // A selected done task stays visible even when Done is hidden.
  const visible = dots.filter((d) => show[d.status] || d.id === selectedId);

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-1 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["open", "scheduled", "done"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setShow({ ...show, [s]: !show[s] })}
              className={`chip py-0.5 text-xs ${show[s] ? "" : "opacity-45"}`}
              aria-pressed={show[s]}
            >
              <span className={`size-2 rounded-full ${DOT[s]}`} />
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
        <span className="flex gap-3 text-xs">
          <button type="button" className="link" onClick={() => setAddOpen(true)}>
            Add equipment
          </button>
          <button type="button" className="link" onClick={() => setPlanOpen(true)}>
            {property.floorPlanUrl ? "Replace plan" : "Upload plan"}
          </button>
        </span>
      </div>
      <div className="p-3 pt-2">
        <FloorPlan
          rooms={property.rooms}
          floorPlanUrl={property.floorPlanUrl}
          dots={visible}
          items={items}
          selectedId={selectedId}
          hrefFor={(kind, id) => `${baseHref}${join}${kind === "task" ? "task" : "item"}=${id}`}
        />
      </div>
      <AddEquipmentModal open={addOpen} onClose={() => setAddOpen(false)} property={property} />
      <FloorPlanModal open={planOpen} onClose={() => setPlanOpen(false)} propertyId={property.id} />
    </section>
  );
}

/** Buttons on the equipment panel. */
export function EquipmentActions({
  equipmentId,
  propertyId,
  room,
  baseHref,
}: {
  equipmentId: string;
  propertyId: string;
  room: string | null;
  baseHref: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const join = baseHref.includes("?") ? "&" : "?";
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className="btn btn-sm"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await scheduleService(equipmentId);
            if (res?.id) router.push(`${baseHref}${join}task=${res.id}`, { scroll: false });
          })
        }
      >
        {pending ? "Creating…" : "Schedule service"}
      </button>
      <button
        type="button"
        className="btn-secondary btn-sm"
        onClick={() => openLogIssue({ propertyId, room: room ?? "Whole property", equipmentId })}
      >
        Log issue for this item
      </button>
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
