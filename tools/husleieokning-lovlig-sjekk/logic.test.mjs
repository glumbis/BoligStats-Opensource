import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseDato, iso, norskDato, leggTilManeder, manedNokkel, norskManed, kpi, sistPublisert, kpiTak, maksLeie,
  parseTall, kroner, prosent, vurder, svarbrev, brevpunkter, trengerBrev, KPI, KPI_KILDE, LOV,
} from "./logic.js";

const d = (s) => parseDato(s);
const pluss = (s, m) => iso(leggTilManeder(d(s), m));
const NB = " ";

// Et gyldig KPI-varsel som utgangspunkt: leie fra 1. mars 2025, varsel 1. februar 2026, ny leie 1. mars 2026.
const basis = {
  type: "kpi", naLeie: "10 000", nyLeie: "10 150", leieFra: "2025-03-01", varselDato: "2026-02-01",
  nyFra: "2026-03-01", skriftlig: "ja", kpiProsent: "",
};
const med = (endring) => vurder({ ...basis, ...endring });

test("parseDato: gyldige, tomme og umulige datoer, skuddår", () => {
  assert.equal(iso(d("2026-12-16")), "2026-12-16");
  assert.equal(d(""), null);
  assert.equal(d(undefined), null);
  assert.equal(d(null), null);
  assert.equal(d("2026-02-30"), null);
  assert.equal(d("2027-02-29"), null, "2027 er ikke skuddår");
  assert.equal(iso(d("2028-02-29")), "2028-02-29", "2028 er skuddår");
  assert.equal(d("2100-02-29"), null, "2100 er ikke skuddår");
  assert.equal(iso(d("2000-02-29")), "2000-02-29", "2000 er skuddår");
  assert.equal(d("16.12.2026"), null);
  assert.equal(norskDato(d("2027-01-01")), "1. januar 2027");
});

test("leggTilManeder følger domstolsloven § 148", () => {
  assert.equal(pluss("2026-01-15", 1), "2026-02-15");
  assert.equal(pluss("2026-01-31", 1), "2026-02-28", "februar har ikke 31. dag: siste dag i måneden");
  assert.equal(pluss("2028-01-31", 1), "2028-02-29", "skuddår");
  assert.equal(pluss("2026-03-31", 1), "2026-04-30");
  assert.equal(pluss("2026-12-15", 1), "2027-01-15", "over årsskiftet");
  assert.equal(pluss("2024-02-29", 12), "2025-02-28", "ett år fra 29. februar ender 28. februar");
  assert.equal(pluss("2028-02-29", 48), "2032-02-29");
  assert.equal(pluss("2026-08-31", 6), "2027-02-28");
  assert.equal(pluss("2023-08-31", 30), "2026-02-28", "to år og seks måneder");
  assert.equal(pluss("2026-05-10", 0), "2026-05-10");
});

test("månedsnøkler og KPI-tabellen", () => {
  assert.equal(manedNokkel(d("2026-01-20")), "2026-01");
  assert.equal(manedNokkel(d("2026-01-20"), -1), "2025-12", "over årsskiftet bakover");
  assert.equal(manedNokkel(d("2026-12-31"), 1), "2027-01");
  assert.equal(norskManed("2026-11"), "november 2026");
  assert.equal(kpi("2026-11"), 104.2, "SSB: 104,2 i november 2026");
  assert.equal(kpi("2025-12"), 101);
  assert.equal(kpi("2026-12"), null, "ikke publisert ennå");
  assert.equal(kpi("1999-12"), null, "før tabellen");
  for (const [ar, rad] of Object.entries(KPI)) {
    assert.equal(rad.length, +ar === 2026 ? 11 : 12, `antall måneder i ${ar}`);
    for (const v of rad) assert.ok(v > 40 && v < 120, `rimelig indeks i ${ar}`);
  }
  assert.equal(`2026-${String(KPI[2026].length).padStart(2, "0")}`, KPI_KILDE.sisteManed, "sisteManed stemmer med tabellen");
});

