import { changerRole } from "@/actions/admin";
import Message from "@/components/Message";
import { exigerAdmin } from "@/lib/auth";
import { CRON_SECRET, RESEND_API_KEY, SES_ACCESS_KEY_ID, STRIPE_WEBHOOK_SECRET } from "@/lib/config";
import { stripeConfigure } from "@/lib/stripe";
import { db } from "@/lib/supabase/admin";

export default async function Reglages({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  await exigerAdmin();
  const sp = await searchParams;
  const { data: profils } = await db().from("profiles").select("id").eq("role", "admin");
  const ids = (profils ?? []).map((p) => p.id);
  const { data: comptes } = ids.length ? await db().from("families").select("email, prenom, nom").in("user_id", ids) : { data: [] };
  const SERVICES = [
    { nom: "Paiement par carte (Stripe)", ok: stripeConfigure() },
    { nom: "Confirmation des paiements (webhook Stripe)", ok: Boolean(STRIPE_WEBHOOK_SECRET) },
    { nom: "E-mails par Resend", ok: Boolean(RESEND_API_KEY) },
    { nom: "E-mails de secours par Amazon SES", ok: Boolean(SES_ACCESS_KEY_ID) },
    { nom: "Relances quotidiennes (cron)", ok: Boolean(CRON_SECRET) },
  ];
  return (
    <>
      <h1 className="text-4xl">Réglages</h1>
      <div className="mt-6"><Message {...sp} /></div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="carte">
          <h2 className="text-2xl">Administrateurs</h2>
          <ul className="mt-3 divide-y divide-brume">
            {(comptes ?? []).map((c) => (
              <li key={c.email} className="flex items-center justify-between gap-3 py-2.5">
                <span>{[c.prenom, c.nom].filter(Boolean).join(" ")} <span className="text-galet">{c.email}</span></span>
                <form action={changerRole}><input type="hidden" name="email" value={c.email} /><input type="hidden" name="role" value="famille" /><button className="lien text-sm">Retirer les droits</button></form>
              </li>
            ))}
          </ul>
          <form action={changerRole} className="mt-5 flex flex-wrap items-end gap-3 border-t border-brume pt-5">
            <input type="hidden" name="role" value="admin" />
            <div className="flex-1"><label htmlFor="email" className="etiquette">Nommer un administrateur</label><input id="email" name="email" type="email" required placeholder="adresse e-mail de son compte" className="champ" /></div>
            <button className="btn btn-bleu btn-petit">Donner les droits</button>
          </form>
          <p className="aide">La personne doit d&apos;abord créer son compte sur le site.</p>
        </div>
        <div className="carte">
          <h2 className="text-2xl">Services branchés</h2>
          <ul className="mt-3 space-y-2">
            {SERVICES.map((s) => (
              <li key={s.nom} className="flex items-center justify-between gap-3">
                <span>{s.nom}</span>
                <span className={`pastille ${s.ok ? "pastille-ok" : "pastille-non"}`}>{s.ok ? "Actif" : "À configurer"}</span>
              </li>
            ))}
          </ul>
          <p className="aide">Les clés se règlent dans les variables d&apos;environnement Vercel (voir le fichier README).</p>
        </div>
      </div>
    </>
  );
}
