import Image from "next/image";
import Link from "next/link";
import Titre from "@/components/Titre";
import { CHANT, INSTRUMENTS_ENSEIGNES } from "@/lib/site";

export const metadata = { title: "Cours et activités musicales" };

export default function Cours() {
  return (
    <>
      <Titre
        titre="Les cours et activités musicales"
        chapo="Enfants et adultes apprennent ici à jouer d'un instrument, à chanter et à faire de la musique à plusieurs."
      />
      <section className="conteneur grid gap-10 py-16 lg:grid-cols-[1fr_22rem]">
        <div>
          <h2 className="text-4xl">Instruments</h2>
          <p className="mt-4 max-w-2xl">
            Le calendrier des cours individuels se décide librement en début d&apos;année entre le
            professeur et l&apos;élève. Un prêt d&apos;instrument est possible.
          </p>
          <div className="carte mt-8 overflow-x-auto p-2 sm:p-4">
            <table className="tableau">
              <thead>
                <tr><th>Cours</th><th>Durée</th><th>Forme</th><th>Lieu</th></tr>
              </thead>
              <tbody>
                {INSTRUMENTS_ENSEIGNES.map((i) => (
                  <tr key={i.nom}>
                    <td><strong>{i.nom}</strong>{i.note && <span className="block text-sm text-galet">{i.note}</span>}</td>
                    <td>{i.duree}</td>
                    <td>{i.forme}</td>
                    <td>{i.lieu}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 self-start lg:grid-cols-1">
          <div className="relative aspect-[3/4] overflow-hidden rounded-2xl">
            <Image src="/images/violon-eleve.jpg" alt="Une élève pendant son cours de violon" fill sizes="(min-width:1024px) 22rem, 50vw" className="object-cover" />
          </div>
          <div className="relative aspect-[3/4] overflow-hidden rounded-2xl lg:aspect-[3/2]">
            <Image src="/images/saxo-2.jpg" alt="Un adulte pendant son cours de saxophone" fill sizes="(min-width:1024px) 22rem, 50vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="conteneur">
          <h2 className="text-4xl">Chant</h2>
          <p className="mt-4 max-w-2xl">
            Cours individuel ou chorale, du classique au contemporain. En individuel, le jour et
            l&apos;horaire se fixent avec le professeur.
          </p>
          <div className="carte mt-8 max-w-3xl overflow-x-auto p-2 sm:p-4">
            <table className="tableau">
              <thead><tr><th>Activité</th><th>Durée</th><th>Lieu</th></tr></thead>
              <tbody>
                {CHANT.map((c) => (
                  <tr key={c.nom}><td><strong>{c.nom}</strong></td><td>{c.duree}</td><td>{c.lieu}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="conteneur grid items-center gap-10 py-16 md:grid-cols-2">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-white">
          <Image src="/images/formation-musicale.png" alt="" fill sizes="(min-width:768px) 50vw, 100vw" className="object-contain p-6" />
        </div>
        <div>
          <h2 className="text-4xl">Formation musicale</h2>
          <p className="mt-4">
            Tous les élèves de l&apos;école, hors stage de gospel, suivent gratuitement une heure de
            formation musicale pour se familiariser avec la lecture, en lien avec leur instrument ou leur
            voix. Elle a lieu à Pleurtuit et à Saint-Briac.
          </p>
          <p className="mt-4">Il est aussi possible de s&apos;inscrire à la formation musicale seule.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/tarifs" className="btn btn-bleu">Voir les tarifs</Link>
            <Link href="/contact" className="btn btn-contour">Poser une question</Link>
          </div>
        </div>
      </section>
    </>
  );
}
