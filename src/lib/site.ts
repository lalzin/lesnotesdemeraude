// Contenu du site, repris de lesnotesdemeraude.org (décembre 2026).

export const ECOLE = {
  nom: "Les Notes d'Émeraude",
  baseline: "École de musique intercommunale de la Côte d'Émeraude",
  email: "ecoledemusique@lesnotesdemeraude.org",
  telephones: ["07 89 43 56 50", "06 62 00 38 88"],
  siege: "1, esplanade des Équipages, 35730 Pleurtuit",
  sites: [
    { ville: "Pleurtuit", adresse: "École de musique, 69, rue de Dinard, 35730 Pleurtuit" },
    {
      ville: "Saint-Briac-sur-Mer",
      adresse: "Ancien Presbytère, rue du Vieux-Clocher, 35800 Saint-Briac-sur-Mer",
    },
  ],
  facebook: "https://www.facebook.com/profile.php?id=61577325984112",
  instagram: "https://www.instagram.com/lesnotesdemeraude/",
};

export const COMMUNES_PARTENAIRES = [
  "Lancieux",
  "Le Minihic-sur-Rance",
  "Pleurtuit",
  "La Richardais",
  "Saint-Briac",
  "Saint-Lunaire",
  "Tréméreuc",
];

export const NAV = [
  { href: "/cours", label: "Cours et activités" },
  { href: "/tarifs", label: "Tarifs" },
  { href: "/actualites", label: "Actualités" },
  { href: "/faq", label: "Questions fréquentes" },
  { href: "/contact", label: "Contact" },
];

export const INSTRUMENTS_ENSEIGNES = [
  { nom: "Accordéon", duree: "30 min", forme: "Individuel", lieu: "Pleurtuit" },
  { nom: "Batterie", duree: "30 min", forme: "Individuel", lieu: "Pleurtuit et Saint-Briac" },
  { nom: "Clarinette", duree: "30 min", forme: "Individuel", lieu: "Pleurtuit", note: "selon le nombre d'inscrits" },
  { nom: "Flûte", duree: "30 min", forme: "Individuel", lieu: "Pleurtuit" },
  { nom: "Guitare", duree: "30 min", forme: "Individuel", lieu: "Pleurtuit et Saint-Briac" },
  { nom: "Piano", duree: "30 min", forme: "Individuel", lieu: "Pleurtuit et Saint-Briac" },
  { nom: "Saxophone", duree: "30 min", forme: "Individuel", lieu: "Pleurtuit" },
  { nom: "Synthé", duree: "30 min", forme: "Individuel", lieu: "Pleurtuit" },
  { nom: "Trompette", duree: "30 min", forme: "Individuel", lieu: "Pleurtuit" },
  { nom: "Violon", duree: "30 min", forme: "Individuel", lieu: "Pleurtuit" },
  { nom: "Éveil musical", duree: "45 min", forme: "Collectif", lieu: "Pleurtuit et Saint-Briac" },
  { nom: "Orchestre", duree: "1 h", forme: "Collectif", lieu: "Pleurtuit" },
] as { nom: string; duree: string; forme: string; lieu: string; note?: string }[];

export const CHANT = [
  { nom: "Chant individuel", duree: "30 min", lieu: "Pleurtuit et Saint-Briac" },
  { nom: "Octuor", duree: "1 h 30", lieu: "Saint-Briac" },
  { nom: "Chorale enfant", duree: "45 min", lieu: "Pleurtuit" },
  { nom: "Chorale adultes", duree: "1 h 30", lieu: "Pleurtuit et Saint-Briac" },
  { nom: "Gospel", duree: "stage de 9 jours en août", lieu: "Plévenon" },
];

export const FAQ = [
  {
    q: "Qui peut s'inscrire à l'école de musique ?",
    r: "L'école est ouverte aux enfants à partir de 4 ans, aux adolescents et aux adultes, débutants ou confirmés.",
  },
  {
    q: "Quand commencent les cours ?",
    r: "Les cours suivent le calendrier scolaire. Pour la saison 2026-2027, ils ont commencé le 14 septembre 2026.",
  },
  {
    q: "Quels sont les tarifs ?",
    r: "Ils dépendent de la formule choisie et de la subvention accordée par votre commune de résidence. Les habitants de Pleurtuit, Tréméreuc et du Minihic-sur-Rance bénéficient d'une réduction de 10 à 50 % sur les cours enfants selon leur quotient familial. La page Tarifs calcule le montant pour votre famille.",
    lien: { href: "/tarifs", label: "Calculer mon tarif" },
  },
  {
    q: "Où se déroulent les cours ?",
    r: "À Pleurtuit, à l'école de musique, 69, rue de Dinard. À Saint-Briac-sur-Mer, dans l'ancien presbytère, rue du Vieux-Clocher.",
  },
  {
    q: "Quels instruments peut-on apprendre ?",
    r: "Piano, guitare, violon, flûte, batterie, synthé, accordéon, saxophone, trompette, clarinette et chant. Les plus petits commencent par l'éveil musical, et l'orchestre réunit les élèves qui veulent jouer ensemble.",
  },
  {
    q: "Comment s'inscrire ?",
    r: "Créez un compte famille sur ce site, ajoutez les élèves, déposez votre justificatif de domicile et choisissez les cours. Le bureau valide chaque demande, puis vous réglez en ligne. Vous pouvez aussi nous remettre le formulaire papier lors des permanences, des portes ouvertes de juin ou des forums des associations de Pleurtuit et Saint-Briac.",
    lien: { href: "/inscription", label: "Créer un compte famille" },
  },
  {
    q: "Peut-on payer en plusieurs fois ?",
    r: "Oui, en 4 échéances : octobre, novembre, janvier et mars. Sur ce site, les échéances suivantes peuvent être prélevées automatiquement sur votre carte. Le chèque et les espèces restent acceptés lors des permanences, ainsi que le Pass Culture communal pour les habitants de La Richardais, Saint-Lunaire, Saint-Briac et Lancieux.",
  },
  {
    q: "Peut-on se faire rembourser en cours d'année ?",
    r: "Non. L'engagement de l'élève vaut pour l'année entière : aucun remboursement n'est possible en cours d'année.",
  },
  {
    q: "L'école prête-t-elle des instruments ?",
    r: "Oui, un prêt d'instrument est possible. Parlez-en au bureau ou au professeur au moment de l'inscription.",
  },
];

