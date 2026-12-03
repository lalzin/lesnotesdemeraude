"use server";

import { redirect } from "next/navigation";
import { estAdmin } from "@/lib/auth";
import { SITE_URL, supabaseConfigure } from "@/lib/config";
import { envoyer } from "@/lib/mail/send";
import { courriels } from "@/lib/mail/templates";
import { lienActivation } from "@/lib/relances";
import { db } from "@/lib/supabase/admin";
import { clientSession } from "@/lib/supabase/server";

const q = (chemin: string, cle: string, message: string) =>
  redirect(`${chemin}${chemin.includes("?") ? "&" : "?"}${cle}=${encodeURIComponent(message)}`);

const INDISPONIBLE = "Les comptes ne sont pas encore ouverts sur ce site. Revenez bientôt ou contactez l'école.";

/** N'accepte que les chemins internes comme destination après connexion. */
function cheminSur(v: FormDataEntryValue | null): string {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/espace";
}

export async function creerCompte(formData: FormData) {
  if (!supabaseConfigure()) q("/inscription", "erreur", INDISPONIBLE);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const motDePasse = String(formData.get("mot_de_passe") ?? "");
  const prenom = String(formData.get("prenom") ?? "").trim().slice(0, 80);
  const nom = String(formData.get("nom") ?? "").trim().slice(0, 80);
  if (!/^\S+@\S+\.\S+$/.test(email)) q("/inscription", "erreur", "Cette adresse e-mail n'est pas valide.");
  if (motDePasse.length < 8) q("/inscription", "erreur", "Choisissez un mot de passe d'au moins 8 caractères.");
  if (!prenom || !nom) q("/inscription", "erreur", "Indiquez votre prénom et votre nom.");

  const { data, error } = await db().auth.admin.generateLink({
    type: "signup",
    email,
    password: motDePasse,
  });
  if (error || !data.user || !data.properties?.hashed_token) {
    if (error?.message?.toLowerCase().includes("already"))
      q("/connexion", "erreur", "Un compte existe déjà avec cette adresse. Connectez-vous, ou choisissez un nouveau mot de passe.");
    q("/inscription", "erreur", "Le compte n'a pas pu être créé. Réessayez dans un instant.");
  }
  await db()
    .from("families")
    .upsert({ user_id: data.user!.id, email, prenom, nom }, { onConflict: "user_id" });

  const url = `${SITE_URL}/auth/confirmer?jeton=${data.properties!.hashed_token}&type=signup`;
  await envoyer({ ...courriels.confirmationCompte(url), to: email, kind: "confirmation_compte" });
  redirect(`/inscription?envoye=${encodeURIComponent(email)}`);
}

export async function renvoyerActivation(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (supabaseConfigure() && email) {
    const url = await lienActivation(email);
    if (url) await envoyer({ ...courriels.confirmationCompte(url), to: email, kind: "confirmation_compte" });
  }
  redirect(`/inscription?envoye=${encodeURIComponent(email)}`);
}

/** Étape finale des liens reçus par e-mail (activation, mot de passe oublié). */
export async function confirmerJeton(formData: FormData) {
  const jeton = String(formData.get("jeton") ?? "");
  const type = String(formData.get("type") ?? "");
  if (!supabaseConfigure() || !jeton || !["signup", "magiclink", "recovery"].includes(type))
    q("/connexion", "erreur", "Ce lien n'est pas valide.");
  const supabase = await clientSession();
  const { data, error } = await supabase.auth.verifyOtp({
    token_hash: jeton,
    type: type as "signup" | "magiclink" | "recovery",
  });
  if (error)
    q(
      type === "recovery" ? "/mot-de-passe-oublie" : "/connexion",
      "erreur",
      "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau."
    );
  if (type !== "recovery" && data.user?.email && (await estAdmin(data.user.id, data.user.email)))
    redirect("/admin");
  redirect(type === "recovery" ? "/reinitialiser" : "/espace?ok=" + encodeURIComponent("Votre compte est activé. Complétez les informations de votre famille."));
}

export async function seConnecter(formData: FormData) {
  if (!supabaseConfigure()) q("/connexion", "erreur", INDISPONIBLE);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const suite = cheminSur(formData.get("suite"));
  const supabase = await clientSession();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: String(formData.get("mot_de_passe") ?? ""),
  });
  if (error) {
    if (error.message.toLowerCase().includes("not confirmed"))
      redirect(`/connexion?nonactive=${encodeURIComponent(email)}`);
    q("/connexion", "erreur", "Adresse e-mail ou mot de passe incorrect.");
  }
  // Un administrateur arrive dans l'administration : il n'a pas besoin de famille.
  if (suite === "/espace" && data.user && (await estAdmin(data.user.id, email))) redirect("/admin");
  redirect(suite);
}

export async function seDeconnecter() {
  if (supabaseConfigure()) {
    const supabase = await clientSession();
    await supabase.auth.signOut();
  }
  redirect("/");
}

export async function demanderReinitialisation(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (supabaseConfigure() && email) {
    const { data } = await db().auth.admin.generateLink({ type: "recovery", email });
    if (data?.properties?.hashed_token) {
      const url = `${SITE_URL}/auth/confirmer?jeton=${data.properties.hashed_token}&type=recovery`;
      await envoyer({ ...courriels.reinitialisation(url), to: email, kind: "reinitialisation" });
    }
  }
  // Même réponse que le compte existe ou non.
  q("/mot-de-passe-oublie", "ok", "Si un compte existe avec cette adresse, un e-mail vient de partir avec un lien pour choisir un nouveau mot de passe.");
}

export async function changerMotDePasse(formData: FormData) {
  const motDePasse = String(formData.get("mot_de_passe") ?? "");
  if (motDePasse.length < 8) q("/reinitialiser", "erreur", "Choisissez un mot de passe d'au moins 8 caractères.");
  const supabase = await clientSession();
  const { error } = await supabase.auth.updateUser({ password: motDePasse });
  if (error) q("/mot-de-passe-oublie", "erreur", "Votre session a expiré. Demandez un nouveau lien.");
  const { data } = await supabase.auth.getUser();
  if (data.user?.email && (await estAdmin(data.user.id, data.user.email)))
    q("/admin", "ok", "Votre mot de passe est changé.");
  q("/espace", "ok", "Votre mot de passe est changé.");
}
