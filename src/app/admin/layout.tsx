import Link from "next/link";
import { seDeconnecter } from "@/actions/auth";
import MenuAdmin from "@/components/admin/MenuAdmin";
import { Marque } from "@/components/Entete";
import { exigerAdmin } from "@/lib/auth";
import { SAISON } from "@/lib/pricing";
import { db } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administration", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await exigerAdmin();
  const { count } = await db()
    .from("enrollments")
    .select("id", { count: "exact", head: true })
    .eq("saison", SAISON.id)
    .eq("statut", "en_attente");
  const { count: documents } = await db()
    .from("documents")
    .select("id", { count: "exact", head: true })
    .eq("statut", "a_verifier");
  return (
    // Texte plus grand que sur le site public : l'administration doit se lire sans effort.
    <div className="flex min-h-screen flex-col text-[1.1875rem]">
      <header className="bg-nuit text-white print:hidden">
        <div className="conteneur flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-4">
            <Marque clair />
            <span className="rounded-full bg-white/15 px-3 py-1 text-base">Administration</span>
          </div>
          <div className="flex items-center gap-4 text-base">
            <span className="hidden md:inline">{admin.email}</span>
            <Link href="/" className="underline underline-offset-4">Voir le site</Link>
            <Link href="/espace" className="underline underline-offset-4">Mon espace famille</Link>
            <form action={seDeconnecter}><button className="btn btn-clair btn-petit">Se déconnecter</button></form>
          </div>
        </div>
        <MenuAdmin attente={count ?? 0} documents={documents ?? 0} />
      </header>
      <main className="conteneur flex-1 py-8">{children}</main>
    </div>
  );
}
