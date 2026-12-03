import { marquerTraite } from "@/actions/admin";
import { exigerAdmin } from "@/lib/auth";
import { dateCourte } from "@/lib/dates";
import { db } from "@/lib/supabase/admin";

export default async function Journal() {
  await exigerAdmin();
  const [{ data: messages }, { data: mails }] = await Promise.all([
    db().from("contact_messages").select("*").order("created_at", { ascending: false }).limit(50),
    db().from("email_log").select("*").order("created_at", { ascending: false }).limit(100),
  ]);
  return (
    <>
      <h1 className="text-4xl">Messages et e-mails</h1>
      <h2 className="mt-8 text-2xl">Messages du formulaire de contact</h2>
      <ul className="mt-4 space-y-3">
        {(messages ?? []).map((m) => (
          <li key={m.id} className={`carte ${m.traite ? "opacity-60" : ""}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p><strong>{m.nom}</strong>, <a className="lien" href={`mailto:${m.email}`}>{m.email}</a>{m.telephone ? `, ${m.telephone}` : ""} <span className="text-galet">le {dateCourte(m.created_at)}</span></p>
              {!m.traite && <form action={marquerTraite}><input type="hidden" name="id" value={m.id} /><button className="btn btn-contour btn-petit">Marquer comme traité</button></form>}
            </div>
            <p className="mt-2 whitespace-pre-line">{m.message}</p>
          </li>
        ))}
        {(messages ?? []).length === 0 && <li className="carte text-galet">Aucun message.</li>}
      </ul>

      <h2 className="mt-10 text-2xl">E-mails envoyés par le site</h2>
      <div className="carte mt-4 overflow-x-auto p-2 sm:p-4">
        <table className="tableau">
          <thead><tr><th>Date</th><th>Destinataire</th><th>Objet</th><th>Envoi</th></tr></thead>
          <tbody>
            {(mails ?? []).map((m) => (
              <tr key={m.id}>
                <td className="whitespace-nowrap">{dateCourte(m.created_at)}</td>
                <td>{m.to_email}</td>
                <td>{m.subject}{m.erreur && <span className="block text-sm text-galet">{m.erreur}</span>}</td>
                <td>{m.statut === "envoye" ? <span className="pastille pastille-ok">{m.provider === "ses" ? "Amazon SES" : "Resend"}</span> : <span className="pastille pastille-non">Échec</span>}</td>
              </tr>
            ))}
            {(mails ?? []).length === 0 && <tr><td colSpan={4} className="text-galet">Aucun e-mail envoyé.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
