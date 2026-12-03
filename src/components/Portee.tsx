import { COMMUNES_PARTENAIRES } from "@/lib/site";

// La portée d'accueil : cinq lignes qui ondulent comme la mer, et sept notes,
// une par commune partenaire.
const L = 1200;
const Y0 = 46;
const PAS = 17;
const vague = (x: number) => 9 * Math.sin((x / 560) * 2 * Math.PI + 0.6);

function ligne(k: number) {
  let d = "";
  for (let x = 0; x <= L; x += 20) d += `${x === 0 ? "M" : "L"}${x} ${(Y0 + k * PAS + vague(x)).toFixed(1)} `;
  return d;
}

// Position de chaque note en demi-interlignes depuis la ligne du haut.
const MELODIE = [7, 5, 6, 3, 4, 1, 4];

export default function Portee() {
  return (
    <div>
      <svg viewBox={`0 0 ${L} 190`} className="w-full" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((k) => (
          <path key={k} d={ligne(k)} fill="none" stroke="rgb(255 255 255 / 0.6)" strokeWidth="1.5" />
        ))}
        {COMMUNES_PARTENAIRES.map((c, i) => {
          const x = 96 + i * 168;
          const y = Y0 + (MELODIE[i] * PAS) / 2 + vague(x);
          return (
            <g key={c} className="note-portee" style={{ animationDelay: `${0.25 + i * 0.13}s` }}>
              <line x1={x + 10.5} y1={y - 2} x2={x + 10.5} y2={y - 52} stroke="#f6c453" strokeWidth="2.4" />
              <ellipse cx={x} cy={y} rx="11.5" ry="8.2" transform={`rotate(-22 ${x} ${y})`} fill="#f6c453" />
              <text x={x} y={170} textAnchor="middle" className="hidden fill-white/80 md:block" style={{ fontSize: 19 }}>
                {c}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="mt-1 text-white/95 md:sr-only">
        Sept communes partenaires : {COMMUNES_PARTENAIRES.join(", ")}.
      </p>
    </div>
  );
}
