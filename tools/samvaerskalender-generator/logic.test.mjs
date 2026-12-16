import { test } from "node:test";
import assert from "node:assert/strict";
import {
  tilDag, fraDag, ukedag, mandagI, paaskedag, rodeDager, regelNatt, lagKalender, samvaersklasse,
  lagTekst, lagIcs, brett, sommerNetter, formatDato, MAKS_DAGER, ORDNINGER, VANLIG_SOMMER_NETTER,
} from "./logic.js";

const d = (iso) => tilDag(iso);
const hos = (r, iso) => r.netter[d(iso) - r.fra].hos;
const grunn = { fra: "2027-01-01", til: "2027-12-31", ordning: "vanlig", start: "2027-01-08", helg: "fre-son", midtuke: 2 };

test("datoer: gyldige, ugyldige og skuddår", () => {
  assert.equal(fraDag(d("2027-03-01")), "2027-03-01");
  assert.equal(tilDag("2027-02-29"), null); // ikke skuddår
  assert.equal(fraDag(d("2028-02-29")), "2028-02-29"); // skuddår
  assert.equal(tilDag("2100-02-29"), null); // hundreår uten skuddår
  assert.equal(fraDag(d("2000-02-29")), "2000-02-29"); // 400-år er skuddår
  for (const x of ["", null, undefined, "2027-1-1", "01.01.2027", "2027-13-01", "2027-00-10", 20270101]) assert.equal(tilDag(x), null);
});

test("ukedager og mandag i uka", () => {
  assert.equal(ukedag(d("2027-01-01")), 4); // fredag
  assert.equal(ukedag(d("2026-12-16")), 2); // onsdag
  assert.equal(ukedag(d("1969-12-29")), 0); // mandag før 1970: negativt tall
  assert.equal(fraDag(mandagI(d("2027-01-03"))), "2026-12-28"); // søndag hører til uka før over årsskiftet
});

test("påske og røde dager følger helligdagsfredloven § 2", () => {
  assert.equal(fraDag(paaskedag(2026)), "2026-04-05");
  assert.equal(fraDag(paaskedag(2027)), "2027-03-28");
  assert.equal(fraDag(paaskedag(2028)), "2028-04-16");
  assert.equal(fraDag(paaskedag(2038)), "2038-04-25"); // seneste mulige
  assert.equal(fraDag(paaskedag(2285)), "2285-03-22"); // tidligste mulige
  const r = rodeDager(2027).map((x) => `${fraDag(x.dag)} ${x.navn}`);
  assert.equal(r.length, 12);
  assert.ok(r.includes("2027-03-25 Skjærtorsdag"));
  assert.ok(r.includes("2027-05-06 Kristi himmelfartsdag"));
  assert.ok(r.includes("2027-05-17 2. pinsedag")); // faller sammen med 17. mai i 2027
  assert.ok(r.includes("2027-05-17 17. mai"));
});

test("vanlig samværsrett: annenhver helg og én kveld i uka", () => {
  const r = lagKalender(grunn);
  assert.deepEqual(r.feil, []);
  assert.equal(hos(r, "2027-01-08"), 2); // fredag, første helg
  assert.equal(hos(r, "2027-01-09"), 2); // lørdag
  assert.equal(hos(r, "2027-01-10"), 1); // søndag: hjem søndag
  assert.equal(hos(r, "2027-01-15"), 1); // helgen etter: forelder 1
  assert.equal(hos(r, "2027-01-22"), 2); // to uker senere
  assert.equal(hos(r, "2027-01-13"), 2); // onsdag med overnatting
  assert.equal(hos(r, "2027-01-14"), 1);
  assert.equal(hos(r, "2027-01-01"), 1); // fredag 1. januar: uka før første helg
  // 2027 har 52 fredager som starter en natt i kalenderen: 26 helger à 2 netter + 52 onsdager.
  assert.equal(r.sum[1], 26 * 2 + 52);
  assert.equal(r.sum[0] + r.sum[1], 365);
});

test("vanlig samværsrett: helg til mandag morgen og ingen kveld i uka", () => {
  const r = lagKalender({ ...grunn, helg: "fre-man", midtuke: -1 });
  assert.equal(hos(r, "2027-01-10"), 2); // søndag natt
  assert.equal(hos(r, "2027-01-11"), 1);
  assert.equal(hos(r, "2027-01-13"), 1); // ingen onsdag
  assert.equal(r.sum[1], 26 * 3);
});

