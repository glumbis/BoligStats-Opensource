import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseDato, iso, norskDato, paskedag, helligdager, ikkeVirkedag, femUkersFrist,
  parseTall, kroner, prosent, sjekkMaksDepositum, sjekkRente, arligRente,
  vurder, brevTilBanken, brevTilUtleier, kalenderfil, brettLinje, LOV, HTU,
} from "./logic.js";

const d = (s) => parseDato(s);
const frist = (s) => iso(femUkersFrist(d(s)).frist);

test("parseDato: gyldige, tomme og umulige datoer", () => {
  assert.equal(iso(d("2026-12-16")), "2026-12-16");
  assert.equal(d(""), null);
  assert.equal(d(undefined), null);
  assert.equal(d("2026-02-30"), null);
  assert.equal(d("2027-02-29"), null, "2027 er ikke skuddår");
  assert.equal(iso(d("2028-02-29")), "2028-02-29", "2028 er skuddår");
  assert.equal(d("2100-02-29"), null, "2100 er ikke skuddår");
  assert.equal(d("16.12.2026"), null);
});

test("norskDato", () => {
  assert.equal(norskDato(d("2027-01-20")), "onsdag 20. januar 2027");
  assert.equal(norskDato(d("2027-01-20"), false), "20. januar 2027");
});

test("påskedag for kjente år", () => {
  assert.equal(iso(paskedag(2024)), "2024-03-31");
  assert.equal(iso(paskedag(2025)), "2025-04-20");
  assert.equal(iso(paskedag(2026)), "2026-04-05");
  assert.equal(iso(paskedag(2027)), "2027-03-28");
  assert.equal(iso(paskedag(2028)), "2028-04-16");
});

test("helligdager 2027", () => {
  const h = helligdager(2027);
  assert.equal(h.size, 11, "17. mai og andre pinsedag er samme dag i 2027");
  assert.equal(helligdager(2026).size, 12);
  assert.equal(helligdager(2026).get("2026-05-17"), "17. mai");
  assert.equal(h.get("2027-03-25"), "skjærtorsdag");
  assert.equal(h.get("2027-03-26"), "langfredag");
  assert.equal(h.get("2027-03-29"), "andre påskedag");
  assert.equal(h.get("2027-05-06"), "Kristi himmelfartsdag");
  assert.equal(h.get("2027-05-17"), "andre pinsedag");
  assert.equal(h.get("2027-05-16"), "første pinsedag");
  assert.equal(h.has("2027-12-24"), false, "julaften er ikke helgedag");
});

test("ikkeVirkedag", () => {
  assert.equal(ikkeVirkedag(d("2026-12-19")), "lørdag");
  assert.equal(ikkeVirkedag(d("2026-12-20")), "søndag");
  assert.equal(ikkeVirkedag(d("2026-12-25")), "første juledag");
  assert.equal(ikkeVirkedag(d("2026-12-24")), null);
  assert.equal(ikkeVirkedag(d("2026-12-16")), null);
});

test("femukersfristen: samme ukedag fem uker senere", () => {
  assert.equal(LOV.fristUker, 5);
  assert.equal(frist("2026-12-16"), "2027-01-20", "over nyttår");
  assert.equal(frist("2027-01-25"), "2027-03-01", "februar uten skuddår");
  assert.equal(frist("2028-01-25"), "2028-02-29", "skuddår");
});

test("femukersfristen flyttes til neste virkedag", () => {
  assert.equal(frist("2026-12-12"), "2027-01-18", "lørdag -> mandag");
  assert.equal(frist("2026-11-20"), "2026-12-28", "juledagene og helgen");
  const f = femUkersFrist(d("2026-11-20"));
  assert.deepEqual(f.flyttetForbi, ["første juledag", "andre juledag", "søndag"]);
  assert.equal(frist("2027-02-18"), "2027-03-30", "hele påsken");
  assert.equal(frist("2027-04-12"), "2027-05-18", "17. mai (og andre pinsedag)");
  assert.equal(frist("2027-03-27"), "2027-05-03", "1. mai på lørdag, så søndag");
  assert.deepEqual(femUkersFrist(d("2026-12-16")).flyttetForbi, []);
});

test("parseTall", () => {
  assert.equal(parseTall(""), null);
  assert.equal(parseTall("  "), null);
  assert.equal(parseTall(null), null);
  assert.equal(parseTall("30 000"), 30000);
  assert.equal(parseTall("3,5"), 3.5);
  assert.equal(parseTall("0"), 0);
  assert.equal(parseTall("-2"), -2);
  assert.ok(Number.isNaN(parseTall("abc")));
  assert.ok(Number.isNaN(parseTall("1,2,3")));
  assert.equal(parseTall("30.000"), 30000); // punktum som tusenskille ga før 30 kr
  assert.equal(parseTall("1.250.000"), 1250000);
  assert.equal(parseTall("3.5"), 3.5);
  assert.equal(parseTall("3.25"), 3.25);
});

