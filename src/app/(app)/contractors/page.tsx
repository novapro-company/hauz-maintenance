import Link from "next/link";
import { getContractorDetail, getContractorsPage } from "@/lib/queries";
import { CATEGORIES } from "@/lib/constants";
import { shortDate } from "@/lib/dates";
import { Empty, money, PageHeader, StatusDot } from "@/components/ui";
import { AddContractorButton } from "@/components/add-contractor";
import { SidePanel } from "@/components/panel";
import { MailIcon, PhoneIcon } from "@/components/icons";

export const metadata = { title: "Contractors" };
const isId = (s?: string) => !!s && /^[0-9a-f-]{36}$/i.test(s);

export default async function ContractorsPage({ searchParams }: { searchParams: Promise<{ category?: string; c?: string }> }) {
  const sp = await searchParams;
  const category = sp.category ?? "";
  const selected = isId(sp.c) ? sp.c : undefined;
  const [all, detail] = await Promise.all([getContractorsPage(), selected ? getContractorDetail(selected) : null]);
  const list = category ? all.filter((c) => c.categories.includes(category)) : all;
  const used = new Set(all.flatMap((c) => c.categories));
  const chips = [...CATEGORIES.filter((c) => used.has(c)), ...[...used].filter((c) => !(CATEGORIES as readonly string[]).includes(c))];
  const base = category ? `/contractors?category=${encodeURIComponent(category)}` : "/contractors";
  const join = base.includes("?") ? "&" : "?";

  return (
    <div className={detail ? "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(360px,420px)] lg:gap-6" : "mx-auto max-w-5xl"}>
      <div className="min-w-0">
        <PageHeader title="Contractors" actions={<AddContractorButton />} />
        <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href="/contractors" scroll={false} className={`chip shrink-0 ${!category ? "chip-active" : ""}`}>
            All
          </Link>
          {chips.map((c) => (
            <Link key={c} href={`/contractors?category=${encodeURIComponent(c)}`} scroll={false} className={`chip shrink-0 ${category === c ? "chip-active" : ""}`}>
              {c}
            </Link>
          ))}
        </div>

        <section className="card @container overflow-hidden">
          {list.length === 0 ? (
            <Empty>No contractors{category ? ` for ${category}` : ""} yet.</Empty>
          ) : (
            <>
              <div className="hidden grid-cols-[1fr_1fr_170px_70px_70px] gap-3 border-b border-line px-4 py-2 text-[11px] font-medium uppercase tracking-[0.1em] text-muted @2xl:grid">
                <span>Business</span>
                <span>Categories</span>
                <span>Phone / email</span>
                <span className="text-center">Active</span>
                <span className="text-center">Done {new Date().getFullYear()}</span>
              </div>
              <ul className="divide-y divide-line">
                {list.map((c) => {
                  const on = selected === c.id;
                  return (
                    <li key={c.id} className={`relative grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 @2xl:grid-cols-[1fr_1fr_170px_70px_70px] ${on ? "bg-scheduled-bg/45" : "hover:bg-cream/60"}`}>
                      {on && <span className="absolute inset-y-0 left-0 w-[3px] bg-brand" />}
                      <Link href={`${base}${join}c=${c.id}`} scroll={false} className="min-w-0 after:absolute after:inset-0">
                        <span className="block truncate font-medium">{c.business}</span>
                        <span className="block truncate text-[13px] text-muted">
                          {c.contact ?? "—"}
                          <span className="@2xl:hidden"> · {c.categories.join(", ")}</span>
                        </span>
                      </Link>
                      <span className="hidden flex-wrap gap-1 @2xl:flex">
                        {c.categories.map((cat) => (
                          <span key={cat} className="rounded-full bg-cream px-2 py-0.5 text-xs text-muted">
                            {cat}
                          </span>
                        ))}
                      </span>
                      <span className="relative z-10 flex items-center gap-1 @2xl:flex-col @2xl:items-start @2xl:gap-0.5">
                        {c.phone && (
                          <a href={`tel:${c.phone.replace(/\s+/g, "")}`} className="grid size-9 place-items-center rounded-full border border-line text-brand hover:border-brand @2xl:size-auto @2xl:border-0 @2xl:text-sm" aria-label={`Call ${c.business}`}>
                            <PhoneIcon className="size-4 @2xl:hidden" />
                            <span className="hidden @2xl:inline">{c.phone}</span>
                          </a>
                        )}
                        {c.email && (
                          <a href={`mailto:${c.email}`} className="grid size-9 place-items-center rounded-full border border-line text-brand hover:border-brand @2xl:block @2xl:size-auto @2xl:max-w-[170px] @2xl:truncate @2xl:border-0 @2xl:text-sm" aria-label={`Email ${c.business}`}>
                            <MailIcon className="size-4 @2xl:hidden" />
                            <span className="hidden @2xl:inline">{c.email}</span>
                          </a>
                        )}
                      </span>
                      <span className="hidden text-center tabular-nums @2xl:block">{c.activeJobs}</span>
                      <span className="hidden text-center tabular-nums @2xl:block">{c.doneThisYear}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      </div>

      {detail && (
        <SidePanel key={detail.contractor.id} closeHref={base}>
          <div className="space-y-5 p-5">
            <div>
              <h2 className="text-[22px] font-semibold leading-tight">{detail.contractor.business}</h2>
              <p className="text-sm text-muted">{detail.contractor.contact ?? "No contact name"}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {detail.contractor.categories.map((cat) => (
                  <span key={cat} className="rounded-full bg-cream px-2 py-0.5 text-xs text-muted">
                    {cat}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {detail.contractor.phone && (
                <a className="btn btn-sm" href={`tel:${detail.contractor.phone.replace(/\s+/g, "")}`}>
                  <PhoneIcon className="size-3.5" /> {detail.contractor.phone}
                </a>
              )}
              {detail.contractor.email && (
                <a className="btn-secondary btn-sm" href={`mailto:${detail.contractor.email}`}>
                  <MailIcon className="size-3.5" /> Email
                </a>
              )}
            </div>
            {detail.contractor.notes && <p className="rounded-xl bg-cream/70 px-3.5 py-2.5 text-sm">{detail.contractor.notes}</p>}

            <div>
              <h3 className="mb-1.5 text-[13px] font-medium text-muted">Active jobs ({detail.active.length})</h3>
              {detail.active.length === 0 ? (
                <p className="text-sm text-muted">Nothing on right now.</p>
              ) : (
                <ul className="divide-y divide-line rounded-xl border border-line">
                  {detail.active.map((t) => (
                    <li key={t.id}>
                      <Link href={`/?tab=${t.status}&task=${t.id}`} className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-cream/60">
                        <StatusDot status={t.status} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm">{t.title}</span>
                          <span className="block truncate text-xs text-muted">{t.propertyName}</span>
                        </span>
                        <span className="text-xs tabular-nums text-muted">{t.scheduledFor ? shortDate(t.scheduledFor) : "Not booked"}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <div className="mb-1.5 flex items-baseline justify-between">
                <h3 className="text-[13px] font-medium text-muted">Recently done</h3>
                <span className="text-xs text-muted">{money(detail.spendThisYear)} this year</span>
              </div>
              {detail.done.length === 0 ? (
                <p className="text-sm text-muted">No finished jobs yet.</p>
              ) : (
                <ul className="divide-y divide-line rounded-xl border border-line">
                  {detail.done.map((t) => (
                    <li key={t.id}>
                      <Link href={`/?tab=done&task=${t.id}`} className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-cream/60">
                        <StatusDot status="done" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm">{t.title}</span>
                          <span className="block truncate text-xs text-muted">{t.propertyName}</span>
                        </span>
                        <span className="text-xs tabular-nums text-muted">{shortDate(t.completedAt)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </SidePanel>
      )}
    </div>
  );
}
