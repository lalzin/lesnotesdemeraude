import Link from "next/link";
import { exigerAdmin } from "@/lib/auth";
import { DOCUMENTS, type DocId } from "@/lib/exports";

export default async function Exports() {
  await exigerAdmin();
  return (
    <>
      <h1 className="text-4xl">Listes et exports</h1>
      <p className="mt-3 max-w-3xl text-galet">
        Chaque document se télécharge en un clic et s&apos;ouvre dans Excel, LibreOffice ou Numbers. Il reflète la situation à l&apos;instant du téléchargement.
      </p>

      <div className="carte mt-8 flex flex-wrap items-center justify-between gap-5 border-2 border-bleu">
        <div className="max-w-2xl">
          <h2 className="text-3xl">Listes d&apos;élèves par cours</h2>
          <p className="mt-2">Qui est inscrit à quel instrument ou à quelle chorale, avec le professeur, le téléphone et la situation de paiement. Prêtes à imprimer, une page par cours.</p>
        </div>
        <Link href="/admin/exports/listes" className="btn btn-bleu text-lg">Voir et imprimer les listes</Link>
      </div>

      <ul className="mt-6 grid gap-5 md:grid-cols-2">
        {(Object.keys(DOCUMENTS) as DocId[]).map((id) => (
          <li key={id} className="carte flex flex-col">
            <h2 className="text-2xl">{DOCUMENTS[id].titre}</h2>
            <p className="mt-2 flex-1">{DOCUMENTS[id].description}</p>
            <p className="mt-5">
              <a href={`/admin/exports/${id}`} download className="btn btn-bouee text-lg">Télécharger pour Excel</a>
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
