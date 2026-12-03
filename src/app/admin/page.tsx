import Link from "next/link";
import { vueSaison } from "@/lib/admin-data";
import { etatFamille } from "@/lib/exports";
import { formatEuros } from "@/lib/pricing";

export default async function Admin() {
  const v = await vueSaison();
  const attente = v.inscriptions.filter((e) => e.statut === "en_attente").length;
  const aVerifier = v.documents.filter((d) => d.statut === "a_verifier").length;
  const validees = v.inscriptions.filter((e) => e.statut === "validee").length;
  const etats = v.familles.map((f) => etatFamille(v, f.id));
  const enRetard = etats.filter((e) => e.etat === "En retard");
  const du = etats.reduce((t, e) => t + e.du, 0);
  const encaisse = etats.reduce((t, e) => t + e.paye, 0);

  const ACTIONS = [
    {
      href: "/admin/inscriptions",
      titre: "Valider les demandes d'inscription",
      texte: attente ? `${attente} demande(s) attendent votre réponse.` : "Aucune demande en attente.",
      urgent: attente > 0,
    },
    {
      href: "/admin/documents",
      titre: "Vérifier les justificatifs",
      texte: aVerifier ? `${aVerifier} document(s) déposé(s) par les familles attendent votre vérification.` : "Aucun document à vérifier.",
      urgent: aVerifier > 0,
    },
    {
      href: "/admin/familles?pour=reglement",
      titre: "Enregistrer un chèque ou des espèces",
      texte: "Choisissez la famille, puis saisissez le règlement remis au bureau.",
    },
    {
      href: "/admin/paiements",
      titre: "Voir qui a payé",
      texte: enRetard.length ? `${enRetard.length} famille(s) en retard, pour ${formatEuros(enRetard.reduce((t, e) => t + e.retard, 0))}.` : "Aucune famille en retard.",
      urgent: enRetard.length > 0,
    },
    {
      href: "/admin/exports/listes",
      titre: "Imprimer les listes d'élèves",
      texte: "Qui est inscrit à quel instrument, cours par cours.",
    },
    {
      href: "/admin/exports",
      titre: "Télécharger les tableaux Excel",
      texte: "Élèves, paiements, échéances, annuaire des familles.",
    },
  ];

  return (
    <>
      <h1 className="text-4xl md:text-5xl">Que souhaitez-vous faire ?</h1>
      <form action="/admin/familles" className="mt-6 flex max-w-2xl flex-wrap gap-3">
        <label htmlFor="q" className="sr-only">Chercher une famille ou un élève</label>
        <input id="q" name="q" placeholder="Chercher une famille ou un élève par son nom" className="champ flex-1 !py-3.5 !text-lg" />
        <button className="btn btn-bleu text-lg">Chercher</button>
      </form>

      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {ACTIONS.map((a) => (
          <li key={a.href}>
            <Link href={a.href} className={`carte block h-full border-2 hover:border-bleu-fonce ${a.urgent ? "border-bouee-2 bg-[#fffaf0]" : ""}`}>
              <h2 className="text-2xl text-nuit">{a.titre}</h2>
              <p className="mt-2">{a.texte}</p>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-12 text-3xl">La saison 2026-2027 en bref</h2>
      <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { n: String(v.familles.length), l: "familles ont un compte" },
          { n: String(validees), l: "inscriptions validées" },
          { n: formatEuros(encaisse), l: `encaissés sur ${formatEuros(du)}` },
          { n: formatEuros(Math.max(0, du - encaisse)), l: "restent à encaisser" },
        ].map((c) => (
          <div key={c.l} className="carte">
            <dd className="font-display text-4xl text-bleu-fonce">{c.n}</dd>
            <dt className="mt-1">{c.l}</dt>
          </div>
        ))}
      </dl>
    </>
  );
}
