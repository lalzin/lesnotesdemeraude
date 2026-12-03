# Les Notes d'Émeraude

Refonte de lesnotesdemeraude.org : site vitrine, comptes famille, inscriptions,
paiement Stripe en une ou plusieurs fois, administration, e-mails et relances.

Next.js 16 (App Router) · Supabase (auth + Postgres) · Stripe · Resend puis Amazon SES · Vercel.

## Lancer en local

```bash
npm install
cp .env.example .env.local   # puis remplir
npm run dev
npm test                     # moteur de tarifs et d'échéancier
```

Sans variables d'environnement, le site vitrine et le calculateur de tarifs
fonctionnent ; les comptes et le paiement affichent « pas encore ouverts ».

## Mise en service

1. **Supabase** : créer un projet, exécuter `supabase/migrations/0001_init.sql`
   dans le SQL Editor, copier l'URL et les deux clés. Les e-mails de
   confirmation sont envoyés par le site (pas par Supabase) : rien à régler
   côté modèles d'e-mails.
2. **Stripe** : copier la clé secrète. Créer un webhook vers
   `https://<domaine>/api/stripe/webhook` avec l'événement
   `payment_intent.succeeded`, copier son secret.
3. **E-mails** : vérifier le domaine d'envoi chez Resend **et** chez Amazon SES
   (sortir SES du bac à sable), créer un utilisateur IAM limité à `ses:SendEmail`.
4. **Vercel** : importer le dépôt, saisir les variables de `.env.example`,
   dont `CRON_SECRET` (chaîne aléatoire). `vercel.json` programme le passage
   quotidien à 7 h UTC.
5. **Premier administrateur** : mettre son adresse dans `ADMIN_EMAILS`, puis
   créer son compte sur le site. Les suivants se nomment dans Admin > Réglages.

## Règles de tarif (src/lib/pricing.ts)

- 4 zones selon la commune de résidence ; adhésion de 35 € une fois par famille.
- Instrument enfant dégressif : 1er, 2e, 3e enfant (4e et suivants au tarif du 3e).
  Hors communes partenaires, pas de dégressivité (« N.C. » sur la grille).
- Instrument supplémentaire d'un même enfant : tarif « 2e instrument ».
- Chorale enfant incluse pour un enfant inscrit en instrument.
- Adulte chorale + instrument : formule 740 € (1 030 € hors communes).
- Quotient familial (Pleurtuit, Tréméreuc, Le Minihic) : 50 / 30 / 20 / 10 % sur
  les cours enfants et la formation musicale seule, selon la grille du bureau
  (`GRILLE_QF`). Appliqué seulement quand le bureau a coché « J'ai vu le
  courrier de la CAF » sur la fiche famille.
- Formation musicale seule : 130 € (zone A) ; ailleurs et pour l'orchestre, le
  bureau fixe le tarif.
- Pass Culture communal (La Richardais, Saint-Lunaire, Saint-Briac, Lancieux) :
  annoncé par la famille, saisi par le bureau comme un règlement.
- Allocation de rentrée scolaire : réponse oui/non obligatoire dans le compte.

## Parcours

1. La famille crée son compte, confirme son e-mail, complète ses coordonnées
   et ses élèves, puis demande une inscription par cours.
2. Le bureau valide (professeur, tarif imposé éventuel, mot pour la famille).
   Seules les inscriptions validées sont dues.
3. La famille règle en une fois ou en plusieurs (octobre, novembre, janvier,
   mars ; les échéances passées sont regroupées dans le premier règlement).
   Avec son accord, les échéances suivantes sont prélevées automatiquement.
4. Chèques, espèces, Pass Jeunes, Chèques-Vacances : le bureau les saisit sur
   la fiche famille ; le reste dû est réparti sur les échéances restantes.

## Justificatifs

Les familles déposent leurs documents dans « Mes justificatifs » (PDF ou photo,
4 Mo au plus, photos allégées dans le navigateur). Fichiers dans le bucket
privé `justificatifs`, sans politique d'accès : seul le serveur lit et écrit,
et délivre des liens valables une minute. Le bureau valide ou refuse dans
Admin > Justificatifs ; valider un courrier CAF confirme le quotient et
recalcule les tarifs. Le justificatif de domicile est exigé pour les communes
partenaires : tant qu'il n'est pas validé (en ligne ou coché « vu en main
propre » sur la fiche famille), aucune inscription ne peut être validée.

## Passage quotidien (src/lib/relances.ts)

- prélèvement des échéances du jour (une tentative ; en cas de refus, e-mail) ;
- rappel 5 jours avant chaque échéance ;
- relances des retards à 3, 10 et 20 jours ;
- relance à 4 et 12 jours des familles validées sans mode de règlement ;
- relance unique des comptes non activés après 2 jours.

Chaque message porte une clé unique dans `email_log` : rien ne part en double.
