import "server-only";
import { exigerAdmin } from "./auth";
import type { DocumentFamille } from "./documents";
import { SAISON } from "./pricing";
import { db } from "./supabase/admin";
import type { Dossier, Enrollment, Family, Installment, Member, Payment } from "./types";

/** Vue d'ensemble de la saison pour l'administration. */
export async function vueSaison() {
  await exigerAdmin(); // chaque page vérifie le rôle, pas seulement le gabarit
  const s = db();
  const [f, m, e, d, i, p, j] = await Promise.all([
    s.from("families").select("*").order("nom"),
    s.from("members").select("*"),
    s.from("enrollments").select("*").eq("saison", SAISON.id).order("created_at"),
    s.from("dossiers").select("*").eq("saison", SAISON.id),
    s.from("installments").select("*").neq("statut", "annulee").order("due_date"),
    s.from("payments").select("*").order("received_at", { ascending: false }),
    s.from("documents").select("*").order("created_at", { ascending: false }),
  ]);
  const familles = (f.data as Family[]) ?? [];
  const dossiers = (d.data as Dossier[]) ?? [];
  const paiements = (p.data as Payment[]) ?? [];
  const idsDossiers = new Set(dossiers.map((x) => x.id));
  const paiementsSaison = paiements.filter((x) => idsDossiers.has(x.dossier_id));
  const payePar = new Map<string, number>();
  for (const x of paiementsSaison)
    payePar.set(x.family_id, (payePar.get(x.family_id) ?? 0) + x.amount_cents);
  return {
    familles,
    membres: (m.data as Member[]) ?? [],
    inscriptions: (e.data as Enrollment[]) ?? [],
    dossiers,
    echeances: ((i.data as Installment[]) ?? []).filter((x) => idsDossiers.has(x.dossier_id)),
    paiements: paiementsSaison,
    payePar,
    documents: (j.data as DocumentFamille[]) ?? [],
  };
}
