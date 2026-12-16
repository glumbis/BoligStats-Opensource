import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PUNKTER, IKRAFT_NYE_REGLER, lesDato, leggTilDager, leggTilManeder, dagerMellom, datoTekst,
  forNyeRegler, gjeldendePunkter, vurderAvtale, fristForAvtale, fristOppdatering, lagBrev,
} from "./logic.js";

const ider = (liste) => liste.map((p) => p.id).join("");

test("§ 14-6 har bokstav a til q, i rekkefølge, og henvisning bare der andre ledd tillater det", () => {
  assert.equal(ider(PUNKTER), "abcdefghijklmnopq");
  assert.equal(ider(PUNKTER.filter((p) => p.henvisning)), "ghijkmpq");
  for (const p of PUNKTER) assert.ok(p.tittel && p.forklaring && p.en, p.id);
});

test("lesDato godtar bare gyldige datoer", () => {
  assert.equal(lesDato(""), null);
  assert.equal(lesDato(undefined), null);
  assert.equal(lesDato(null), null);
  assert.equal(lesDato("2026-1-5"), null);
  assert.equal(lesDato("05.01.2026"), null);
  assert.equal(lesDato("2026-13-01"), null);
  assert.equal(lesDato("2026-00-10"), null);
  assert.equal(lesDato("2025-02-29"), null, "2025 er ikke skuddår");
  assert.equal(lesDato("1900-02-29"), null, "1900 er ikke skuddår");
  assert.ok(lesDato("2024-02-29"), "2024 er skuddår");
  assert.ok(lesDato("2000-02-29"), "2000 er skuddår");
  assert.ok(lesDato(" 2026-12-16 "));
});

test("dager og måneder over månedsslutt, årsskifte og skuddår", () => {
  assert.equal(leggTilDager("2026-12-28", 7), "2027-01-04");
  assert.equal(leggTilDager("2024-02-25", 7), "2024-03-03");
  assert.equal(leggTilDager("2025-02-25", 7), "2025-03-04");
  assert.equal(leggTilDager("2026-03-27", 7), "2026-04-03", "sommertid flytter ikke datoen");
  assert.equal(leggTilDager("2026-05-01", 0), "2026-05-01");
  assert.equal(leggTilDager("tull", 7), null);
  assert.equal(leggTilManeder("2026-12-31", 2), "2027-02-28");
  assert.equal(leggTilManeder("2027-12-31", 2), "2028-02-29");
  assert.equal(leggTilManeder("2026-01-31", 1), "2026-02-28");
  assert.equal(leggTilManeder("2026-11-15", 2), "2027-01-15");
  assert.equal(leggTilManeder("2026-08-31", 1), "2026-09-30");
  assert.equal(leggTilManeder("", 2), null);
  assert.equal(dagerMellom("2026-12-16", "2026-12-16"), 0);
  assert.equal(dagerMellom("2026-12-16", "2027-01-01"), 16);
  assert.equal(dagerMellom("2027-01-01", "2026-12-16"), -16);
  assert.equal(dagerMellom("2024-02-28", "2024-03-01"), 2);
  assert.equal(dagerMellom("x", "2026-12-16"), null);
});

test("datoTekst på bokmål og engelsk", () => {
  assert.equal(datoTekst("2024-07-01"), "1. juli 2024");
  assert.equal(datoTekst("2027-02-28", "en"), "28 February 2027");
  assert.equal(datoTekst(""), "");
});

test("nye regler gjelder fra og med 1. juli 2024", () => {
  assert.equal(IKRAFT_NYE_REGLER, "2024-07-01");
  assert.equal(forNyeRegler("2024-06-30"), true);
  assert.equal(forNyeRegler("2024-07-01"), false);
  assert.equal(forNyeRegler("2026-01-01"), false);
  assert.equal(forNyeRegler(""), false);
  assert.equal(forNyeRegler(" 2024-07-05"), false, "mellomrom foran datoen skal ikke gi eldre regler");
  assert.equal(forNyeRegler("2024-06-30 "), true);
});

