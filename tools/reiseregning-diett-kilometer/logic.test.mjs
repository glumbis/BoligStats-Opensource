import { test } from "node:test";
import assert from "node:assert/strict";
import {
  lesTid, lesDato, delIDogn, regnDiett, regnKjoring, regnUtlegg, regnReiseregning, tilCSV, tilTekst,
  STATENS_SATSER, SKATTEFRIE_SATSER, kjenteAr,
} from "./logic.js";

const dag = (o = {}) => ({ avreise: "2026-03-10T08:00", hjemkomst: "2026-03-10T17:00", km: 40, overnatting: false, dager: [], ...o });

test("lesTid godtar gyldige tider og avviser ugyldige", () => {
  assert.equal(lesTid("2026-01-01T00:00"), Date.UTC(2026, 0, 1));
  assert.equal(lesTid(""), null);
  assert.equal(lesTid(undefined), null);
  assert.equal(lesTid("2026-02-30T10:00"), null);
  assert.equal(lesTid("2026-13-01T10:00"), null);
  assert.equal(lesTid("2026-01-01T24:00"), null);
  assert.equal(lesDato("2026-05-17"), Date.UTC(2026, 4, 17));
  assert.equal(lesDato("17.05.2026"), null);
});

test("skuddår: 29. februar finnes i 2028, ikke i 2026 eller 2027", () => {
  assert.equal(lesTid("2026-02-29T10:00"), null);
  assert.equal(lesTid("2027-02-29T10:00"), null);
  assert.notEqual(lesTid("2028-02-29T10:00"), null);
  assert.equal(delIDogn("2028-02-28T12:00", "2028-03-01T12:00").length, 2);
  assert.equal(delIDogn("2027-02-28T12:00", "2027-03-01T12:00").length, 1);
});

test("døgn regnes 24 timer fra avreise, med en rest", () => {
  const p = delIDogn("2026-03-10T08:00", "2026-03-12T18:00");
  assert.deepEqual(p.map((x) => [x.timer, x.helt]), [[24, true], [24, true], [10, false]]);
  assert.deepEqual(delIDogn("2026-03-10T08:00", "2026-03-11T08:00").map((x) => x.helt), [true]);
});

test("årsskifte: reisen over nyttår deles riktig", () => {
  const p = delIDogn("2026-12-31T18:00", "2027-01-01T10:00");
  assert.equal(p.length, 1);
  assert.equal(p[0].timer, 16);
});

test("feil tider gir feilmelding", () => {
  assert.ok(delIDogn("", "2026-03-10T17:00").feil);
  assert.ok(delIDogn("2026-03-10T08:00", "").feil);
  assert.ok(delIDogn("2026-03-10T08:00", "2026-03-10T08:00").feil);
  assert.ok(delIDogn("2026-03-10T08:00", "2026-03-09T08:00").feil);
  assert.ok(delIDogn("2026-01-01T08:00", "2026-02-01T08:00").feil, "over 28 døgn");
});

test("statens satser 2026, dagsreiser: 6–12 timer og over 12 timer", () => {
  assert.equal(regnDiett(dag(), "stat", 2026).belop, 397);
  assert.equal(regnDiett(dag({ hjemkomst: "2026-03-10T14:00" }), "stat", 2026).belop, 397, "nøyaktig 6 timer");
  assert.equal(regnDiett(dag({ hjemkomst: "2026-03-10T13:59" }), "stat", 2026).belop, 0, "under 6 timer");
  assert.equal(regnDiett(dag({ hjemkomst: "2026-03-10T20:00" }), "stat", 2026).belop, 397, "nøyaktig 12 timer");
  assert.equal(regnDiett(dag({ hjemkomst: "2026-03-10T20:01" }), "stat", 2026).belop, 736, "over 12 timer");
});