test("sistPublisert: KPI kommer ca. den 10. i måneden etter", () => {
  assert.equal(sistPublisert(d("2026-12-16")), "2026-11");
  assert.equal(sistPublisert(d("2026-12-09")), "2026-10");
  assert.equal(sistPublisert(d("2026-12-10")), "2026-11");
  assert.equal(sistPublisert(d("2027-01-05")), "2026-11", "over årsskiftet");
  assert.equal(sistPublisert(d("2027-01-15")), "2026-12");
});

test("kpiTak: spenn av måneder, prosent fra SSB og tabellens grenser", () => {
  const t = kpiTak({ leieFra: d("2025-03-01"), varselDato: d("2026-02-01"), nyFra: d("2026-03-01") });
  // Start feb/mar 2025 (99,5 / 98,8), slutt des 2025 / feb 2026 (101 / 102,2).
  assert.ok(Math.abs(t.lav - 101 / 99.5) < 1e-12);
  assert.ok(Math.abs(t.hoy - 102.2 / 98.8) < 1e-12);
  assert.deepEqual(t.fra, ["2025-02", "2025-12"]);
  assert.deepEqual(t.til, ["2025-03", "2026-02"]);

  const p = kpiTak({ kpiProsent: 3.3 });
  assert.equal(p.lav, 1.033);
  assert.equal(p.hoy, 1.033);
  assert.equal(kpiTak({ kpiProsent: 0 }).lav, 1, "null prosent");
  assert.equal(kpiTak({ kpiProsent: -1 }).lav, 0.99, "fallende priser");

  const fram = kpiTak({ leieFra: d("2026-01-01"), varselDato: d("2027-03-01"), nyFra: d("2027-04-01") });
  assert.equal(fram.merknader.length, 1, "tabellen slutter i november 2026");
  assert.ok(Math.abs(fram.hoy - 104.2 / 101) < 1e-12);

  assert.equal(kpiTak({ leieFra: d("1999-06-01"), varselDato: d("2026-01-01"), nyFra: d("2026-02-01") }), null, "før tabellen");
  assert.ok(kpiTak({ leieFra: d("2000-02-01"), varselDato: d("2026-01-01"), nyFra: d("2026-02-01") }), "januar 2000 finnes");
});

test("maksLeie runder opp til hele kroner", () => {
  assert.equal(maksLeie(10000, 1.0331), 10331);
  assert.equal(maksLeie(10000, 1.03311), 10332);
  assert.equal(maksLeie(10000, 1), 10000, "ingen flyttall-støy");
  assert.equal(maksLeie(9999, 1.1), 10999);
});

test("parseTall og formatering", () => {
  assert.equal(parseTall("12 500"), 12500);
  assert.equal(parseTall(`12${NB}500 kr`), 12500);
  assert.equal(parseTall("12500,50"), 12500.5);
  assert.equal(parseTall("12.500"), 12500, "punktum som tusenskille");
  assert.equal(parseTall("12.500,75"), 12500.75);
  assert.equal(parseTall("3.3"), 3.3);
  assert.equal(parseTall("3,3 %"), 3.3);
  assert.equal(parseTall("0"), 0);
  assert.equal(parseTall("-5"), -5);
  assert.equal(parseTall(""), null);
  assert.equal(parseTall("   "), null);
  assert.equal(parseTall(undefined), null);
  assert.ok(Number.isNaN(parseTall("tolv")));
  assert.ok(Number.isNaN(parseTall("1,2,3")));
  assert.equal(kroner(12500), `12${NB}500${NB}kr`);
  assert.equal(kroner(1234567.5), `1${NB}234${NB}567,50${NB}kr`);
  assert.equal(kroner(0), `0${NB}kr`);
  assert.equal(prosent(1.033), `3,3${NB}%`);
  assert.equal(prosent(0.99), `−1,0${NB}%`);
});

