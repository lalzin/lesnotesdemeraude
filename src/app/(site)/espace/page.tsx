import Link from "next/link";
import { annulerDemande } from "@/actions/famille";
import Message from "@/components/Message";
import Statut from "@/components/Statut";
import { exigerFamille, familleComplete } from "@/lib/auth";
import { domicileEnRegle } from "@/lib/documents";
import { chargerCompte, itemsDevis, libelleInscription, nomEleve, quotientDe } from "@/lib/dossier";
import { calculerDevis, formatEuros, trancheQf } from "@/lib/pricing";

export default async function Espace({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const { famille } = await exigerFamille();
  const c = await chargerCompte(famille.id);
  const complete = familleComplete(famille);
  const actives = c.inscriptions.filter((e) => e.statut === "en_attente" || e.statut === "validee");
  const devis = calculerDevis(famille.zone ?? "D", itemsDevis(actives, c.membres), c.dossier?.reduction_cents ?? 0, quotientDe(famille));
  const aRegler = c.resteCents > 0;
  const attenteQf = !famille.quotient_valide && trancheQf({ commune: famille.commune, quotient: famille.quotient_familial }) != null;

  return (
    <>
      <Message {...sp} />
      {(!complete || c.membres.length === 0) && (
        <div className="mb-8 rounded-2xl bg-bleu p-6 text-white md:p-8">
          <h2 className="text-3xl">Pour commencer</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-white/95">
            <li className={complete ? "line-through opacity-60" : ""}>Complétez les coordonnées de votre famille et votre commune de résidence.</li>
            <li className={c.membres.length ? "line-through opacity-60" : ""}>Ajoutez les élèves : vos enfants, vous-même, ou les deux.</li>
            <li>Déposez votre justificatif de domicile dans « Mes justificatifs ».</li>
            <li>Demandez leurs inscriptions aux cours.</li>
          </ol>
          <Link href="/espace/famille" className="btn btn-bouee mt-6">Compléter ma famille</Link>
        </div>
      )}

      {complete && !domicileEnRegle(famille) && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-bouee bg-white p-6">
          <p className="max-w-2xl text-lg">Déposez votre <strong>justificatif de domicile</strong> : il est obligatoire, et le bureau ne peut valider aucune inscription avant de l&apos;avoir vérifié.</p>
          <Link href="/espace/documents" className="btn btn-bouee">Déposer mon justificatif</Link>
        </div>
      )}

      {aRegler && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-bouee bg-white p-6">
          <p className="text-lg">Il reste <strong>{formatEuros(c.resteCents)}</strong> à régler pour la saison.</p>
          <Link href="/espace/paiements" className="btn btn-bouee">Régler mon inscription</Link>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-3xl">Inscriptions 2026-2027</h2>
        {complete && c.membres.length > 0 && (
          <Link href="/espace/inscriptions/nouvelle" className="btn btn-bleu">Demander une inscription</Link>
        )}
      </div>

      {c.inscriptions.length === 0 ? (
        <p className="carte mt-6 text-galet">
          Aucune demande pour l&apos;instant. Une fois votre famille complétée, demandez une inscription : le bureau la valide, puis vous réglez en ligne.
        </p>
      ) : (
        <div className="carte mt-6 overflow-x-auto p-2 sm:p-4">
          <table className="tableau">
            <thead><tr><th>Élève</th><th>Cours</th><th>Site</th><th>Suivi</th><th>Tarif annuel</th><th></th></tr></thead>
            <tbody>
              {c.inscriptions.map((e) => {
                const ligne = devis.lignes.find((l) => l.id === e.id);
                return (
                  <tr key={e.id}>
                    <td><strong>{nomEleve(c.membres.find((m) => m.id === e.member_id))}</strong></td>
                    <td>
                      {libelleInscription(e)}
                      {e.professeur && <span className="block text-sm text-galet">Professeur : {e.professeur}</span>}
                      {e.note_admin && <span className="block text-sm text-galet">{e.note_admin}</span>}
                    </td>
                    <td>{e.site}</td>
                    <td><Statut statut={e.statut} /></td>
                    <td className="whitespace-nowrap">
                      {ligne ? formatEuros(ligne.montantCents) : ""}
                      {ligne?.detail && <span className="block text-sm text-galet">{ligne.detail}</span>}
                    </td>
                    <td>
                      {e.statut === "en_attente" && (
                        <form action={annulerDemande}>
                          <input type="hidden" name="id" value={e.id} />
                          <button className="lien text-sm">Annuler la demande</button>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {devis.lignes.length > 0 && (
        <div className="mt-6 max-w-md rounded-2xl bg-white p-6">
          <h3 className="text-2xl">Estimation de la saison</h3>
          <dl className="mt-4 space-y-2">
            <div className="flex justify-between"><dt>Cours</dt><dd>{formatEuros(devis.lignes.reduce((t, l) => t + (l.montantCents ?? 0), 0))}</dd></div>
            <div className="flex justify-between"><dt>Adhésion annuelle de la famille</dt><dd>{formatEuros(devis.adhesionCents)}</dd></div>
            {devis.reductionCents > 0 && (
              <div className="flex justify-between"><dt>Réduction{c.dossier?.reduction_motif ? ` (${c.dossier.reduction_motif})` : ""}</dt><dd>− {formatEuros(devis.reductionCents)}</dd></div>
            )}
            <div className="flex justify-between border-t border-brume pt-3 text-lg font-semibold"><dt>Total</dt><dd>{formatEuros(devis.totalCents)}</dd></div>
          </dl>
          <p className="aide mt-3">
            {devis.incomplet ? "Certains tarifs seront confirmés par le bureau. " : ""}
            {attenteQf ? "Votre quotient familial sera pris en compte dès que le bureau aura validé le courrier de la CAF, à déposer dans « Mes justificatifs » : les tarifs baisseront alors. " : ""}
            Seules les inscriptions validées sont à régler.
          </p>
        </div>
      )}
    </>
  );
}
