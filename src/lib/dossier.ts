import "server-only";
import { db } from "./supabase/admin";
import { ajouterJours, aujourdhui } from "./dates";
import {
  ACTIVITES,
  SAISON,
  calculerDevis,
  construireEcheancier,
  repartir,
  type ItemDevis,
  type Plan,
  type Quotient,
} from "./pricing";
import { envoyer } from "./mail/send";
import { courriels } from "./mail/templates";
import {
  METHODES,
  type Dossier,
  type Enrollment,
  type Family,
  type Installment,
  type Member,
  type Methode,
  type Payment,
} from "./types";

export type Compte = {
  famille: Family;
  membres: Member[];
  inscriptions: Enrollment[];
  dossier: Dossier | null;
  echeances: Installment[];
  paiements: Payment[];
  payeCents: number;
  resteCents: number;
};

export function nomEleve(m: Member | undefined): string {
  return m ? `${m.prenom} ${m.nom}` : "Élève";
}

export function libelleInscription(e: Pick<Enrollment, "activite" | "instrument">): string {
  const a = ACTIVITES[e.activite]?.titre ?? e.activite;
  return e.instrument ? `${a} (${e.instrument})` : a;
}

/** Quotient familial à appliquer : seulement une fois vérifié par le bureau. */
export function quotientDe(f: Family): Quotient {
  return { commune: f.commune, quotient: f.quotient_valide ? f.quotient_familial : null };
}

export function itemsDevis(inscriptions: Enrollment[], membres: Member[]): ItemDevis[] {
  return inscriptions.map((e) => {
    const m = membres.find((x) => x.id === e.member_id);
    return {
      id: e.id,
      membreId: e.member_id,
      membreNom: nomEleve(m),
      dateNaissance: m?.date_naissance,
      activite: e.activite,
      instrument: e.instrument,
      prixForceCents: e.prix_force_cents,
    };
  });
}

/** Tout ce qu'il faut pour afficher le compte d'une famille sur la saison en cours. */
export async function chargerCompte(familyId: string): Promise<Compte> {
  const s = db();
  const [f, m, e, d] = await Promise.all([
    s.from("families").select("*").eq("id", familyId).single(),
    s.from("members").select("*").eq("family_id", familyId).order("date_naissance"),
    s
      .from("enrollments")
      .select("*")
      .eq("family_id", familyId)
      .eq("saison", SAISON.id)
      .order("created_at"),
    s.from("dossiers").select("*").eq("family_id", familyId).eq("saison", SAISON.id).maybeSingle(),
  ]);
  if (f.error) throw new Error(f.error.message);
  const dossier = (d.data as Dossier | null) ?? null;
  let echeances: Installment[] = [];
  let paiements: Payment[] = [];
  if (dossier) {
    const [i, p] = await Promise.all([
      s.from("installments").select("*").eq("dossier_id", dossier.id).order("due_date"),
      s.from("payments").select("*").eq("dossier_id", dossier.id).order("received_at"),
    ]);
    echeances = ((i.data as Installment[]) ?? []).filter((x) => x.statut !== "annulee");
    paiements = (p.data as Payment[]) ?? [];
  }
  const payeCents = paiements.reduce((t, p) => t + p.amount_cents, 0);
  return {
    famille: f.data as Family,
    membres: (m.data as Member[]) ?? [],
    inscriptions: (e.data as Enrollment[]) ?? [],
    dossier,
    echeances,
    paiements,
    payeCents,
    resteCents: Math.max(0, (dossier?.total_cents ?? 0) - payeCents),
  };
}

/**
 * Recalcule le dossier d'une famille à partir de ses inscriptions validées,
 * puis réaligne les échéances non réglées sur le reste dû.
 * À appeler après toute validation, réduction ou paiement.
 */
