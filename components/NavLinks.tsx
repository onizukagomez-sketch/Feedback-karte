"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/dashboard", "Übersicht"],
  ["/dashboard/stimmen", "Lob und Stimmen"],
  ["/dashboard/vergleich", "Vergleich"],
  ["/dashboard/training", "Training"],
  ["/dashboard/bericht", "Bericht"],
  ["/dashboard/team", "Team und Karten"],
  ["/dashboard/einstellungen", "Einstellungen"],
] as const;

export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Bereiche">
      {LINKS.map(([href, label]) => {
        const active = href === "/dashboard" ? path === href : path.startsWith(href);
        return <Link key={href} href={href} aria-current={active ? "page" : undefined}>{label}</Link>;
      })}
    </nav>
  );
}
