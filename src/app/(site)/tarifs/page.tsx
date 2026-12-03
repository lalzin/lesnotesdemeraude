import Link from "next/link";
import Simulateur from "@/components/Simulateur";
import Titre from "@/components/Titre";
import { GRILLE, GRILLE_QF, TRANCHES_QF, ZONES, formatEuros, type Zone } from "@/lib/pricing";

export const metadata = { title: "Tarifs 2026-2027" };

const ZONES_ORDRE: Zone[] = ["A", "B", "C", "D"];
const e = (n: number) => formatEuros(n * 100);

const LIGNES: { titre: string; precision?: string; valeur: (z: Zone) => string }[] = [
  { titre: "Adhésion annuelle", precision: "une fois par famille", valeur: () => e(35) },
  { titre: "Éveil musical 1", precision: "de 4 à 6 ans", valeur: (z) => e(GRILLE[z].eveil_1) },
  { titre: "Éveil musical 2", precision: "de 6 à 8 ans", valeur: (z) => e(GRILLE[z].eveil_2) },
  { titre: "Chorale enfant", valeur: (z) => e(GRILLE[z].chorale_enfant) },
  { titre: "Instrument ou chant enfant, 1er enfant", precision: "formation musicale et chorale incluses", valeur: (z) => e(GRILLE[z].instrument_enfant[0]) },
  { titre: "Instrument ou chant enfant, 2e enfant", valeur: (z) => (z === "D" ? "tarif unique" : e(GRILLE[z].instrument_enfant[1])) },
  { titre: "Instrument ou chant enfant, 3e enfant", valeur: (z) => (z === "D" ? "tarif unique" : e(GRILLE[z].instrument_enfant[2])) },
  { titre: "2e instrument d'un même enfant", valeur: (z) => e(GRILLE[z].deuxieme_instrument) },
  { titre: "Instrument ou chant adulte", valeur: (z) => e(GRILLE[z].instrument_adulte) },
  { titre: "Chorale adulte", valeur: (z) => e(GRILLE[z].chorale_adulte) },
  { titre: "Chorale + instrument adulte", valeur: (z) => e(GRILLE[z].chorale_instrument_adulte) },
  { titre: "Octuor", valeur: (z) => e(GRILLE[z].octuor) },
];

export default function Tarifs() {
  return (
    <>
      <Titre
        titre="Tarifs 2026-2027"
        chapo="Les tarifs varient selon la subvention que votre commune de résidence accorde à l'association. Indiquez la vôtre : le calcul se fait pour toute la famille."
      />
      <section className="conteneur py-14">
        <Simulateur />
      </section>

      <section className="bg-white py-16">
        <div className="conteneur">
          <h2 className="text-4xl">La grille complète</h2>
          <div className="mt-8 overflow-x-auto rounded-2xl border border-brume">
            <table className="tableau min-w-[46rem]">
              <thead>
                <tr>
                  <th className="align-bottom">Par an</th>
                  {ZONES_ORDRE.map((z) => (
                    <th key={z} className="!whitespace-normal align-bottom text-encre">{ZONES[z].titre}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {LIGNES.map((l) => (
                  <tr key={l.titre}>
                    <td>
                      <strong>{l.titre}</strong>
                      {l.precision && <span className="block text-sm text-galet">{l.precision}</span>}
                    </td>
                    {ZONES_ORDRE.map((z) => (
                      <td key={z} className="whitespace-nowrap">{l.valeur(z)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4">
            <a className="lien" href="/documents/tarifs-2026-2027.pdf">Télécharger la grille en PDF</a>
            <span className="mx-3 text-brume">|</span>
            <a className="lien" href="/documents/formulaire-inscription.pdf">Formulaire d&apos;inscription papier</a>
          </p>
        </div>
      </section>

      <section className="conteneur pt-16">
        <h2 className="text-4xl">Réduction selon le quotient familial</h2>
        <p className="mt-4 max-w-3xl">
          Pour les habitants de Pleurtuit, Tréméreuc et du Minihic-sur-Rance, les cours enfants sont réduits de 10 à 50 % selon le quotient familial de la CAF. Indiquez-le dans votre compte et remettez au bureau le dernier courrier de la CAF : la réduction s&apos;applique dès qu&apos;il est vérifié. L&apos;adhésion et les cours adultes ne sont pas concernés.
        </p>
        <div className="mt-8 overflow-x-auto rounded-2xl border border-brume bg-white">
          <table className="tableau min-w-[46rem]">
            <thead>
              <tr>
                <th>Quotient familial</th><th>Réduction</th><th className="!whitespace-normal">Éveil 1 ou chorale</th><th>Éveil 2</th><th className="!whitespace-normal">Instrument 1er enfant</th><th>2e enfant</th><th>3e enfant</th><th>2e instrument</th><th className="!whitespace-normal">Formation musicale seule</th>
              </tr>
            </thead>
            <tbody>
              {TRANCHES_QF.map((t, k) => (
                <tr key={t.max}>
                  <td><strong>{t.libelle}</strong></td><td>{t.pct} %</td>
                  <td>{e(GRILLE_QF[k].eveil_1)}</td><td>{e(GRILLE_QF[k].eveil_2)}</td>
                  {GRILLE_QF[k].instrument_enfant.map((n, i) => <td key={i}>{e(n)}</td>)}
                  <td>{e(GRILLE_QF[k].deuxieme_instrument)}</td><td>{e(GRILLE_QF[k].formation_musicale)}</td>
                </tr>
              ))}
              <tr>
                <td><strong>1 301 et plus</strong></td><td>aucune</td>
                <td>{e(GRILLE.A.eveil_1)}</td><td>{e(GRILLE.A.eveil_2)}</td>
                {GRILLE.A.instrument_enfant.map((n, i) => <td key={i}>{e(n)}</td>)}
                <td>{e(GRILLE.A.deuxieme_instrument)}</td><td>{e(GRILLE.A.formation_musicale ?? 0)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="aide">Montants annuels pour Pleurtuit et Tréméreuc. Au Minihic-sur-Rance, la même réduction s&apos;applique au tarif de la commune.</p>
      </section>

      <section className="conteneur grid gap-6 py-16 md:grid-cols-2">
        <div className="carte">
          <h2 className="text-2xl">Régler en une ou quatre fois</h2>
          <p className="mt-3">
            En ligne par carte, en une fois ou en quatre échéances : octobre, novembre, janvier et mars.
            Une inscription en cours d&apos;année regroupe les échéances déjà passées dans le premier
            règlement.
          </p>
          <p className="mt-3">Le chèque, les espèces et les Chèques-Vacances restent acceptés lors des permanences. Les habitants de La Richardais, Saint-Lunaire, Saint-Briac et Lancieux peuvent aussi remettre un Pass Culture de leur commune. Le bureau enregistre ces règlements sur votre compte et le reste à payer baisse d&apos;autant.</p>
        </div>
        <div className="carte">
          <h2 className="text-2xl">Bon à savoir</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>L&apos;engagement vaut pour l&apos;année entière : aucun remboursement n&apos;est possible en cours d&apos;année.</li>
            <li>Si vous percevez l&apos;allocation de rentrée scolaire (ARS), signalez-le dans votre compte famille.</li>
            <li>Un prêt d&apos;instrument est possible.</li>
            <li>Les cours ont commencé le 14 septembre 2026.</li>
          </ul>
          <p className="mt-5"><Link href="/contact" className="lien">Une question sur votre situation ? Écrivez-nous</Link></p>
        </div>
      </section>
    </>
  );
}
