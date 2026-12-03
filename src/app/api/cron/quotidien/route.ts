import { CRON_SECRET, supabaseConfigure } from "@/lib/config";
import { passageQuotidien } from "@/lib/relances";

export const maxDuration = 60;

// Lancé chaque matin par Vercel Cron (voir vercel.json), qui envoie
// « Authorization: Bearer <CRON_SECRET> ».
export async function GET(request: Request) {
  if (!CRON_SECRET || request.headers.get("authorization") !== `Bearer ${CRON_SECRET}`)
    return new Response("Non autorisé", { status: 401 });
  if (!supabaseConfigure()) return new Response("Supabase non configuré", { status: 503 });
  return Response.json(await passageQuotidien());
}
