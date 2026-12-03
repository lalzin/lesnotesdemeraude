import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calculerDevis,
  construireEcheancier,
  repartir,
  trancheQf,
  type ItemDevis,
} from "../src/lib/pricing.ts";

const it = (
  id: string,
  membreId: string,
  activite: ItemDevis["activite"],
  dateNaissance = "2015-01-01"
): ItemDevis => ({ id, membreId, membreNom: membreId, activite, dateNaissance });

test("un enfant en instrument, zone A : 450 + adhésion 35", () => {
  const d = calculerDevis("A", [it("1", "lea", "instrument_enfant")]);
  assert.equal(d.totalCents, 48500);
});

test("fratrie de trois en instrument, zone A : 450 + 380 + 340", () => {
  const d = calculerDevis("A", [
    it("1", "c", "instrument_enfant", "2016-01-01"),
    it("2", "a", "instrument_enfant", "2012-01-01"),
    it("3", "b", "instrument_enfant", "2014-01-01"),
  ]);
  assert.deepEqual(
    d.lignes.map((l) => l.montantCents),
    [34000, 45000, 38000]
  );
  assert.equal(d.totalCents, 117000 + 3500);
});

test("quatrième enfant au tarif du troisième", () => {
  const d = calculerDevis(
    "B",
    ["2010", "2011", "2012", "2013"].map((y, k) =>
      it(String(k), "e" + k, "instrument_enfant", y + "-01-01")
    )
  );
  assert.deepEqual(
    d.lignes.map((l) => l.montantCents),
    [49500, 43000, 39000, 39000]
  );
});

test("deuxième instrument d'un même enfant, zone C : 605 + 400", () => {
  const d = calculerDevis("C", [
    it("1", "lea", "instrument_enfant"),
    it("2", "lea", "instrument_enfant"),
  ]);
  assert.equal(d.totalCents, 60500 + 40000 + 3500);
});

test("chorale enfant incluse avec l'instrument, payante sinon", () => {
  const d = calculerDevis("A", [
    it("1", "lea", "instrument_enfant"),
    it("2", "lea", "chorale_enfant"),
    it("3", "tom", "chorale_enfant"),
  ]);
  assert.deepEqual(
    d.lignes.map((l) => l.montantCents),
    [45000, 0, 11000]
  );
});

test("autres communes : pas de dégressivité fratrie", () => {
  const d = calculerDevis("D", [
    it("1", "a", "instrument_enfant", "2012-01-01"),
    it("2", "b", "instrument_enfant", "2014-01-01"),
  ]);
  assert.equal(d.totalCents, 96000 * 2 + 3500);
});

test("adulte chorale + instrument : formule 740 (1030 hors communes)", () => {
  const items = [it("1", "p", "instrument_adulte", "1980-01-01"), it("2", "p", "chorale_adulte", "1980-01-01")];
  assert.equal(calculerDevis("A", items).totalCents, 74000 + 3500);
  assert.equal(calculerDevis("D", items).totalCents, 103000 + 3500);
});

test("adhésion comptée une seule fois, réduction plafonnée", () => {
  const d = calculerDevis("A", [it("1", "a", "eveil_1"), it("2", "b", "octuor")], 5000);
  assert.equal(d.adhesionCents, 3500);
  assert.equal(d.totalCents, 11000 + 7500 + 3500 - 5000);
  assert.equal(calculerDevis("A", [it("1", "a", "eveil_1")], 999999).totalCents, 0);
});

test("prix forcé par le bureau et tarif à confirmer", () => {
  const d = calculerDevis("A", [
    { ...it("1", "a", "instrument_enfant"), prixForceCents: 30000 },
    it("2", "a", "ensemble"),
  ]);
  assert.equal(d.lignes[0].montantCents, 30000);
  assert.equal(d.lignes[1].montantCents, null);
  assert.equal(d.incomplet, true);
});

