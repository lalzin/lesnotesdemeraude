import Link from "next/link";
import Imprimer from "@/components/admin/Imprimer";
import { dateLongue, aujourdhui } from "@/lib/dates";
import { listesParCours } from "@/lib/exports";
import { SAISON } from "@/lib/pricing";

export default async function Listes() {
  const groupes = await listesParCours();
  const total = groupes.reduce((t, g) => t + g.eleves.length, 0);
  return (
    <>
      <p className="print:hidden"><Link href="/admin/exports" className="lien">Revenir aux listes et exports</Link></p>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">Élèves par cours, saison {SAISON.id}</h1>
          <p className="mt-2 text-galet">{total} inscription(s) validée(s). Situation au {dateLongue(aujourdhui())}.</p>
        </div>
        <Imprimer texte="Imprimer les listes" />
      </div>
      {groupes.length === 0 && <p className="carte mt-8 text-galet">Aucune inscription validée pour l&apos;instant.</p>}
      {groupes.map((g) => (
        <section key={g.cours} className="carte mt-6 break-inside-avoid overflow-x-auto print:break-after-page print:border-0 print:p-0">
          <h2 className="text-2xl">{g.cours} <span className="text-galet">({g.eleves.length})</span></h2>
          <table className="tableau mt-3">
            <thead><tr><th>Élève</th><th>Âge</th><th>Site</th><th>Professeur</th><th>Téléphone</th><th>Paiement de la famille</th></tr></thead>
            <tbody>
              {g.eleves.map((e, k) => (
                <tr key={k}>
                  <td><strong>{e.eleve}</strong></td><td>{e.age}</td><td>{e.site}</td><td>{e.professeur}</td><td className="whitespace-nowrap">{e.telephone}</td>
                  <td><span className={`pastille ${e.paiement === "Soldé" || e.paiement === "À jour" ? "pastille-ok" : e.paiement === "En retard" ? "pastille-non" : "pastille-attente"}`}>{e.paiement}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </>
  );
}
