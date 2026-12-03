import Link from "next/link";
import { seDeconnecter } from "@/actions/auth";
import { exigerFamille } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Espace famille", robots: { index: false } };

const ONGLETS = [
  { href: "/espace", label: "Mes inscriptions" },
  { href: "/espace/famille", label: "Ma famille" },
  { href: "/espace/documents", label: "Mes justificatifs" },
  { href: "/espace/paiements", label: "Mes paiements" },
];

export default async function EspaceLayout({ children }: { children: React.ReactNode }) {
  const { user, famille } = await exigerFamille();
  return (
    <div className="conteneur py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl">Espace famille</h1>
          <p className="mt-2 text-galet">
            {[famille.prenom, famille.nom].filter(Boolean).join(" ") || user.email}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {user.admin && <Link href="/admin" className="btn btn-bouee btn-petit">Administration</Link>}
          <form action={seDeconnecter}><button className="btn btn-contour btn-petit">Se déconnecter</button></form>
        </div>
      </div>
      <nav aria-label="Espace famille" className="mt-6 flex gap-1 overflow-x-auto border-b border-brume">
        {ONGLETS.map((o) => (
          <Link key={o.href} href={o.href} className="whitespace-nowrap rounded-t-lg px-4 py-2.5 font-semibold text-nuit hover:bg-white">
            {o.label}
          </Link>
        ))}
      </nav>
      <div className="pt-8">{children}</div>
    </div>
  );
}
