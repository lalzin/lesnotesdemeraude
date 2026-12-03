import "server-only";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import {
  MAIL_FROM,
  MAIL_REPLY_TO,
  RESEND_API_KEY,
  SES_ACCESS_KEY_ID,
  SES_REGION,
  SES_SECRET_ACCESS_KEY,
  supabaseConfigure,
} from "@/lib/config";
import { db } from "@/lib/supabase/admin";

export type Courriel = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Nature du message, pour le journal (ex. « relance_echeance »). */
  kind: string;
  familyId?: string | null;
  /** Si fournie, le message ne part qu'une fois pour cette clé. */
  dedupeKey?: string;
  replyTo?: string;
};

type Resultat = { ok: boolean; provider: string | null; erreur?: string; dejaEnvoye?: boolean };

async function parResend(m: Courriel): Promise<void> {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: MAIL_FROM,
      to: [m.to],
      subject: m.subject,
      html: m.html,
      text: m.text,
      reply_to: m.replyTo ?? MAIL_REPLY_TO,
    }),
  });
  if (!r.ok) {
    // 429 = quota gratuit (journalier ou mensuel) ou débit dépassé.
    throw new Error(`Resend ${r.status} : ${(await r.text()).slice(0, 300)}`);
  }
}

let ses: SESv2Client | null = null;

async function parSes(m: Courriel): Promise<void> {
  ses ??= new SESv2Client({
    region: SES_REGION,
    credentials: { accessKeyId: SES_ACCESS_KEY_ID, secretAccessKey: SES_SECRET_ACCESS_KEY },
  });
  await ses.send(
    new SendEmailCommand({
      FromEmailAddress: MAIL_FROM,
      Destination: { ToAddresses: [m.to] },
      ReplyToAddresses: [m.replyTo ?? MAIL_REPLY_TO],
      Content: {
        Simple: {
          Subject: { Data: m.subject, Charset: "UTF-8" },
          Body: {
            Html: { Data: m.html, Charset: "UTF-8" },
            Text: { Data: m.text, Charset: "UTF-8" },
          },
        },
      },
    })
  );
}

/**
 * Envoie un e-mail : Resend d'abord ; si Resend échoue (quota gratuit épuisé,
 * panne, clé absente), Amazon SES prend le relais. Chaque envoi est journalisé.
 */
export async function envoyer(m: Courriel): Promise<Resultat> {
  const journal = supabaseConfigure();

  if (journal && m.dedupeKey) {
    // On réserve la clé avant d'envoyer : deux exécutions simultanées du cron
    // ne peuvent pas envoyer deux fois la même relance.
    const { error } = await db().from("email_log").insert({
      family_id: m.familyId ?? null,
      to_email: m.to,
      subject: m.subject,
      kind: m.kind,
      dedupe_key: m.dedupeKey,
      statut: "en_cours",
    });
    if (error) return { ok: true, provider: null, dejaEnvoye: true };
  }

  const erreurs: string[] = [];
  let provider: string | null = null;

  if (RESEND_API_KEY) {
    try {
      await parResend(m);
      provider = "resend";
    } catch (e) {
      erreurs.push(String(e instanceof Error ? e.message : e));
    }
  }
  if (!provider && SES_ACCESS_KEY_ID && SES_SECRET_ACCESS_KEY) {
    try {
      await parSes(m);
      provider = "ses";
    } catch (e) {
      erreurs.push("SES : " + String(e instanceof Error ? e.message : e));
    }
  }
  if (!provider && !RESEND_API_KEY && !SES_ACCESS_KEY_ID) {
    erreurs.push("Aucun service d'e-mail configuré");
    console.info(`[e-mail non envoyé] ${m.to} — ${m.subject}\n${m.text}`);
  }

  const ligne = {
    provider,
    statut: provider ? "envoye" : "echec",
    erreur: erreurs.length ? erreurs.join(" | ").slice(0, 1000) : null,
  };
  if (journal) {
    if (m.dedupeKey) {
      // En cas d'échec, on libère la clé pour que le prochain passage réessaie.
      if (provider) await db().from("email_log").update(ligne).eq("dedupe_key", m.dedupeKey);
      else
        await db()
          .from("email_log")
          .update({ ...ligne, dedupe_key: null })
          .eq("dedupe_key", m.dedupeKey);
    } else {
      await db().from("email_log").insert({
        family_id: m.familyId ?? null,
        to_email: m.to,
        subject: m.subject,
        kind: m.kind,
        ...ligne,
      });
    }
  }
  if (!provider) console.error("[e-mail] échec :", erreurs.join(" | "));
  return { ok: Boolean(provider), provider, erreur: ligne.erreur ?? undefined };
}
