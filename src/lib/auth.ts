import "server-only";
import { redirect } from "next/navigation";
import { ADMIN_EMAILS, supabaseConfigure } from "./config";
import { clientSession } from "./supabase/server";
import { db } from "./supabase/admin";
import type { Family } from "./types";

export type Utilisateur = { id: string; email: string; admin: boolean };

/** Utilisateur connecté, ou null. Promeut les adresses de ADMIN_EMAILS. */
export async function utilisateur(): Promise<Utilisateur | null> {
  if (!supabaseConfigure()) return null;
  const supabase = await clientSession();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return null;

  const { data: profil } = await db()
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  let admin = profil?.role === "admin";
  if (!admin && ADMIN_EMAILS.includes(user.email.toLowerCase())) {
    await db().from("profiles").upsert({ id: user.id, role: "admin" });
    admin = true;
  }
  return { id: user.id, email: user.email, admin };
}

/** Famille du compte connecté ; la crée si elle n'existe pas encore. */
export async function exigerFamille(): Promise<{ user: Utilisateur; famille: Family }> {
  const user = await utilisateur();
  if (!user) redirect("/connexion");
  const { data } = await db().from("families").select("*").eq("user_id", user.id).maybeSingle();
  if (data) return { user, famille: data as Family };
  const { data: creee, error } = await db()
    .from("families")
    .insert({ user_id: user.id, email: user.email })
    .select("*")
    .single();
  if (error) throw new Error("Création de la famille impossible : " + error.message);
  return { user, famille: creee as Family };
}

export async function exigerAdmin(): Promise<Utilisateur> {
  const user = await utilisateur();
  if (!user) redirect("/connexion?suite=/admin");
  if (!user.admin) redirect("/espace");
  return user;
}

/** Le dossier de la famille est-il assez rempli pour demander une inscription ? */
export function familleComplete(f: Family): boolean {
  return Boolean(f.nom && f.prenom && f.telephone && f.adresse && f.code_postal && f.ville && f.zone && f.allocation_rentree != null);
}
