"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Tasks", match: (p: string) => p === "/" || p.startsWith("/tasks") },
  { href: "/properties", label: "Properties", match: (p: string) => p.startsWith("/properties") },
  { href: "/contractors", label: "Contractors", match: (p: string) => p.startsWith("/contractors") },
];

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav className="flex items-stretch gap-4 self-stretch sm:gap-6">
      {LINKS.map((l) => {
        const active = l.match(pathname);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`flex items-center border-b-2 text-[15px] transition-colors ${
              active ? "border-brand font-medium text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
