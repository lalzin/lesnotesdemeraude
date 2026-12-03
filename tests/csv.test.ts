import { test } from "node:test";
import assert from "node:assert/strict";
import { versCsv } from "../src/lib/csv.ts";

test("CSV pour Excel : BOM, point-virgule, guillemets, formules neutralisées", () => {
  const csv = versCsv({
    titre: "t",
    colonnes: ["Nom", "Note", "Montant (€)"],
    lignes: [
      ["Le Gall; Anne", 'dit "Nanou"', "450,00"],
      ["=HYPERLINK(1)", "+33 6", "-12,50"],
    ],
  });
  assert.equal(csv.charCodeAt(0), 0xfeff);
  const [entete, l1, l2] = csv.slice(1).split("\r\n");
  assert.equal(entete, "Nom;Note;Montant (€)");
  assert.equal(l1, '"Le Gall; Anne";"dit ""Nanou""";450,00');
  assert.equal(l2, "'=HYPERLINK(1);'+33 6;-12,50");
});
