// Configuration lue dans l'environnement. Le site vitrine fonctionne sans
// aucune variable ; les comptes, le paiement et les e-mails s'activent quand
// leurs clés sont présentes.

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export function supabaseConfigure(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_SERVICE_ROLE_KEY);
}

export const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY ?? "";
export const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET ?? "";

export const RESEND_API_KEY = process.env.RESEND_API_KEY ?? "";
export const SES_REGION = process.env.SES_REGION ?? "eu-west-3";
export const SES_ACCESS_KEY_ID = process.env.SES_ACCESS_KEY_ID ?? "";
export const SES_SECRET_ACCESS_KEY = process.env.SES_SECRET_ACCESS_KEY ?? "";
export const MAIL_FROM =
  process.env.MAIL_FROM ?? "Les Notes d'Émeraude <ecoledemusique@lesnotesdemeraude.org>";
export const MAIL_REPLY_TO = process.env.MAIL_REPLY_TO ?? "ecoledemusique@lesnotesdemeraude.org";
/** Adresse qui reçoit les messages du formulaire de contact et les alertes du bureau. */
export const MAIL_BUREAU = process.env.MAIL_BUREAU ?? "ecoledemusique@lesnotesdemeraude.org";

export const CRON_SECRET = process.env.CRON_SECRET ?? "";

/** Adresses promues administrateur à leur première connexion (séparées par des virgules). */
export const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