test("startdatoen kan være hvilken som helst dag i uka med første helg", () => {
  const a = lagKalender({ ...grunn, start: "2027-01-04" }); // mandag samme uke
  const b = lagKalender(grunn);
  assert.deepEqual(a.sum, b.sum);
  const c = lagKalender({ ...grunn, start: "2026-12-25" }); // to uker før: samme rytme
  assert.deepEqual(c.sum, b.sum);
});

test("annenhver uke: bytter på startdatoens ukedag", () => {
  const r = lagKalender({ ...grunn, ordning: "annenhverUke", start: "2027-01-08" });
  assert.equal(hos(r, "2027-01-07"), 1);
  assert.equal(hos(r, "2027-01-08"), 2);
  assert.equal(hos(r, "2027-01-14"), 2);
  assert.equal(hos(r, "2027-01-15"), 1);
  assert.equal(hos(r, "2027-01-01"), 1); // uka før startdatoen
  assert.equal(r.bytter, 52);
  // Startdato etter kalenderens start: rytmen gjelder bakover også.
  const f = lagKalender({ ...grunn, fra: "2026-12-25", til: "2027-01-07", ordning: "annenhverUke", start: "2027-01-08" });
  assert.equal(hos(f, "2026-12-25"), 2);
  assert.equal(hos(f, "2027-01-01"), 1);
});

test("2-2-5-5 og 2-2-3 deler fjorten netter likt", () => {
  for (const ordning of ["2-2-5-5", "2-2-3"]) {
    const r = lagKalender({ ...grunn, ordning, fra: "2027-01-04", til: "2027-01-31" }); // fire hele uker
    assert.deepEqual(r.sum, [14, 14], ordning);
  }
  const r = lagKalender({ ...grunn, ordning: "2-2-5-5", fra: "2027-01-04", til: "2027-01-17" });
  assert.deepEqual(r.netter.map((n) => n.hos).join(""), "11222221122111");
  const s = lagKalender({ ...grunn, ordning: "2-2-3", fra: "2027-01-04", til: "2027-01-17" });
  assert.deepEqual(s.netter.map((n) => n.hos).join(""), "22112221122111");
});

test("ordningene står i fast rekkefølge, vanlig samværsrett først", () => {
  assert.deepEqual(Object.keys(ORDNINGER), ["vanlig", "annenhverUke", "2-2-5-5", "2-2-3"]);
});

test("regelNatt avviser ukjent ordning", () => {
  assert.throws(() => regelNatt(0, { ordning: "x", start: 0 }));
});

test("ferier går foran ordningen, senere periode går foran tidligere", () => {
  const r = lagKalender({
    ...grunn,
    perioder: [
      { navn: "Sommerferie", fra: "2027-07-05", til: "2027-07-26", hos: 2 },
      { navn: "Juleferie", fra: "2027-12-20", til: "2028-01-02", hos: 1 },
      { navn: "Bursdag", fra: "2027-07-10", til: "2027-07-11", hos: 1 },
    ],
  });
  assert.equal(hos(r, "2027-07-05"), 2);
  assert.equal(hos(r, "2027-07-25"), 2);
  assert.equal(hos(r, "2027-07-26"), 1); // mandag, byttedag, ikke helg
  assert.equal(hos(r, "2027-07-10"), 1); // bursdag overstyrer sommeren
  assert.equal(r.perioder[0].netter, VANLIG_SOMMER_NETTER - 1); // én natt gikk til bursdagen
  assert.equal(sommerNetter(r), 20);
  assert.equal(r.perioder[2].netter, 1);
  assert.equal(sommerNetter(lagKalender(grunn)), 0);
  assert.equal(sommerNetter(lagKalender({ ...grunn, perioder: [{ navn: "sommerferie del 2", fra: "2027-08-01", til: "2027-08-08", hos: 2 }, { navn: "Sommer", fra: "2027-06-21", til: "2027-06-28", hos: 1 }] })), 7);
  assert.ok(r.advarsler.some((a) => a.includes("Bursdag overlapper Sommerferie")));
  assert.ok(r.advarsler.some((a) => a.includes("Juleferie: går utenfor")));
  assert.equal(r.netter[d("2027-12-24") - r.fra].kilde, "Juleferie");
  assert.equal(hos(r, "2027-12-31"), 1);
});

