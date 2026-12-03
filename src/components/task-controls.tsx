"use client";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import type { TaskStatus } from "@/db/schema";
import {
  addNote,
  deleteTaskFile,
  setCompletedAt,
  setScheduledFor,
  setTaskCategory,
  setTaskContractor,
  setTaskCost,
  setTaskStatus,
  uploadTaskFiles,
  type ActionResult,
} from "@/app/actions/tasks";
import type { ContractorOption } from "@/lib/queries";
import { CATEGORIES } from "@/lib/constants";
import { DOT, STATUS_LABEL } from "./ui";
import { FormError, Modal } from "./modal";
import { FileIcon, MailIcon, PhoneIcon } from "./icons";

const ACTIVE: Record<TaskStatus, string> = {
  open: "bg-open-bg text-open-text",
  scheduled: "bg-scheduled-bg text-scheduled-text",
  done: "bg-done-bg text-done-text",
};

export function StatusSwitch({ taskId, status }: { taskId: string; status: TaskStatus }) {
  const [pending, start] = useTransition();
  const [optimistic, setOptimistic] = useState(status);
  useEffect(() => setOptimistic(status), [status]);
  return (
    <div className={`grid grid-cols-3 gap-1 rounded-full border border-line bg-cream/60 p-1 ${pending ? "opacity-70" : ""}`} role="radiogroup" aria-label="Status">
      {(["open", "scheduled", "done"] as const).map((s) => {
        const on = optimistic === s;
        return (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={pending}
            onClick={() => {
              setOptimistic(s);
              start(() => setTaskStatus(taskId, s));
            }}
            className={`flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              on ? ACTIVE[s] + " shadow-sm" : "text-muted hover:text-ink"
            }`}
          >
            <span className={`size-2 rounded-full ${DOT[s]} ${on ? "" : "opacity-50"}`} />
            {STATUS_LABEL[s]}
          </button>
        );
      })}
    </div>
  );
}

export function DateField({
  taskId,
  value,
  kind,
}: {
  taskId: string;
  value: string | null;
  kind: "scheduled" | "completed";
}) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-2">
      <input
        type="date"
        className="input max-w-[200px] py-1.5"
        defaultValue={value ?? ""}
        key={value ?? "none"}
        disabled={pending}
        onChange={(e) => {
          const v = e.target.value;
          start(() => (kind === "scheduled" ? setScheduledFor(taskId, v || null) : v ? setCompletedAt(taskId, v) : Promise.resolve()));
        }}
      />
      {kind === "scheduled" && value && (
        <button type="button" className="link text-sm" onClick={() => start(() => setScheduledFor(taskId, null))}>
          Clear
        </button>
      )}
      {pending && <span className="text-xs text-muted">Saving…</span>}
    </div>
  );
}

export function CostField({ taskId, value }: { taskId: string; value: string | null }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-2">
      <div className="relative max-w-[160px]">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">$</span>
        <input
          inputMode="decimal"
          className="input py-1.5 pl-6"
          defaultValue={value ? Number(value).toString() : ""}
          key={value ?? "none"}
          placeholder="0"
          onBlur={(e) => {
            if (e.target.value !== (value ? Number(value).toString() : "")) start(() => setTaskCost(taskId, e.target.value));
          }}
        />
      </div>
      {pending && <span className="text-xs text-muted">Saving…</span>}
    </div>
  );
}

export function CategorySelect({ taskId, value }: { taskId: string; value: string | null }) {
  const [pending, start] = useTransition();
  return (
    <select
      className="input max-w-[200px] py-1.5"
      defaultValue={value ?? ""}
      key={value ?? "none"}
      disabled={pending}
      onChange={(e) => start(() => setTaskCategory(taskId, e.target.value || null))}
    >
      <option value="">Not set</option>
      {CATEGORIES.map((c) => (
        <option key={c}>{c}</option>
      ))}
    </select>
  );
}