test("gjeldende punkter følger profilen", () => {
  const fast = ider(gjeldendePunkter({ midlertidig: false, provetid: "nei", utleid: false }));
  assert.equal(fast, "abcdghijklmnpq");
  assert.equal(ider(gjeldendePunkter({ midlertidig: true, provetid: "ja", utleid: true })), "abcdefghijklmnopq");
  assert.ok(ider(gjeldendePunkter({ provetid: "vet-ikke" })).includes("f"), "vet ikke: sjekk prøvetid");
  assert.equal(ider(gjeldendePunkter()), "abcdfghijklmnpq", "tom profil: fast, ikke utleid, prøvetid uviss");
});

test("vurderAvtale sorterer svarene", () => {
  const profil = { midlertidig: false, provetid: "nei", utleid: false };
  const tom = vurderAvtale({}, profil);
  assert.equal(tom.ok.length, 0);
  assert.equal(tom.mangler.length, 0);
  assert.equal(ider(tom.ikkeSjekket), "abcdghijklmnpq");

  const alle = Object.fromEntries(PUNKTER.map((p) => [p.id, "ja"]));
  const r = vurderAvtale({ ...alle, i: "nei", n: "ikke-aktuelt", a: "ikke-aktuelt", c: "tull" }, profil);
  assert.equal(ider(r.mangler), "i");
  assert.equal(ider(r.ikkeAktuelt), "n");
  assert.equal(ider(r.ikkeSjekket), "ac", "«ikke aktuelt» på et punkt som alltid gjelder teller ikke");
  assert.deepEqual(r.merknader, ["henvisning-holder"]);
});

test("merknader etter § 14-6 tredje og fjerde ledd", () => {
  const r = vurderAvtale({ e: "nei", j: "nei" }, { midlertidig: true });
  assert.deepEqual(r.merknader, ["midlertidig-uklart", "omfang-uklart", "henvisning-holder"]);
  assert.deepEqual(vurderAvtale({ e: "nei" }, { midlertidig: false }).merknader, [], "e gjelder ikke faste");
  assert.deepEqual(vurderAvtale({ a: "nei" }, {}).merknader, []);
});

test("frist: mer enn en måned gir sju dager", () => {
  const r = fristForAvtale({ start: "2026-12-28", idag: "2027-01-02" });
  assert.equal(r.regel, "sju-dager");
  assert.equal(r.frist, "2027-01-04");
  assert.equal(r.dagerIgjen, 2);
  assert.equal(r.harStartet, true);
  assert.equal(fristForAvtale({ start: "2026-12-28", idag: "2027-01-04" }).dagerIgjen, 0, "fristdagen selv");
  assert.equal(fristForAvtale({ start: "2026-12-28", idag: "2027-01-05" }).dagerIgjen, -1);
});

test("frist: kort arbeidsforhold eller utleie gir samme dag", () => {
  assert.deepEqual(fristForAvtale({ start: "2026-12-16", kort: true, idag: "2026-12-16" }),
    { regel: "samme-dag", frist: "2026-12-16", dagerIgjen: 0, harStartet: true });
  const u = fristForAvtale({ start: "2026-12-01", utleid: true, idag: "2026-12-16" });
  assert.equal(u.regel, "samme-dag");
  assert.equal(u.dagerIgjen, -15);
  const fram = fristForAvtale({ start: "2027-01-10", idag: "2026-12-16" });
  assert.equal(fram.harStartet, false);
  assert.equal(fram.frist, "2027-01-17");
  assert.equal(fram.dagerIgjen, 32);
});

