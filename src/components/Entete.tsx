import Image from "next/image";
import Link from "next/link";
import { NAV } from "@/lib/site";

export function Marque({ clair = false }: { clair?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-3 whitespace-nowrap leading-none">
      <Image
        src="/images/logo.png"
        alt="Les Notes d'Émeraude"
        width={640}
        height={433}
        priority
        className={`h-14 w-auto ${clair ? "rounded-md" : ""}`}
      />
      <span className={`hidden font-display text-[1.35rem] sm:inline ${clair ? "text-white" : "text-nuit"}`}>
        École de musique
      </span>
    </Link>
  );
}

export default function Entete() {
  return (
    <header className="sticky top-0 z-40 border-b border-brume bg-ecume/95 backdrop-blur">
      <div className="conteneur flex h-20 items-center justify-between gap-4">
        <Marque />
        <nav aria-label="Navigation principale" className="hidden items-center gap-6 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="whitespace-nowrap font-medium text-encre hover:text-bleu-fonce">
              {n.label}
            </Link>
          ))}
          <Link href="/espace" className="btn btn-bleu btn-petit whitespace-nowrap">
            Espace famille
          </Link>
        </nav>
        <details className="group relative lg:hidden">
          <summary className="btn btn-contour btn-petit list-none [&::-webkit-details-marker]:hidden">
            Menu
          </summary>
          <nav
            aria-label="Navigation principale"
            className="absolute right-0 mt-2 flex w-64 flex-col gap-1 rounded-2xl border border-brume bg-white p-3 shadow-xl"
          >
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 font-medium hover:bg-ecume">
                {n.label}
              </Link>
            ))}
            <Link href="/espace" className="btn btn-bleu mt-2">
              Espace famille
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