export function ContractorField({
  taskId,
  category,
  contractor,
  options,
}: {
  taskId: string;
  category: string | null;
  contractor: { id: string; business: string; contact: string | null; phone: string | null; email: string | null } | null;
  options: ContractorOption[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      {contractor ? (
        <>
          <div className="font-medium">{contractor.business}</div>
          {contractor.contact && <div className="text-sm text-muted">{contractor.contact}</div>}
        </>
      ) : (
        <div className="text-muted">No contractor yet</div>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        {contractor?.phone && (
          <a className="btn-secondary btn-sm" href={`tel:${contractor.phone.replace(/\s+/g, "")}`}>
            <PhoneIcon className="size-3.5" /> Call
          </a>
        )}
        {contractor?.email && (
          <a className="btn-secondary btn-sm" href={`mailto:${contractor.email}`}>
            <MailIcon className="size-3.5" /> Email
          </a>
        )}
        <button type="button" className={contractor ? "btn-secondary btn-sm" : "btn btn-sm"} onClick={() => setOpen(true)}>
          {contractor ? "Change" : "Pick contractor"}
        </button>
      </div>
      <ContractorPicker
        open={open}
        onClose={() => setOpen(false)}
        taskId={taskId}
        category={category}
        currentId={contractor?.id ?? null}
        options={options}
      />
    </div>
  );
}

function ContractorPicker({
  open,
  onClose,
  taskId,
  category,
  currentId,
  options,
}: {
  open: boolean;
  onClose: () => void;
  taskId: string;
  category: string | null;
  currentId: string | null;
  options: ContractorOption[];
}) {
  const [filter, setFilter] = useState<string>(category ?? "");
  const [pending, start] = useTransition();
  useEffect(() => {
    if (open) setFilter(category ?? "");
  }, [open, category]);
  const list = filter ? options.filter((o) => o.categories.includes(filter)) : options;

  function choose(id: string | null) {
    start(async () => {
      await setTaskContractor(taskId, id);
      onClose();
    });
  }

  return (
    <Modal open={open} onClose={onClose} title="Pick contractor">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {category && (
          <button type="button" className={`chip ${filter === category ? "chip-active" : ""}`} onClick={() => setFilter(category)}>
            {category}
          </button>
        )}
        <button type="button" className={`chip ${filter === "" ? "chip-active" : ""}`} onClick={() => setFilter("")}>
          All contractors
        </button>
      </div>
      {list.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          No {filter} contractors yet.{" "}
          <button type="button" className="link" onClick={() => setFilter("")}>
            Show all
          </button>
        </p>
      ) : (
        <ul className={`divide-y divide-line rounded-xl border border-line ${pending ? "opacity-60" : ""}`}>
          {list.map((c) => {
            const current = c.id === currentId;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => choose(c.id)}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-cream/60 ${current ? "bg-scheduled-bg/40" : ""}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{c.business}</div>
                    <div className="truncate text-[13px] text-muted">
                      {[c.contact, c.phone].filter(Boolean).join(" · ")}
                    </div>
                    <div className="text-[13px] text-muted">{c.categories.join(", ")}</div>
                  </div>
                  <div className="shrink-0 text-right text-[13px] text-muted">
                    {current ? <span className="font-medium text-brand">Current</span> : `${c.activeJobs} active`}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-4 flex items-center justify-between text-sm">
        <Link href="/?f=contractors" className="link">
          Manage contractors
        </Link>
        {currentId && (
          <button type="button" className="link text-muted" onClick={() => choose(null)} disabled={pending}>
            Remove contractor
          </button>
        )}
      </div>
    </Modal>
  );
}

type FileRow = { id: string; url: string; name: string | null; kind: "photo" | "quote" | "invoice" };

export function FilesSection({ taskId, files }: { taskId: string; files: FileRow[] }) {
  const photos = files.filter((f) => f.kind === "photo");
  const docs = files.filter((f) => f.kind !== "photo");
  const [state, action, pending] = useActionState<ActionResult, FormData>(uploadTaskFiles.bind(null, taskId), null);
  const formRef = useRef<HTMLFormElement>(null);
  const [kind, setKind] = useState("photo");
  const [, startDelete] = useTransition();
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <div className="space-y-4">
      {photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((f) => (
            <a key={f.id} href={f.url} target="_blank" rel="noreferrer" className="group relative block aspect-square overflow-hidden rounded-xl border border-line bg-cream">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt={f.name ?? "Photo"} className="size-full object-cover transition group-hover:scale-105" />
            </a>
          ))}
        </div>
      )}
      {docs.length > 0 && (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {docs.map((f) => (
            <li key={f.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
              <FileIcon className="size-4 shrink-0 text-muted" />
              <a href={f.url} target="_blank" rel="noreferrer" className="link min-w-0 flex-1 truncate">
                {f.name ?? "Document"}
              </a>
              <span className="rounded-full bg-cream px-2 py-0.5 text-xs capitalize text-muted">{f.kind}</span>
              <button
                type="button"
                className="text-xs text-muted hover:text-ink"
                onClick={() => startDelete(() => deleteTaskFile(f.id))}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      {files.length === 0 && <p className="text-sm text-muted">No photos or documents yet.</p>}

      <form ref={formRef} action={action} className="flex flex-wrap items-center gap-2">
        <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)} className="input w-auto py-1.5">
          <option value="photo">Photo</option>
          <option value="quote">Quote (PDF)</option>
          <option value="invoice">Invoice (PDF)</option>
        </select>
        <input
          type="file"
          name="files"
          multiple
          accept={kind === "photo" ? "image/*" : "application/pdf,image/*"}
          className="min-w-0 flex-1 text-sm text-muted file:mr-3 file:cursor-pointer file:rounded-full file:border file:border-line file:bg-white file:px-3 file:py-1 file:text-sm file:text-ink"
        />
        <button className="btn btn-sm" disabled={pending}>
          {pending ? "Uploading…" : "Upload"}
        </button>
        <div className="w-full">
          <FormError error={state?.error} />
        </div>
      </form>
    </div>
  );
}

export function AddNoteForm({ taskId }: { taskId: string }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(addNote.bind(null, taskId), null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  return (
    <form ref={formRef} action={action} className="space-y-2">
      <textarea
        name="text"
        rows={2}
        className="input resize-y"
        placeholder="Add a note: who you spoke to, access arranged, quote received…"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
        }}
      />
      <div className="flex items-center justify-between">
        <FormError error={state?.error} />
        <button className="btn btn-sm ml-auto" disabled={pending}>
          {pending ? "Adding…" : "Add note"}
        </button>
      </div>
    </form>
  );
}
