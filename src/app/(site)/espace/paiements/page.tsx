import { arreterPrelevement, reglerAvecPlan, reglerEcheance } from "@/actions/famille";
import Message from "@/components/Message";
import { exigerFamille } from "@/lib/auth";
import { aujourdhui, dateLongue } from "@/lib/dates";
import { chargerCompte } from "@/lib/dossier";
import { construireEcheancier, formatEuros } from "@/lib/pricing";
import { stripeConfigure } from "@/lib/stripe";
import { METHODES } from "@/lib/types";

export default async function Paiements({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string; paiement?: string }> }) {
  const sp = await searchParams;
  const { famille } = await exigerFamille();
  const c = await chargerCompte(famille.id);
  const d = c.dossier;
  const jour = aujourdhui();
  const ouvertes = c.echeances.filter((e) => e.statut === "a_payer" && e.amount_cents > 0);
  const entame = c.echeances.some((e) => e.statut === "payee");
  const choixOuvert = c.resteCents > 0 && !entame;
  const enLigne = stripeConfigure();
  const plusieurs = construireEcheancier(c.resteCents, "4x", jour);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-6">
        <Message ok={sp.ok ?? (sp.paiement === "recu" ? "Paiement reçu, merci. Un e-mail de confirmation vient de partir." : undefined)} erreur={sp.erreur ?? (sp.paiement === "abandonne" ? "Le paiement n'a pas été finalisé. Rien n'a été débité." : undefined)} />

        {!d || d.total_cents === 0 ? (
          <p className="carte text-galet">Rien à régler pour l&apos;instant. Le paiement s&apos;ouvre dès qu&apos;une inscription est validée par le bureau : vous recevez alors un e-mail.</p>
        ) : c.resteCents === 0 ? (
          <div className="rounded-2xl bg-bleu p-8 text-white">
            <h2 className="text-3xl">Votre saison est entièrement réglée</h2>
            <p className="mt-2 text-white/95">Merci, et bonne musique.</p>
          </div>
        ) : (
          <>
            {!enLigne && <p className="rounded-xl bg-[#fdf0c8] p-4">Le paiement en ligne n&apos;est pas encore ouvert. Vous pouvez régler par chèque ou en espèces lors des permanences.</p>}

            {choixOuvert && (
              <div className="carte">
                <h2 className="text-3xl">Comment souhaitez-vous régler ?</h2>
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  <form action={reglerAvecPlan} className="flex flex-col rounded-xl border border-brume p-5">
                    <input type="hidden" name="plan" value="1x" />
                    <h3 className="text-2xl">En une fois</h3>
                    <p className="mt-2 font-display text-4xl text-bleu-fonce">{formatEuros(c.resteCents)}</p>
                    <p className="mt-2 flex-1 text-galet">Par carte, aujourd&apos;hui.</p>
                    <button disabled={!enLigne} className="btn btn-bouee mt-5">Régler {formatEuros(c.resteCents)}</button>
                  </form>
                  {plusieurs.length > 1 && (
                    <form action={reglerAvecPlan} className="flex flex-col rounded-xl border border-brume p-5">
                      <input type="hidden" name="plan" value="4x" />
                      <h3 className="text-2xl">En {plusieurs.length} fois</h3>
                      <ul className="mt-3 flex-1 space-y-1">
                        {plusieurs.map((e, k) => (
                          <li key={e.date} className="flex justify-between gap-3">
                            <span>{k === 0 ? "Aujourd'hui" : dateLongue(e.date)}</span>
                            <strong>{formatEuros(e.montantCents)}</strong>
                          </li>
                        ))}
                      </ul>
                      <label className="mt-4 flex items-start gap-3 text-sm">
                        <input type="checkbox" name="prelevement" defaultChecked className="mt-0.5 h-4 w-4 accent-bleu-fonce" />
                        <span>J&apos;autorise le prélèvement automatique des échéances suivantes sur cette carte. Vous pouvez l&apos;arrêter à tout moment.</span>
                      </label>
                      <button disabled={!enLigne} className="btn btn-bouee mt-5">Régler la 1re échéance : {formatEuros(plusieurs[0].montantCents)}</button>
                    </form>
                  )}
                </div>
                <p className="aide mt-4">Paiement sécurisé par Stripe. L&apos;association ne voit pas votre numéro de carte.</p>
              </div>
            )}

            {c.echeances.length > 0 && (
              <div className="carte">
                <h2 className="text-3xl">Mon échéancier</h2>
                <ul className="mt-4 divide-y divide-brume">
                  {c.echeances.map((e) => {
                    const retard = e.statut === "a_payer" && e.due_date < jour;
                    return (
                      <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <span>
                          <strong>{e.libelle}</strong>
                          <span className="block text-sm text-galet">
                            {e.statut === "payee" ? `Réglée le ${dateLongue(e.paid_at)}` : `À régler le ${dateLongue(e.due_date)}`}
                          </span>
                          {e.statut === "a_payer" && e.derniere_erreur && <span className="block text-sm text-alerte">Le prélèvement automatique n&apos;a pas abouti.</span>}
                        </span>
                        <span className="flex items-center gap-3">
                          <strong>{formatEuros(e.amount_cents)}</strong>
                          <span className={`pastille ${e.statut === "payee" ? "pastille-ok" : retard ? "pastille-non" : "pastille-attente"}`}>
                            {e.statut === "payee" ? "Réglée" : retard ? "En retard" : "À venir"}
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {ouvertes.length > 0 && entame && (
                  <div className="mt-5 flex flex-wrap gap-3">
                    <form action={reglerEcheance}><button disabled={!enLigne} className="btn btn-bouee">Régler la prochaine échéance : {formatEuros(ouvertes[0].amount_cents)}</button></form>
                    {ouvertes.length > 1 && (
                      <form action={reglerEcheance}><input type="hidden" name="tout" value="1" /><button disabled={!enLigne} className="btn btn-contour">Tout solder : {formatEuros(c.resteCents)}</button></form>
                    )}
                  </div>
                )}
              </div>
            )}

            {ouvertes.length > 0 && entame && (
              <div className="carte">
                <h2 className="text-2xl">Prélèvement automatique</h2>
                {famille.stripe_payment_method_id ? (
                  <>
                    <p className="mt-2">Actif : chaque échéance est prélevée sur votre carte à sa date. Vous recevez un rappel cinq jours avant.</p>
                    <form action={arreterPrelevement} className="mt-4"><button className="btn btn-contour btn-petit">Arrêter le prélèvement automatique</button></form>
                  </>
                ) : (
                  <p className="mt-2 text-galet">Inactif : vous réglez chaque échéance vous-même, ici, à sa date. Nous vous envoyons un rappel cinq jours avant.</p>
                )}
              </div>
            )}
          </>
        )}

        {c.paiements.length > 0 && (
          <div className="carte overflow-x-auto">
            <h2 className="text-3xl">Paiements reçus</h2>
            <table className="tableau mt-4">
              <thead><tr><th>Date</th><th>Mode</th><th>Montant</th></tr></thead>
              <tbody>
                {c.paiements.map((p) => (
                  <tr key={p.id}><td>{dateLongue(p.received_at)}</td><td>{METHODES[p.methode]}</td><td>{formatEuros(p.amount_cents)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {d && d.total_cents > 0 && (
        <aside className="self-start rounded-2xl bg-white p-6">
          <h2 className="text-2xl">Détail de la saison</h2>
          <ul className="mt-4 space-y-3">
            {d.lignes.map((l) => (
              <li key={l.id} className="flex justify-between gap-4">
                <span>{l.membreNom} : {l.libelle}{l.detail && <span className="block text-sm text-galet">{l.detail}</span>}</span>
                <span className="whitespace-nowrap">{formatEuros(l.montantCents)}</span>
              </li>
            ))}
            <li className="flex justify-between gap-4"><span>Adhésion annuelle de la famille</span><span>{formatEuros(d.adhesion_cents)}</span></li>
            {d.reduction_cents > 0 && (
              <li className="flex justify-between gap-4"><span>Réduction{d.reduction_motif ? ` (${d.reduction_motif})` : ""}</span><span className="whitespace-nowrap">− {formatEuros(d.reduction_cents)}</span></li>
            )}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-brume pt-4">
            <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{formatEuros(d.total_cents)}</dd></div>
            <div className="flex justify-between"><dt>Déjà réglé</dt><dd>{formatEuros(c.payeCents)}</dd></div>
            <div className="flex justify-between text-lg font-semibold text-bleu-fonce"><dt>Reste à régler</dt><dd>{formatEuros(c.resteCents)}</dd></div>
          </dl>
        </aside>
      )}
    </div>
  );
}
