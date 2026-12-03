import type { Activite, LigneDevis, Plan, Zone } from "./pricing";

// `type` et non `interface` : voir le piège des types Supabase écrits à la main.
export type Family = {
  id: string;
  user_id: string;
  email: string;
  prenom: string | null;
  nom: string | null;
  telephone: string | null;
  adresse: string | null;
  code_postal: string | null;
  ville: string | null;
  commune: string | null;
  zone: Zone | null;
  domicile_valide: boolean;
  parent2_nom: string | null;
  parent2_telephone: string | null;
  parent2_email: string | null;
  quotient_familial: number | null;
  quotient_valide: boolean;
  allocation_rentree: boolean | null;
  pass_culture: boolean;
  droit_image: boolean;
  reglement_accepte_at: string | null;
  stripe_customer_id: string | null;
  stripe_payment_method_id: string | null;
  created_at: string;
};

export type Member = {
  id: string;
  family_id: string;
  prenom: string;
  nom: string;
  date_naissance: string;
  classe: string | null;
};

export type StatutInscription = "en_attente" | "validee" | "liste_attente" | "refusee" | "annulee";

export type Enrollment = {
  id: string;
  family_id: string;
  member_id: string;
  saison: string;
  activite: Activite;
  instrument: string | null;
  site: string | null;
  voeu_2: string | null;
  voeu_3: string | null;
  nouvel_eleve: boolean;
  commentaire: string | null;
  statut: StatutInscription;
  prix_force_cents: number | null;
  professeur: string | null;
  note_admin: string | null;
  decided_at: string | null;
  created_at: string;
};

export type Dossier = {
  id: string;
  family_id: string;
  saison: string;
  lignes: LigneDevis[];
  adhesion_cents: number;
  reduction_cents: number;
  reduction_motif: string | null;
  total_cents: number;
  plan: Plan | null;
  updated_at: string;
};

export type Installment = {
  id: string;
  dossier_id: string;
  family_id: string;
  libelle: string;
  due_date: string;
  amount_cents: number;
  statut: "a_payer" | "payee" | "annulee";
  paid_at: string | null;
  tentatives: number;
  derniere_erreur: string | null;
};

export type Methode =
  | "carte"
  | "cheque"
  | "especes"
  | "pass_culture"
  | "pass_jeunes"
  | "cheques_vacances"
  | "virement"
  | "autre";

export type Payment = {
  id: string;
  dossier_id: string;
  family_id: string;
  installment_id: string | null;
  amount_cents: number;
  methode: Methode;
  stripe_payment_intent_id: string | null;
  note: string | null;
  received_at: string;
};

export const STATUTS: Record<StatutInscription, string> = {
  en_attente: "En attente de validation",
  validee: "Validée",
  liste_attente: "Sur liste d'attente",
  refusee: "Refusée",
  annulee: "Annulée",
};

export const METHODES: Record<Methode, string> = {
  carte: "Carte bancaire",
  cheque: "Chèque",
  especes: "Espèces",
  pass_culture: "Pass Culture",
  pass_jeunes: "Pass Jeunes",
  cheques_vacances: "Chèques-Vacances",
  virement: "Virement",
  autre: "Autre",
};
