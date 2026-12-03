import { COMMUNES_PASS_CULTURE, COMMUNES_QF } from "./pricing";
import type { Family } from "./types";

export type TypeDocument = "quotient_familial" | "allocation_rentree" | "domicile" | "pass_culture" | "autre";
export type StatutDocument = "a_verifier" | "valide" | "refuse";

export type DocumentFamille = {
  id: string;
  family_id: string;
  type: TypeDocument;
  nom_fichier: string;
  chemin: string;
  mime: string;
  taille: number;
  commentaire: string | null;
  statut: StatutDocument;
  motif_refus: string | null;
  decided_at: string | null;
  created_at: string;
};

export const TYPES_DOCUMENT: Record<TypeDocument, { titre: string; aide: string }> = {
  quotient_familial: {
    titre: "Courrier de la CAF (quotient familial)",
    aide: "Le dernier courrier ou l'attestation de la CAF où figure votre quotient familial.",
  },
  allocation_rentree: {
    titre: "Attestation d'allocation de rentrée scolaire",
    aide: "L'attestation de paiement de la CAF qui mentionne l'ARS.",
  },
  domicile: {
    titre: "Justificatif de domicile",
    aide: "Facture d'eau, d'électricité ou de téléphone, ou avis d'imposition, de moins de trois mois.",
  },
  pass_culture: {
    titre: "Pass Culture de la commune",
    aide: "Une photo ou une copie du Pass Culture remis par votre mairie.",
  },
  autre: { titre: "Autre document", aide: "Tout document demandé par le bureau." },
};

export const STATUTS_DOCUMENT: Record<StatutDocument, string> = {
  a_verifier: "En cours de vérification",
  valide: "Validé",
  refuse: "Refusé, à renvoyer",
};

export const MIMES_ACCEPTES = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic"];
export const TAILLE_MAX = 4 * 1024 * 1024;
export const BUCKET = "justificatifs";

/**
 * Le justificatif de domicile est exigé pour bénéficier du tarif d'une commune
 * partenaire. Hors communes partenaires (plein tarif), il n'y a rien à prouver.
 */
export function domicileExige(f: Family): boolean {
  return f.zone != null && f.zone !== "D";
}

/** Le bureau peut-il valider une inscription de cette famille ? */
export function domicileEnRegle(f: Family): boolean {
  return !domicileExige(f) || f.domicile_valide;
}

/** Justificatifs attendus d'une famille selon sa situation. */
export function documentsAttendus(f: Family): TypeDocument[] {
  const attendus: TypeDocument[] = [];
  if (domicileExige(f)) attendus.push("domicile");
  if (f.quotient_familial != null && COMMUNES_QF.includes(f.commune ?? "")) attendus.push("quotient_familial");
  if (f.allocation_rentree) attendus.push("allocation_rentree");
  if (f.pass_culture && COMMUNES_PASS_CULTURE.includes(f.commune ?? "")) attendus.push("pass_culture");
  return attendus;
}

/** Situation d'un type de justificatif : le dépôt le plus favorable l'emporte. */
export function situation(docs: DocumentFamille[], type: TypeDocument): StatutDocument | "manquant" {
  const d = docs.filter((x) => x.type === type);
  if (d.some((x) => x.statut === "valide")) return "valide";
  if (d.some((x) => x.statut === "a_verifier")) return "a_verifier";
  if (d.some((x) => x.statut === "refuse")) return "refuse";
  return "manquant";
}

export function tailleLisible(octets: number): string {
  return octets < 1024 * 1024
    ? `${Math.max(1, Math.round(octets / 1024))} Ko`
    : `${(octets / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`;
}
