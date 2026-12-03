import { deposerDocument, retirerDocument } from "@/actions/famille";
import DepotDocument from "@/components/DepotDocument";
import Message from "@/components/Message";
import { exigerFamille } from "@/lib/auth";
import { dateLongue } from "@/lib/dates";
import { STATUTS_DOCUMENT, TYPES_DOCUMENT, documentsAttendus, situation, tailleLisible, type DocumentFamille, type TypeDocument } from "@/lib/documents";
import { db } from "@/lib/supabase/admin";

const PASTILLE = { a_verifier: "pastille-attente", valide: "pastille-ok", refuse: "pastille-non" } as const;

export default async function Documents({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  const { famille } = await exigerFamille();
  const { data } = await db().from("documents").select("*").eq("family_id", famille.id).order("created_at", { ascending: false });
  const docs = (data as DocumentFamille[]) ?? [];
  const attendus = documentsAttendus(famille);
  // Un document vu en main propre par le bureau compte comme validé.
  const etat = (t: TypeDocument) => (t === "domicile" && famille.domicile_valide ? "valide" : situation(docs, t));
  const manquants = attendus.filter((t) => ["manquant", "refuse"].includes(etat(t)));
  const types = (Object.keys(TYPES_DOCUMENT) as TypeDocument[]).map((id) => ({ id, ...TYPES_DOCUMENT[id] }));

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
      <div className="space-y-6">
        <Message {...sp} />
        {attendus.length > 0 && (
          <div className="carte">
            <h2 className="text-3xl">Documents attendus</h2>
            <ul className="mt-4 divide-y divide-brume">
              {attendus.map((t) => {
                const s = etat(t);
                return (
                  <li key={t} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <span><strong>{TYPES_DOCUMENT[t].titre}</strong><span className="block text-sm text-galet">{TYPES_DOCUMENT[t].aide}</span></span>
                    <span className={`pastille ${s === "manquant" ? "pastille-non" : PASTILLE[s]}`}>{s === "manquant" ? "À déposer" : STATUTS_DOCUMENT[s]}</span>
                  </li>
                );
              })}
            </ul>
            {attendus.includes("domicile") && !famille.domicile_valide && (
              <p className="aide mt-3">Le justificatif de domicile est obligatoire : le bureau ne peut valider aucune inscription avant de l&apos;avoir vérifié.</p>
            )}
            {attendus.includes("quotient_familial") && !famille.quotient_valide && (
              <p className="aide mt-3">La réduction liée au quotient familial s&apos;applique dès que le bureau a validé le courrier de la CAF.</p>
            )}
          </div>
        )}
        <DepotDocument action={deposerDocument} types={types} defaut={manquants[0]} />
      </div>

      <div className="carte self-start">
        <h2 className="text-3xl">Mes documents déposés</h2>
        {docs.length === 0 ? (
          <p className="mt-3 text-galet">
            Aucun document pour l&apos;instant. Déposez ici vos justificatifs : vous n&apos;avez plus besoin de les apporter aux permanences.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-brume">
            {docs.map((d) => (
              <li key={d.id} className="py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <span>
                    <strong>{TYPES_DOCUMENT[d.type].titre}</strong>
                    <span className="block text-sm text-galet">Déposé le {dateLongue(d.created_at)}, {tailleLisible(d.taille)}</span>
                  </span>
                  <span className={`pastille ${PASTILLE[d.statut]}`}>{STATUTS_DOCUMENT[d.statut]}</span>
                </div>
                {d.statut === "refuse" && d.motif_refus && <p className="mt-2 rounded-lg bg-[#fbdedb] p-3 text-[#8a1c15]">Motif : {d.motif_refus}</p>}
                <div className="mt-2 flex flex-wrap gap-4">
                  <a href={`/espace/documents/${d.id}`} target="_blank" rel="noopener" className="lien">Voir le document</a>
                  {d.statut === "a_verifier" && (
                    <form action={retirerDocument}><input type="hidden" name="id" value={d.id} /><button className="lien">Retirer</button></form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
