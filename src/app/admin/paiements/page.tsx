import Link from "next/link";
import { lancerRelances } from "@/actions/admin";
import Message from "@/components/Message";
import { vueSaison } from "@/lib/admin-data";
import { dateCourte } from "@/lib/dates";
import { etatFamille, type EtatFamille } from "@/lib/exports";
import { formatEuros } from "@/lib/pricing";
import { METHODES } from "@/lib/types";

const STYLE: Record<EtatFamille, string> = {
  "En retard": "pastille-non",
  "Règlement non choisi": "pastille-attente",
  "À jour": "pastille-ok",
  "Soldé": "pastille-ok",
  "Rien à régler": "pastille-neutre",
};
const FILTRES: EtatFamille[] = ["En retard", "Règlement non choisi", "À jour", "Soldé"];

export default async function Paiements({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string; etat?: string }> }) {
  const sp = await searchParams;
  const v = await vueSaison();
  const nom = (id: string) => {
    const f = v.familles.find((x) => x.id === id);
    return f ? [f.nom, f.prenom].filter(Boolean).join(" ") || f.email : "";
  };
  const toutes = v.familles
    .map((f) => ({ f, s: etatFamille(v, f.id) }))
    .filter((x) => x.s.etat !== "Rien à régler")
    .sort((a, b) => FILTRES.indexOf(a.s.etat) - FILTRES.indexOf(b.s.etat) || nom(a.f.id).localeCompare(nom(b.f.id)));
  const filtre = FILTRES.find((e) => e === sp.etat);
  const liste = filtre ? toutes.filter((x) => x.s.etat === filtre) : toutes;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-4xl">Paiements</h1>
        <a href="/admin/exports/reglements" download className="btn btn-bouee">Télécharger ce tableau pour Excel</a>
      </div>
      <div className="mt-6"><Message {...sp} /></div>

      <nav aria-label="Filtrer les familles" className="flex flex-wrap gap-2">
        <Link href="/admin/paiements" className={`btn ${!filtre ? "btn-bleu" : "btn-contour"}`}>Toutes ({toutes.length})</Link>
        {FILTRES.map((e) => (
          <Link key={e} href={`/admin/paiements?etat=${encodeURIComponent(e)}`} className={`btn ${filtre === e ? "btn-bleu" : "btn-contour"}`}>
            {e} ({toutes.filter((x) => x.s.etat === e).length})
          </Link>
        ))}
      </nav>

      <div className="carte mt-5 overflow-x-auto p-2 sm:p-4">
        <table className="tableau">
          <thead><tr><th>Famille</th><th>Situation</th><th>Total dû</th><th>Déjà réglé</th><th>Reste</th><th>Prochaine échéance</th><th></th></tr></thead>
          <tbody>
            {liste.map(({ f, s }) => (
              <tr key={f.id}>
                <td><strong>{nom(f.id)}</strong><span className="block text-base text-galet">{f.telephone ?? f.email}</span></td>
                <td>
                  <span className={`pastille ${STYLE[s.etat]}`}>{s.etat}</span>
                  {s.retard > 0 && <span className="block text-base text-alerte">{formatEuros(s.retard)} en retard</span>}
                </td>
                <td>{formatEuros(s.du)}</td>
                <td>{formatEuros(s.paye)}</td>
                <td className="font-semibold">{formatEuros(s.reste)}</td>
                <td>{s.prochaine ? `${dateCourte(s.prochaine.due_date)}, ${formatEuros(s.prochaine.amount_cents)}` : ""}</td>
                <td><Link href={`/admin/familles/${f.id}#reglement`} className="btn btn-contour btn-petit whitespace-nowrap">Ouvrir la fiche</Link></td>
              </tr>
            ))}
            {liste.length === 0 && <tr><td colSpan={7} className="text-galet">Aucune famille dans cette liste.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="carte overflow-x-auto">
          <h2 className="text-2xl">Derniers paiements reçus</h2>
          <table className="tableau mt-3">
            <tbody>
              {v.paiements.slice(0, 25).map((p) => (
                <tr key={p.id}><td>{dateCourte(p.received_at)}</td><td><Link className="lien" href={`/admin/familles/${p.family_id}`}>{nom(p.family_id)}</Link></td><td>{METHODES[p.methode]}</td><td>{formatEuros(p.amount_cents)}</td></tr>
              ))}
              {v.paiements.length === 0 && <tr><td className="text-galet">Aucun paiement.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="carte self-start">
          <h2 className="text-2xl">Rappels et relances automatiques</h2>
          <p className="mt-2">Chaque matin, le site prélève les échéances du jour, rappelle celles qui arrivent dans cinq jours et relance les retards à 3, 10 et 20 jours. Un même message ne part jamais deux fois.</p>
          <form action={lancerRelances} className="mt-4"><button className="btn btn-contour">Lancer le passage maintenant</button></form>
        </div>
      </div>
    </>
  );
}
