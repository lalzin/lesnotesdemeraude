import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { dateLongue } from "@/lib/dates";
import { ACTUALITES, ECOLE } from "@/lib/site";

export function generateStaticParams() {
  return ACTUALITES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = ACTUALITES.find((x) => x.slug === slug);
  return { title: a?.titre, description: a?.resume };
}

export default async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = ACTUALITES.find((x) => x.slug === slug);
  if (!a) notFound();
  return (
    <article className="conteneur max-w-3xl py-14">
      <p><Link href="/actualites" className="lien">Toutes les actualités</Link></p>
      <time dateTime={a.date} className="mt-8 block text-galet">{dateLongue(a.date)}</time>
      <h1 className="mt-2 text-4xl md:text-5xl">{a.titre}</h1>
      <div className="mt-8 space-y-4 text-lg">
        {a.corps.map((p) => <p key={p}>{p}</p>)}
        {a.liste && (
          <ul className="list-disc space-y-2 pl-6">{a.liste.map((l) => <li key={l}>{l}</li>)}</ul>
        )}
        {a.slug === "il-reste-quelques-places" && (
          <p>Écrivez-nous à <a className="lien" href={`mailto:${ECOLE.email}`}>{ECOLE.email}</a> en précisant votre commune, ou <Link className="lien" href="/inscription">créez votre compte famille</Link>.</p>
        )}
        {a.document && <p><a className="btn btn-bleu" href={a.document.href}>{a.document.label}</a></p>}
      </div>
      {a.image && (
        <div className="relative mt-10 aspect-[3/4] max-w-sm overflow-hidden rounded-2xl">
          <Image src={a.image} alt="" fill sizes="24rem" className="object-cover" />
        </div>
      )}
    </article>
  );
}
