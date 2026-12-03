import Link from "next/link";
import Titre from "@/components/Titre";
import { dateLongue } from "@/lib/dates";
import { ACTUALITES } from "@/lib/site";

export const metadata = { title: "Actualités" };

export default function Actualites() {
  return (
    <>
      <Titre titre="Actualités" chapo="Concerts, lotos, portes ouvertes et permanences d'inscription." />
      <ul className="conteneur max-w-3xl space-y-5 py-14">
        {ACTUALITES.map((a) => (
          <li key={a.slug}>
            <Link href={`/actualites/${a.slug}`} className="carte block hover:border-bleu-fonce">
              <time dateTime={a.date} className="text-sm text-galet">{dateLongue(a.date)}</time>
              <h2 className="mt-1 text-2xl md:text-3xl">{a.titre}</h2>
              <p className="mt-2 text-galet">{a.resume}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
