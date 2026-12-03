import "server-only";
import { SITE_URL } from "./config";
import { ajouterJours, aujourdhui, ecartJours } from "./dates";
import { SAISON } from "./pricing";
import { db } from "./supabase/admin";
import { envoyer } from "./mail/send";
import { courriels } from "./mail/templates";
import { preleverEcheance, stripeConfigure } from "./stripe";
import type { Dossier, Family, Installment } from "./types";

/** Lien d'activation pour un compte déjà créé mais pas encore confirmé. */
export async function lienActivation(email: string): Promise<string | null> {
  const { data, error } = await db().auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data.properties?.hashed_token) return null;
  return `${SITE_URL}/auth/confirmer?jeton=${data.properties.hashed_token}&type=magiclink`;
}

/**
 * Passage quotidien : prélèvements automatiques, rappels d'échéance, relances
 * des impayés et des comptes non activés. Chaque message porte une clé unique :
 * relancer deux fois le même jour n'envoie rien en double.
 */
export async function passageQuotidien() {
  const s = db();
  const jour = aujourdhui();
  const bilan = { preleves: 0, echecs: 0, rappels: 0, relances: 0, comptes: 0, reglements: 0 };

  const { data: ech } = await s
    .from("installments")
    .select("*")
    .eq("statut", "a_payer")
    .lte("due_date", ajouterJours(jour, 5));
  const echeances = (ech as Installment[]) ?? [];
  const ids = [...new Set(echeances.map((e) => e.family_id))];
  const { data: fam } = ids.length
    ? await s.from("families").select("*").in("id", ids)
    : { data: [] };
  const familles = new Map(((fam as Family[]) ?? []).map((f) => [f.id, f]));

  for (const e of echeances) {
    const f = familles.get(e.family_id);
    if (!f || e.amount_cents <= 0) continue;
    const retard = ecartJours(e.due_date, jour); // négatif = à venir
    const carte = Boolean(f.stripe_payment_method_id);

    if (retard < 0) {
      const m = courriels.echeanceAVenir(e.amount_cents, e.due_date, carte);
      const r = await envoyer({
        ...m,
        to: f.email,
        kind: "echeance_a_venir",
        familyId: f.id,
        dedupeKey: `avenir-${e.id}`,
      });
      if (!r.dejaEnvoye) bilan.rappels++;
      continue;
    }

    if (carte && e.tentatives === 0 && stripeConfigure()) {
      if (await preleverEcheance(e, f)) bilan.preleves++;
      else bilan.echecs++;
      continue;
    }

    const rang = retard >= 20 ? 3 : retard >= 10 ? 2 : retard >= 3 ? 1 : 0;
    if (rang === 0) continue;
    const m = courriels.relanceEcheance(e.amount_cents, e.due_date, rang);
    const r = await envoyer({
      ...m,
      to: f.email,
      kind: "relance_echeance",
      familyId: f.id,
      dedupeKey: `retard-${e.id}-${rang}`,
    });
    if (!r.dejaEnvoye) bilan.relances++;
  }

  // Inscriptions validées mais aucun mode de règlement choisi.
  const { data: dos } = await s
    .from("dossiers")
    .select("*")
    .eq("saison", SAISON.id)
    .is("plan", null)
    .gt("total_cents", 0);
  for (const d of (dos as Dossier[]) ?? []) {
    const attente = ecartJours(d.updated_at.slice(0, 10), jour);
    const rang = attente >= 12 ? 2 : attente >= 4 ? 1 : 0;
    if (rang === 0) continue;
    const { data: paies } = await s.from("payments").select("amount_cents").eq("dossier_id", d.id);
    const paye = (paies ?? []).reduce((t, p) => t + (p.amount_cents as number), 0);
    if (paye >= d.total_cents) continue;
    const { data: f } = await s.from("families").select("*").eq("id", d.family_id).single();
    if (!f) continue;
    const m = courriels.relanceReglement(d.total_cents - paye, d.lignes);
    const r = await envoyer({
      ...m,
      to: (f as Family).email,
      kind: "relance_reglement",
      familyId: d.family_id,
      dedupeKey: `reglement-${d.id}-${rang}`,
    });
    if (!r.dejaEnvoye) bilan.reglements++;
  }

  // Comptes créés depuis plus de deux jours et jamais activés : une relance.
  const { data: liste } = await s.auth.admin.listUsers({ page: 1, perPage: 1000 });
  for (const u of liste?.users ?? []) {
    if (u.email_confirmed_at || !u.email) continue;
    const age = ecartJours(u.created_at.slice(0, 10), jour);
    if (age < 2 || age > 30) continue;
    const url = await lienActivation(u.email);
    if (!url) continue;
    const m = courriels.relanceConfirmation(url);
    const r = await envoyer({
      ...m,
      to: u.email,
      kind: "relance_confirmation",
      dedupeKey: `activation-${u.id}`,
    });
    if (!r.dejaEnvoye) bilan.comptes++;
  }

  return bilan;
}
