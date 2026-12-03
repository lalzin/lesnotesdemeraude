// Grille tarifaire 2026-2027 et moteur de calcul.
// Fichier pur (aucune dépendance) : il est testé par tests/pricing.test.ts.
// Source : https://lesnotesdemeraude.org/tarif-des-cours-et-activites-musicales/
// et le PDF « Tarifs 2026-2027 ».

export type Zone = "A" | "B" | "C" | "D";

export type Activite =
  | "eveil_1"
  | "eveil_2"
  | "chorale_enfant"
  | "instrument_enfant"
  | "instrument_adulte"
  | "chorale_adulte"
  | "octuor"
  | "formation_musicale"
  | "ensemble";

export const SAISON = {
  id: "2026-2027",
  debutCours: "2026-09-14",
  // Échéances du paiement en 4 fois (formulaire d'inscription :
  // octobre, novembre, janvier, mars).
  echeances: ["2026-10-05", "2026-11-05", "2027-01-05", "2027-03-05"],
} as const;

export const ADHESION_CENTS = 3500;

export const ZONES: Record<Zone, { titre: string; communes: string[] }> = {
  A: {
    titre: "Lancieux, Pleurtuit, Saint-Briac, Tréméreuc",
    communes: ["Lancieux", "Pleurtuit", "Saint-Briac-sur-Mer", "Tréméreuc"],
  },
  B: {
    titre: "La Richardais, Le Minihic-sur-Rance",
    communes: ["La Richardais", "Le Minihic-sur-Rance"],
  },
  C: { titre: "Saint-Lunaire", communes: ["Saint-Lunaire"] },
  D: { titre: "Autres communes", communes: ["Autre commune"] },
};

export const COMMUNES: { nom: string; zone: Zone }[] = (
  Object.keys(ZONES) as Zone[]
).flatMap((zone) => ZONES[zone].communes.map((nom) => ({ nom, zone })));

/** Communes dont les habitants peuvent obtenir une réduction selon le quotient familial. */
export const COMMUNES_QF = ["Pleurtuit", "Tréméreuc", "Le Minihic-sur-Rance"];

/** Communes dont les habitants peuvent régler en partie avec un Pass Culture communal. */
export const COMMUNES_PASS_CULTURE = ["La Richardais", "Saint-Lunaire", "Saint-Briac-sur-Mer", "Lancieux"];

// Barème du quotient familial (document « Grille tarifaire 2026 2027 » du bureau).
// Il ne porte que sur les cours enfants et la formation musicale seule ;
// l'adhésion et les cours adultes ne sont pas réduits.
export const TRANCHES_QF = [
  { max: 572, pct: 50, libelle: "jusqu'à 572" },
  { max: 725, pct: 30, libelle: "de 573 à 725" },
  { max: 990, pct: 20, libelle: "de 726 à 990" },
  { max: 1300, pct: 10, libelle: "de 991 à 1 300" },
] as const;

// Montants en euros recopiés tels quels de la grille du bureau (tarif de base :
// Pleurtuit, Tréméreuc). La tranche à 20 % indique 296 et 262 pour les 2e et
// 3e enfants, là où 20 % donneraient 304 et 272 : on suit la grille.
export const GRILLE_QF = [
  { eveil_1: 55, eveil_2: 67.5, instrument_enfant: [225, 190, 170], deuxieme_instrument: 130, formation_musicale: 65 },
  { eveil_1: 77, eveil_2: 94.5, instrument_enfant: [315, 266, 238], deuxieme_instrument: 182, formation_musicale: 91 },
  { eveil_1: 88, eveil_2: 108, instrument_enfant: [360, 296, 262], deuxieme_instrument: 208, formation_musicale: 104 },
  { eveil_1: 99, eveil_2: 121.5, instrument_enfant: [405, 342, 306], deuxieme_instrument: 234, formation_musicale: 117 },
] as const;

export type Quotient = { commune: string | null | undefined; quotient: number | null | undefined };

/** Tranche de quotient familial applicable, ou null (pas de réduction). */
export function trancheQf(q?: Quotient | null): number | null {
  if (!q || q.quotient == null || q.quotient < 0 || !q.commune || !COMMUNES_QF.includes(q.commune)) return null;
  const k = TRANCHES_QF.findIndex((t) => q.quotient! <= t.max);
  return k === -1 ? null : k;
}

export function zoneDeCommune(commune: string): Zone | null {
  return COMMUNES.find((c) => c.nom === commune)?.zone ?? null;
}