test("frist: start før 1. juli 2024 gir eldre regler", () => {
  const r = fristForAvtale({ start: "2024-06-30", idag: "2026-12-16" });
  assert.equal(r.regel, "eldre-regler");
  assert.equal(r.frist, "2024-07-30");
  assert.ok(r.dagerIgjen < 0);
  assert.equal(fristForAvtale({ start: "2024-07-01", idag: "2026-12-16" }).regel, "sju-dager");
  assert.equal(fristForAvtale({ start: "2024-01-31", idag: "2026-12-16" }).frist, "2024-02-29", "skuddår");
});

test("frist: tom eller ugyldig dato gir feil, ikke et tall", () => {
  assert.deepEqual(fristForAvtale({ start: "", idag: "2026-12-16" }), { feil: "start" });
  assert.deepEqual(fristForAvtale({ start: "2025-02-29", idag: "2026-12-16" }), { feil: "start" });
  assert.deepEqual(fristForAvtale({ start: "2026-12-01" }), { feil: "idag" });
  assert.deepEqual(fristForAvtale(), { feil: "start" });
});

test("overgangsregelen: to måneder fra forespørselen", () => {
  assert.equal(fristOppdatering("2026-12-16"), "2027-02-16");
  assert.equal(fristOppdatering("2026-12-31"), "2027-02-28");
  assert.equal(fristOppdatering("2027-12-30"), "2028-02-29");
  assert.equal(fristOppdatering(""), null);
});

test("brev: ingenting å be om gir tom tekst", () => {
  assert.equal(lagBrev({ harAvtale: true, mangler: [] }), "");
  assert.equal(lagBrev(), "");
});

test("brev: manglende punkter, nye regler", () => {
  const mangler = PUNKTER.filter((p) => "ik".includes(p.id));
  const t = lagBrev({ harAvtale: true, start: "2026-03-01", mangler, navn: " Kari ", arbeidsgiver: "Eksempel AS" });
  assert.match(t, /^Emne: Forespørsel om oppdatert arbeidsavtale/);
  assert.match(t, /Hei Eksempel AS,/);
  assert.match(t, /- lønn, tillegg og utbetaling \(bokstav i\)/);
  assert.match(t, /- pauser \(bokstav k\)/);
  assert.doesNotMatch(t, /overgangsregelen/);
  assert.match(t, /Vennlig hilsen\nKari$/);
});

test("brev: start før 1. juli 2024 nevner overgangsregelen og fristen", () => {
  const mangler = PUNKTER.filter((p) => p.id === "p");
  const t = lagBrev({ harAvtale: true, start: "2020-05-01", mangler, oppdateringsfrist: "2027-02-16" });
  assert.match(t, /overgangsregelen i lov 15\. desember 2023 nr\. 88 del III/);
  assert.match(t, /innen 16\. februar 2027/);
  assert.match(t, /\[navnet ditt\]$/);
  const en = lagBrev({ sprak: "en", harAvtale: true, start: "2020-05-01", mangler, oppdateringsfrist: "2027-02-16" });
  assert.match(en, /transitional rule/);
  assert.match(en, /by 16 February 2027/);
  assert.match(en, /- any right to training offered by the employer \(letter p\)/);
});

test("brev: ingen avtale ber om skriftlig avtale og nevner fristen", () => {
  const t = lagBrev({ harAvtale: false, start: "2026-12-01", frist: "2026-12-08" });
  assert.match(t, /^Emne: Forespørsel om skriftlig arbeidsavtale/);
  assert.match(t, /startdato 1\. desember 2026/);
  assert.match(t, /fristen for min er 8\. desember 2026/);
  const gammel = lagBrev({ harAvtale: false, start: "2023-01-01", frist: "2023-02-01" });
  assert.doesNotMatch(gammel, /fristen for min/, "ingen beregnet frist etter eldre regler i brevet");
  const utenDato = lagBrev({ sprak: "en", harAvtale: false });
  assert.match(utenDato, /^Subject: Request for a written employment contract/);
  assert.match(utenDato, /\nI have not yet received/);
});