export type Actualite = {
  slug: string;
  titre: string;
  date: string;
  resume: string;
  corps: string[];
  liste?: string[];
  document?: { href: string; label: string };
  image?: string;
};

export const ACTUALITES: Actualite[] = [
  {
    slug: "concert-chants-marins",
    titre: "Concert de chants marins avec les chorales adultes et enfants de Pleurtuit",
    date: "2026-11-10",
    resume: "Vendredi 13 novembre 2026 à 20 h 15, avec les chorales Chanterance.",
    corps: [
      "Les chorales adultes et enfants des Notes d'Émeraude chantent la mer avec les chorales Chanterance, le vendredi 13 novembre 2026 à 20 h 15.",
    ],
    document: { href: "/documents/concert-chants-marins-2026-11-13.pdf", label: "Voir l'affiche du concert" },
  },
  {
    slug: "grand-loto",
    titre: "Grand loto de l'école de musique",
    date: "2026-11-02",
    resume: "Dimanche 29 novembre 2026 à 14 h, salle des fêtes de Saint-Briac-sur-Mer.",
    corps: [
      "Dimanche 29 novembre 2026, à partir de 14 h à la salle des fêtes de Saint-Briac-sur-Mer, grand loto animé par Steven.",
      "De nombreux lots sont à gagner, dont un bon d'achat de 500 €, un bon d'achat de 250 €, cinq bons d'achat de 100 € et des lots surprises.",
      "Ouverture des portes dès 11 h. Petite restauration et buvette sur place.",
    ],
  },
  {
    slug: "il-reste-quelques-places",
    titre: "Rentrée 2026 : il reste quelques places",
    date: "2026-10-07",
    resume: "Éveil musical, batterie, violon et flûte traversière à Pleurtuit.",
    corps: [
      "Il n'est pas trop tard pour inscrire vos enfants. Des places restent disponibles, uniquement à Pleurtuit, dans les créneaux suivants :",
    ],
    liste: [
      "Éveil musical 1 (à partir de 4 ans) : le mercredi de 11 h 15 à 12 h",
      "Éveil musical 2 (à partir de 6 ans) : le mercredi de 10 h 30 à 11 h 15",
      "Batterie : le mercredi de 13 h 30 à 18 h",
      "Violon : le jeudi à partir de 16 h et le vendredi à partir de 17 h",
      "Flûte traversière : le mercredi de 18 h 15 à 20 h 30",
    ],
    image: "/images/violon-eleve.jpg",
  },
  {
    slug: "permanences-inscriptions",
    titre: "Permanences d'inscription 2026-2027",
    date: "2026-08-31",
    resume: "Retrouvez-nous aux forums des associations de Saint-Briac et de Pleurtuit.",
    corps: ["Nous serons présents aux forums des associations :"],
    liste: [
      "Saint-Briac : vendredi 4 septembre 2026, de 16 h 30 à 19 h, salle omnisports de la Vallée Gatorge",
      "Pleurtuit : samedi 5 septembre 2026, de 9 h à 13 h 30, espace Delta",
    ],
  },
  {
    slug: "audition-portes-ouvertes",
    titre: "Audition et portes ouvertes de l'école",
    date: "2026-05-25",
    resume: "Samedi 20 juin 2026 : les élèves présentent leur travail de l'année.",
    corps: [
      "Une journée placée sous le signe de la convivialité, où les élèves de l'école de musique présentent leur travail de l'année. L'occasion de découvrir des talents, de rencontrer les professeurs, de les questionner sur leur pratique et d'échanger avec les élèves.",
      "Les responsables des Notes d'Émeraude seront présents pour répondre à vos questions et prendre les préinscriptions pour la rentrée de septembre.",
    ],
  },
];

export const PARTENAIRES = [
  { nom: "Département d'Ille-et-Vilaine", src: "/partenaires/ille-et-vilaine.png" },
  { nom: "Communauté de communes Côte d'Émeraude", src: "/partenaires/ccce.jpg" },
  { nom: "Lancieux", src: "/partenaires/lancieux.png" },
  { nom: "Le Minihic-sur-Rance", src: "/partenaires/le-minihic.png" },
  { nom: "Pleurtuit", src: "/partenaires/pleurtuit.jpg" },
  { nom: "La Richardais", src: "/partenaires/la-richardais.jpg" },
  { nom: "Saint-Briac-sur-Mer", src: "/partenaires/saint-briac.png" },
  { nom: "Saint-Lunaire", src: "/partenaires/saint-lunaire.jpg" },
  { nom: "Tréméreuc", src: "/partenaires/tremereuc.png" },
  { nom: "Crédit Mutuel de Bretagne", src: "/partenaires/cmb.png" },
];
