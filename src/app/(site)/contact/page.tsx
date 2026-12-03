import Image from "next/image";
import Link from "next/link";
import { envoyerMessage } from "@/actions/contact";
import Message from "@/components/Message";
import Titre from "@/components/Titre";
import { ECOLE } from "@/lib/site";

export const metadata = { title: "Contact" };

export default async function Contact({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const sp = await searchParams;
  return (
    <>
      <Titre titre="Contactez-nous" chapo="Vous n'avez pas trouvé l'information sur le site ou dans les questions fréquentes ? Envoyez-nous un message : un bénévole de l'association vous répond au plus vite." />
      <div className="conteneur grid gap-10 py-14 lg:grid-cols-[1fr_22rem]">
        <form action={envoyerMessage} className="carte space-y-5">
          <Message {...sp} />
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="nom" className="etiquette">Nom et prénom</label>
              <input id="nom" name="nom" required autoComplete="name" className="champ" />
            </div>
            <div>
              <label htmlFor="telephone" className="etiquette">Téléphone (facultatif)</label>
              <input id="telephone" name="telephone" type="tel" autoComplete="tel" className="champ" />
            </div>
          </div>
          <div>
            <label htmlFor="email" className="etiquette">Adresse e-mail</label>
            <input id="email" name="email" type="email" required autoComplete="email" className="champ" />
          </div>
          <div className="hidden" aria-hidden="true">
            <label htmlFor="site_web">Ne pas remplir</label>
            <input id="site_web" name="site_web" tabIndex={-1} autoComplete="off" />
          </div>
          <div>
            <label htmlFor="message" className="etiquette">Votre message</label>
            <textarea id="message" name="message" required minLength={10} rows={7} className="champ" />
            <p className="aide">Pour une inscription, précisez votre commune et l&apos;âge de l&apos;élève.</p>
          </div>
          <button className="btn btn-bleu">Envoyer le message</button>
        </form>
        <aside className="space-y-6">
          <div className="relative aspect-[3/2] overflow-hidden rounded-2xl">
            <Image src="/images/djembe.jpg" alt="" fill sizes="22rem" className="object-cover" />
          </div>
          <div>
            <h2 className="text-2xl">Par téléphone ou par e-mail</h2>
            <ul className="mt-3 space-y-1">
              {ECOLE.telephones.map((t) => (
                <li key={t}><a className="lien" href={`tel:${t.replace(/\s/g, "")}`}>{t}</a></li>
              ))}
              <li><a className="lien break-all" href={`mailto:${ECOLE.email}`}>{ECOLE.email}</a></li>
            </ul>
          </div>
          <div>
            <h2 className="text-2xl">Les deux sites</h2>
            <ul className="mt-3 space-y-3">
              {ECOLE.sites.map((s) => (
                <li key={s.ville}><strong className="block">{s.ville}</strong><span className="text-galet">{s.adresse}</span></li>
              ))}
            </ul>
          </div>
          <p><Link href="/faq" className="lien">Lire les questions fréquentes</Link></p>
        </aside>
      </div>
    </>
  );
}