export async function synchroniserDossier(familyId: string): Promise<Compte> {
  const s = db();
  const c = await chargerCompte(familyId);
  const validees = c.inscriptions.filter((e) => e.statut === "validee");
  const devis = calculerDevis(
    c.famille.zone ?? "D",
    itemsDevis(validees, c.membres),
    c.dossier?.reduction_cents ?? 0,
    quotientDe(c.famille)
  );

  if (!c.dossier && validees.length === 0) return c;

  const { data: dossier, error } = await s
    .from("dossiers")
    .upsert(
      {
        family_id: familyId,
        saison: SAISON.id,
        lignes: devis.lignes,
        adhesion_cents: devis.adhesionCents,
        total_cents: devis.totalCents,
        updated_at:
          c.dossier && c.dossier.total_cents === devis.totalCents
            ? c.dossier.updated_at
            : new Date().toISOString(),
      },
      { onConflict: "family_id,saison" }
    )
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  const reste = Math.max(0, devis.totalCents - c.payeCents);
  const ouvertes = c.echeances.filter((x) => x.statut === "a_payer");

  if (dossier.plan) {
    if (reste === 0) {
      if (ouvertes.length)
        await s
          .from("installments")
          .update({ statut: "annulee" })
          .in("id", ouvertes.map((x) => x.id));
    } else if (ouvertes.length === 0) {
      // Le dû a augmenté après un échéancier soldé (nouvelle inscription validée).
      await s.from("installments").insert({
        dossier_id: dossier.id,
        family_id: familyId,
        libelle: "Complément",
        due_date: ajouterJours(aujourdhui(), 15),
        amount_cents: reste,
      });
    } else if (ouvertes.reduce((t, x) => t + x.amount_cents, 0) !== reste) {
      const parts = repartir(reste, ouvertes.length);
      await Promise.all(
        ouvertes.map((x, k) =>
          s.from("installments").update({ amount_cents: parts[k] }).eq("id", x.id)
        )
      );
    }
  }
  return chargerCompte(familyId);
}

/** La famille choisit de régler en une fois ou en plusieurs échéances. */
export async function choisirPlan(familyId: string, plan: Plan): Promise<Compte> {
  const s = db();
  const c = await synchroniserDossier(familyId);
  if (!c.dossier || c.resteCents <= 0) return c;
  if (c.echeances.some((x) => x.statut === "payee")) return c; // échéancier entamé : figé
  await s.from("installments").delete().eq("dossier_id", c.dossier.id).eq("statut", "a_payer");
  const prevues = construireEcheancier(c.resteCents, plan, aujourdhui());
  await s.from("installments").insert(
    prevues.map((p) => ({
      dossier_id: c.dossier!.id,
      family_id: familyId,
      libelle: p.libelle,
      due_date: p.date,
      amount_cents: p.montantCents,
    }))
  );
  await s.from("dossiers").update({ plan }).eq("id", c.dossier.id);
  return chargerCompte(familyId);
}

/**
 * Enregistre un paiement (carte via Stripe, ou chèque, espèces, Pass Jeunes…
 * saisi par le bureau). Renvoie false si ce paiement Stripe est déjà connu.
 */
export async function enregistrerPaiement(p: {
  familyId: string;
  amountCents: number;
  methode: Methode;
  installmentIds?: string[];
  stripePaymentIntentId?: string;
  note?: string;
  recordedBy?: string;
  sansEmail?: boolean;
}): Promise<boolean> {
  const s = db();
  let c = await synchroniserDossier(p.familyId);
  if (!c.dossier) {
    // Paiement reçu avant toute validation : on ouvre le dossier.
    const { error } = await s
      .from("dossiers")
      .insert({ family_id: p.familyId, saison: SAISON.id });
    if (error) throw new Error(error.message);
    c = await chargerCompte(p.familyId);
  }
  const ids = p.installmentIds ?? [];
  const { error } = await s.from("payments").insert({
    dossier_id: c.dossier!.id,
    family_id: p.familyId,
    installment_id: ids.length === 1 ? ids[0] : null,
    amount_cents: p.amountCents,
    methode: p.methode,
    stripe_payment_intent_id: p.stripePaymentIntentId ?? null,
    note: p.note ?? null,
    recorded_by: p.recordedBy ?? null,
  });
  if (error) {
    if (error.code === "23505") return false; // déjà enregistré (webhook rejoué)
    throw new Error(error.message);
  }
  if (ids.length)
    await s
      .from("installments")
      .update({ statut: "payee", paid_at: new Date().toISOString(), derniere_erreur: null })
      .in("id", ids)
      .eq("family_id", p.familyId);

  const apres = await synchroniserDossier(p.familyId);
  if (!p.sansEmail) {
    const mail = courriels.paiementRecu(p.amountCents, METHODES[p.methode], apres.resteCents);
    await envoyer({ ...mail, to: apres.famille.email, kind: "paiement_recu", familyId: p.familyId });
  }
  return true;
}
