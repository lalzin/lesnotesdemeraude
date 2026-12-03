import "server-only";
import { BUCKET } from "./documents";
import { db } from "./supabase/admin";

/** Redirige vers un lien de lecture valable une minute, ou 404. */
export async function ouvrirFichier(id: string, familyId?: string): Promise<Response> {
  let requete = db().from("documents").select("chemin").eq("id", id);
  if (familyId) requete = requete.eq("family_id", familyId);
  const { data: d } = await requete.maybeSingle();
  if (!d) return new Response("Document introuvable", { status: 404 });
  const { data } = await db().storage.from(BUCKET).createSignedUrl(d.chemin, 60);
  if (!data?.signedUrl) return new Response("Fichier introuvable", { status: 404 });
  return Response.redirect(data.signedUrl, 302);
}