test("vurder: tomt skjema og ugyldige tall gir feil, ikke dom", () => {
  const v = vurder({});
  assert.ok(v.feil.length >= 5);
  assert.equal(v.dom, undefined);
  assert.ok(med({ naLeie: "0" }).feil.some((f) => f.includes("over 0")));
  assert.ok(med({ nyLeie: "-100" }).feil.some((f) => f.includes("over 0")));
  assert.ok(med({ naLeie: "mye" }).feil.length);
  assert.ok(med({ kpiProsent: "abc" }).feil.some((f) => f.includes("KPI")));
  assert.ok(med({ kpiProsent: "-100" }).feil.some((f) => f.includes("KPI")));
  assert.ok(med({ leieFra: "2026-02-30" }).feil.length, "umulig dato");
  assert.ok(med({ varselDato: "2025-01-01" }).feil.some((f) => f.includes("før")), "varsel før leien begynte");
  assert.ok(med({ type: "gjengs" }).feil.some((f) => f.includes("annen måte")), "gjengs uten startdato");
  assert.ok(med({ type: "gjengs", uendretSiden: "2025-06-01" }).feil.length, "uendretSiden etter leieFra");
});

test("vurder: lik og lavere leie", () => {
  assert.equal(med({ nyLeie: "10000" }).dom, "uendret");
  assert.equal(med({ nyLeie: "9 500" }).dom, "nedgang");
});

test("§ 4-2: lovlig økning innenfor KPI, ett år og én måned", () => {
  const v = med({});
  assert.equal(v.dom, "lovlig");
  assert.equal(v.sjekker.length, 4);
  assert.ok(v.sjekker.every((s) => s.ok === true));
  assert.equal(iso(v.tidligstFra), "2026-03-01");
  assert.equal(trengerBrev(v), false);
});

test("§ 4-2 a: over, i grenseland og akkurat på grensen", () => {
  // Strengeste tak: 10000 × 101/99,5 = 10150,75 → 10151. Gunstigste: 10000 × 102,2/98,8 = 10344,13 → 10345.
  assert.equal(med({ nyLeie: "10151" }).dom, "lovlig", "akkurat på strengeste grense");
  const grense = med({ nyLeie: "10152" });
  assert.equal(grense.dom, "usikker");
  assert.equal(grense.lovligLeie, 10345);
  assert.equal(med({ nyLeie: "10345" }).dom, "usikker", "akkurat på gunstigste grense");
  const over = med({ nyLeie: "10346" });
  assert.equal(over.dom, "ulovlig");
  assert.equal(over.lovligLeie, 10345);
  assert.ok(over.sjekker.at(-1).tekst.includes(`1${NB}kr for mye`));
  assert.ok(trengerBrev(over));
});

test("§ 4-2 a: KPI fra SSB som prosent overstyrer tabellen", () => {
  assert.equal(med({ kpiProsent: "3,3", nyLeie: "10330" }).dom, "lovlig");
  assert.equal(med({ kpiProsent: "3,3", nyLeie: "10331" }).dom, "ulovlig");
  assert.equal(med({ kpiProsent: "0", nyLeie: "10001" }).dom, "ulovlig", "ingen prisvekst, ingen økning");
  assert.equal(med({ kpiProsent: "-2", nyLeie: "10001" }).dom, "ulovlig", "fallende priser");
});

test("§ 4-2 a: for gammel startdato krever prosent fra SSB", () => {
  const v = med({ leieFra: "1999-05-01" });
  assert.equal(v.dom, "usikker");
  assert.equal(v.lovligLeie, null);
  assert.ok(v.sjekker.at(-1).tekst.includes("SSBs husleiekalkulator"));
  assert.equal(med({ leieFra: "1999-05-01", kpiProsent: "90", nyLeie: "18000" }).dom, "lovlig");
});

