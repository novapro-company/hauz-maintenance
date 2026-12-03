"use client";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createContractor } from "@/app/actions/contractors";
import type { ActionResult } from "@/app/actions/tasks";
import { CATEGORIES } from "@/lib/constants";
import { FormError, Modal } from "./modal";
import { PlusIcon } from "./icons";

export function AddContractorButton({ className = "btn", label = "Add contractor", icon }: { className?: string; label?: string; icon?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [n, setN] = useState(0);
  return (
    <>
      <button
        type="button"
        className={className}
        title={label}
        aria-label={label}
        onClick={() => {
          setN((x) => x + 1);
          setOpen(true);
        }}
      >
        {icon ?? (
          <>
            <PlusIcon /> {label}
          </>
        )}
      </button>
      <AddContractorModal key={n} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function AddContractorModal({
  open,
  onClose,
  onCreated,
  defaultCategories = [],
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: (id: string) => void;
  defaultCategories?: string[];
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState<ActionResult, FormData>(createContractor, null);
  const [cats, setCats] = useState<string[]>(defaultCategories);

  useEffect(() => {
    if (state?.ok && state.id) {
      onCreated?.(state.id);
      onClose();
      router.refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <Modal open={open} onClose={onClose} title="Add contractor">
      <form action={action} className="space-y-4">
        <label className="block">
          <span className="field-label">Business name</span>
          <input name="business" required className="input" placeholder="e.g. Coastline Plumbing" />
        </label>
        <label className="block">
          <span className="field-label">Contact name</span>
          <input name="contact" className="input" />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">Phone</span>
            <input name="phone" type="tel" className="input" placeholder="04xx xxx xxx" />
          </label>
          <label className="block">
            <span className="field-label">Email</span>
            <input name="email" type="email" className="input" />
          </label>
        </div>
        <fieldset>
          <legend className="field-label">Categories</legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const on = cats.includes(c);
              return (
                <label key={c} className={`chip cursor-pointer select-none ${on ? "chip-active" : ""}`}>
                  <input
                    type="checkbox"
                    name="categories"
                    value={c}
                    checked={on}
                    onChange={() => setCats(on ? cats.filter((x) => x !== c) : [...cats, c])}
                    className="sr-only"
                  />
                  {on && <span aria-hidden>✓</span>}
                  {c}
                </label>
              );
            })}
          </div>
        </fieldset>
        <label className="block">
          <span className="field-label">Notes</span>
          <textarea name="notes" rows={3} className="input resize-y" placeholder="Rates, availability, preferred contact method…" />
        </label>
        <FormError error={state?.error} />
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn" disabled={pending}>
            {pending ? "Saving…" : "Add contractor"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