test("perioder med feil hoppes over med en advarsel", () => {
  const r = lagKalender({
    ...grunn,
    perioder: [
      { navn: "Tom", fra: "", til: "", hos: 2 },
      { navn: "Halv", fra: "2027-02-01", til: "", hos: 2 },
      { navn: "Baklengs", fra: "2027-02-10", til: "2027-02-10", hos: 2 },
      { navn: "Ingen", fra: "2027-02-01", til: "2027-02-05", hos: 3 },
      { navn: "Utenfor", fra: "2028-02-01", til: "2028-02-05", hos: 2 },
      { navn: "", fra: "2027-03-01", til: "2027-03-02", hos: 2 },
    ],
  });
  assert.deepEqual(r.feil, []);
  assert.equal(r.advarsler.length, 4);
  assert.equal(r.perioder.length, 1);
  assert.equal(r.perioder[0].navn, "Periode 6");
  assert.deepEqual(lagKalender(grunn).sum, lagKalender({ ...grunn, perioder: [] }).sum);
});

test("feil i hovedfeltene gir feil og ingen kalender", () => {
  assert.equal(lagKalender().feil.length, 4);
  assert.ok(lagKalender({ ...grunn, til: "2026-12-31" }).feil[0].includes("før"));
  assert.ok(lagKalender({ ...grunn, til: "2030-12-31" }).feil[0].includes("høyst"));
  assert.ok(lagKalender({ ...grunn, ordning: "toString" }).feil.length === 1);
  assert.ok(lagKalender({ ...grunn, helg: "lor" }).feil.length === 1);
  for (const m of [4, -2, 1.5, "x"]) assert.equal(lagKalender({ ...grunn, midtuke: m }).feil.length, 1, String(m));
  assert.equal(lagKalender({ ...grunn, midtuke: "" }).feil.length, 0);
  assert.equal(lagKalender({ ...grunn, midtuke: null }).midtuke, -1); // ingen kveld, ikke mandag
});

test("grenser: én dag, akkurat tre år, skuddår og årsskifte", () => {
  const en = lagKalender({ ...grunn, fra: "2027-01-08", til: "2027-01-08" });
  assert.equal(en.dager, 1);
  assert.deepEqual(en.sum, [0, 1]);
  const fra = d("2027-01-01");
  const maks = lagKalender({ ...grunn, til: fraDag(fra + MAKS_DAGER - 1) });
  assert.deepEqual(maks.feil, []);
  assert.equal(lagKalender({ ...grunn, til: fraDag(fra + MAKS_DAGER) }).feil.length, 1);
  const skudd = lagKalender({ ...grunn, fra: "2028-01-01", til: "2028-12-31", start: "2028-01-07" });
  assert.equal(skudd.dager, 366);
  assert.equal(skudd.perMaaned[1].netter[0] + skudd.perMaaned[1].netter[1], 29);
  const skifte = lagKalender({ ...grunn, fra: "2027-12-01", til: "2028-01-31" });
  assert.equal(skifte.perMaaned.length, 2);
  assert.deepEqual(skifte.roede.map((x) => fraDag(x.dag)), ["2027-12-25", "2027-12-26", "2028-01-01"]);
});

test("navn: tomme, like og lange navn", () => {
  assert.deepEqual(lagKalender(grunn).navn, ["Forelder 1", "Forelder 2"]);
  assert.deepEqual(lagKalender({ ...grunn, navn: ["  Mamma ", "Mamma"] }).navn, ["Mamma", "Mamma (2)"]);
  assert.equal(lagKalender({ ...grunn, navn: ["x".repeat(100), "y"] }).navn[0].length, 40);
});

test("blokker, bytter og andeler", () => {
  const r = lagKalender({ ...grunn, ordning: "annenhverUke", fra: "2027-01-08", til: "2027-01-21" });
  assert.equal(r.blokker.length, 2);
  assert.deepEqual(r.blokker.map((b) => [fraDag(b.fra), fraDag(b.til), b.hos]), [["2027-01-08", "2027-01-15", 2], ["2027-01-15", "2027-01-22", 1]]);
  assert.equal(r.bytter, 1);
  assert.deepEqual(r.andel, [50, 50]);
});

