import "server-only";
import { vueSaison } from "./admin-data";
import { aujourdhui, dateCourte } from "./dates";
import { STATUTS_DOCUMENT, TYPES_DOCUMENT, documentsAttendus, situation, type TypeDocument } from "./documents";
import { itemsDevis, libelleInscription, quotientDe } from "./dossier";
import { ACTIVITES, SAISON, TRANCHES_QF, ZONES, ageAu, calculerDevis, trancheQf } from "./pricing";
import type { Tableau } from "./csv.ts";
import { METHODES, STATUTS, type Family } from "./types";

type Vue = Awaited<ReturnType<typeof vueSaison>>;
export { versCsv, type Tableau } from "./csv.ts";

export const DOCUMENTS = {
  eleves: {
    titre: "Élèves et cours",
    description: "Une ligne par élève et par cours : instrument, site, professeur, suivi de la demande, tarif, coordonnées de la famille.",
  },
  reglements: {
    titre: "Où en est chaque famille",
    description: "Une ligne par famille : montant dû, déjà réglé, reste à régler, retard éventuel, prochaine échéance.",
  },
  echeances: {
    titre: "Échéancier détaillé",
    description: "Toutes les échéances de toutes les familles, réglées ou non, avec leur date.",
  },
  paiements: {
    titre: "Paiements reçus",
    description: "Le journal de caisse : chaque paiement avec sa date, son mode (carte, chèque, espèces, Pass Jeunes) et sa note.",
  },
  familles: {
    titre: "Annuaire des familles",
    description: "Coordonnées, commune, quotient familial, droit à l'image et élèves de chaque famille.",
  },
} as const;

export type DocId = keyof typeof DOCUMENTS;

const euros = (cents: number | null | undefined) =>
  cents == null ? "" : (cents / 100).toFixed(2).replace(".", ",");
const nomFamille = (f?: Family) => (f ? [f.nom, f.prenom].filter(Boolean).join(" ") || f.email : "");
/** Les numéros gardent leur 0 dans Excel s'ils contiennent des espaces. */
const tel = (t: string | null | undefined) => {
  const c = (t ?? "").replace(/[\s.]/g, "");
  return /^\d{10}$/.test(c) ? c.replace(/(\d{2})(?=\d)/g, "$1 ") : (t ?? "");
};

const pctQf = (f: Family) => {
  const k = trancheQf(quotientDe(f));
  return k == null ? "" : `${TRANCHES_QF[k].pct} %`;
};

/** « Courrier CAF : validé ; Attestation ARS : à déposer » */
function justificatifs(v: Vue, f: Family): string {
  const docs = v.documents.filter((d) => d.family_id === f.id);
  const types = new Set<TypeDocument>([...documentsAttendus(f), ...docs.map((d) => d.type)]);
  return [...types]
    .map((t) => {
      const s = t === "domicile" && f.domicile_valide ? "valide" : situation(docs, t);
      return `${TYPES_DOCUMENT[t].titre} : ${s === "manquant" ? "à déposer" : STATUTS_DOCUMENT[s].toLowerCase()}`;
    })
    .join(" ; ");
}

export type EtatFamille = "Rien à régler" | "Soldé" | "En retard" | "Règlement non choisi" | "À jour";

export function etatFamille(v: Vue, familyId: string) {
  const d = v.dossiers.find((x) => x.family_id === familyId);
  const du = d?.total_cents ?? 0;
  const paye = v.payePar.get(familyId) ?? 0;
  const reste = Math.max(0, du - paye);
  const ouvertes = v.echeances.filter((e) => e.family_id === familyId && e.statut === "a_payer" && e.amount_cents > 0);
  const jour = aujourdhui();
  const retard = ouvertes.filter((e) => e.due_date < jour).reduce((t, e) => t + e.amount_cents, 0);
  const prochaine = ouvertes.find((e) => e.due_date >= jour);
  const etat: EtatFamille =
    du === 0 ? "Rien à régler" : reste === 0 ? "Soldé" : retard > 0 ? "En retard" : !d?.plan ? "Règlement non choisi" : "À jour";
  return { du, paye, reste, retard, prochaine, etat, plan: d?.plan ?? null, reduction: d?.reduction_cents ?? 0 };
}

