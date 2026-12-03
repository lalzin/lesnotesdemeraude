import Link from "next/link";
import Titre from "@/components/Titre";
import { FAQ } from "@/lib/site";

export const metadata = { title: "Questions fréquentes" };

export default function Faq() {
  return (
    <>
      <Titre titre="Questions fréquentes" />
      <div className="conteneur max-w-3xl py-14">
        <div className="space-y-3">
          {FAQ.map((f) => (
            <details key={f.q} className="carte group open:border-bleu-fonce">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl md:text-2xl [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden="true" className="text-3xl leading-none text-bleu-fonce transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-4">{f.r}</p>
              {f.lien && <p className="mt-3"><Link href={f.lien.href} className="lien">{f.lien.label}</Link></p>}
            </details>
          ))}
        </div>
        <div className="mt-12 rounded-2xl bg-bleu p-8 text-white">
          <h2 className="text-3xl">Votre question n&apos;est pas dans la liste ?</h2>
          <p className="mt-3 text-white/95">Un bénévole de l&apos;association vous répond au plus vite.</p>
          <Link href="/contact" className="btn btn-bouee mt-6">Écrire à l&apos;école</Link>
        </div>
      </div>
    </>
  );
}
