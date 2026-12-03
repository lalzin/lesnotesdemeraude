import Link from "next/link";
import { notFound } from "next/navigation";
import { confirmerDomicile, appliquerReduction, saisirPaiement, supprimerPaiement, verifierQuotient } from "@/actions/admin";
import Confirmer from "@/components/admin/Confirmer";
import Message from "@/components/Message";
import Statut from "@/components/Statut";
import { exigerAdmin } from "@/lib/auth";
import { aujourdhui, dateCourte, dateLongue } from "@/lib/dates";
import { STATUTS_DOCUMENT, TYPES_DOCUMENT, documentsAttendus, domicileExige, situation, type DocumentFamille } from "@/lib/documents";
import { chargerCompte, libelleInscription, nomEleve } from "@/lib/dossier";
import { COMMUNES_QF, TRANCHES_QF, ZONES, estAdulte, formatEuros, trancheQf } from "@/lib/pricing";
import { db } from "@/lib/supabase/admin";
import { METHODES, type Methode } from "@/lib/types";

export default async function FicheFamille({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  await exigerAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const c = await chargerCompte(id).catch(() => null);
  if (!c) notFound();
  const f = c.famille;
  const d = c.dossier;
  const jour = aujourdhui();
  const eligibleQf = COMMUNES_QF.includes(f.commune ?? "");
  const tranche = trancheQf({ commune: f.commune, quotient: f.quotient_familial });
  const ouvertes = c.echeances.filter((e) => e.statut === "a_payer");
  const { data: dd } = await db().from("documents").select("*").eq("family_id", id).order("created_at", { ascending: false });
  const docs = (dd as DocumentFamille[]) ?? [];
  const manquants = documentsAttendus(f).filter((t) => situation(docs, t) === "manquant" && !(t === "domicile" && f.domicile_valide));
  const { data: mails } = await db().from("email_log").select("*").eq("family_id", id).order("created_at", { ascending: false }).limit(15);

  return (
    <>
      <p><Link href="/admin/familles" className="lien">Toutes les familles</Link></p>
      <h1 className="mt-4 text-4xl">Famille {[f.prenom, f.nom].filter(Boolean).join(" ") || f.email}</h1>
      <div className="mt-6"><Message {...sp} /></div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="carte">
          <h2 className="text-2xl">Coordonnées</h2>
          <dl className="mt-3 space-y-1.5">
            <div><dt className="inline text-galet">E-mail : </dt><dd className="inline"><a className="lien" href={`mailto:${f.email}`}>{f.email}</a></dd></div>
            <div><dt className="inline text-galet">Téléphone : </dt><dd className="inline">{f.telephone ?? "non renseigné"}</dd></div>
            <div><dt className="inline text-galet">Adresse : </dt><dd className="inline">{[f.adresse, f.code_postal, f.ville].filter(Boolean).join(", ") || "non renseignée"}</dd></div>
            <div><dt className="inline text-galet">Commune tarifaire : </dt><dd className="inline">{f.commune ? `${f.commune} (${ZONES[f.zone!].titre})` : "non renseignée"}</dd></div>
            {f.parent2_nom && <div><dt className="inline text-galet">Second parent : </dt><dd className="inline">{[f.parent2_nom, f.parent2_telephone, f.parent2_email].filter(Boolean).join(", ")}</dd></div>}
            <div><dt className="inline text-galet">Allocation de rentrée scolaire (ARS) : </dt><dd className="inline">{f.allocation_rentree == null ? "pas encore répondu" : f.allocation_rentree ? "oui" : "non"}</dd></div>
            <div><dt className="inline text-galet">Pass Culture : </dt><dd className="inline">{f.pass_culture ? "annoncé par la famille, à enregistrer quand il est remis" : "non annoncé"}</dd></div>
            <div><dt className="inline text-galet">Droit à l&apos;image : </dt><dd className="inline">{f.droit_image ? "autorisé" : "non autorisé"}</dd></div>
            <div><dt className="inline text-galet">Prélèvement automatique : </dt><dd className="inline">{f.stripe_payment_method_id ? "actif" : "inactif"}</dd></div>
          </dl>
          <form action={verifierQuotient} className="mt-5 rounded-xl bg-ecume p-4">
            <input type="hidden" name="family_id" value={f.id} />
            <h3 className="text-xl">Quotient familial</h3>
            {!eligibleQf ? (
              <p className="mt-1 text-galet">Pas de réduction pour cette commune (réservée à {COMMUNES_QF.join(", ")}).</p>
            ) : (
              <p className="mt-1">{tranche == null ? "Pas de réduction avec ce quotient." : `Tranche ${TRANCHES_QF[tranche].libelle} : réduction de ${TRANCHES_QF[tranche].pct} % sur les cours enfants${f.quotient_valide ? ", appliquée" : ", pas encore appliquée"}.`}</p>
            )}
            <div className="mt-3 flex flex-wrap items-end gap-4">
              <div><label htmlFor="qf" className="etiquette">Quotient</label><input id="qf" name="quotient" inputMode="numeric" defaultValue={f.quotient_familial ?? ""} className="champ w-32" /></div>
              <label className="flex items-center gap-3 pb-2"><input type="checkbox" name="valide" defaultChecked={f.quotient_valide} className="h-5 w-5 accent-bleu-fonce" /><span>J&apos;ai vu le courrier de la CAF (remis en main propre)</span></label>
              <button className="btn btn-contour">Enregistrer</button>
            </div>
          </form>
          {domicileExige(f) && (
            <form action={confirmerDomicile} className="mt-4 rounded-xl bg-ecume p-4">
              <input type="hidden" name="family_id" value={f.id} />
              <h3 className="text-xl">Justificatif de domicile</h3>
              <p className="mt-1">{f.domicile_valide ? "Validé : les inscriptions peuvent être validées." : "Pas encore validé : les inscriptions de cette famille restent bloquées."}</p>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-3"><input type="checkbox" name="valide" defaultChecked={f.domicile_valide} className="h-5 w-5 accent-bleu-fonce" /><span>J&apos;ai vu le justificatif de domicile (remis en main propre)</span></label>
                <button className="btn btn-contour">Enregistrer</button>
              </div>
            </form>
          )}
          <h3 className="mt-5 text-xl">Élèves</h3>
          <ul className="mt-2 space-y-1">
            {c.membres.map((m) => (
              <li key={m.id}>{m.prenom} {m.nom}, {estAdulte(m.date_naissance) ? "adulte" : "enfant"}, né(e) le {dateLongue(m.date_naissance)}{m.classe ? `, ${m.classe}` : ""}</li>
            ))}
            {c.membres.length === 0 && <li className="text-galet">Aucun élève enregistré.</li>}
          </ul>
        </div>

        <div className="carte">
          <h2 className="text-2xl">Compte de la saison</h2>
          {!d || d.lignes.length === 0 ? (
            <p className="mt-3 text-galet">Aucune inscription validée.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {d.lignes.map((l) => (
                <li key={l.id} className="flex justify-between gap-4"><span>{l.membreNom} : {l.libelle}{l.detail && <span className="block text-sm text-galet">{l.detail}</span>}</span><span className="whitespace-nowrap">{formatEuros(l.montantCents)}</span></li>
              ))}
              <li className="flex justify-between"><span>Adhésion</span><span>{formatEuros(d.adhesion_cents)}</span></li>
              {d.reduction_cents > 0 && <li className="flex justify-between"><span>Réduction{d.reduction_motif ? ` (${d.reduction_motif})` : ""}</span><span>− {formatEuros(d.reduction_cents)}</span></li>}
            </ul>
          )}
          <dl className="mt-4 space-y-1.5 border-t border-brume pt-4">
            <div className="flex justify-between font-semibold"><dt>Total dû</dt><dd>{formatEuros(d?.total_cents ?? 0)}</dd></div>
            <div className="flex justify-between"><dt>Réglé</dt><dd>{formatEuros(c.payeCents)}</dd></div>
            <div className="flex justify-between text-lg font-semibold text-bleu-fonce"><dt>Reste</dt><dd>{formatEuros(c.resteCents)}</dd></div>
            <div className="flex justify-between text-galet"><dt>Mode de règlement</dt><dd>{d?.plan === "4x" ? "en plusieurs fois" : d?.plan === "1x" ? "en une fois" : "pas encore choisi"}</dd></div>
          </dl>
          <form action={appliquerReduction} className="mt-5 grid gap-3 border-t border-brume pt-5 sm:grid-cols-[8rem_1fr_auto] sm:items-end">
            <input type="hidden" name="family_id" value={f.id} />
            <div><label htmlFor="r_montant" className="etiquette">Autre réduction (€)</label><input id="r_montant" name="montant" inputMode="decimal" defaultValue={d?.reduction_cents ? d.reduction_cents / 100 : ""} className="champ" /></div>
            <div><label htmlFor="r_motif" className="etiquette">Motif</label><input id="r_motif" name="motif" defaultValue={d?.reduction_motif ?? ""} placeholder="Geste du bureau" className="champ" /></div>
            <button className="btn btn-contour btn-petit">Appliquer</button>
          </form>
        </div>
      </div>

      <div className="carte mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl">Justificatifs</h2>
          {docs.some((x) => x.statut === "a_verifier") && <Link href="/admin/documents" className="btn btn-bouee">Vérifier les documents déposés</Link>}
        </div>
        <ul className="mt-3 divide-y divide-brume">
          {manquants.map((t) => (
            <li key={t} className="flex items-center justify-between gap-3 py-2.5"><span>{TYPES_DOCUMENT[t].titre}</span><span className="pastille pastille-non">Pas encore déposé</span></li>
          ))}
          {docs.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
              <span>{TYPES_DOCUMENT[x.type].titre}<span className="block text-base text-galet">déposé le {dateCourte(x.created_at)}{x.motif_refus ? `, refusé : ${x.motif_refus}` : ""}</span></span>
              <span className="flex items-center gap-4">
                <a href={`/admin/documents/${x.id}`} target="_blank" rel="noopener" className="lien">Ouvrir</a>
                <span className={`pastille ${x.statut === "valide" ? "pastille-ok" : x.statut === "refuse" ? "pastille-non" : "pastille-attente"}`}>{STATUTS_DOCUMENT[x.statut]}</span>
              </span>
            </li>
          ))}
          {docs.length === 0 && manquants.length === 0 && <li className="py-2 text-galet">Aucun justificatif attendu ni déposé.</li>}
        </ul>
      </div>

      <div className="carte mt-6 overflow-x-auto">
        <h2 className="text-2xl">Inscriptions</h2>
        <table className="tableau mt-3">
          <thead><tr><th>Élève</th><th>Cours</th><th>Site</th><th>Professeur</th><th>Suivi</th></tr></thead>
          <tbody>
            {c.inscriptions.map((e) => (
              <tr key={e.id}>
                <td>{nomEleve(c.membres.find((m) => m.id === e.member_id))}</td>
                <td>{libelleInscription(e)}</td>
                <td>{e.site}</td>
                <td>{e.professeur ?? ""}</td>
                <td><Link href={`/admin/inscriptions?statut=${e.statut}`}><Statut statut={e.statut} /></Link></td>
              </tr>
            ))}
            {c.inscriptions.length === 0 && <tr><td colSpan={5} className="text-galet">Aucune demande.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="carte">
          <h2 className="text-2xl">Échéancier</h2>
          <ul className="mt-3 divide-y divide-brume">
            {c.echeances.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
                <span>{e.libelle}<span className="block text-sm text-galet">{e.statut === "payee" ? `réglée le ${dateCourte(e.paid_at)}` : `prévue le ${dateCourte(e.due_date)}`}{e.derniere_erreur ? `, prélèvement refusé : ${e.derniere_erreur}` : ""}</span></span>
                <span className="flex items-center gap-3"><strong>{formatEuros(e.amount_cents)}</strong><span className={`pastille ${e.statut === "payee" ? "pastille-ok" : e.due_date < jour ? "pastille-non" : "pastille-attente"}`}>{e.statut === "payee" ? "Réglée" : e.due_date < jour ? "En retard" : "À venir"}</span></span>
              </li>
            ))}
            {c.echeances.length === 0 && <li className="py-2 text-galet">La famille n&apos;a pas encore choisi son mode de règlement.</li>}
          </ul>

          <h3 className="mt-6 text-xl">Paiements reçus</h3>
          <ul className="mt-2 divide-y divide-brume">
            {c.paiements.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                <span>{dateCourte(p.received_at)}, {METHODES[p.methode]}{p.note ? <span className="block text-sm text-galet">{p.note}</span> : null}</span>
                <span className="flex items-center gap-3">
                  <strong>{formatEuros(p.amount_cents)}</strong>
                  {!p.stripe_payment_intent_id && (
                    <form action={supprimerPaiement}><input type="hidden" name="family_id" value={f.id} /><input type="hidden" name="id" value={p.id} /><Confirmer question="Supprimer ce paiement ? Le reste dû de la famille sera recalculé." className="lien text-base">Supprimer</Confirmer></form>
                  )}
                </span>
              </li>
            ))}
            {c.paiements.length === 0 && <li className="py-2 text-galet">Aucun paiement.</li>}
          </ul>
        </div>

        <form id="reglement" action={saisirPaiement} className="carte scroll-mt-6 space-y-4 self-start border-2 border-bleu">
          <h2 className="text-2xl">Enregistrer un règlement remis au bureau</h2>
          <p className="text-galet">Chèque, espèces, Pass Culture, Pass Jeunes, Chèques-Vacances, virement. Le reste dû est réparti sur les échéances restantes.</p>
          <input type="hidden" name="family_id" value={f.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="pm" className="etiquette">Montant (€)</label><input id="pm" name="montant" required inputMode="decimal" className="champ" /></div>
            <div>
              <label htmlFor="pmode" className="etiquette">Mode</label>
              <select id="pmode" name="methode" required defaultValue="cheque" className="champ">
                {(Object.keys(METHODES) as Methode[]).filter((m) => m !== "carte").map((m) => <option key={m} value={m}>{METHODES[m]}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="pech" className="etiquette">Solde une échéance précise (facultatif)</label>
            <select id="pech" name="echeance" defaultValue="" className="champ">
              <option value="">Non, déduire du reste dû</option>
              {ouvertes.map((e) => <option key={e.id} value={e.id}>{e.libelle}, {dateCourte(e.due_date)}, {formatEuros(e.amount_cents)}</option>)}
            </select>
          </div>
          <div><label htmlFor="pnote" className="etiquette">Note (n° de chèque, banque)</label><input id="pnote" name="note" className="champ" /></div>
          <label className="flex items-start gap-3"><input type="checkbox" name="prevenir" defaultChecked className="mt-1 h-4 w-4 accent-bleu-fonce" /><span>Envoyer un reçu par e-mail à la famille</span></label>
          <button className="btn btn-bleu text-lg">Enregistrer le règlement</button>
        </form>
      </div>

      <div className="carte mt-6 overflow-x-auto">
        <h2 className="text-2xl">Derniers e-mails envoyés</h2>
        <table className="tableau mt-3">
          <tbody>
            {(mails ?? []).map((m) => (
              <tr key={m.id}><td className="whitespace-nowrap">{dateCourte(m.created_at)}</td><td>{m.subject}</td><td>{m.statut === "envoye" ? <span className="pastille pastille-ok">Envoyé ({m.provider})</span> : <span className="pastille pastille-non">Échec</span>}</td></tr>
            ))}
            {(mails ?? []).length === 0 && <tr><td className="text-galet">Aucun e-mail.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
