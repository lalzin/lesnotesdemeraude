"use server";

import { redirect } from "next/navigation";
import { MAIL_BUREAU, supabaseConfigure } from "@/lib/config";
import { envoyer } from "@/lib/mail/send";
import { courriels } from "@/lib/mail/templates";
import { db } from "@/lib/supabase/admin";

const vers = (cle: "ok" | "erreur", message: string) =>
  redirect(`/contact?${cle}=${encodeURIComponent(message)}`);

export async function envoyerMessage(formData: FormData) {
  const nom = String(formData.get("nom") ?? "").trim().slice(0, 120);
  const email = String(formData.get("email") ?? "").trim().slice(0, 200);
  const telephone = String(formData.get("telephone") ?? "").trim().slice(0, 40);
  const message = String(formData.get("message") ?? "").trim().slice(0, 5000);
  // Champ caché : un humain ne le remplit pas.
  if (formData.get("site_web")) vers("ok", "Message envoyé.");
  if (!nom || !/^\S+@\S+\.\S+$/.test(email) || message.length < 10)
    vers("erreur", "Indiquez votre nom, une adresse e-mail valide et un message d'au moins 10 caractères.");

  if (supabaseConfigure())
    await db().from("contact_messages").insert({ nom, email, telephone, message });
  const r = await envoyer({
    ...courriels.contact(nom, email, telephone, message),
    to: MAIL_BUREAU,
    replyTo: email,
    kind: "contact",
  });
  if (!r.ok && !supabaseConfigure())
    vers("erreur", "Le message n'a pas pu partir. Écrivez-nous à ecoledemusique@lesnotesdemeraude.org ou appelez le 07 89 43 56 50.");
  vers("ok", "Message envoyé. Un bénévole de l'association vous répond au plus vite.");
}