type Grille = {
  eveil_1: number;
  eveil_2: number;
  chorale_enfant: number;
  /** Instrument ou chant individuel enfant : 1er, 2e, 3e enfant de la famille. */
  instrument_enfant: [number, number, number];
  deuxieme_instrument: number;
  instrument_adulte: number;
  chorale_adulte: number;
  /** Formule chorale + instrument adulte (prix total des deux). */
  chorale_instrument_adulte: number;
  octuor: number;
  /** Formation musicale seule ; null = tarif à confirmer par le bureau. */
  formation_musicale: number | null;
};

/**
 * Grille d'une famille : celle de sa zone, réduite selon son quotient familial.
 * Zone A (Pleurtuit, Tréméreuc) : montants de la grille du bureau.
 * Le Minihic-sur-Rance (zone B) : la grille du bureau ne donne pas ses
 * montants, on applique le pourcentage de la tranche au tarif de la zone.
 */
export function grilleFamille(zone: Zone, q?: Quotient | null): Grille {
  const g = GRILLE[zone];
  const k = trancheQf(q);
  if (k == null) return g;
  if (zone === "A") {
    const r = GRILLE_QF[k];
    return {
      ...g,
      eveil_1: r.eveil_1,
      chorale_enfant: r.eveil_1,
      eveil_2: r.eveil_2,
      instrument_enfant: [...r.instrument_enfant] as [number, number, number],
      deuxieme_instrument: r.deuxieme_instrument,
      formation_musicale: r.formation_musicale,
    };
  }
  const f = (n: number) => Math.round(n * (100 - TRANCHES_QF[k].pct)) / 100;
  return {
    ...g,
    eveil_1: f(g.eveil_1),
    chorale_enfant: f(g.chorale_enfant),
    eveil_2: f(g.eveil_2),
    instrument_enfant: g.instrument_enfant.map(f) as [number, number, number],
    deuxieme_instrument: f(g.deuxieme_instrument),
    formation_musicale: g.formation_musicale == null ? null : f(g.formation_musicale),
  };
}

const ACTIVITES_QF: Activite[] = ["eveil_1", "eveil_2", "chorale_enfant", "instrument_enfant", "formation_musicale"];

// Montants en euros, tels que publiés.
export const GRILLE: Record<Zone, Grille> = {
  A: {
    eveil_1: 110,
    eveil_2: 135,
    chorale_enfant: 110,
    instrument_enfant: [450, 380, 340],
    deuxieme_instrument: 260,
    instrument_adulte: 680,
    chorale_adulte: 150,
    chorale_instrument_adulte: 740,
    octuor: 75,
    formation_musicale: 130,
  },
  B: {
    eveil_1: 110,
    eveil_2: 135,
    chorale_enfant: 110,
    instrument_enfant: [495, 430, 390],
    deuxieme_instrument: 310,
    instrument_adulte: 680,
    chorale_adulte: 150,
    chorale_instrument_adulte: 740,
    octuor: 75,
    formation_musicale: null,
  },
  C: {
    eveil_1: 155,
    eveil_2: 265,
    chorale_enfant: 120,
    instrument_enfant: [605, 520, 480],
    deuxieme_instrument: 400,
    instrument_adulte: 680,
    chorale_adulte: 150,
    chorale_instrument_adulte: 740,
    octuor: 75,
    formation_musicale: null,
  },
  D: {
    eveil_1: 260,
    eveil_2: 300,
    chorale_enfant: 140,
    // 2e et 3e enfant « N.C. » sur la grille : pas de dégressivité hors communes partenaires.
    instrument_enfant: [960, 960, 960],
    deuxieme_instrument: 750,
    instrument_adulte: 970,
    chorale_adulte: 150,
    chorale_instrument_adulte: 1030,
    octuor: 75,
    formation_musicale: null,
  },
};

export const ACTIVITES: Record<
  Activite,
  { titre: string; public: "enfant" | "adulte" | "tous"; precision?: string; avecInstrument?: boolean }
