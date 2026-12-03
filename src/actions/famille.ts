"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerFamille, familleComplete } from "@/lib/auth";
import { MAIL_BUREAU } from "@/lib/config";
import { choisirPlan, chargerCompte, libelleInscription, synchroniserDossier } from "@/lib/dossier";
import { envoyer } from "@/lib/mail/send";
import { courriels } from "@/lib/mail/templates";
import {
  ACTIVITES,
  COMMUNES_PASS_CULTURE,
  INSTRUMENTS,
  SAISON,
  SITES,
  estAdulte,
  zoneDeCommune,
  type Activite,
} from "@/lib/pricing";
import { BUCKET, MIMES_ACCEPTES, TAILLE_MAX, TYPES_DOCUMENT, type TypeDocument } from "@/lib/documents";
import { creerPagePaiement, stripeConfigure } from "@/lib/stripe";
import { db } from "@/lib/supabase/admin";

const q = (chemin: string, cle: "ok" | "erreur", message: string) =>
  redirect(`${chemin}${chemin.includes("?") ? "&" : "?"}${cle}=${encodeURIComponent(message)}`);
const txt = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);

export async function enregistrerFamille(formData: FormData) {
  const { famille } = await exigerFamille();
  const commune = txt(formData, "commune");
  const zone = zoneDeCommune(commune);
  if (!zone) q("/espace/famille", "erreur", "Choisissez votre commune de résidence dans la liste.");
  const qf = txt(formData, "quotient_familial");
  const quotient = /^\d{1,5}$/.test(qf) ? Number(qf) : null;
  const ars = txt(formData, "allocation_rentree");
  if (ars !== "oui" && ars !== "non")
    q("/espace/famille", "erreur", "Indiquez si vous percevez l'allocation de rentrée scolaire (oui ou non).");
  // Un quotient modifié doit être revu par le bureau avant de réduire le tarif.
  const quotientChange = quotient !== famille.quotient_familial || commune !== famille.commune;
  const zoneChange = famille.zone !== zone || (quotientChange && famille.quotient_valide);
  const { error } = await db()
    .from("families")
    .update({
      prenom: txt(formData, "prenom", 80),
      nom: txt(formData, "nom", 80),
      telephone: txt(formData, "telephone", 40),
      adresse: txt(formData, "adresse"),
      code_postal: txt(formData, "code_postal", 10),
      ville: txt(formData, "ville", 80),
      commune,
      zone,
      // Une nouvelle commune demande un nouveau justificatif de domicile.
      domicile_valide: commune === famille.commune ? famille.domicile_valide : false,
      parent2_nom: txt(formData, "parent2_nom", 160) || null,
      parent2_telephone: txt(formData, "parent2_telephone", 40) || null,
      parent2_email: txt(formData, "parent2_email") || null,
      quotient_familial: quotient,
      quotient_valide: quotientChange ? false : famille.quotient_valide,
      allocation_rentree: ars === "oui",
      pass_culture: COMMUNES_PASS_CULTURE.includes(commune) && formData.get("pass_culture") === "on",
      droit_image: formData.get("droit_image") === "on",
    })
    .eq("id", famille.id);
  if (error) q("/espace/famille", "erreur", "L'enregistrement a échoué. Réessayez.");
  if (zoneChange) await synchroniserDossier(famille.id);
  revalidatePath("/espace", "layout");
  q("/espace/famille", "ok", "Vos informations sont enregistrées.");
}

export async function ajouterEleve(formData: FormData) {
  const { famille } = await exigerFamille();
  const prenom = txt(formData, "prenom", 80);
  const nom = txt(formData, "nom", 80);
  const naissance = txt(formData, "date_naissance", 10);
  if (!prenom || !nom || !/^\d{4}-\d{2}-\d{2}$/.test(naissance) || naissance > new Date().toISOString().slice(0, 10))
    q("/espace/famille", "erreur", "Indiquez le prénom, le nom et la date de naissance de l'élève.");
  const { error } = await db().from("members").insert({
    family_id: famille.id,
    prenom,
    nom,
    date_naissance: naissance,
    classe: txt(formData, "classe", 40) || null,
  });
  if (error) q("/espace/famille", "erreur", "L'élève n'a pas pu être ajouté. Réessayez.");
  revalidatePath("/espace", "layout");
  q("/espace/famille", "ok", `${prenom} est ajouté à votre famille.`);
}