test("statens satser krever over 15 km, skattefrie dagsreiser minst 15 km", () => {
  assert.equal(regnDiett(dag({ km: 15 }), "stat", 2026).belop, 0);
  assert.equal(regnDiett(dag({ km: 15.1 }), "stat", 2026).belop, 397);
  assert.equal(regnDiett(dag({ km: 15 }), "skatt", 2026).belop, 200);
  assert.equal(regnDiett(dag({ km: 14.9 }), "skatt", 2026).belop, 0);
  assert.equal(regnDiett(dag({ km: 0 }), "skatt", 2026).belop, 0);
});

test("ugyldig avstand gir feil", () => {
  assert.ok(regnDiett(dag({ km: "" }), "stat", 2026).feil);
  assert.ok(regnDiett(dag({ km: -1 }), "stat", 2026).feil);
  assert.ok(regnDiett(dag({ km: "abc" }), "stat", 2026).feil);
});

test("statens sats: dagsreise 6–12 timer gir 197 kr skattepliktig (397 mot 200)", () => {
  const r = regnDiett(dag(), "stat", 2026);
  assert.equal(r.skattefritt, 200);
  assert.equal(r.skattepliktig, 197);
});

test("overnatting på hotell, statens satser: 1012 per døgn, rest etter b eller c", () => {
  const r = regnDiett(dag({ hjemkomst: "2026-03-12T18:00", overnatting: true, losji: "hotell" }), "stat", 2026);
  assert.deepEqual(r.perioder.map((p) => p.kost), [1012, 1012, 397]);
  assert.equal(r.belop, 2421);
  // Skattefritt: 693 + 693 + 397 (resten er over 6 timer og får hotellsatsen, men ikke mer enn utbetalt)
  assert.equal(r.skattefritt, 693 + 693 + 397);
  assert.equal(r.skattepliktig, 2 * (1012 - 693));
  const lang = regnDiett(dag({ hjemkomst: "2026-03-11T22:00", overnatting: true, losji: "hotell" }), "stat", 2026);
  assert.deepEqual(lang.perioder.map((p) => p.kost), [1012, 736]);
  const kort = regnDiett(dag({ hjemkomst: "2026-03-11T13:00", overnatting: true, losji: "hotell" }), "stat", 2026);
  assert.deepEqual(kort.perioder.map((p) => p.kost), [1012, 0], "rest under 6 timer gir ingenting");
});

test("overnatting under ett døgn: over 12 timer gir døgnsatsen", () => {
  const r = regnDiett(dag({ avreise: "2026-03-10T16:00", hjemkomst: "2026-03-11T12:00", overnatting: true, losji: "hotell" }), "stat", 2026);
  assert.equal(r.belop, 1012);
});

test("skattefrie satser per losji, 2026 og 2027", () => {
  const o = (losji) => dag({ hjemkomst: "2026-03-11T08:00", overnatting: true, losji });
  assert.equal(regnDiett(o("hotell"), "skatt", 2026).belop, 693);
  assert.equal(regnDiett(o("pensjonat"), "skatt", 2026).belop, 400);
  assert.equal(regnDiett(o("privat"), "skatt", 2026).belop, 107);
  assert.equal(regnDiett(o("hotell"), "skatt", 2027).belop, 712);
  assert.equal(regnDiett(o("privat"), "skatt", 2027).belop, 110);
  assert.equal(regnDiett(o("hotell"), "skatt", 2026).skattepliktig, 0);
});

test("skattefri overnatting: påbegynt døgn fra 6 timer teller som helt døgn", () => {
  const o = (hjem) => dag({ hjemkomst: hjem, overnatting: true, losji: "hotell" });
  assert.equal(regnDiett(o("2026-03-11T14:00"), "skatt", 2026).belop, 693 * 2);
  assert.equal(regnDiett(o("2026-03-11T13:59"), "skatt", 2026).belop, 693);
});

test("overnatting uten losji gir feil", () => {
  assert.ok(regnDiett(dag({ hjemkomst: "2026-03-11T08:00", overnatting: true }), "stat", 2026).feil);
});

