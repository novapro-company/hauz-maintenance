import Link from "next/link";
import { getContractorsPage } from "@/lib/queries";
import { CATEGORIES } from "@/lib/constants";
import { Empty, PageHeader } from "@/components/ui";
import { AddContractorButton } from "@/components/add-contractor";
import { MailIcon, PhoneIcon } from "@/components/icons";

export const metadata = { title: "Contractors" };

export default async function ContractorsPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const category = (await searchParams).category ?? "";
  const all = await getContractorsPage();
  const list = category ? all.filter((c) => c.categories.includes(category)) : all;
  const used = new Set(all.flatMap((c) => c.categories));
  const chips = [...CATEGORIES.filter((c) => used.has(c)), ...[...used].filter((c) => !(CATEGORIES as readonly string[]).includes(c))];

  return (
    <>
      <PageHeader title="Contractors" sub="Who we call. They don't log in; contact them by phone or email." actions={<AddContractorButton />} />

      <div className="mb-3 flex flex-wrap gap-2">
        <Link href="/contractors" className={`chip ${!category ? "chip-active" : ""}`}>
          All
        </Link>
        {chips.map((c) => (
          <Link key={c} href={`/contractors?category=${encodeURIComponent(c)}`} className={`chip ${category === c ? "chip-active" : ""}`}>
            {c}
          </Link>
        ))}
      </div>

      <section className="card overflow-hidden">
        {list.length === 0 ? (
          <Empty>No contractors{category ? ` for ${category}` : ""} yet.</Empty>
        ) : (
          <table className="w-full text-[15px]">
            <thead className="hidden border-b border-line md:table-header-group">
              <tr>
                <th className="th">Business</th>
                <th className="th">Categories</th>
                <th className="th">Phone / email</th>
                <th className="th text-center">Active jobs</th>
                <th className="th text-center">Done this year</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((c) => (
                <tr key={c.id} className="align-top md:align-middle">
                  <td className="td">
                    <div className="font-medium">{c.business}</div>
                    <div className="text-[13px] text-muted">{c.contact ?? "—"}</div>
                    {c.notes && <div className="mt-1 max-w-xs text-[13px] text-muted/80">{c.notes}</div>}
                    <div className="mt-2 flex flex-wrap gap-1 md:hidden">
                      {c.categories.map((cat) => (
                        <span key={cat} className="rounded-full bg-cream px-2 py-0.5 text-xs text-muted">
                          {cat}
                        </span>
                      ))}
                    </div>
                    <div className="mt-2 text-[13px] text-muted md:hidden">
                      {c.activeJobs} active · {c.doneThisYear} done this year
                    </div>
                  </td>
                  <td className="td hidden md:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {c.categories.map((cat) => (
                        <span key={cat} className="rounded-full bg-cream px-2 py-0.5 text-xs text-muted">
                          {cat}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="td">
                    <div className="flex flex-col gap-1 text-sm">
                      {c.phone && (
                        <a href={`tel:${c.phone.replace(/\s+/g, "")}`} className="link inline-flex items-center gap-1.5 whitespace-nowrap">
                          <PhoneIcon className="size-3.5" /> {c.phone}
                        </a>
                      )}
                      {c.email && (
                        <a href={`mailto:${c.email}`} className="link inline-flex items-center gap-1.5 break-all">
                          <MailIcon className="size-3.5 shrink-0" /> {c.email}
                        </a>
                      )}
                    </div>
                  </td>
                  <td className="td hidden text-center tabular-nums md:table-cell">{c.activeJobs}</td>
                  <td className="td hidden text-center tabular-nums md:table-cell">{c.doneThisYear}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
