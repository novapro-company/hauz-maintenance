"use client";
import { useActionState, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createTask, type ActionResult } from "@/app/actions/tasks";
import type { PropertyOption } from "@/lib/queries";
import { OUTSIDE, WHOLE_PROPERTY } from "@/lib/floorplan";
import { FormError, Modal } from "./modal";
import { FloorPlan } from "./floor-plan";
import { PlusIcon } from "./icons";

export type LogIssueDefaults = { propertyId?: string; room?: string; equipmentId?: string; title?: string };

const EVENT = "hauz:log-issue";

/** Opens the app-wide Log issue modal (rendered once by LogIssueHost in the app shell). */
export function openLogIssue(defaults?: LogIssueDefaults) {
  window.dispatchEvent(new CustomEvent<LogIssueDefaults | undefined>(EVENT, { detail: defaults }));
}

export function LogIssueButton({
  defaults,
  label = "Log issue",
  className = "btn",
  icon,
}: {
  defaults?: LogIssueDefaults;
  label?: string;
  className?: string;
  /** Icon-only button (e.g. a compose icon); the label becomes its tooltip. */
  icon?: React.ReactNode;
}) {
  if (icon) {
    return (
      <button type="button" className={className} onClick={() => openLogIssue(defaults)} title={label} aria-label={label}>
        {icon}
      </button>
    );
  }
  return (
    <button type="button" className={className} onClick={() => openLogIssue(defaults)}>
      <PlusIcon /> {label}
    </button>
  );
}

export function LogIssueHost({ properties }: { properties: PropertyOption[] }) {
  const [state, setState] = useState<{ open: boolean; n: number; defaults?: LogIssueDefaults }>({ open: false, n: 0 });
  useEffect(() => {
    const onOpen = (e: Event) =>
      setState((s) => ({ open: true, n: s.n + 1, defaults: (e as CustomEvent<LogIssueDefaults | undefined>).detail }));
    window.addEventListener(EVENT, onOpen);
    return () => window.removeEventListener(EVENT, onOpen);
  }, []);
  return (
    <LogIssueModal
      key={state.n}
      open={state.open}
      onClose={() => setState((s) => ({ ...s, open: false }))}
      properties={properties}
      defaults={state.defaults}
    />
  );
}

export function LogIssueModal({
  open,
  onClose,
  properties,
  defaults,
}: {
  open: boolean;
  onClose: () => void;
  properties: PropertyOption[];
  defaults?: LogIssueDefaults;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, action, pending] = useActionState<ActionResult, FormData>(createTask, null);
  const [propertyId, setPropertyId] = useState(defaults?.propertyId ?? "");
  const [room, setRoom] = useState(defaults?.room ?? "");
  const [equipmentId, setEquipmentId] = useState(defaults?.equipmentId ?? "");
  const [pick, setPick] = useState<{ x: number; y: number } | null>(null);
  const [photoNames, setPhotoNames] = useState<string[]>([]);
  const property = useMemo(() => properties.find((p) => p.id === propertyId), [properties, propertyId]);
  const item = property?.equipment.find((e) => e.id === equipmentId);

  useEffect(() => {
    if (state?.ok && state.id) {
      onClose();
      // Show the new task in the side panel, staying on the property if we're on one.
      if (pathname.startsWith("/v3")) {
        router.push(`/v3?f=property&pid=${propertyId}&task=${state.id}`, { scroll: false });
        return;
      }
      const onProperty = pathname.startsWith("/properties/") && pathname.includes(propertyId);
      router.push(onProperty ? `${pathname}?task=${state.id}` : `/?task=${state.id}`, { scroll: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <Modal open={open} onClose={onClose} title={item ? `Log issue · ${item.name}` : "Log issue"} wide>
      <form action={action} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">Property</span>
            <select
              name="propertyId"
              required
              className="input"
              value={propertyId}
              onChange={(e) => {
                setPropertyId(e.target.value);
                setRoom("");
                setEquipmentId("");
                setPick(null);
              }}
            >
              <option value="" disabled>
                Choose a property…
              </option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.suburb}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">Room</span>
            <select name="room" required className="input" value={room} onChange={(e) => setRoom(e.target.value)} disabled={!property}>
              <option value="" disabled>
                {property ? "Choose a room…" : "Pick a property first"}
              </option>
              <optgroup label="No specific room">
                <option value={WHOLE_PROPERTY}>{WHOLE_PROPERTY}</option>
                <option value={OUTSIDE}>{OUTSIDE}</option>
              </optgroup>
              {property && property.rooms.length > 0 && (
                <optgroup label="Rooms">
                  {property.rooms.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </label>
        </div>

        {item && (
          <div className="flex items-center justify-between rounded-xl bg-cream px-3 py-2 text-sm">
            <span>
              Linked to <strong className="font-medium">{item.name}</strong>
            </span>
            <button type="button" className="link text-sm" onClick={() => setEquipmentId("")}>
              Unlink
            </button>
          </div>
        )}
        <input type="hidden" name="equipmentId" value={equipmentId} />

        <label className="block">
          <span className="field-label">Issue title</span>
          <input name="title" required className="input" placeholder="e.g. Shower drain slow" defaultValue={defaults?.title} maxLength={120} />
        </label>
        <label className="block">
          <span className="field-label">Details</span>
          <textarea name="details" rows={3} className="input resize-y" placeholder="What did the guest or cleaner notice? Anything tried already?" />
        </label>

        <div>
          <span className="field-label">Photos</span>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[#CFC7BB] bg-cream/40 px-3 py-3 text-sm text-muted hover:border-brand">
            <span className="truncate">{photoNames.length ? photoNames.join(", ") : "Add photos (optional)"}</span>
            <span className="btn-secondary btn-sm">Choose</span>
            <input
              type="file"
              name="photos"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => setPhotoNames(Array.from(e.target.files ?? []).map((f) => f.name))}
            />
          </label>
        </div>

        {property && (
          <div>
            <span className="field-label">Where on the floor plan? (optional, tap to mark)</span>
            <FloorPlan
              rooms={property.rooms}
              floorPlanUrl={property.floorPlanUrl}
              pick={pick}
              onPick={(x, y) => setPick({ x, y })}
            />
            <input type="hidden" name="posX" value={pick?.x ?? ""} />
            <input type="hidden" name="posY" value={pick?.y ?? ""} />
          </div>
        )}

        <FormError error={state?.error} />
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" disabled={pending}>
            {pending ? "Saving…" : "Log issue"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