test("måltidstrekk: 20/30/50 %, skattefrie satser rundes til hele kroner", () => {
  const o = (m) => dag({ hjemkomst: "2026-03-11T08:00", overnatting: true, losji: "hotell", dager: [m] });
  assert.equal(regnDiett(o({ frokost: true }), "skatt", 2026).belop, 554, "Skatteetatens sats for hotell med frokost 2026");
  assert.equal(regnDiett(o({ frokost: true }), "skatt", 2027).belop, 570);
  assert.equal(regnDiett(o({ lunsj: true }), "skatt", 2026).belop, 693 - 208);
  assert.equal(regnDiett(o({ middag: true }), "skatt", 2026).belop, 693 - 347);
  assert.equal(regnDiett(o({ frokost: true, lunsj: true, middag: true }), "skatt", 2026).belop, 0);
  assert.equal(regnDiett(o({ lunsj: true }), "stat", 2026).belop, 1012 - 303.6);
  assert.equal(regnDiett(o({ frokost: true, lunsj: true, middag: true }), "stat", 2026).belop, 0);
});

test("statens satser: ingen frokosttrekk når nattillegg brukes", () => {
  const r = regnDiett(dag({ hjemkomst: "2026-03-11T08:00", overnatting: true, losji: "privat", dager: [{ frokost: true, nattillegg: true }] }), "stat", 2026);
  assert.equal(r.perioder[0].kost, 1012);
  assert.equal(r.perioder[0].nattillegg, 452);
  assert.equal(r.belop, 1464);
  // Skattefritt: privat 107 minus 21 frokost = 86, pluss nattillegg 452
  assert.equal(r.skattefritt, 86 + 452);
});

test("nattillegg over den trekkfrie satsen er skattepliktig i sin helhet", () => {
  const for_ = STATENS_SATSER[2026].nattillegg;
  STATENS_SATSER[2026].nattillegg = 500;
  try {
    const r = regnDiett(dag({ hjemkomst: "2026-03-11T08:00", overnatting: true, losji: "privat", dager: [{ nattillegg: true }] }), "stat", 2026);
    assert.equal(r.perioder[0].nattillegg, 500);
    assert.equal(r.skattefritt, 107);
    assert.equal(r.skattepliktig, 1012 - 107 + 500);
  } finally {
    STATENS_SATSER[2026].nattillegg = for_;
  }
});

test("nattillegg bare ved overnatting", () => {
  const r = regnDiett(dag({ dager: [{ nattillegg: true }] }), "stat", 2026);
  assert.equal(r.perioder[0].nattillegg, 0);
});

test("ukjent år gir feil", () => {
  assert.ok(regnDiett(dag(), "stat", 2027).feil, "statens satser for 2027 er ikke kjent");
  assert.ok(regnDiett(dag(), "skatt", 2025).feil);
  assert.deepEqual(kjenteAr("skatt"), [2026, 2027]);
  assert.deepEqual(kjenteAr("stat"), [2026]);
});

test("kilometergodtgjørelse bil: 5,30 mot 3,50 skattefritt", () => {
  const r = regnKjoring([{ km: 100, kjoretoy: "bil" }], "stat", 2026);
  assert.equal(r.belop, 530);
  assert.equal(r.skattefritt, 350);
  assert.equal(r.skattepliktig, 180);
  const s = regnKjoring([{ km: 100, kjoretoy: "bil" }], "skatt", 2026);
  assert.equal(s.belop, 350);
  assert.equal(s.skattepliktig, 0);
});

test("tillegg for passasjer, skogsvei og tilhenger er like og skattefrie", () => {
  const r = regnKjoring([{ km: 50, kjoretoy: "bil", passasjerer: 2, skogsveiKm: 10, tilhenger: true }], "stat", 2026);
  assert.equal(r.belop, 50 * 5.3 + 50 * 2 + 10 + 50);
  assert.equal(r.skattepliktig, 50 * 1.8);
});

test("andre kjøretøy har samme sats i begge ordninger, og ingen tillegg", () => {
  for (const [k, sats] of Object.entries({ mcTung: 2.95, mcLett: 2, bat: 7.5, snoscooter: 10 })) {
    const r = regnKjoring([{ km: 10, kjoretoy: k, passasjerer: 3, tilhenger: true }], "stat", 2026);
    assert.equal(r.belop, 10 * sats);
    assert.equal(r.skattepliktig, 0);
  }
});