test("§ 4-2 b: ett år siden forrige endring, også skuddår", () => {
  const v = med({ leieFra: "2025-03-02" });
  assert.equal(v.dom, "ulovlig");
  assert.equal(iso(v.tidligstFra), "2026-03-02");
  assert.equal(med({ leieFra: "2024-02-29", varselDato: "2025-01-15", nyFra: "2025-02-28", nyLeie: "10100" }).dom, "lovlig", "29. februar + ett år = 28. februar");
  assert.equal(med({ leieFra: "2024-02-29", varselDato: "2025-01-15", nyFra: "2025-02-27", nyLeie: "10100" }).dom, "ulovlig");
});

test("§ 4-2 c: én måneds varsel, månedsslutt og årsskifte", () => {
  const v = med({ varselDato: "2026-02-02" });
  assert.equal(v.dom, "ulovlig");
  assert.equal(iso(v.tidligstFra), "2026-03-02");
  assert.ok(v.sjekker[2].tekst.includes("2. mars 2026"));
  // Varsel 31. januar 2026 → tidligst 28. februar 2026.
  const jan = med({ leieFra: "2025-02-01", varselDato: "2026-01-31", nyFra: "2026-02-28", nyLeie: "10100" });
  assert.equal(jan.dom, "lovlig");
  // Over årsskiftet: varsel 1. desember 2026, ny leie 1. januar 2027.
  assert.equal(med({ leieFra: "2025-12-01", varselDato: "2026-12-01", nyFra: "2027-01-01", nyLeie: "10200" }).dom, "lovlig");
  assert.equal(med({ leieFra: "2025-12-01", varselDato: "2026-12-02", nyFra: "2027-01-01", nyLeie: "10200" }).dom, "ulovlig");
  // Ny leie før varselet.
  assert.equal(med({ nyFra: "2026-01-15" }).dom, "ulovlig");
});

test("skriftlig varsel: nei er brudd, vet ikke er usikkert", () => {
  const nei = med({ skriftlig: "nei" });
  assert.equal(nei.dom, "ulovlig");
  assert.deepEqual(brevpunkter(nei).brudd, ["Varselet er ikke gitt skriftlig, slik loven krever."]);
  const vetIkke = med({ skriftlig: "" });
  assert.equal(vetIkke.dom, "usikker");
  assert.equal(trengerBrev(vetIkke), false, "ingenting å skrive til utleieren om");
});

test("§ 4-3 gjengs leie: to år og seks måneder, seks måneder og ett år", () => {
  const g = { type: "gjengs", uendretSiden: "2023-01-01", leieFra: "2025-03-01", varselDato: "2025-08-01", nyFra: "2026-03-01", nyLeie: "12000" };
  const ok = med(g);
  assert.equal(ok.dom, "usikker", "beløpet kan ikke sjekkes");
  assert.equal(ok.sjekker.filter((s) => s.ok === false).length, 0);
  assert.ok(trengerBrev(ok), "brevet spør hva gjengs leie bygger på");

  assert.equal(med({ ...g, uendretSiden: "2023-02-02" }).dom, "ulovlig", "under 2 år og 6 måneder ved kravet");
  assert.equal(med({ ...g, uendretSiden: "2023-02-01" }).dom, "usikker", "akkurat 2 år og 6 måneder");
  const kort = med({ ...g, nyFra: "2026-01-31" });
  assert.equal(kort.dom, "ulovlig", "under seks måneder etter kravet");
  assert.equal(iso(kort.tidligstFra), "2026-03-01", "ett år etter forrige endring er senest");
  const tidlig = med({ ...g, leieFra: "2025-06-01", varselDato: "2025-06-15", nyFra: "2025-12-15" });
  assert.equal(tidlig.dom, "ulovlig", "under ett år siden forrige endring");
  assert.equal(iso(tidlig.tidligstFra), "2026-06-01");
});