> = {
  eveil_1: { titre: "Éveil musical 1", public: "enfant", precision: "de 4 à 6 ans" },
  eveil_2: { titre: "Éveil musical 2", public: "enfant", precision: "de 6 à 8 ans" },
  chorale_enfant: { titre: "Chorale enfant", public: "enfant" },
  instrument_enfant: {
    titre: "Instrument ou chant individuel",
    public: "enfant",
    precision: "formation musicale et chorale incluses",
    avecInstrument: true,
  },
  instrument_adulte: {
    titre: "Instrument ou chant individuel",
    public: "adulte",
    avecInstrument: true,
  },
  chorale_adulte: { titre: "Chorale adulte", public: "adulte" },
  octuor: { titre: "Octuor", public: "adulte", precision: "ensemble vocal" },
  formation_musicale: { titre: "Formation musicale seule", public: "tous" },
  ensemble: {
    titre: "Orchestre, pratique collective",
    public: "tous",
    precision: "tarif communiqué par le bureau",
  },
};

export const INSTRUMENTS = [
  "Accordéon",
  "Batterie",
  "Chant",
  "Clarinette",
  "Flûte",
  "Guitare",
  "Piano",
  "Saxophone",
  "Synthé",
  "Trompette",
  "Violon",
];

export const SITES = ["Pleurtuit", "Saint-Briac-sur-Mer"];

/** Un élève est « adulte » s'il a 18 ans au début des cours. */
export function estAdulte(dateNaissance: string | null | undefined): boolean {
  if (!dateNaissance) return false;
  return ageAu(dateNaissance, SAISON.debutCours) >= 18;
}

export function ageAu(dateNaissance: string, date: string): number {
  const n = new Date(dateNaissance + "T00:00:00Z");
  const d = new Date(date + "T00:00:00Z");
  let age = d.getUTCFullYear() - n.getUTCFullYear();
  const m = d.getUTCMonth() - n.getUTCMonth();
  if (m < 0 || (m === 0 && d.getUTCDate() < n.getUTCDate())) age--;
  return age;
}

export type ItemDevis = {
  id: string;
  membreId: string;
  membreNom: string;
  dateNaissance?: string | null;
  activite: Activite;
  instrument?: string | null;
  /** Prix imposé par le bureau (en centimes) : remplace le calcul. */
  prixForceCents?: number | null;
};

export type LigneDevis = {
  id: string;
  membreNom: string;
  libelle: string;
  detail: string;
  /** null = tarif à fixer par le bureau. */
  montantCents: number | null;
};

export type Devis = {
  lignes: LigneDevis[];
  adhesionCents: number;
  reductionCents: number;
  totalCents: number;
  /** Vrai si au moins une ligne attend un tarif du bureau. */
  incomplet: boolean;
};

const RANGS = ["1er enfant", "2e enfant", "3e enfant"];

/**
 * Calcule le montant dû par une famille pour un ensemble d'inscriptions.
 *
 * Règles (grille 2026-2027) :
 * - adhésion de 35 € une seule fois par famille ;
 * - instrument enfant : tarif dégressif selon le rang de l'enfant dans la
 *   famille (aîné = 1er enfant ; à partir du 4e, tarif du 3e) ;
 * - tout instrument supplémentaire d'un même enfant : tarif « 2e instrument » ;
 * - la chorale enfant est incluse pour un enfant inscrit en instrument ;
 * - adulte inscrit en chorale et en instrument : formule à 740 € (1 030 € hors
 *   communes partenaires), soit la chorale au prix du complément ;
 * - quotient familial (Pleurtuit, Tréméreuc, Le Minihic) : réduction de 10 à
 *   50 % sur les cours enfants, une fois le quotient vérifié par le bureau ;
 * - le bureau peut imposer un prix (cas particulier).
 */