export async function retirerEleve(formData: FormData) {
  const { famille } = await exigerFamille();
  const id = txt(formData, "id");
  const { count } = await db()
    .from("enrollments")
    .select("id", { count: "exact", head: true })
    .eq("member_id", id)
    .eq("family_id", famille.id)
    .neq("statut", "annulee");
  if (count) q("/espace/famille", "erreur", "Cet élève a des inscriptions : contactez l'école pour le retirer.");
  await db().from("members").delete().eq("id", id).eq("family_id", famille.id);
  revalidatePath("/espace", "layout");
  q("/espace/famille", "ok", "L'élève est retiré.");
}

export async function demanderInscription(formData: FormData) {
  const { famille } = await exigerFamille();
  const eleveId = txt(formData, "eleve");
  const retour = `/espace/inscriptions/nouvelle?eleve=${eleveId}`;
  if (!familleComplete(famille)) q("/espace/famille", "erreur", "Complétez d'abord les coordonnées de votre famille.");

  const { data: eleve } = await db()
    .from("members")
    .select("*")
    .eq("id", eleveId)
    .eq("family_id", famille.id)
    .maybeSingle();
  if (!eleve) q("/espace/inscriptions/nouvelle", "erreur", "Choisissez un élève de votre famille.");

  const activite = txt(formData, "activite") as Activite;
  const def = ACTIVITES[activite];
  const adulte = estAdulte(eleve.date_naissance);
  if (!def || (def.public === "adulte" && !adulte) || (def.public === "enfant" && adulte))
    q(retour, "erreur", "Choisissez un cours dans la liste.");
  const instrument = txt(formData, "instrument");
  if (def.avecInstrument && !INSTRUMENTS.includes(instrument))
    q(retour, "erreur", "Précisez l'instrument (ou « Chant »).");
  const site = txt(formData, "site");
  if (!SITES.includes(site)) q(retour, "erreur", "Choisissez le site souhaité.");
  if (formData.get("engagement") !== "on")
    q(retour, "erreur", "Cochez la case d'engagement pour envoyer la demande.");

  const { error } = await db().from("enrollments").insert({
    family_id: famille.id,
    member_id: eleve.id,
    saison: SAISON.id,
    activite,
    instrument: def.avecInstrument ? instrument : null,
    site,
    voeu_2: txt(formData, "voeu_2") || null,
    voeu_3: txt(formData, "voeu_3") || null,
    nouvel_eleve: formData.get("nouvel_eleve") === "on",
    commentaire: txt(formData, "commentaire", 1000) || null,
  });
  if (error) q(retour, "erreur", "La demande n'a pas pu être envoyée. Réessayez.");
  if (!famille.reglement_accepte_at)
    await db().from("families").update({ reglement_accepte_at: new Date().toISOString() }).eq("id", famille.id);

  const nomEleve = `${eleve.prenom} ${eleve.nom}`;
  const libelle = libelleInscription({ activite, instrument: def.avecInstrument ? instrument : null });
  await envoyer({ ...courriels.demandeRecue(nomEleve, libelle), to: famille.email, kind: "demande_recue", familyId: famille.id });
  await envoyer({
    ...courriels.nouvelleDemande(`${famille.prenom ?? ""} ${famille.nom ?? ""} (${famille.commune})`, nomEleve, libelle),
    to: MAIL_BUREAU,
    kind: "alerte_bureau",
    familyId: famille.id,
  });
  revalidatePath("/espace", "layout");
  q("/espace", "ok", `Demande envoyée pour ${eleve.prenom}. Le bureau vous répond par e-mail.`);
}

export async function annulerDemande(formData: FormData) {
  const { famille } = await exigerFamille();
  await db()
    .from("enrollments")
    .update({ statut: "annulee" })
    .eq("id", txt(formData, "id"))
    .eq("family_id", famille.id)
    .eq("statut", "en_attente");
  revalidatePath("/espace", "layout");
  q("/espace", "ok", "La demande est annulée.");
}

/** Choix du mode de règlement, puis départ vers la page de paiement Stripe. */
export async function reglerAvecPlan(formData: FormData) {
  const { famille } = await exigerFamille();
  if (!stripeConfigure()) q("/espace/paiements", "erreur", "Le paiement en ligne n'est pas encore ouvert.");
  const plan = formData.get("plan") === "4x" ? "4x" : "1x";
  const c = await choisirPlan(famille.id, plan);
  const ouvertes = c.echeances.filter((e) => e.statut === "a_payer");
  if (!ouvertes.length) q("/espace/paiements", "erreur", "Il n'y a rien à régler.");
  const memoriser = plan === "4x" && ouvertes.length > 1 && formData.get("prelevement") === "on";
  redirect(await creerPagePaiement(c.famille, [ouvertes[0]], memoriser));
}

