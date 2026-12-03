"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerAdmin } from "@/lib/auth";
import { enregistrerPaiement, libelleInscription, synchroniserDossier } from "@/lib/dossier";
import { TYPES_DOCUMENT, domicileEnRegle, type DocumentFamille } from "@/lib/documents";
import { envoyer } from "@/lib/mail/send";
import { courriels } from "@/lib/mail/templates";
import { SAISON } from "@/lib/pricing";
import { passageQuotidien } from "@/lib/relances";
import { db } from "@/lib/supabase/admin";
import { METHODES, type Enrollment, type Family, type Methode, type StatutInscription } from "@/lib/types";

const q = (chemin: string, cle: "ok" | "erreur", message: string) =>
  redirect(`${chemin}${chemin.includes("?") ? "&" : "?"}${cle}=${encodeURIComponent(message)}`);
const txt = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").trim().slice(0, max);

/** « 12,50 » ou « 12.5 » → 1250 ; null si vide ou invalide. */
function centimes(v: string): number | null {
  if (!v) return null;
  const n = Number(v.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}

function retour(f: FormData, defaut: string): string {
  const r = txt(f, "retour");
  return r.startsWith("/admin") ? r : defaut;
}

/** Valide, refuse ou met en attente une demande ; fixe le professeur et le tarif. */
export async function deciderInscription(formData: FormData) {
  await exigerAdmin();
  const id = txt(formData, "id");
  const vers = retour(formData, "/admin/inscriptions");
  const statut = txt(formData, "statut") as StatutInscription;
  if (!["en_attente", "validee", "liste_attente", "refusee", "annulee"].includes(statut))
    q(vers, "erreur", "Décision inconnue.");
  const { data: avant } = await db().from("enrollments").select("*").eq("id", id).single();
  if (!avant) q(vers, "erreur", "Inscription introuvable.");
  const e = avant as Enrollment;
  if (statut === "validee" && e.statut !== "validee") {
    const { data: fam } = await db().from("families").select("*").eq("id", e.family_id).single();
    if (fam && !domicileEnRegle(fam as Family))
      q(vers, "erreur", "Validation impossible : le justificatif de domicile de cette famille n'est pas encore validé.");
  }
  const note = txt(formData, "note_admin", 600) || null;
  const { error } = await db()
    .from("enrollments")
    .update({
      statut,
      professeur: txt(formData, "professeur", 120) || null,
      prix_force_cents: centimes(txt(formData, "prix_force")),
      note_admin: note,
      decided_at: statut === e.statut ? e.decided_at : new Date().toISOString(),
    })
    .eq("id", id);
  if (error) q(vers, "erreur", "L'enregistrement a échoué.");

  const c = await synchroniserDossier(e.family_id);
  if (statut !== e.statut && (statut === "validee" || statut === "liste_attente" || statut === "refusee")) {
    const m = c.membres.find((x) => x.id === e.member_id);
    await envoyer({
      ...courriels.decision(m ? m.prenom : "votre élève", libelleInscription(e), statut, note),
      to: c.famille.email,
      kind: `decision_${statut}`,
      familyId: e.family_id,
    });
  }
  revalidatePath("/admin", "layout");
  q(vers, "ok", statut === e.statut ? "Inscription mise à jour." : "Décision enregistrée, la famille est prévenue par e-mail.");
}

export async function appliquerReduction(formData: FormData) {
  await exigerAdmin();
  const familyId = txt(formData, "family_id");
  const vers = `/admin/familles/${familyId}`;
  const cents = centimes(txt(formData, "montant")) ?? 0;
  const { error } = await db()
    .from("dossiers")
    .upsert(
      {
        family_id: familyId,
        saison: SAISON.id,
        reduction_cents: cents,
        reduction_motif: txt(formData, "motif", 120) || null,
      },
      { onConflict: "family_id,saison" }
    );
  if (error) q(vers, "erreur", "La réduction n'a pas pu être enregistrée.");
  await synchroniserDossier(familyId);
  revalidatePath("/admin", "layout");
  q(vers, "ok", "Réduction enregistrée, l'échéancier est recalculé.");
}

/** Le bureau a vu le courrier de la CAF : il confirme (ou corrige) le quotient. */
export async function verifierQuotient(formData: FormData) {
  await exigerAdmin();
  const familyId = txt(formData, "family_id");
  const vers = `/admin/familles/${familyId}`;
  const v = txt(formData, "quotient");
  const quotient = /^\d{1,5}$/.test(v) ? Number(v) : null;
  const { error } = await db()
    .from("families")
    .update({ quotient_familial: quotient, quotient_valide: quotient != null && formData.get("valide") === "on" })
    .eq("id", familyId);
  if (error) q(vers, "erreur", "Le quotient n'a pas pu être enregistré.");
  await synchroniserDossier(familyId);
  revalidatePath("/admin", "layout");
  q(vers, "ok", "Quotient familial enregistré, les tarifs et l'échéancier sont recalculés.");
}

/** Chèque, espèces, Pass Culture… remis au bureau. */
export async function saisirPaiement(formData: FormData) {
  const admin = await exigerAdmin();
  const familyId = txt(formData, "family_id");
  const vers = `/admin/familles/${familyId}`;
  const cents = centimes(txt(formData, "montant"));
  const methode = txt(formData, "methode") as Methode;
  if (!cents || !(methode in METHODES) || methode === "carte")
    q(vers, "erreur", "Indiquez un montant et un mode de règlement.");
  const echeance = txt(formData, "echeance");
  await enregistrerPaiement({
    familyId,
    amountCents: cents!,
    methode,
    installmentIds: echeance ? [echeance] : [],
    note: txt(formData, "note") || undefined,
    recordedBy: admin.id,
    sansEmail: formData.get("prevenir") !== "on",
  });
  revalidatePath("/admin", "layout");
  q(vers, "ok", "Paiement enregistré.");
}

/** Corrige une erreur de saisie : supprime un paiement saisi à la main. */
export async function supprimerPaiement(formData: FormData) {
  await exigerAdmin();
  const familyId = txt(formData, "family_id");
  const vers = `/admin/familles/${familyId}`;
  const { data: p } = await db().from("payments").select("*").eq("id", txt(formData, "id")).single();
  if (!p || p.stripe_payment_intent_id) q(vers, "erreur", "Un paiement par carte ne se supprime pas ici : remboursez-le depuis Stripe.");
  if (p.installment_id)
    await db().from("installments").update({ statut: "a_payer", paid_at: null }).eq("id", p.installment_id);
  await db().from("payments").delete().eq("id", p.id);
  await synchroniserDossier(familyId);
  revalidatePath("/admin", "layout");
  q(vers, "ok", "Paiement supprimé, l'échéancier est recalculé.");
}

export async function lancerRelances() {
  await exigerAdmin();
  const b = await passageQuotidien();
  revalidatePath("/admin", "layout");
  q(
    "/admin/paiements",
    "ok",
    `Passage effectué : ${b.preleves} prélèvement(s) réussi(s), ${b.echecs} échec(s), ${b.rappels} rappel(s) d'échéance, ${b.relances + b.reglements} relance(s) d'impayé, ${b.comptes} relance(s) de compte non activé.`
  );
}

export async function changerRole(formData: FormData) {
  const admin = await exigerAdmin();
  const email = txt(formData, "email").toLowerCase();
  const role = formData.get("role") === "admin" ? "admin" : "famille";
  // On cherche dans les comptes de connexion : un administrateur n'a pas forcément de famille.
  const { data: liste } = await db().auth.admin.listUsers({ page: 1, perPage: 1000 });
  const compte = liste?.users.find((u) => u.email?.toLowerCase() === email);
  if (!compte) q("/admin/reglages", "erreur", "Aucun compte avec cette adresse. La personne doit d'abord créer son compte sur le site.");
  if (compte!.id === admin.id && role !== "admin")
    q("/admin/reglages", "erreur", "Vous ne pouvez pas retirer vos propres droits.");
  await db().from("profiles").upsert({ id: compte!.id, role });
  revalidatePath("/admin/reglages");
  q("/admin/reglages", "ok", role === "admin" ? `${email} est maintenant administrateur.` : `${email} n'est plus administrateur.`);
}

export async function marquerTraite(formData: FormData) {
  await exigerAdmin();
  await db().from("contact_messages").update({ traite: true }).eq("id", txt(formData, "id"));
  revalidatePath("/admin/journal");
  redirect("/admin/journal");
}

/** Le bureau valide ou refuse un justificatif déposé par une famille. */
export async function deciderDocument(formData: FormData) {
  const admin = await exigerAdmin();
  const vers = retour(formData, "/admin/documents");
  const valide = formData.get("decision") === "valide";
  const motif = txt(formData, "motif", 300);
  const { data } = await db().from("documents").select("*").eq("id", txt(formData, "id")).single();
  if (!data) q(vers, "erreur", "Document introuvable.");
  const d = data as DocumentFamille;
  if (!valide && !motif) q(vers, "erreur", "Indiquez à la famille pourquoi le document est refusé.");

  // Courrier de la CAF : valider le document, c'est confirmer le quotient lu dessus.
  if (d.type === "quotient_familial" && valide) {
    const v = txt(formData, "quotient");
    if (!/^\d{1,5}$/.test(v)) q(vers, "erreur", "Recopiez le quotient familial lu sur le courrier avant de valider.");
    await db().from("families").update({ quotient_familial: Number(v), quotient_valide: true }).eq("id", d.family_id);
  }
  if (d.type === "domicile" && valide)
    await db().from("families").update({ domicile_valide: true }).eq("id", d.family_id);
  const { error } = await db()
    .from("documents")
    .update({
      statut: valide ? "valide" : "refuse",
      motif_refus: valide ? null : motif,
      decided_at: new Date().toISOString(),
      decided_by: admin.id,
    })
    .eq("id", d.id);
  if (error) q(vers, "erreur", "La décision n'a pas pu être enregistrée.");

  const c = await synchroniserDossier(d.family_id);
  await envoyer({
    ...courriels.documentDecide(TYPES_DOCUMENT[d.type].titre, valide, motif),
    to: c.famille.email,
    kind: valide ? "document_valide" : "document_refuse",
    familyId: d.family_id,
  });
  revalidatePath("/admin", "layout");
  q(
    vers,
    "ok",
    valide
      ? d.type === "quotient_familial"
        ? "Document validé : le quotient est confirmé et les tarifs de la famille sont recalculés."
        : d.type === "domicile"
          ? "Domicile validé : vous pouvez maintenant valider les inscriptions de cette famille."
          : "Document validé, la famille est prévenue par e-mail."
      : "Document refusé, la famille est invitée par e-mail à en déposer un autre."
  );
}

/** Justificatif de domicile vu en main propre (permanence, forum des associations). */
export async function confirmerDomicile(formData: FormData) {
  await exigerAdmin();
  const familyId = txt(formData, "family_id");
  await db()
    .from("families")
    .update({ domicile_valide: formData.get("valide") === "on" })
    .eq("id", familyId);
  revalidatePath("/admin", "layout");
  q(`/admin/familles/${familyId}`, "ok", "Justificatif de domicile mis à jour.");
}
