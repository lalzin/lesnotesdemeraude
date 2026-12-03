"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ACTIVITES,
  COMMUNES,
  COMMUNES_PASS_CULTURE,
  COMMUNES_QF,
  TRANCHES_QF,
  trancheQf,
  GRILLE,
  ZONES,
  calculerDevis,
  construireEcheancier,
  formatEuros,
  zoneDeCommune,
  type Activite,
  type ItemDevis,
} from "@/lib/pricing";

type Eleve = { id: number; adulte: boolean; choix: Activite[]; deuxieme: boolean };

const CHOIX: Record<"enfant" | "adulte", Activite[]> = {
  enfant: ["eveil_1", "eveil_2", "chorale_enfant", "instrument_enfant"],
  adulte: ["instrument_adulte", "chorale_adulte", "octuor"],
};

export default function Simulateur() {
  const [commune, setCommune] = useState("");
  const [qf, setQf] = useState("");
  const [eleves, setEleves] = useState<Eleve[]>([{ id: 1, adulte: false, choix: [], deuxieme: false }]);
  const zone = zoneDeCommune(commune);

  const devis = useMemo(() => {
    if (!zone) return null;
    const items: ItemDevis[] = [];
    eleves.forEach((e, rang) => {
      const base = {
        membreId: String(e.id),
        membreNom: `Élève ${rang + 1}`,
        // L'ordre de saisie tient lieu d'ordre de naissance : le total n'en dépend pas.
        dateNaissance: String(2000 + rang),
      };
      e.choix.forEach((a) => items.push({ ...base, id: `${e.id}-${a}`, activite: a }));
      if (e.deuxieme && e.choix.includes("instrument_enfant"))
        items.push({ ...base, id: `${e.id}-2`, activite: "instrument_enfant" });
    });
    return calculerDevis(zone, items, 0, { commune, quotient: /^\d+$/.test(qf) ? Number(qf) : null });
  }, [zone, eleves, commune, qf]);
  const tranche = trancheQf({ commune, quotient: /^\d+$/.test(qf) ? Number(qf) : null });

  const maj = (id: number, f: (e: Eleve) => Eleve) =>
    setEleves((l) => l.map((e) => (e.id === id ? f(e) : e)));

  const quatre = devis && devis.totalCents > 0 ? construireEcheancier(devis.totalCents, "4x", "2000-01-01") : [];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-6">
        <div className="carte">
          <label htmlFor="commune" className="font-display text-2xl">Où habitez-vous ?</label>
          <p className="aide">Le tarif dépend de la subvention versée à l&apos;école par votre commune.</p>
          <select id="commune" className="champ mt-3 max-w-sm" value={commune} onChange={(e) => setCommune(e.target.value)}>
            <option value="">Choisir ma commune</option>
            {COMMUNES.map((c) => (
              <option key={c.nom} value={c.nom}>{c.nom}</option>
            ))}
          </select>
          {COMMUNES_QF.includes(commune) && (
            <div className="mt-4 rounded-lg bg-ecume p-4">
              <label htmlFor="qf" className="etiquette">Votre quotient familial CAF (facultatif)</label>
              <input id="qf" inputMode="numeric" value={qf} onChange={(e) => setQf(e.target.value.replace(/\D/g, "").slice(0, 5))} className="champ max-w-40" />
              <p className="aide">
                {tranche != null
                  ? `Réduction de ${TRANCHES_QF[tranche].pct} % sur les cours enfants, appliquée une fois le courrier de la CAF remis au bureau.`
                  : qf
                    ? "Pas de réduction au-delà d'un quotient de 1 300."
                    : `Habitants de ${commune} : de 10 à 50 % de réduction sur les cours enfants jusqu'à un quotient de 1 300.`}
              </p>
            </div>
          )}
          {COMMUNES_PASS_CULTURE.includes(commune) && (
            <p className="mt-3 rounded-lg bg-ecume p-3 text-sm">
              Habitants de {commune} : vous pouvez remettre un Pass Culture de votre commune, son montant est déduit de votre règlement.
            </p>
          )}
        </div>

        {eleves.map((e, rang) => {
          const type = e.adulte ? "adulte" : "enfant";
          return (
            <fieldset key={e.id} className="carte">
              <legend className="float-left font-display text-2xl">Élève {rang + 1}</legend>
              {eleves.length > 1 && (
                <button type="button" className="lien float-right text-sm" onClick={() => setEleves((l) => l.filter((x) => x.id !== e.id))}>
                  Retirer
                </button>
              )}
              <div className="clear-both flex gap-2 pt-3">
                {(["enfant", "adulte"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={type === t}
                    onClick={() => maj(e.id, (x) => ({ ...x, adulte: t === "adulte", choix: [], deuxieme: false }))}
                    className={`btn btn-petit ${type === t ? "btn-bleu" : "btn-contour"}`}
                  >
                    {t === "enfant" ? "Enfant" : "Adulte"}
                  </button>
                ))}
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {CHOIX[type].map((a) => (
                  <label key={a} className="flex cursor-pointer items-start gap-3 rounded-lg border border-brume p-3 has-[:checked]:border-bleu-fonce has-[:checked]:bg-ecume">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 accent-bleu-fonce"
                      checked={e.choix.includes(a)}
                      onChange={(ev) =>
                        maj(e.id, (x) => ({
                          ...x,
                          choix: ev.target.checked ? [...x.choix, a] : x.choix.filter((c) => c !== a),
                        }))
                      }
                    />
                    <span>
                      <span className="font-semibold">{ACTIVITES[a].titre}</span>
                      {ACTIVITES[a].precision && <span className="block text-sm text-galet">{ACTIVITES[a].precision}</span>}
                    </span>
                  </label>
                ))}
                {!e.adulte && e.choix.includes("instrument_enfant") && (
                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-brume p-3 has-[:checked]:border-bleu-fonce has-[:checked]:bg-ecume">
                    <input type="checkbox" className="mt-1 h-4 w-4 accent-bleu-fonce" checked={e.deuxieme} onChange={(ev) => maj(e.id, (x) => ({ ...x, deuxieme: ev.target.checked }))} />
                    <span className="font-semibold">Un deuxième instrument</span>
                  </label>
                )}
              </div>
            </fieldset>
          );
        })}
        <button
          type="button"
          className="btn btn-contour"
          onClick={() => setEleves((l) => [...l, { id: Math.max(...l.map((x) => x.id)) + 1, adulte: false, choix: [], deuxieme: false }])}
        >
          Ajouter un élève de la famille
        </button>
      </div>

      <aside className="self-start rounded-2xl bg-nuit p-6 text-white lg:sticky lg:top-28" aria-live="polite">
        <h3 className="text-2xl">Votre saison 2026-2027</h3>
        {!zone || !devis ? (
          <p className="mt-3 text-white/95">Choisissez votre commune pour voir vos tarifs.</p>
        ) : devis.lignes.length === 0 ? (
          <>
            <p className="mt-3 text-white/95">Tarifs pour {ZONES[zone].titre}. Cochez les cours de chaque élève.</p>
            <p className="mt-4 text-white/95">Instrument enfant à partir de {formatEuros(GRILLE[zone].instrument_enfant[0] * 100)} l&apos;année.</p>
          </>
        ) : (
          <>
            <ul className="mt-4 space-y-3">
              {devis.lignes.map((l) => (
                <li key={l.id} className="flex justify-between gap-4">
                  <span>
                    {l.membreNom} : {l.libelle}
                    {l.detail && <span className="block text-sm text-white/95">{l.detail}</span>}
                  </span>
                  <span className="whitespace-nowrap font-semibold">{formatEuros(l.montantCents)}</span>
                </li>
              ))}
              <li className="flex justify-between gap-4">
                <span>Adhésion annuelle de la famille</span>
                <span className="font-semibold">{formatEuros(devis.adhesionCents)}</span>
              </li>
            </ul>
            <p className="mt-5 flex items-baseline justify-between border-t border-white/25 pt-4">
              <span>Total de l&apos;année</span>
              <span className="font-display text-4xl text-bouee">{formatEuros(devis.totalCents)}</span>
            </p>
            {quatre.length === 4 && (
              <p className="mt-2 text-sm text-white/95">
                Ou en 4 fois : {formatEuros(quatre[0].montantCents)} en octobre, puis {formatEuros(quatre[1].montantCents)} en novembre, janvier et mars.
              </p>
            )}
            <Link href="/inscription" className="btn btn-bouee mt-6 w-full">Créer un compte famille</Link>
          </>
        )}
      </aside>
    </div>
  );
}