export function calculerDevis(
  zone: Zone,
  items: ItemDevis[],
  reductionCents = 0,
  quotient?: Quotient | null
): Devis {
  const g = grilleFamille(zone, quotient);
  const tranche = trancheQf(quotient);
  const mentionQf = tranche == null ? "" : `quotient familial, −${TRANCHES_QF[tranche].pct} %`;
  const prix = new Map<string, { cents: number | null; detail: string }>();
  const euros = (n: number) => Math.round(n * 100);

  // Rang des enfants inscrits en instrument, de l'aîné au plus jeune.
  const enfantsInstrument = [
    ...new Map(
      items
        .filter((i) => i.activite === "instrument_enfant")
        .map((i) => [i.membreId, i.dateNaissance ?? "9999"])
    ),
  ]
    .sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : a[0] < b[0] ? -1 : 1))
    .map(([id]) => id);

  const dejaUnInstrument = new Set<string>();
  const adulteInstrument = new Set(
    items.filter((i) => i.activite === "instrument_adulte").map((i) => i.membreId)
  );

  for (const i of items) {
    switch (i.activite) {
      case "instrument_enfant": {
        if (dejaUnInstrument.has(i.membreId)) {
          prix.set(i.id, { cents: euros(g.deuxieme_instrument), detail: "2e instrument" });
        } else {
          dejaUnInstrument.add(i.membreId);
          const rang = Math.min(enfantsInstrument.indexOf(i.membreId), 2);
          prix.set(i.id, {
            cents: euros(g.instrument_enfant[rang]),
            detail: `${RANGS[rang]} · formation musicale et chorale incluses`,
          });
        }
        break;
      }
      case "chorale_enfant":
        prix.set(
          i.id,
          enfantsInstrument.includes(i.membreId)
            ? { cents: 0, detail: "incluse avec l'instrument" }
            : { cents: euros(g.chorale_enfant), detail: "" }
        );
        break;
      case "chorale_adulte":
        prix.set(
          i.id,
          adulteInstrument.has(i.membreId)
            ? {
                cents: euros(g.chorale_instrument_adulte - g.instrument_adulte),
                detail: "formule chorale + instrument",
              }
            : { cents: euros(g.chorale_adulte), detail: "" }
        );
        break;
      case "formation_musicale":
        prix.set(
          i.id,
          g.formation_musicale == null
            ? { cents: null, detail: "tarif à confirmer par le bureau" }
            : { cents: euros(g.formation_musicale), detail: "" }
        );
        break;
      case "ensemble":
        prix.set(i.id, { cents: null, detail: "tarif à confirmer par le bureau" });
        break;
      default:
        prix.set(i.id, { cents: euros(g[i.activite]), detail: "" });
    }
  }

  const lignes: LigneDevis[] = items.map((i) => {
    const p = prix.get(i.id)!;
    const force = i.prixForceCents != null;
    const titre = ACTIVITES[i.activite].titre;
    return {
      id: i.id,
      membreNom: i.membreNom,
      libelle: i.instrument ? `${titre} (${i.instrument})` : titre,
      detail: force
        ? "tarif fixé par le bureau"
        : mentionQf && p.cents != null && p.cents > 0 && ACTIVITES_QF.includes(i.activite)
          ? [p.detail, mentionQf].filter(Boolean).join(" · ")
          : p.detail,
      montantCents: force ? i.prixForceCents! : p.cents,
    };
  });

  const sousTotal = lignes.reduce((s, l) => s + (l.montantCents ?? 0), 0);
  const adhesionCents = items.length > 0 ? ADHESION_CENTS : 0;
  const reduction = Math.min(Math.max(reductionCents, 0), sousTotal + adhesionCents);
  return {
    lignes,
    adhesionCents,
    reductionCents: reduction,
    totalCents: sousTotal + adhesionCents - reduction,
    incomplet: lignes.some((l) => l.montantCents == null),
  };
}

// ---------------------------------------------------------------- Échéancier

export type Plan = "1x" | "4x";

export type EcheancePrevue = { libelle: string; date: string; montantCents: number };

/** Répartit un montant en n parts ; les centimes restants vont sur la première. */
export function repartir(totalCents: number, n: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor(totalCents / n);
  const parts = Array(n).fill(base) as number[];
  parts[0] += totalCents - base * n;
  return parts;
}

/**
 * Construit l'échéancier. En 4 fois, les échéances déjà passées à la date
 * d'aujourd'hui sont regroupées en une seule, due immédiatement : une famille
 * qui s'inscrit en décembre règle en 3 fois (aujourd'hui, janvier, mars).
 */
export function construireEcheancier(
  totalCents: number,
  plan: Plan,
  aujourdhui: string,
  dates: readonly string[] = SAISON.echeances
): EcheancePrevue[] {
  if (totalCents <= 0) return [];
  const futures = dates.filter((d) => d > aujourdhui);
  const jours =
    plan === "1x" || futures.length === 0
      ? [aujourdhui]
      : futures.length === dates.length
        ? [...futures]
        : [aujourdhui, ...futures];
  const montants = repartir(totalCents, jours.length);
  return jours.map((date, k) => ({
    libelle:
      jours.length === 1 ? "Règlement en une fois" : `Échéance ${k + 1} sur ${jours.length}`,
    date,
    montantCents: montants[k],
  }));
}

export function formatEuros(cents: number | null | undefined): string {
  if (cents == null) return "à confirmer";
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}