test("kroner og prosent", () => {
  assert.equal(kroner(30000), "30 000 kr");
  assert.equal(kroner(0), "0 kr");
  assert.equal(kroner(1234567.6), "1 234 568 kr");
  assert.equal(kroner(-500), "-500 kr");
  assert.equal(prosent(3.25), "3,25 %");
  assert.equal(prosent(4), "4 %");
});

test("maks depositum er seks måneders leie", () => {
  assert.equal(LOV.maksManederLeie, 6);
  assert.deepEqual(sjekkMaksDepositum(60000, 10000), { maks: 60000, over: false, overMed: 0 });
  assert.deepEqual(sjekkMaksDepositum(60001, 10000), { maks: 60000, over: true, overMed: 1 });
  assert.equal(sjekkMaksDepositum(0, 10000), null);
  assert.equal(sjekkMaksDepositum(30000, 0), null);
  assert.equal(sjekkMaksDepositum(null, 10000), null);
});

test("rentesjekk", () => {
  assert.equal(sjekkRente(null, 3), null);
  assert.equal(sjekkRente(2, null), null);
  assert.deepEqual(sjekkRente(1.5, 3.25), { forLav: true, differanse: 1.75 });
  assert.deepEqual(sjekkRente(3.25, 3.25), { forLav: false, differanse: 0 });
  assert.equal(sjekkRente(4, 3).forLav, false);
  assert.equal(sjekkRente(0, 0).forLav, false);
  assert.equal(arligRente(30000, 1.75), 525);
  assert.equal(arligRente(0, 3), 0);
});

const idag = d("2026-12-16");

test("vurder: ugyldig eller tomt skjema", () => {
  assert.deepEqual(vurder({}, idag).feil, ["Velg hvor saken står."]);
  assert.ok(vurder({ situasjon: "krevd", varselDato: "2026-02-30" }, idag).feil[0].includes("gyldig dato"));
  assert.ok(vurder({ situasjon: "krevd", varselDato: "2026-12-17" }, idag).feil[0].includes("fram i tid"));
  assert.ok(vurder({ situasjon: "ikkeKrevd", depositum: "-1" }, idag).feil[0].includes("negativ"));
  assert.ok(vurder({ situasjon: "ikkeKrevd", depositum: "mye" }, idag).feil[0].includes("tall"));
  assert.ok(vurder({ situasjon: "ikkeKrevd", sparerente: "350" }, idag).feil[0].includes("prosent"));
});

test("vurder: leieforholdet pågår", () => {
  const v = vurder({ situasjon: "pagar" }, idag);
  assert.match(v.overskrift, /kan verken du eller utleieren/);
  assert.deepEqual(v.brev, {});
});

test("vurder: ikke krevd ennå gir brev til bank og utleier", () => {
  const v = vurder({ situasjon: "ikkeKrevd" }, idag);
  assert.deepEqual(v.brev, { bank: "krav", utleier: "samtykke" });
  assert.ok(v.punkter.some((p) => p.includes("onsdag 20. januar 2027")));
});

test("vurder: krevd, fristen løper", () => {
  const v = vurder({ situasjon: "krevd", varselDato: "2026-12-01" }, idag);
  assert.equal(iso(v.frist), "2027-01-05");
  assert.equal(v.dagerIgjen, 20);
  assert.equal(v.fristPassert, false);
  assert.equal(v.fristFor, "utleieren");
  assert.equal(v.kalender, true);
  assert.deepEqual(v.brev, { utleier: "samtykke" }, "kravet er alt sendt, så ikke et nytt krav til banken");
});

test("vurder: krevd, siste dag er i dag", () => {
  const v = vurder({ situasjon: "krevd", varselDato: "2026-11-11" }, idag);
  assert.equal(v.dagerIgjen, 0);
  assert.equal(v.fristPassert, false);
  assert.match(v.overskrift, /i dag/);
});

test("vurder: krevd, fristen er ute", () => {
  const v = vurder({ situasjon: "krevd", varselDato: "2026-11-01" }, idag);
  assert.equal(v.fristPassert, true);
  assert.equal(v.brev.bank, "etterFrist");
});

test("vurder: krevd uten varseldato bruker kravdato og sier det er omtrent", () => {
  const v = vurder({ situasjon: "krevd", kravDato: "2026-12-01" }, idag);
  assert.equal(v.fristOmtrent, true);
  assert.ok(v.punkter.some((p) => p.includes("Spør banken om datoen")));
  const tom = vurder({ situasjon: "krevd" }, idag);
  assert.equal(tom.frist, undefined);
});