test("répartition : la somme est exacte", () => {
  assert.deepEqual(repartir(48500, 4), [12125, 12125, 12125, 12125]);
  assert.deepEqual(repartir(10001, 3), [3335, 3333, 3333]);
});

test("échéancier en 4 fois avant la rentrée : 4 dates", () => {
  const e = construireEcheancier(48500, "4x", "2026-09-10");
  assert.deepEqual(e.map((x) => x.date), ["2026-10-05", "2026-11-05", "2027-01-05", "2027-03-05"]);
  assert.equal(e.reduce((s, x) => s + x.montantCents, 0), 48500);
});

test("échéancier en 4 fois en décembre : aujourd'hui, janvier, mars", () => {
  const e = construireEcheancier(48500, "4x", "2026-12-01");
  assert.deepEqual(e.map((x) => x.date), ["2026-12-01", "2027-01-05", "2027-03-05"]);
});

test("échéancier après la dernière échéance ou en une fois : un seul règlement", () => {
  assert.equal(construireEcheancier(48500, "4x", "2027-04-01").length, 1);
  assert.equal(construireEcheancier(48500, "1x", "2026-09-10")[0].montantCents, 48500);
});

const qf = (quotient: number, commune = "Pleurtuit") => ({ commune, quotient });

test("quotient familial : tranches et limites", () => {
  assert.equal(trancheQf(qf(400)), 0);
  assert.equal(trancheQf(qf(572)), 0);
  assert.equal(trancheQf(qf(573)), 1);
  assert.equal(trancheQf(qf(990)), 2);
  assert.equal(trancheQf(qf(1300)), 3);
  assert.equal(trancheQf(qf(1301)), null);
  assert.equal(trancheQf(qf(400, "Saint-Lunaire")), null);
  assert.equal(trancheQf({ commune: "Pleurtuit", quotient: null }), null);
});

test("quotient familial à Pleurtuit : montants de la grille du bureau", () => {
  const items = [
    it("1", "a", "instrument_enfant", "2012-01-01"),
    it("2", "b", "instrument_enfant", "2014-01-01"),
    it("3", "c", "eveil_2", "2019-01-01"),
  ];
  assert.deepEqual(calculerDevis("A", items, 0, qf(500)).lignes.map((l) => l.montantCents), [22500, 19000, 6750]);
  assert.deepEqual(calculerDevis("A", items, 0, qf(800)).lignes.map((l) => l.montantCents), [36000, 29600, 10800]);
  assert.deepEqual(calculerDevis("A", items, 0, qf(1100)).lignes.map((l) => l.montantCents), [40500, 34200, 12150]);
  assert.deepEqual(calculerDevis("A", items, 0, qf(1500)).lignes.map((l) => l.montantCents), [45000, 38000, 13500]);
});

test("quotient familial : adhésion et cours adultes non réduits, chorale enfant et FM réduites", () => {
  const d = calculerDevis(
    "A",
    [it("1", "p", "instrument_adulte", "1980-01-01"), it("2", "e", "chorale_enfant"), it("3", "e", "formation_musicale")],
    0,
    qf(500)
  );
  assert.deepEqual(d.lignes.map((l) => l.montantCents), [68000, 5500, 6500]);
  assert.equal(d.adhesionCents, 3500);
});

test("quotient familial au Minihic : pourcentage appliqué au tarif de la zone", () => {
  const d = calculerDevis("B", [it("1", "a", "instrument_enfant")], 0, qf(700, "Le Minihic-sur-Rance"));
  assert.equal(d.lignes[0].montantCents, 34650);
});

test("formation musicale seule : 130 € en zone A, à confirmer ailleurs", () => {
  assert.equal(calculerDevis("A", [it("1", "a", "formation_musicale")]).lignes[0].montantCents, 13000);
  assert.equal(calculerDevis("C", [it("1", "a", "formation_musicale")]).lignes[0].montantCents, null);
});
