"use client";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createProperty } from "@/app/actions/properties";
import type { ActionResult } from "@/app/actions/tasks";
import { PROPERTY_TYPES } from "@/lib/constants";
import { FormError, Modal } from "./modal";
import { PlusIcon } from "./icons";

const DEFAULT_ROOMS = ["Living", "Kitchen", "Bedroom 1", "Bathroom", "Laundry"];

function roomsFor(beds: number) {
  const bedrooms = beds <= 1 ? ["Bedroom"] : Array.from({ length: beds }, (_, i) => `Bedroom ${i + 1}`);
  return ["Living", "Kitchen", ...bedrooms, "Bathroom", "Laundry"];
}

export function AddPropertyButton({ className = "btn", icon }: { className?: string; icon?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [n, setN] = useState(0);
  return (
    <>
      <button
        type="button"
        className={className}
        title="Add property"
        aria-label="Add property"
        onClick={() => {
          setN((x) => x + 1);
          setOpen(true);
        }}
      >
        {icon ?? (
          <>
            <PlusIcon /> Add property
          </>
        )}
      </button>
      <AddPropertyModal key={n} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function AddPropertyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ActionResult, FormData>(createProperty, null);
  const [rooms, setRooms] = useState<string[]>(DEFAULT_ROOMS);
  const [roomsTouched, setRoomsTouched] = useState(false);
  const [newRoom, setNewRoom] = useState("");
  const [planName, setPlanName] = useState("");

  useEffect(() => {
    if (state?.ok && state.id) {
      onClose();
      router.push(`/?f=property&pid=${state.id}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  function addRoom() {
    const r = newRoom.trim();
    if (r && !rooms.includes(r)) setRooms([...rooms, r]);
    setRoomsTouched(true);
    setNewRoom("");
  }

  return (
    <Modal open={open} onClose={onClose} title="Add property" wide>
      <form action={action} className="space-y-4">
        <label className="block">
          <span className="field-label">Address</span>
          <input name="address" required className="input" placeholder="e.g. 2304/3 Northcliffe Terrace" />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">Suburb</span>
            <input name="suburb" required className="input" placeholder="e.g. Surfers Paradise" />
          </label>
          <label className="block">
            <span className="field-label">Display name (optional)</span>
            <input name="name" className="input" placeholder="Defaults to the address" />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="field-label">Type</span>
            <select name="type" className="input" defaultValue="Apartment">
              {PROPERTY_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">Bedrooms</span>
            <input
              name="bedrooms"
              type="number"
              min={0}
              max={20}
              defaultValue={1}
              className="input"
              onChange={(e) => {
                if (!roomsTouched) setRooms(roomsFor(Number(e.target.value) || 0));
              }}
            />
          </label>
        </div>

        <div>
          <span className="field-label">Rooms</span>
          <div className="flex flex-wrap gap-2">
            {rooms.map((r) => (
              <span key={r} className="chip pr-1.5">
                {r}
                <input type="hidden" name="rooms" value={r} />
                <button
                  type="button"
                  aria-label={`Remove ${r}`}
                  className="grid size-5 place-items-center rounded-full text-muted hover:bg-cream hover:text-ink"
                  onClick={() => {
                    setRooms(rooms.filter((x) => x !== r));
                    setRoomsTouched(true);
                  }}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <input
              value={newRoom}
              onChange={(e) => setNewRoom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addRoom();
                }
              }}
              className="input"
              placeholder="Add a room, e.g. Balcony"
            />
            <button type="button" className="btn-secondary" onClick={addRoom}>
              Add
            </button>
          </div>
        </div>

        <div>
          <span className="field-label">Floor plan</span>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[#CFC7BB] bg-cream/40 px-3 py-3 text-sm text-muted hover:border-brand">
            <span className="truncate">{planName || "Upload an image (PNG or JPG). Without one we draw a simple plan from the rooms."}</span>
            <span className="btn-secondary btn-sm">Choose</span>
            <input
              type="file"
              name="floorPlan"
              accept="image/*"
              className="sr-only"
              onChange={(e) => setPlanName(e.target.files?.[0]?.name ?? "")}
            />
          </label>
        </div>

        <label className="block">
          <span className="field-label">Access notes</span>
          <textarea name="accessNotes" rows={3} className="input resize-y" placeholder="Lockbox codes, parking, building manager hours…" />
        </label>

        <FormError error={state?.error} />
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" disabled={pending}>
            {pending ? "Saving…" : "Add property"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
