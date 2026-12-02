import Link from "next/link";
import { getPropertiesPage } from "@/lib/queries";
import { shortDate } from "@/lib/dates";
import { Empty, money, PageHeader, Segmented, StatsBand, StatusTag } from "@/components/ui";
import { AddPropertyButton } from "@/components/add-property";

export const metadata = { title: "Properties" };

export default async function PropertiesPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const filter = (await searchParams).filter === "open" ? "open" : "all";
  const { list, stats } = await getPropertiesPage();
  const rows = filter === "open" ? list.filter((p) => p.open > 0) : list;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Properties" actions={<AddPropertyButton />} />
      <StatsBand
        stats={[
          { label: "Properties", value: stats.properties },
          { label: "Open tasks", value: stats.open },
          { label: "Scheduled tasks", value: stats.scheduled },
          { label: "Spend this year", value: money(stats.spend) },
        ]}
      />

      <div className="mb-3 mt-6">
        <Segmented
          active={filter}
          items={[
            { key: "all", label: "All properties", count: list.length, href: "/properties" },
            { key: "open", label: "With open tasks", count: list.filter((p) => p.open > 0).length, href: "/properties?filter=open" },
          ]}
        />
      </div>

      <section className="card overflow-hidden">
        {rows.length === 0 ? (
          <Empty>{filter === "open" ? "No properties with open tasks." : "No properties yet. Add your first one."}</Empty>
        ) : (
          <table className="w-full text-[15px]">
            <thead className="hidden border-b border-line md:table-header-group">
              <tr>
                <th className="th">Property</th>
                <th className="th text-center">Open</th>
                <th className="th text-center">Scheduled</th>
                <th className="th text-center">Fixed this year</th>
                <th className="th">Next job</th>
                <th className="th text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((p) => (
                <tr key={p.id} className="group relative hover:bg-cream/50">
                  <td className="td">
                    <Link href={`/properties/${p.id}`} className="font-medium after:absolute after:inset-0 group-hover:text-brand">
                      {p.name}
                    </Link>
                    <div className="text-[13px] text-muted">
                      {p.suburb} · {p.type} · {p.bedrooms} {p.bedrooms === 1 ? "bed" : "beds"}
                    </div>
                    <div className="mt-1 text-[13px] text-muted md:hidden">
                      {p.open} open · {p.scheduled} scheduled · {p.fixedThisYear} fixed this year
                      {p.nextJob && <> · next {shortDate(p.nextJob.date)}</>}
                    </div>
                  </td>
                  <td className="td hidden text-center tabular-nums md:table-cell">{p.open || <span className="text-muted/60">0</span>}</td>
                  <td className="td hidden text-center tabular-nums md:table-cell">{p.scheduled || <span className="text-muted/60">0</span>}</td>
                  <td className="td hidden text-center tabular-nums md:table-cell">{p.fixedThisYear}</td>
                  <td className="td hidden md:table-cell">
                    {p.nextJob ? (
                      <>
                        <div className="tabular-nums">{shortDate(p.nextJob.date)}</div>
                        <div className="max-w-[220px] truncate text-[13px] text-muted">{p.nextJob.title}</div>
                      </>
                    ) : (
                      <span className="text-muted/70">—</span>
                    )}
                  </td>
                  <td className="td text-right align-top md:align-middle">
                    {p.open > 0 ? (
                      <StatusTag status="open">{p.open} open</StatusTag>
                    ) : p.scheduled > 0 ? (
                      <StatusTag status="scheduled">Booked in</StatusTag>
                    ) : (
                      <StatusTag status="done">All good</StatusTag>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
