import Link from "next/link";
import { deciderDocument } from "@/actions/admin";
import Message from "@/components/Message";
import { exigerAdmin } from "@/lib/auth";
import { dateLongue } from "@/lib/dates";
import { STATUTS_DOCUMENT, TYPES_DOCUMENT, tailleLisible, type DocumentFamille, type StatutDocument } from "@/lib/documents";
import { TRANCHES_QF, trancheQf } from "@/lib/pricing";
import { db } from "@/lib/supabase/admin";
import type { Family } from "@/lib/types";

const FILTRES: { id: StatutDocument; label: string }[] = [
  { id: "a_verifier", label: "À vérifier" },
  { id: "valide", label: "Validés" },
  { id: "refuse", label: "Refusés" },
];
const PASTILLE = { a_verifier: "pastille-attente", valide: "pastille-ok", refuse: "pastille-non" } as const;

export default async function Documents({ searchParams }: { searchParams: Promise<{ statut?: string; ok?: string; erreur?: string }> }) {
  await exigerAdmin();
  const sp = await searchParams;
  const filtre = FILTRES.find((f) => f.id === sp.statut)?.id ?? "a_verifier";
  const [{ data: d }, { data: f }] = await Promise.all([
    db().from("documents").select("*").order("created_at", { ascending: filtre === "a_verifier" }),
    db().from("families").select("*"),
  ]);
  const tous = (d as DocumentFamille[]) ?? [];
  const familles = (f as Family[]) ?? [];
  const liste = tous.filter((x) => x.statut === filtre);

  return (
    <>
      <h1 className="text-4xl">Justificatifs des familles</h1>
      <p className="mt-3 max-w-3xl text-galet">
        Les familles déposent ici leurs documents. Ouvrez chacun, vérifiez-le, puis validez-le ou refusez-le en expliquant pourquoi : la famille est prévenue par e-mail.
      </p>
      <nav aria-label="Filtrer les justificatifs" className="mt-5 flex flex-wrap gap-2">
        {FILTRES.map((x) => (
          <Link key={x.id} href={`/admin/documents?statut=${x.id}`} className={`btn ${x.id === filtre ? "btn-bleu" : "btn-contour"}`}>
            {x.label} ({tous.filter((y) => y.statut === x.id).length})
          </Link>
        ))}
      </nav>
      <div className="mt-6"><Message {...sp} /></div>
      {liste.length === 0 && <p className="carte text-galet">{filtre === "a_verifier" ? "Aucun document à vérifier." : "Aucun document dans cette liste."}</p>}

      <ul className="space-y-5">
        {liste.map((doc) => {
          const fam = familles.find((x) => x.id === doc.family_id);
          const qf = doc.type === "quotient_familial";
          const tranche = fam ? trancheQf({ commune: fam.commune, quotient: fam.quotient_familial }) : null;
          return (
            <li key={doc.id} className="carte">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl">{TYPES_DOCUMENT[doc.type].titre}</h2>
                  <p className="mt-1">
                    <Link className="lien" href={`/admin/familles/${doc.family_id}`}>Famille {[fam?.prenom, fam?.nom].filter(Boolean).join(" ") || fam?.email}</Link>
                    <span className="text-galet">, {fam?.commune ?? "commune non renseignée"}. Déposé le {dateLongue(doc.created_at)} ({tailleLisible(doc.taille)}).</span>
                  </p>
                  {doc.commentaire && <p className="mt-2 rounded-lg bg-ecume p-3">Mot de la famille : {doc.commentaire}</p>}
                  {doc.statut === "refuse" && doc.motif_refus && <p className="mt-2 text-alerte">Refusé : {doc.motif_refus}</p>}
                </div>
                <div className="flex flex-col items-end gap-3">
                  <span className={`pastille ${PASTILLE[doc.statut]}`}>{STATUTS_DOCUMENT[doc.statut]}</span>
                  <a href={`/admin/documents/${doc.id}`} target="_blank" rel="noopener" className="btn btn-bouee text-lg">Ouvrir le document</a>
                </div>
              </div>

              {doc.statut === "a_verifier" && (
                <div className="mt-5 grid gap-5 border-t border-brume pt-5 lg:grid-cols-2">
                  <form action={deciderDocument} className="rounded-xl bg-[#eef8f2] p-4">
                    <input type="hidden" name="id" value={doc.id} />
                    <input type="hidden" name="decision" value="valide" />
                    <h3 className="text-xl">Le document est bon</h3>
                    {qf && (
                      <div className="mt-3">
                        <label htmlFor={`q-${doc.id}`} className="etiquette">Quotient familial lu sur le courrier</label>
                        <input id={`q-${doc.id}`} name="quotient" required inputMode="numeric" pattern="\d{1,5}" defaultValue={fam?.quotient_familial ?? ""} className="champ w-36" />
                        <p className="aide">
                          La famille a déclaré {fam?.quotient_familial ?? "aucun quotient"}
                          {tranche != null ? `, soit ${TRANCHES_QF[tranche].pct} % de réduction sur les cours enfants.` : ", sans réduction."} Corrigez si le courrier indique autre chose.
                        </p>
                      </div>
                    )}
                    <button className="btn btn-bleu mt-4 text-lg">Valider le document</button>
                  </form>
                  <form action={deciderDocument} className="rounded-xl bg-[#fdf3f2] p-4">
                    <input type="hidden" name="id" value={doc.id} />
                    <input type="hidden" name="decision" value="refuse" />
                    <h3 className="text-xl">Le document ne convient pas</h3>
                    <div className="mt-3">
                      <label htmlFor={`m-${doc.id}`} className="etiquette">Pourquoi ? (envoyé à la famille)</label>
                      <input id={`m-${doc.id}`} name="motif" required placeholder="Photo illisible, document trop ancien" className="champ" />
                    </div>
                    <button className="btn btn-contour mt-4 text-lg">Refuser et demander un autre document</button>
                  </form>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