test("svarbrev: plassholdere, punkter og lovtekst", () => {
  const over = med({ nyLeie: "11000", varselDato: "2026-02-15" });
  const brev = svarbrev(over, {}, d("2026-12-16"));
  assert.ok(brev.startsWith("[Sted], 16. desember 2026"));
  assert.ok(brev.includes("Til: [Utleierens navn]"));
  assert.ok(brev.includes(`fra 10${NB}000${NB}kr til 11${NB}000${NB}kr`));
  assert.ok(brev.includes("husleieloven § 4-2"));
  assert.ok(brev.includes(`høyeste lovlige leie 10${NB}345${NB}kr i måneden, tidligst fra 15. mars 2026`));
  assert.ok(brev.includes("§ 4-4"));
  assert.ok(!brev.includes("undefined"));

  const navngitt = svarbrev(over, { navn: "Kari", utleier: "Ola", adresse: "Storgata 1", sted: "Oslo" }, d("2026-12-16"));
  assert.ok(navngitt.startsWith("Oslo, 16. desember 2026"));
  assert.ok(navngitt.includes("Til: Ola") && navngitt.includes("Storgata 1") && navngitt.trim().includes("Kari"));

  const bareTid = svarbrev(med({ varselDato: "2026-02-10" }), {}, d("2026-12-16"));
  assert.ok(bareTid.includes("kan ny leie tidligst gjelde fra 10. mars 2026"));

  const gjengs = svarbrev(med({ type: "gjengs", uendretSiden: "2023-01-01", varselDato: "2025-08-01", nyLeie: "12000" }), {}, d("2026-12-16"));
  assert.ok(gjengs.includes("§ 4-3"));
  assert.ok(gjengs.includes("gjengs leie"));
});

test("konstanter peker på Lovdata og har riktige frister", () => {
  assert.ok(LOV.p42.startsWith("https://lovdata.no/"));
  assert.equal(LOV.kpiMinsteManeder, 12);
  assert.equal(LOV.kpiVarselManeder, 1);
  assert.equal(LOV.gjengsVartManeder, 30);
  assert.equal(LOV.gjengsVarselManeder, 6);
});

test("gjengs: kom kravet for tidlig, regnes tidligste dato fra et nytt krav", () => {
  // Vart to år og seks måneder 1. desember 2025, så et nytt krav gir tidligst 1. juni 2026 (ikke 1. mars 2026).
  const v = med({ type: "gjengs", uendretSiden: "2023-06-01", leieFra: "2025-03-01", varselDato: "2025-08-01", nyFra: "2026-03-01", nyLeie: "12000" });
  assert.equal(v.dom, "ulovlig");
  assert.equal(iso(v.tidligstFra), "2026-06-01");
});

test("uten skriftlig varsel gis ingen tidligst-dato, heller ikke i brevet", () => {
  const v = med({ skriftlig: "nei", nyLeie: "11000" });
  assert.equal(v.tidligstFra, null);
  const brev = svarbrev(v, {}, d("2026-12-16"));
  assert.ok(brev.includes(`høyeste lovlige leie 10${NB}345${NB}kr i måneden.`));
  assert.ok(!brev.includes("tidligst fra") && !brev.includes("undefined") && !brev.includes("NaN"));
});

test("KPI-tabellen slutter før varselet: over taket er uklart, ikke brudd", () => {
  const innenfor = { leieFra: "2025-12-01", varselDato: "2026-11-30", nyLeie: "10500" };
  assert.equal(med({ ...innenfor, nyFra: "2026-12-01" }).dom, "ulovlig", "tabellen dekker perioden");
  const nyere = med({ ...innenfor, nyFra: "2027-01-01" });
  assert.equal(nyere.dom, "usikker", "utleieren kan ha brukt desember 2026");
  assert.equal(nyere.lovligLeie, null);
  assert.ok(nyere.tak.utdatert);
});
