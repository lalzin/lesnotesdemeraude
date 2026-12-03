// Fichier pur, testé par tests/csv.test.ts.
export type Tableau = { titre: string; colonnes: string[]; lignes: (string | number)[][] };

/** CSV lisible par Excel en français : point-virgule, UTF-8 avec BOM. */
export function versCsv(t: Tableau): string {
  const cellule = (v: string | number) => {
    let s = String(v);
    // Une cellule qui commence par = + - @ serait lue comme une formule.
    if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(,\d+)?$/.test(s)) s = "'" + s;
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [t.colonnes, ...t.lignes].map((l) => l.map(cellule).join(";")).join("\r\n") + "\r\n";
}