test("kjøring: desimal-km, øreavrunding og summer", () => {
  const r = regnKjoring([{ km: 12.3, kjoretoy: "bil" }, { km: 7.7, kjoretoy: "bil" }], "stat", 2026);
  assert.equal(r.km, 20);
  assert.equal(r.belop, 106);
  assert.equal(r.rader[0].belop, 65.19);
});

test("kjøring: feil i input", () => {
  assert.ok(regnKjoring([{ km: 0, kjoretoy: "bil" }], "stat", 2026).feil);
  assert.ok(regnKjoring([{ km: -5, kjoretoy: "bil" }], "stat", 2026).feil);
  assert.ok(regnKjoring([{ km: "", kjoretoy: "bil" }], "stat", 2026).feil);
  assert.ok(regnKjoring([{ km: 5, kjoretoy: "fly" }], "stat", 2026).feil);
  assert.ok(regnKjoring([{ km: 5, kjoretoy: "bil", passasjerer: 1.5 }], "stat", 2026).feil);
  assert.ok(regnKjoring([{ km: 5, kjoretoy: "bil", passasjerer: -1 }], "stat", 2026).feil);
  assert.ok(regnKjoring([{ km: 5, kjoretoy: "bil", skogsveiKm: 6 }], "stat", 2026).feil);
  assert.deepEqual(regnKjoring([], "stat", 2026).rader, []);
});

test("utlegg", () => {
  assert.equal(regnUtlegg([{ hva: "Bom", belop: "45,50" }, { hva: "Tog", belop: 300 }]).belop, 345.5);
  assert.ok(regnUtlegg([{ hva: "Bom", belop: "" }]).feil);
  assert.ok(regnUtlegg([{ hva: "Bom", belop: -1 }]).feil);
  assert.ok(regnUtlegg([{ hva: " ", belop: 10 }]).feil);
});

test("hele reiseregningen: tom gir feil, summer stemmer", () => {
  assert.ok(regnReiseregning({ ordning: "stat", ar: 2026, diett: null, kjoring: [], utlegg: [] }).feil);
  const r = regnReiseregning({
    ordning: "stat", ar: 2026, diett: dag(),
    kjoring: [{ km: 100, kjoretoy: "bil" }], utlegg: [{ hva: "Parkering", belop: 60 }],
  });
  assert.equal(r.godtgjorelse, 397 + 530);
  assert.equal(r.skattefritt, 200 + 350);
  assert.equal(r.skattepliktig, 197 + 180);
  assert.equal(r.totalt, 397 + 530 + 60);
});

test("CSV og tekst", () => {
  const r = regnReiseregning({
    ordning: "stat", ar: 2026, diett: dag(),
    kjoring: [{ dato: "2026-03-10", rute: "Oslo; Hamar", km: 100, kjoretoy: "bil" }], utlegg: [],
  });
  const csv = tilCSV(r);
  assert.match(csv, /^Type;Dato;/);
  assert.match(csv, /"Bil \(også elbil\): Oslo; Hamar"/);
  assert.match(csv, /Totalt;;;;;927;550;377/);
  const t = tilTekst(r, { navn: "Test", avreise: "2026-03-10T08:00", hjemkomst: "2026-03-10T17:00" });
  assert.match(t, /REISEREGNING/);
  assert.match(t, /10\.03\.2026 kl\. 08:00/);
  assert.match(t, /TIL UTBETALING/);
});

test("satstabellene har alle felt for hvert år", () => {
  for (const s of Object.values(STATENS_SATSER)) for (const k of ["kostOvernatting", "kost6til12", "kostOver12", "nattillegg"]) assert.ok(s[k] > 0);
  for (const s of Object.values(SKATTEFRIE_SATSER)) for (const k of ["hotell", "pensjonat", "privat"]) assert.ok(s.losji[k] > 0);
});
