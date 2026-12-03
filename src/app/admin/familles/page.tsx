import Link from "next/link";
import { vueSaison } from "@/lib/admin-data";
import { formatEuros } from "@/lib/pricing";

export default async function Familles({ searchParams }: { searchParams: Promise<{ q?: string; pour?: string }> }) {
  const { q = "", pour } = await searchParams;
  const ancre = pour === "reglement" ? "#reglement" : "";
  const v = await vueSaison();
  const cherche = q.trim().toLowerCase();
  const liste = v.familles.filter((f) => {
    if (!cherche) return true;
    const eleves = v.membres.filter((m) => m.family_id === f.id).map((m) => `${m.prenom} ${m.nom}`);
    return [f.nom, f.prenom, f.email, f.commune, ...eleves].join(" ").toLowerCase().includes(cherche);
  });

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-4xl">Familles</h1>
        <form className="flex gap-2">
          {pour && <input type="hidden" name="pour" value={pour} />}
          <label htmlFor="q" className="sr-only">Chercher une famille ou un élève</label>
          <input id="q" name="q" defaultValue={q} placeholder="Nom, élève, commune" className="champ w-72" />
          <button className="btn btn-bleu">Chercher</button>
        </form>
      </div>
      {pour === "reglement" && <p className="mt-5 rounded-xl bg-[#fdf0c8] p-4">Cliquez sur la famille qui vous a remis le règlement : sa fiche s&apos;ouvre sur le formulaire de saisie.</p>}
      <div className="carte mt-6 overflow-x-auto p-2 sm:p-4">
        <table className="tableau">
          <thead><tr><th>Famille</th><th>Commune</th><th>Élèves</th><th>Inscriptions</th><th>Dû</th><th>Réglé</th><th>Reste</th></tr></thead>
          <tbody>
            {liste.map((f) => {
              const d = v.dossiers.find((x) => x.family_id === f.id);
              const paye = v.payePar.get(f.id) ?? 0;
              const ins = v.inscriptions.filter((e) => e.family_id === f.id);
              const attente = ins.filter((e) => e.statut === "en_attente").length;
              return (
                <tr key={f.id}>
                  <td><Link className="lien" href={`/admin/familles/${f.id}${ancre}`}>{[f.nom, f.prenom].filter(Boolean).join(" ") || f.email}</Link><span className="block text-sm text-galet">{f.email}</span></td>
                  <td>{f.commune ?? <span className="text-galet">à compléter</span>}</td>
                  <td>{v.membres.filter((m) => m.family_id === f.id).length}</td>
                  <td>{ins.filter((e) => e.statut === "validee").length} validée(s){attente ? <span className="pastille pastille-attente ml-2">{attente} en attente</span> : null}</td>
                  <td>{formatEuros(d?.total_cents ?? 0)}</td>
                  <td>{formatEuros(paye)}</td>
                  <td className="font-semibold">{formatEuros(Math.max(0, (d?.total_cents ?? 0) - paye))}</td>
                </tr>
              );
            })}
            {liste.length === 0 && <tr><td colSpan={7} className="text-galet">Aucune famille ne correspond.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