/** Tarif de chaque inscription validée, tel qu'il figure au dossier de la famille. */
function tarifs(v: Vue): Map<string, number | null> {
  const m = new Map<string, number | null>();
  for (const f of v.familles) {
    const validees = v.inscriptions.filter((e) => e.family_id === f.id && e.statut === "validee");
    for (const l of calculerDevis(f.zone ?? "D", itemsDevis(validees, v.membres), 0, quotientDe(f)).lignes) m.set(l.id, l.montantCents);
  }
  return m;
}

export async function construire(doc: DocId): Promise<Tableau> {
  const v = await vueSaison();
  const fam = (id: string) => v.familles.find((f) => f.id === id);
  const titre = `${DOCUMENTS[doc].titre} ${SAISON.id}`;

  if (doc === "eleves") {
    const prix = tarifs(v);
    const lignes = v.inscriptions
      .filter((e) => e.statut !== "annulee")
      .map((e) => {
        const m = v.membres.find((x) => x.id === e.member_id);
        const f = fam(e.family_id);
        return [
          m?.nom ?? "", m?.prenom ?? "",
          m ? ageAu(m.date_naissance, SAISON.debutCours) : "",
          m ? dateCourte(m.date_naissance) : "",
          m?.classe ?? "",
          ACTIVITES[e.activite]?.titre ?? e.activite,
          e.instrument ?? "", e.site ?? "", e.professeur ?? "",
          STATUTS[e.statut],
          e.nouvel_eleve ? "Nouveau" : "Ancien",
          euros(prix.get(e.id)),
          nomFamille(f), tel(f?.telephone), f?.email ?? "", f?.commune ?? "",
          etatFamille(v, e.family_id).etat,
          dateCourte(e.created_at),
        ];
      })
      .sort((a, b) => String(a[5]).localeCompare(String(b[5])) || String(a[6]).localeCompare(String(b[6])) || String(a[0]).localeCompare(String(b[0])));
    return {
      titre,
      colonnes: ["Nom", "Prénom", "Âge à la rentrée", "Né(e) le", "Classe", "Cours", "Instrument", "Site", "Professeur", "Suivi", "Nouveau ou ancien", "Tarif (€)", "Famille", "Téléphone", "E-mail", "Commune", "Paiement de la famille", "Demande du"],
      lignes,
    };
  }

  if (doc === "reglements") {
    return {
      titre,
      colonnes: ["Famille", "Téléphone", "E-mail", "Commune", "Élèves inscrits", "Total dû (€)", "Réduction (€)", "Déjà réglé (€)", "Reste à régler (€)", "En retard (€)", "Situation", "Mode de règlement", "Prochaine échéance", "Montant prochaine échéance (€)", "Prélèvement automatique", "Réduction quotient", "Allocation de rentrée scolaire", "Pass Culture annoncé", "Justificatifs"],
      lignes: v.familles
        .filter((f) => v.inscriptions.some((e) => e.family_id === f.id && e.statut === "validee") || (v.payePar.get(f.id) ?? 0) > 0)
        .map((f) => {
          const s = etatFamille(v, f.id);
          const eleves = new Set(v.inscriptions.filter((e) => e.family_id === f.id && e.statut === "validee").map((e) => e.member_id));
          return [
            nomFamille(f), tel(f.telephone), f.email, f.commune ?? "", eleves.size,
            euros(s.du), euros(s.reduction), euros(s.paye), euros(s.reste), euros(s.retard), s.etat,
            s.plan === "4x" ? "En plusieurs fois" : s.plan === "1x" ? "En une fois" : "",
            s.prochaine ? dateCourte(s.prochaine.due_date) : "", s.prochaine ? euros(s.prochaine.amount_cents) : "",
            f.stripe_payment_method_id ? "Oui" : "Non",
            pctQf(f), f.allocation_rentree == null ? "" : f.allocation_rentree ? "Oui" : "Non", f.pass_culture ? "Oui" : "Non", justificatifs(v, f),
          ];
        }),
    };
  }

  if (doc === "echeances") {
    const jour = aujourdhui();
    return {
      titre,
      colonnes: ["Famille", "Téléphone", "Échéance", "Prévue le", "Montant (€)", "Situation", "Réglée le"],
      lignes: v.echeances.map((e) => [
        nomFamille(fam(e.family_id)), tel(fam(e.family_id)?.telephone), e.libelle, dateCourte(e.due_date), euros(e.amount_cents),
        e.statut === "payee" ? "Réglée" : e.due_date < jour ? "En retard" : "À venir",
        e.paid_at ? dateCourte(e.paid_at) : "",
      ]),
    };
  }

  if (doc === "paiements") {
    return {
      titre,
      colonnes: ["Date", "Famille", "Mode", "Montant (€)", "Note", "Référence Stripe"],
      lignes: v.paiements.map((p) => [
        dateCourte(p.received_at), nomFamille(fam(p.family_id)), METHODES[p.methode], euros(p.amount_cents), p.note ?? "", p.stripe_payment_intent_id ?? "",
      ]),
    };
  }

  return {
    titre,
    colonnes: ["Nom", "Prénom", "E-mail", "Téléphone", "Adresse", "Code postal", "Ville", "Commune tarifaire", "Zone tarifaire", "Second parent", "Téléphone second parent", "E-mail second parent", "Quotient familial", "Quotient vérifié", "Réduction quotient", "Allocation de rentrée scolaire", "Pass Culture annoncé", "Droit à l'image", "Justificatifs", "Élèves", "Compte créé le"],
    lignes: v.familles.map((f) => [
      f.nom ?? "", f.prenom ?? "", f.email, tel(f.telephone), f.adresse ?? "", f.code_postal ?? "", f.ville ?? "", f.commune ?? "",
      f.zone ? ZONES[f.zone].titre : "",
      f.parent2_nom ?? "", tel(f.parent2_telephone), f.parent2_email ?? "",
      f.quotient_familial ?? "", f.quotient_familial == null ? "" : f.quotient_valide ? "Oui" : "Non", pctQf(f), f.allocation_rentree == null ? "" : f.allocation_rentree ? "Oui" : "Non", f.pass_culture ? "Oui" : "Non", f.droit_image ? "Autorisé" : "Non autorisé",
      justificatifs(v, f),
      v.membres.filter((m) => m.family_id === f.id).map((m) => `${m.prenom} ${m.nom}`).join(", "),
      dateCourte(f.created_at),
    ]),
  };
}

