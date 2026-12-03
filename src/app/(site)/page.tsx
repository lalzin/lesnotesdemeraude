import Image from "next/image";
import Link from "next/link";
import Portee from "@/components/Portee";
import { dateLongue } from "@/lib/dates";
import { ACTUALITES, ECOLE } from "@/lib/site";

const ETAPES = [
  { t: "Créez votre compte famille", d: "Un seul compte pour les parents et les enfants. Vous confirmez votre adresse e-mail et c'est ouvert." },
  { t: "Ajoutez les élèves et leurs cours", d: "Instrument, chorale, éveil : le tarif de votre commune se calcule tout seul. Vous déposez votre justificatif de domicile en ligne." },
  { t: "Le bureau valide la demande", d: "Les bénévoles vérifient vos justificatifs et les places auprès des professeurs, puis vous répondent par e-mail." },
  { t: "Réglez en une ou quatre fois", d: "Par carte, en ligne. Les échéances suivantes peuvent être prélevées automatiquement." },
];

const PHOTOS = [
  { src: "/images/piano.jpg", alt: "Cours de piano" },
  { src: "/images/guitare.jpg", alt: "Cours de guitare" },
  { src: "/images/violon.jpg", alt: "Cours de violon" },
  { src: "/images/accordeon.jpg", alt: "Cours d'accordéon" },
  { src: "/images/saxo.jpg", alt: "Cours de saxophone pour adulte" },
];

export default function Accueil() {
  return (
    <>
      <section className="overflow-hidden bg-bleu text-white">
        <div className="conteneur pb-10 pt-16 md:pt-24">
          <h1 className="max-w-4xl text-[2.6rem] leading-[1.05] sm:text-6xl md:text-7xl">
            Apprendre la musique sur la Côte d&apos;Émeraude
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-white/95 md:text-xl">
            Instruments, chant, chorales et éveil musical à Pleurtuit et Saint-Briac-sur-Mer, pour les
            enfants dès 4 ans et pour les adultes, débutants ou confirmés.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/inscription" className="btn btn-bouee">Créer un compte famille</Link>
            <Link href="/tarifs" className="btn btn-clair">Calculer mon tarif</Link>
          </div>
          <div className="mt-12 md:mt-16">
            <Portee />
          </div>
        </div>
      </section>

      <section className="conteneur grid items-center gap-10 py-20 md:grid-cols-2 md:gap-16">
        <div>
          <h2 className="text-4xl md:text-5xl">Deux écoles réunies depuis 2019</h2>
          <p className="mt-6">
            L&apos;association Les Notes d&apos;Émeraude est née de la fusion de l&apos;école de musique
            communale de Pleurtuit et de l&apos;école associative de Saint-Briac. Elle donne le goût de la
            musique à tous, enfants, adolescents et adultes, avec des professeurs diplômés et des
            concerts tout au long de l&apos;année.
          </p>
          <p className="mt-4">
            Ses élèves viennent surtout de Lancieux, du Minihic-sur-Rance, de Pleurtuit, de La Richardais,
            de Saint-Briac, de Saint-Lunaire et de Tréméreuc, dont les subventions allègent les tarifs.
          </p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {ECOLE.sites.map((s) => (
              <li key={s.ville} className="border-l-4 border-bouee pl-4">
                <strong className="block">{s.ville}</strong>
                <span className="text-galet">{s.adresse.replace(/, 35\d{3}.*/, "")}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem]">
          <Image src="/images/saint-briac.jpg" alt="L'ancien presbytère de Saint-Briac-sur-Mer, où se tiennent les cours" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" priority />
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="conteneur">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="max-w-xl text-4xl md:text-5xl">Onze instruments, la voix et le plaisir de jouer ensemble</h2>
            <Link href="/cours" className="btn btn-contour">Voir tous les cours</Link>
          </div>
          <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-5">
            {PHOTOS.map((p, i) => (
              <li key={p.src} className={`relative aspect-[3/4] overflow-hidden rounded-2xl ${i === 4 ? "col-span-2 aspect-[3/2] md:col-span-1 md:aspect-[3/4]" : ""}`}>
                <Image src={p.src} alt={p.alt} fill sizes="(min-width: 768px) 20vw, 50vw" className="object-cover" />
              </li>
            ))}
          </ul>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            <div>
              <h3 className="text-2xl">Instruments</h3>
              <p className="mt-2 text-galet">Piano, guitare, violon, batterie, flûte, saxophone, accordéon, trompette, synthé, clarinette. Trente minutes de cours individuel par semaine, à l&apos;horaire convenu avec le professeur.</p>
            </div>
            <div>
              <h3 className="text-2xl">Chant et chorales</h3>
              <p className="mt-2 text-galet">Chant individuel, chorale enfant, chorale adultes, octuor et stage de gospel en août. Du classique au contemporain.</p>
            </div>
            <div>
              <h3 className="text-2xl">Éveil et formation musicale</h3>
              <p className="mt-2 text-galet">L&apos;éveil accueille les enfants dès 4 ans. La formation musicale est offerte à tous les élèves pour apprendre à lire la musique.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="conteneur py-20">
        <h2 className="max-w-2xl text-4xl md:text-5xl">S&apos;inscrire en ligne, en quatre étapes</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-4">
          {ETAPES.map((e, i) => (
            <li key={e.t} className="carte">
              <span className="font-display text-5xl text-bleu-fonce">{i + 1}</span>
              <h3 className="mt-3 text-xl">{e.t}</h3>
              <p className="mt-2 text-galet">{e.d}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8">
          <Link href="/inscription" className="btn btn-bleu">Créer un compte famille</Link>
        </p>
      </section>

      <section className="conteneur pb-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl md:text-5xl">Actualités</h2>
          <Link href="/actualites" className="lien">Toutes les actualités</Link>
        </div>
        <ul className="mt-8 grid gap-6 md:grid-cols-3">
          {ACTUALITES.slice(0, 3).map((a) => (
            <li key={a.slug}>
              <Link href={`/actualites/${a.slug}`} className="carte block h-full hover:border-bleu-fonce">
                <time dateTime={a.date} className="text-sm text-galet">{dateLongue(a.date)}</time>
                <h3 className="mt-2 text-2xl">{a.titre}</h3>
                <p className="mt-3 text-galet">{a.resume}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
