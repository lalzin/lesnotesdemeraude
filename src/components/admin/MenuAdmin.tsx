"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MENU = [
  { href: "/admin", label: "Accueil" },
  { href: "/admin/inscriptions", label: "Demandes d'inscription" },
  { href: "/admin/documents", label: "Justificatifs" },
  { href: "/admin/familles", label: "Familles" },
  { href: "/admin/paiements", label: "Paiements" },
  { href: "/admin/exports", label: "Listes et exports" },
  { href: "/admin/journal", label: "Messages" },
  { href: "/admin/reglages", label: "Réglages" },
];

export default function MenuAdmin({ attente, documents }: { attente: number; documents: number }) {
  const chemin = usePathname();
  return (
    <nav aria-label="Administration" className="conteneur flex gap-2 overflow-x-auto pb-3 print:hidden">
      {MENU.map((m) => {
        const actif = m.href === "/admin" ? chemin === "/admin" : chemin.startsWith(m.href);
        return (
          <Link
            key={m.href}
            href={m.href}
            aria-current={actif ? "page" : undefined}
            className={`flex items-center gap-2 whitespace-nowrap rounded-full px-5 py-3 text-lg font-semibold ${
              actif ? "bg-white text-nuit" : "bg-white/10 text-white hover:bg-white/25"
            }`}
          >
            {m.label}
            {m.href === "/admin/inscriptions" && attente > 0 && (
              <span className="rounded-full bg-bouee px-2.5 text-base text-encre">{attente}</span>
            )}
            {m.href === "/admin/documents" && documents > 0 && (
              <span className="rounded-full bg-bouee px-2.5 text-base text-encre">{documents}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