/** Élèves validés regroupés par cours, pour les listes à imprimer. */
export async function listesParCours() {
  const v = await vueSaison();
  const groupes = new Map<string, { eleve: string; age: number | string; site: string; professeur: string; telephone: string; paiement: EtatFamille }[]>();
  for (const e of v.inscriptions.filter((x) => x.statut === "validee")) {
    const m = v.membres.find((x) => x.id === e.member_id);
    const f = v.familles.find((x) => x.id === e.family_id);
    const cle = libelleInscription({ activite: e.activite, instrument: null }) + (e.instrument ? ` : ${e.instrument}` : "") + (ACTIVITES[e.activite]?.public === "adulte" ? " (adultes)" : ACTIVITES[e.activite]?.public === "enfant" ? " (enfants)" : "");
    if (!groupes.has(cle)) groupes.set(cle, []);
    groupes.get(cle)!.push({
      eleve: m ? `${m.nom} ${m.prenom}` : "",
      age: m ? ageAu(m.date_naissance, SAISON.debutCours) : "",
      site: e.site ?? "",
      professeur: e.professeur ?? "",
      telephone: tel(f?.telephone),
      paiement: etatFamille(v, e.family_id).etat,
    });
  }
  return [...groupes.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([cours, eleves]) => ({ cours, eleves: eleves.sort((a, b) => a.eleve.localeCompare(b.eleve)) }));
}