test("vurder: utleier krever skyldig leie", () => {
  const v = vurder({ situasjon: "utleierKreverLeie", varselDato: "2026-12-10", sammeBank: "ja" }, idag);
  assert.equal(v.fristFor, "deg");
  assert.equal(iso(v.frist), "2027-01-14");
  assert.ok(v.punkter.some((p) => p.includes(`${HTU.gebyrLeietaker} kr`)));
  const annenBank = vurder({ situasjon: "utleierKreverLeie", varselDato: "2026-12-10", sammeBank: "nei" }, idag);
  assert.equal(annenBank.frist, undefined);
  assert.match(annenBank.overskrift, /samme bank/);
  const vetIkke = vurder({ situasjon: "utleierKreverLeie", varselDato: "2026-12-10", sammeBank: "vetIkke" }, idag);
  assert.ok(vetIkke.punkter.some((p) => p.startsWith("Sjekk om leien")));
  const passert = vurder({ situasjon: "utleierKreverLeie", varselDato: "2026-10-01", sammeBank: "ja" }, idag);
  assert.equal(passert.fristPassert, true);
});

test("vurder: ulovlig depositum og sak", () => {
  assert.equal(vurder({ situasjon: "ulovlig" }, idag).brev.utleier, "ulovlig");
  assert.deepEqual(vurder({ situasjon: "sak" }, idag).brev, {});
  // Ulovlig depositum står ikke på en depositumskonto: ingen rentesjekk og ikke noe brev til banken.
  const ulovligRente = vurder({ situasjon: "ulovlig", depositumsrente: "0", sparerente: "3" }, idag);
  assert.equal(ulovligRente.brev.bank, undefined);
  assert.equal(ulovligRente.renteForLav, undefined);
});

test("vurder: maks depositum og rente", () => {
  const v = vurder({ situasjon: "ikkeKrevd", depositum: "70 000", manedsleie: "10000", depositumsrente: "1,5", sparerente: "3,25" }, idag);
  assert.ok(v.punkter.some((p) => p.includes("10 000 kr høyere enn seks måneders leie")));
  assert.equal(v.renteForLav, true);
  assert.ok(v.punkter.some((p) => p.includes("1 225 kr i året")));
  assert.ok(v.punkter.some((p) => p.includes("1,75 prosentpoeng lavere")));
  const ok = vurder({ situasjon: "sak", depositumsrente: "3,5", sparerente: "3,25" }, idag);
  assert.equal(ok.renteForLav, false);
  assert.equal(ok.brev.bank, undefined);
  const lav = vurder({ situasjon: "sak", depositumsrente: "0", sparerente: "3" }, idag);
  assert.equal(lav.brev.bank, "rente");
});

test("brev til banken", () => {
  const inn = { navn: "Kari", bolig: "Gata 1", bank: "Banken", depositum: "30000", depositumskonto: "1", utbetalingskonto: "2" };
  const krav = brevTilBanken("krav", inn, idag);
  assert.match(krav, /husleieloven § 3-5 sjette ledd/);
  assert.match(krav, /30 000 kr/);
  assert.match(krav, /16\. desember 2026/);
  assert.ok(krav.trim().endsWith("Kari"));
  const tom = brevTilBanken("krav", {}, idag);
  assert.match(tom, /\[ditt navn\]/);
  assert.match(tom, /hele beløpet/);
  const etter = brevTilBanken("etterFrist", inn, idag, { frist: d("2026-12-01") });
  assert.match(etter, /gikk ut 1\. desember 2026/);
  assert.match(brevTilBanken("bestrid", inn, idag), /fjerde ledd bokstav a/);
  const rente = brevTilBanken("rente", { ...inn, depositumsrente: "1", sparerente: "3" }, idag, { renteForLav: true });
  assert.match(rente, /1 %, mens/);
  assert.doesNotMatch(krav, /Rente på depositumskontoen/);
});

test("brev til utleieren", () => {
  const s = brevTilUtleier("samtykke", { navn: "Kari", utleier: "Ola" }, idag);
  assert.match(s, /Jeg samtykker/);
  assert.match(s, /\(Ola\)/);
  const u = brevTilUtleier("ulovlig", { depositum: "20000" }, idag);
  assert.match(u, /§ 3-7/);
  assert.match(u, /20 000 kr/);
});

test("kalenderfil", () => {
  const ics = kalenderfil({ dato: d("2027-01-20"), tittel: "Frist, depositum; test", beskrivelse: "Linje 1\nLinje 2", idag });
  assert.match(ics, /DTSTART;VALUE=DATE:20270120\r\n/);
  assert.match(ics, /DTEND;VALUE=DATE:20270121\r\n/);
  assert.match(ics, /SUMMARY:Frist\\, depositum\\; test/);
  assert.match(ics, /Linje 1\\nLinje 2/);
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n"));
  const nyttar = kalenderfil({ dato: d("2026-12-31"), tittel: "x", beskrivelse: "y", idag });
  assert.match(nyttar, /DTEND;VALUE=DATE:20270101/);
});

test("brettLinje holder hver linje under 75 byte", () => {
  const lang = "DESCRIPTION:" + "æøå".repeat(60);
  const deler = brettLinje(lang).split("\r\n");
  assert.ok(deler.length > 1);
  for (const del of deler) assert.ok(new TextEncoder().encode(del).length <= 75);
  assert.equal(deler.map((x, i) => (i ? x.slice(1) : x)).join(""), lang);
  assert.equal(brettLinje("kort"), "kort");
});
