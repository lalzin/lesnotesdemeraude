import { SITE_URL } from "@/lib/config";
import { dateLongue } from "@/lib/dates";
import { formatEuros, type LigneDevis } from "@/lib/pricing";

type Gabarit = { subject: string; html: string; text: string };
type Bloc = { titre: string; paragraphes: string[]; bouton?: { texte: string; url: string }; apres?: string[] };

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function gabarit(subject: string, b: Bloc): Gabarit {
  const p = (t: string) =>
    `<p style="margin:0 0 14px;font-size:16px;line-height:1.55;color:#14233a">${esc(t).replace(/\n/g, "<br>")}</p>`;
  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#f2f7fc;font-family:Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f7fc;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:#3e86cd;padding:22px 28px;color:#ffffff;font-family:Georgia,serif;font-size:20px">Les Notes d'Émeraude</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 18px;font-family:Georgia,serif;font-weight:normal;font-size:24px;line-height:1.25;color:#173d66">${esc(b.titre)}</h1>
${b.paragraphes.map(p).join("")}
${b.bouton ? `<p style="margin:22px 0"><a href="${b.bouton.url}" style="display:inline-block;background:#f6c453;color:#14233a;text-decoration:none;font-weight:bold;padding:13px 22px;border-radius:999px;font-size:16px">${esc(b.bouton.texte)}</a></p>` : ""}
${(b.apres ?? []).map(p).join("")}
</td></tr>
<tr><td style="padding:18px 28px;background:#f2f7fc;font-size:13px;line-height:1.5;color:#4d5d73">
École de musique intercommunale de la Côte d'Émeraude<br>69, rue de Dinard, 35730 Pleurtuit · Ancien Presbytère, 35800 Saint-Briac-sur-Mer<br>07 89 43 56 50 · 06 62 00 38 88 · ecoledemusique@lesnotesdemeraude.org
</td></tr></table></td></tr></table></body></html>`;
  const text = [
    b.titre,
    "",
    ...b.paragraphes,
    ...(b.bouton ? ["", `${b.bouton.texte} : ${b.bouton.url}`] : []),
    ...(b.apres ?? []),
    "",
    "Les Notes d'Émeraude — 07 89 43 56 50 — ecoledemusique@lesnotesdemeraude.org",
  ].join("\n");
  return { subject, html, text };
}

const lien = (chemin: string) => SITE_URL + chemin;

export const courriels = {
  confirmationCompte: (url: string) =>
    gabarit("Activez votre compte famille", {
      titre: "Bienvenue aux Notes d'Émeraude",
      paragraphes: [
        "Votre compte famille est presque prêt. Confirmez votre adresse e-mail pour l'activer, puis inscrivez les membres de votre famille aux cours.",
      ],
      bouton: { texte: "Activer mon compte", url },
      apres: ["Si vous n'êtes pas à l'origine de cette demande, ignorez ce message."],
    }),

  relanceConfirmation: (url: string) =>
    gabarit("Votre compte famille n'est pas encore activé", {
      titre: "Il reste une étape pour activer votre compte",
      paragraphes: [
        "Vous avez créé un compte famille aux Notes d'Émeraude, mais votre adresse e-mail n'a pas encore été confirmée. Sans cette confirmation, vous ne pouvez pas demander d'inscription.",
      ],
      bouton: { texte: "Activer mon compte", url },
    }),

  reinitialisation: (url: string) =>
    gabarit("Choisir un nouveau mot de passe", {
      titre: "Choisir un nouveau mot de passe",
      paragraphes: ["Ce lien vous permet de choisir un nouveau mot de passe. Il est valable une heure."],
      bouton: { texte: "Choisir un nouveau mot de passe", url },
      apres: ["Si vous n'avez rien demandé, ignorez ce message : votre mot de passe reste inchangé."],
    }),

  demandeRecue: (eleve: string, activite: string) =>
    gabarit(`Demande d'inscription reçue pour ${eleve}`, {
      titre: "Nous avons bien reçu votre demande",
      paragraphes: [
        `Demande d'inscription de ${eleve} : ${activite}.`,
        "Le bureau de l'association l'étudie et vous répond par e-mail. Rien n'est à régler pour l'instant : le paiement s'ouvre une fois l'inscription validée.",
      ],
      bouton: { texte: "Suivre ma demande", url: lien("/espace") },
    }),

  decision: (eleve: string, activite: string, statut: "validee" | "liste_attente" | "refusee", note?: string | null) => {
    if (statut === "validee")
      return gabarit(`Inscription validée pour ${eleve}`, {
        titre: `L'inscription de ${eleve} est validée`,
        paragraphes: [
          `${activite}.`,
          ...(note ? [note] : []),
          "Vous pouvez maintenant régler en ligne, en une fois ou en plusieurs échéances. L'engagement vaut pour l'année entière : aucun remboursement n'est possible en cours d'année.",
        ],
        bouton: { texte: "Régler mon inscription", url: lien("/espace/paiements") },
      });
    return gabarit(
      statut === "liste_attente"
        ? `${eleve} est sur liste d'attente`
        : `Demande d'inscription de ${eleve} non retenue`,
      {
        titre:
          statut === "liste_attente"
            ? `${eleve} est sur liste d'attente`
            : `Nous ne pouvons pas donner suite à la demande de ${eleve}`,
        paragraphes: [
          `${activite}.`,
          ...(note ? [note] : []),
          statut === "liste_attente"
            ? "Nous vous écrivons dès qu'une place se libère. Rien n'est à régler pour cette demande."
            : "Rien n'est à régler pour cette demande. Vous pouvez nous écrire pour étudier une autre solution.",
        ],
        bouton: { texte: "Voir mon espace famille", url: lien("/espace") },
      }
    );
  },

  paiementRecu: (montant: number, methode: string, reste: number) =>
    gabarit(`Paiement reçu : ${formatEuros(montant)}`, {
      titre: `Nous avons reçu votre paiement de ${formatEuros(montant)}`,
      paragraphes: [
        `Mode de règlement : ${methode}.`,
        reste > 0
          ? `Il reste ${formatEuros(reste)} à régler selon votre échéancier.`
          : "Votre saison est entièrement réglée. Merci.",
      ],
      bouton: { texte: "Voir mes paiements", url: lien("/espace/paiements") },
    }),

  echeanceAVenir: (montant: number, date: string, automatique: boolean) =>
    gabarit(`Échéance de ${formatEuros(montant)} le ${dateLongue(date)}`, {
      titre: `Votre prochaine échéance arrive le ${dateLongue(date)}`,
      paragraphes: [
        automatique
          ? `${formatEuros(montant)} seront prélevés sur votre carte enregistrée à cette date. Vous n'avez rien à faire.`
          : `${formatEuros(montant)} sont à régler à cette date. Vous pouvez payer dès maintenant depuis votre espace famille.`,
      ],
      bouton: { texte: automatique ? "Voir mon échéancier" : "Régler cette échéance", url: lien("/espace/paiements") },
    }),

  echecPrelevement: (montant: number, date: string) =>
    gabarit(`Le prélèvement de ${formatEuros(montant)} n'a pas abouti`, {
      titre: "Le prélèvement de votre échéance n'a pas abouti",
      paragraphes: [
        `Votre banque a refusé le prélèvement de ${formatEuros(montant)} prévu le ${dateLongue(date)}. Cela arrive quand la carte a expiré ou quand le plafond est atteint.`,
        "Réglez cette échéance depuis votre espace famille, avec la même carte ou une autre.",
      ],
      bouton: { texte: "Régler cette échéance", url: lien("/espace/paiements") },
    }),

  relanceEcheance: (montant: number, date: string, rang: number) =>
    gabarit(
      rang >= 3
        ? `Dernier rappel : ${formatEuros(montant)} à régler`
        : `Rappel : ${formatEuros(montant)} à régler`,
      {
        titre:
          rang >= 3
            ? "Votre échéance est toujours en attente"
            : "Une échéance attend votre règlement",
        paragraphes: [
          `L'échéance de ${formatEuros(montant)} prévue le ${dateLongue(date)} n'est pas réglée.`,
          rang >= 3
            ? "Sans règlement ni nouvelles de votre part, le bureau de l'association prendra contact avec vous. Si vous rencontrez une difficulté, écrivez-nous : nous trouverons une solution."
            : "Vous pouvez la régler en ligne par carte. Si vous avez déjà remis un chèque ou des espèces, ne tenez pas compte de ce message : il sera enregistré sous peu.",
        ],
        bouton: { texte: "Régler cette échéance", url: lien("/espace/paiements") },
      }
    ),

  relanceReglement: (total: number, lignes: LigneDevis[]) =>
    gabarit("Votre inscription est validée, il reste à la régler", {
      titre: "Il reste à choisir votre mode de règlement",
      paragraphes: [
        `Votre inscription est validée pour un montant de ${formatEuros(total)} :`,
        lignes.map((l) => `• ${l.membreNom} — ${l.libelle}`).join("\n"),
        "Réglez en une fois ou en plusieurs échéances depuis votre espace famille.",
      ],
      bouton: { texte: "Régler mon inscription", url: lien("/espace/paiements") },
    }),

  documentDecide: (titre: string, valide: boolean, motif?: string | null) =>
    gabarit(valide ? `Document validé : ${titre}` : `Document à renvoyer : ${titre}`, {
      titre: valide ? "Votre document est validé" : "Votre document n'a pas pu être validé",
      paragraphes: valide
        ? [`${titre} : le bureau l'a vérifié. Vous n'avez rien d'autre à faire.`]
        : [
            `${titre} : le bureau n'a pas pu le valider.`,
            ...(motif ? [`Motif : ${motif}`] : []),
            "Déposez un nouveau document depuis votre espace famille.",
          ],
      bouton: { texte: valide ? "Voir mes justificatifs" : "Déposer un nouveau document", url: lien("/espace/documents") },
    }),

  nouveauDocument: (famille: string, titre: string) =>
    gabarit(`Justificatif à vérifier : ${famille}`, {
      titre: "Un justificatif attend votre vérification",
      paragraphes: [`Famille ${famille}`, titre],
      bouton: { texte: "Ouvrir les justificatifs", url: lien("/admin/documents") },
    }),

  contact: (nom: string, email: string, telephone: string, message: string) =>
    gabarit(`Message de ${nom} depuis le site`, {
      titre: `Message de ${nom}`,
      paragraphes: [`E-mail : ${email}`, ...(telephone ? [`Téléphone : ${telephone}`] : []), message],
    }),

  nouvelleDemande: (famille: string, eleve: string, activite: string) =>
    gabarit(`Nouvelle demande d'inscription : ${eleve}`, {
      titre: "Une demande d'inscription attend votre validation",
      paragraphes: [`Famille ${famille}`, `${eleve} : ${activite}`],
      bouton: { texte: "Ouvrir les inscriptions", url: lien("/admin/inscriptions") },
    }),
};