test("samværsklasser etter forskriften § 9", () => {
  const k = (netterPerAar) => samvaersklasse({ sum: [365 - netterPerAar, netterPerAar], dager: 365 }).klasse;
  assert.equal(k(0), 0);
  assert.equal(k(12), 0); // 1 natt i snitt
  assert.equal(k(24), 1); // 2
  assert.equal(k(36), 1); // 3
  assert.equal(k(48), 2); // 4
  assert.equal(k(96), 2); // 8
  assert.equal(k(108), 3); // 9
  assert.equal(k(156), 3); // 13
  assert.equal(k(168), 4); // 14
  assert.equal(k(182), 4); // halvparten
  assert.equal(samvaersklasse({ sum: [100, 265], dager: 365 }).hvem, 1); // forelder 1 har færrest
  const v = lagKalender(grunn).samvaersklasse;
  assert.equal(v.hvem, 2);
  assert.equal(v.klasse, 3); // 104 netter i 2027 ≈ 8,7 i snitt → 9
});

test("kort kalender gir advarsel om snittet", () => {
  assert.ok(lagKalender({ ...grunn, til: "2027-03-31" }).advarsler.some((a) => a.includes("kortere enn ett år")));
  assert.ok(!lagKalender(grunn).advarsler.some((a) => a.includes("kortere enn ett år")));
});

test("teksten oppsummerer ordning, netter, ferier og måneder", () => {
  const r = lagKalender({ ...grunn, navn: ["Kari", "Ola"], perioder: [{ navn: "Høstferie", fra: "2027-10-04", til: "2027-10-11", hos: 2 }] });
  const t = lagTekst(r);
  assert.ok(t.startsWith("Samværskalender 1. januar 2027 – 31. desember 2027"));
  assert.ok(t.includes("barneloven § 43"));
  assert.ok(t.includes("hver onsdag med overnatting"));
  assert.ok(t.includes(`- Ola: ${r.sum[1]} netter`));
  assert.ok(t.includes("Høstferie: hos Ola fra 4.10.2027 til 11.10.2027 (7 netter)"));
  assert.ok(t.includes("- desember 2027: Kari"));
  assert.ok(t.includes("ikke en bindende avtale"));
  for (const ordning of ["annenhverUke", "2-2-5-5", "2-2-3"]) assert.ok(lagTekst(lagKalender({ ...grunn, ordning })).includes("Ordning: "));
});

test("kalenderfil: gyldig iCalendar med heldagshendelser", () => {
  const r = lagKalender({ ...grunn, ordning: "annenhverUke", fra: "2027-01-08", til: "2027-01-28", navn: ["Kari, mor", "Ola; far"] });
  const ics = lagIcs(r, 0, new Date("2026-12-16T12:00:00Z"));
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 3);
  assert.ok(ics.includes("DTSTART;VALUE=DATE:20270108\r\nDTEND;VALUE=DATE:20270115"));
  assert.ok(ics.includes("DTSTAMP:20261216T120000Z"));
  assert.ok(ics.includes("SUMMARY:Hos Ola\\; far"));
  assert.ok(ics.includes("SUMMARY:Hos Kari\\, mor"));
  assert.ok(!/[^\r]\n/.test(ics)); // bare CRLF
  const bareOla = lagIcs(r, 2, new Date("2026-12-16T12:00:00Z"));
  assert.equal(bareOla.match(/BEGIN:VEVENT/g).length, 2);
  // Siste blokk slutter ved kalenderens slutt: ingen byttedag i beskrivelsen.
  const siste = ics.split("BEGIN:VEVENT").pop().replace(/\r\n /g, "");
  assert.ok(!siste.includes("byttedag"));
});

test("brett: ingen linje over 75 byte, og ingen tegn deles", () => {
  const lang = "SUMMARY:" + "æøå".repeat(40);
  const brettet = brett(lang);
  for (const l of brettet.split("\r\n")) assert.ok(new TextEncoder().encode(l).length <= 75);
  assert.equal(brettet.replace(/\r\n /g, ""), lang);
  assert.equal(brett("kort"), "kort");
});

test("formatDato på norsk", () => {
  assert.equal(formatDato(d("2027-05-17")), "17. mai 2027");
});
