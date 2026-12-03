import "server-only";
import Stripe from "stripe";
import { SITE_URL, STRIPE_SECRET_KEY } from "./config";
import { db } from "./supabase/admin";
import { enregistrerPaiement } from "./dossier";
import { envoyer } from "./mail/send";
import { courriels } from "./mail/templates";
import type { Family, Installment } from "./types";

let stripe: Stripe | null = null;

export function stripeConfigure(): boolean {
  return Boolean(STRIPE_SECRET_KEY);
}

export function getStripe(): Stripe {
  if (!STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY manquante");
  stripe ??= new Stripe(STRIPE_SECRET_KEY);
  return stripe;
}

async function assurerClient(famille: Family): Promise<string> {
  if (famille.stripe_customer_id) return famille.stripe_customer_id;
  const client = await getStripe().customers.create({
    email: famille.email,
    name: [famille.prenom, famille.nom].filter(Boolean).join(" ") || undefined,
    metadata: { family_id: famille.id },
  });
  await db().from("families").update({ stripe_customer_id: client.id }).eq("id", famille.id);
  return client.id;
}

/**
 * Ouvre une page de paiement Stripe pour une ou plusieurs échéances.
 * `memoriserCarte` : la famille accepte que les échéances suivantes soient
 * prélevées automatiquement sur cette carte.
 */
export async function creerPagePaiement(
  famille: Family,
  echeances: Installment[],
  memoriserCarte: boolean
): Promise<string> {
  const customer = await assurerClient(famille);
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer,
    locale: "fr",
    line_items: echeances.map((e) => ({
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: e.amount_cents,
        product_data: { name: `Les Notes d'Émeraude — ${e.libelle}` },
      },
    })),
    payment_intent_data: {
      description: "Les Notes d'Émeraude — saison musicale",
      metadata: { family_id: famille.id, installment_ids: echeances.map((e) => e.id).join(",") },
      ...(memoriserCarte ? { setup_future_usage: "off_session" as const } : {}),
    },
    success_url: `${SITE_URL}/espace/paiements/retour?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${SITE_URL}/espace/paiements?paiement=abandonne`,
  });
  if (!session.url) throw new Error("Stripe n'a pas renvoyé d'adresse de paiement");
  return session.url;
}

/** Appelé par le webhook (et par le prélèvement automatique) quand un paiement aboutit. */
export async function traiterPaiementReussi(pi: Stripe.PaymentIntent): Promise<void> {
  const familyId = pi.metadata?.family_id;
  if (!familyId) return; // paiement étranger au site
  const ids = (pi.metadata.installment_ids ?? "").split(",").filter(Boolean);
  await enregistrerPaiement({
    familyId,
    amountCents: pi.amount_received || pi.amount,
    methode: "carte",
    installmentIds: ids,
    stripePaymentIntentId: pi.id,
  });
  if (pi.setup_future_usage === "off_session" && pi.payment_method) {
    const pm = typeof pi.payment_method === "string" ? pi.payment_method : pi.payment_method.id;
    await db().from("families").update({ stripe_payment_method_id: pm }).eq("id", familyId);
  }
}

/** Note l'échec d'un prélèvement automatique et prévient la famille. */
export async function noterEchecPrelevement(
  echeance: Installment,
  famille: Family,
  raison: string
): Promise<void> {
  await db()
    .from("installments")
    .update({ tentatives: echeance.tentatives + 1, derniere_erreur: raison.slice(0, 300) })
    .eq("id", echeance.id);
  const mail = courriels.echecPrelevement(echeance.amount_cents, echeance.due_date);
  await envoyer({
    ...mail,
    to: famille.email,
    kind: "echec_prelevement",
    familyId: famille.id,
    dedupeKey: `echec-${echeance.id}`,
  });
}

/**
 * Prélève une échéance sur la carte enregistrée, sans la famille (off-session).
 * Une seule tentative automatique par échéance : en cas de refus, la famille
 * règle elle-même depuis son espace.
 */
export async function preleverEcheance(echeance: Installment, famille: Family): Promise<boolean> {
  if (!famille.stripe_customer_id || !famille.stripe_payment_method_id) return false;
  try {
    const pi = await getStripe().paymentIntents.create(
      {
        amount: echeance.amount_cents,
        currency: "eur",
        customer: famille.stripe_customer_id,
        payment_method: famille.stripe_payment_method_id,
        off_session: true,
        confirm: true,
        description: `Les Notes d'Émeraude — ${echeance.libelle}`,
        metadata: { family_id: famille.id, installment_ids: echeance.id, automatique: "1" },
      },
      { idempotencyKey: `echeance-${echeance.id}-${echeance.tentatives}` }
    );
    if (pi.status === "succeeded") {
      await traiterPaiementReussi(pi);
      return true;
    }
    await noterEchecPrelevement(echeance, famille, `Paiement ${pi.status}`);
    return false;
  } catch (e) {
    await noterEchecPrelevement(echeance, famille, e instanceof Error ? e.message : String(e));
    return false;
  }
}
