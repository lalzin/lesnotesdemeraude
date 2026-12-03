import Link from "next/link";
import { deciderInscription } from "@/actions/admin";
import Confirmer from "@/components/admin/Confirmer";
import Message from "@/components/Message";
import Statut from "@/components/Statut";
import { vueSaison } from "@/lib/admin-data";
import { dateCourte } from "@/lib/dates";
import { domicileEnRegle } from "@/lib/documents";
import { itemsDevis, libelleInscription, quotientDe } from "@/lib/dossier";
import { SAISON, ageAu, calculerDevis, formatEuros } from "@/lib/pricing";
import { STATUTS, type StatutInscription } from "@/lib/types";

export default async function Inscriptions({ searchParams }: { searchParams: Promise<{ statut?: string; ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const filtre = (sp.statut && sp.statut in STATUTS ? sp.statut : "en_attente") as StatutInscription;
  const v = await vueSaison();
  const liste = v.inscriptions.filter((e) => e.statut === filtre);
  const compte = (s: StatutInscription) => v.inscriptions.filter((e) => e.statut === s).length;

  return (
    <>
      <h1 className="text-4xl">Inscriptions</h1>
      <nav aria-label="Filtrer par suivi" className="mt-5 flex flex-wrap gap-2">
        {(Object.keys(STATUTS) as StatutInscription[]).map((s) => (
          <Link key={s} href={`/admin/inscriptions?statut=${s}`} className={`btn ${s === filtre ? "btn-bleu" : "btn-contour"}`}>
            {STATUTS[s]} ({compte(s)})
          </Link>
        ))}
      </nav>
      <div className="mt-6"><Message {...sp} /></div>
      {liste.length === 0 && <p className="carte text-galet">Aucune inscription dans cette liste.</p>}
      <ul className="space-y-4">
        {liste.map((e) => {
          const f = v.familles.find((x) => x.id === e.family_id);
          const m = v.membres.find((x) => x.id === e.member_id);
          // Tarif calculé comme si cette demande était validée avec celles déjà validées.
          const ensemble = v.inscriptions.filter((x) => x.family_id === e.family_id && (x.statut === "validee" || x.id === e.id));
          const ligne = calculerDevis(f?.zone ?? "D", itemsDevis(ensemble.map((x) => ({ ...x, prix_force_cents: x.id === e.id ? null : x.prix_force_cents })), v.membres), 0, f ? quotientDe(f) : null).lignes.find((l) => l.id === e.id);
          const bloque = e.statut !== "validee" && f != null && !domicileEnRegle(f);
          return (
            <li key={e.id} className="carte">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl">{m?.prenom} {m?.nom} : {libelleInscription(e)}</h2>
                  <p className="mt-1 text-galet">
                    {m ? `${ageAu(m.date_naissance, SAISON.debutCours)} ans à la rentrée` : ""}{m?.classe ? `, ${m.classe}` : ""}. {e.site}. {e.nouvel_eleve ? "Nouvel élève." : "Ancien élève."} Demande du {dateCourte(e.created_at)}.
                  </p>
                  <p className="mt-1">
                    <Link className="lien" href={`/admin/familles/${e.family_id}`}>Famille {f?.prenom} {f?.nom}</Link>
                    <span className="text-galet">, {f?.commune}{f?.quotient_familial ? `, quotient familial ${f.quotient_familial} (${f.quotient_valide ? "vérifié" : "à vérifier"})` : ""}{f?.allocation_rentree ? ", allocation de rentrée scolaire" : ""}{f?.pass_culture ? ", Pass Culture annoncé" : ""}{f?.telephone ? `, ${f.telephone}` : ""}</span>
                  </p>
                  {(e.voeu_2 || e.voeu_3) && <p className="mt-1 text-galet">Autres vœux : {[e.voeu_2, e.voeu_3].filter(Boolean).join(" ; ")}</p>}
                  {e.commentaire && <p className="mt-2 rounded-lg bg-ecume p-3">{e.commentaire}</p>}
                </div>
                <div className="text-right">
                  <Statut statut={e.statut} />
                  <p className="mt-2 text-sm text-galet">Tarif de la grille</p>
                  <p className="font-display text-2xl">{formatEuros(ligne?.montantCents)}</p>
                  {ligne?.detail && <p className="text-sm text-galet">{ligne.detail}</p>}
                </div>
              </div>
              {bloque && (
                <p className="mt-4 rounded-xl bg-[#fdf0c8] p-4">
                  Le justificatif de domicile de cette famille n&apos;est pas encore validé : l&apos;inscription ne peut pas être validée. <Link className="lien" href="/admin/documents">Vérifier les justificatifs déposés</Link> ou <Link className="lien" href={`/admin/familles/${e.family_id}`}>ouvrir la fiche famille</Link> s&apos;il a été vu en main propre.
                </p>
              )}
              <form action={deciderInscription} className="mt-5 grid gap-4 border-t border-brume pt-5 md:grid-cols-[1fr_10rem_1.5fr]">
                <input type="hidden" name="id" value={e.id} />
                <input type="hidden" name="retour" value={`/admin/inscriptions?statut=${filtre}`} />
                <div><label className="etiquette" htmlFor={`p-${e.id}`}>Professeur</label><input id={`p-${e.id}`} name="professeur" defaultValue={e.professeur ?? ""} className="champ" /></div>
                <div>
                  <label className="etiquette" htmlFor={`x-${e.id}`}>Tarif imposé (€)</label>
                  <input id={`x-${e.id}`} name="prix_force" inputMode="decimal" defaultValue={e.prix_force_cents != null ? e.prix_force_cents / 100 : ""} placeholder="grille" className="champ" />
                </div>
                <div><label className="etiquette" htmlFor={`n-${e.id}`}>Mot pour la famille (dans l&apos;e-mail)</label><input id={`n-${e.id}`} name="note_admin" defaultValue={e.note_admin ?? ""} placeholder="Cours le mercredi à 14 h" className="champ" /></div>
                <div className="flex flex-wrap gap-2 md:col-span-3">
                  <button name="statut" value="validee" disabled={bloque} className="btn btn-bleu">{e.statut === "validee" ? "Enregistrer les changements" : "Valider l'inscription"}</button>
                  {e.statut !== "liste_attente" && <button name="statut" value="liste_attente" className="btn btn-contour">Mettre sur liste d&apos;attente</button>}
                  {e.statut !== "refusee" && <Confirmer name="statut" value="refusee" question="Refuser cette demande ? La famille sera prévenue par e-mail." className="btn btn-contour">Refuser</Confirmer>}
                  {e.statut === "validee" && <Confirmer name="statut" value="annulee" question="Annuler cette inscription validée ? Le montant dû par la famille sera recalculé." className="btn btn-contour">Annuler l&apos;inscription</Confirmer>}
                </div>
              </form>
            </li>
          );
        })}
      </ul>
    </>
  );
}
