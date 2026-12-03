import Image from "next/image";
import Link from "next/link";
import { ECOLE, NAV, PARTENAIRES } from "@/lib/site";
import { Marque } from "./Entete";

export default function PiedDePage() {
  return (
    <footer className="mt-24">
      <div className="border-y border-brume bg-white py-10">
        <div className="conteneur">
          <p className="text-center text-galet">
            L&apos;école vit grâce au soutien de ses communes et de ses partenaires.
          </p>
          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-9 gap-y-6">
            {PARTENAIRES.map((p) => (
              <li key={p.nom}>
                <Image src={p.src} alt={p.nom} width={110} height={56} className="h-12 w-auto object-contain" />
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="bg-nuit py-12 text-white">
        <div className="conteneur grid gap-10 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <Marque clair />
            <p className="mt-4 max-w-sm text-white/95">{ECOLE.baseline}. Association née en 2019 de la réunion des écoles de musique de Pleurtuit et de Saint-Briac.</p>
            <p className="mt-4 flex gap-4">
              <a className="underline underline-offset-4 hover:text-bouee" href={ECOLE.facebook}>Facebook</a>
              <a className="underline underline-offset-4 hover:text-bouee" href={ECOLE.instagram}>Instagram</a>
            </p>
          </div>
          <div>
            <h2 className="text-xl">Nous joindre</h2>
            <ul className="mt-4 space-y-2 text-white/95">
              {ECOLE.telephones.map((t) => (
                <li key={t}><a href={`tel:${t.replace(/\s/g, "")}`} className="hover:text-bouee">{t}</a></li>
              ))}
              <li><a href={`mailto:${ECOLE.email}`} className="break-all hover:text-bouee">{ECOLE.email}</a></li>
              {ECOLE.sites.map((s) => (
                <li key={s.ville} className="pt-2 text-white/95">{s.adresse}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-xl">Le site</h2>
            <ul className="mt-4 space-y-2 text-white/95">
              {NAV.map((n) => (
                <li key={n.href}><Link href={n.href} className="hover:text-bouee">{n.label}</Link></li>
              ))}
              <li><Link href="/espace" className="hover:text-bouee">Espace famille</Link></li>
              <li><Link href="/mentions-legales" className="hover:text-bouee">Mentions légales et données personnelles</Link></li>
            </ul>
          </div>
        </div>
        <p className="conteneur mt-10 text-sm text-white/95">© {new Date().getFullYear()} Association Les Notes d&apos;Émeraude, {ECOLE.siege}</p>
      </div>
    </footer>
  );
}