/** Règle la prochaine échéance, ou tout le reste si `tout` est coché. */
export async function reglerEcheance(formData: FormData) {
  const { famille } = await exigerFamille();
  if (!stripeConfigure()) q("/espace/paiements", "erreur", "Le paiement en ligne n'est pas encore ouvert.");
  const c = await chargerCompte(famille.id);
  const ouvertes = c.echeances.filter((e) => e.statut === "a_payer" && e.amount_cents > 0);
  if (!ouvertes.length) q("/espace/paiements", "erreur", "Il n'y a rien à régler.");
  const tout = formData.get("tout") === "1";
  redirect(await creerPagePaiement(c.famille, tout ? ouvertes : [ouvertes[0]], false));
}

export async function arreterPrelevement() {
  const { famille } = await exigerFamille();
  await db().from("families").update({ stripe_payment_method_id: null }).eq("id", famille.id);
  revalidatePath("/espace/paiements");
  q("/espace/paiements", "ok", "Le prélèvement automatique est arrêté. Vous réglerez chaque échéance vous-même.");
}

/** Dépôt en ligne d'un justificatif (courrier CAF, attestation ARS, domicile…). */
export async function deposerDocument(formData: FormData) {
  const { famille } = await exigerFamille();
  const type = txt(formData, "type") as TypeDocument;
  const fichier = formData.get("fichier");
  if (!(type in TYPES_DOCUMENT)) q("/espace/documents", "erreur", "Choisissez le type de document.");
  if (!(fichier instanceof File) || fichier.size === 0)
    q("/espace/documents", "erreur", "Choisissez un fichier à envoyer.");
  const f = fichier as File;
  if (f.size > TAILLE_MAX)
    q("/espace/documents", "erreur", "Ce fichier dépasse 4 Mo. Envoyez un PDF plus léger ou une photo moins grande.");
  if (!MIMES_ACCEPTES.includes(f.type))
    q("/espace/documents", "erreur", "Format non accepté. Envoyez un PDF ou une photo (JPG, PNG).");

  const extension = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic" }[f.type];
  const chemin = `${famille.id}/${type}-${crypto.randomUUID()}.${extension}`;
  const { error: envoi } = await db()
    .storage.from(BUCKET)
    .upload(chemin, Buffer.from(await f.arrayBuffer()), { contentType: f.type });
  if (envoi) q("/espace/documents", "erreur", "L'envoi a échoué. Réessayez dans un instant.");

  const { error } = await db().from("documents").insert({
    family_id: famille.id,
    type,
    nom_fichier: f.name.slice(0, 160) || `document.${extension}`,
    chemin,
    mime: f.type,
    taille: f.size,
    commentaire: txt(formData, "commentaire", 300) || null,
  });
  if (error) {
    await db().storage.from(BUCKET).remove([chemin]);
    q("/espace/documents", "erreur", "L'envoi a échoué. Réessayez dans un instant.");
  }
  await envoyer({
    ...courriels.nouveauDocument(`${famille.prenom ?? ""} ${famille.nom ?? ""} (${famille.commune ?? "commune non renseignée"})`, TYPES_DOCUMENT[type].titre),
    to: MAIL_BUREAU,
    kind: "alerte_bureau",
    familyId: famille.id,
  });
  revalidatePath("/espace", "layout");
  q("/espace/documents", "ok", "Document reçu. Le bureau le vérifie et vous prévient par e-mail.");
}

/** La famille retire un document que le bureau n'a pas encore examiné. */
export async function retirerDocument(formData: FormData) {
  const { famille } = await exigerFamille();
  const { data: d } = await db()
    .from("documents")
    .select("id, chemin")
    .eq("id", txt(formData, "id"))
    .eq("family_id", famille.id)
    .eq("statut", "a_verifier")
    .maybeSingle();
  if (d) {
    await db().storage.from(BUCKET).remove([d.chemin]);
    await db().from("documents").delete().eq("id", d.id);
  }
  revalidatePath("/espace", "layout");
  q("/espace/documents", "ok", "Le document est retiré.");
}
