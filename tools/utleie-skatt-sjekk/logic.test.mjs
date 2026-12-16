import { test } from "node:test";
import assert from "node:assert/strict";
import {
  vurder, lesBelop, kr, sjablong, langtidEgenBolig, utleidDelFraLeieverdi, oppsummering,
  BUNNFRADRAG, LOV, SKATTESATS, AAR,
} from "./logic.js";

const naer = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

test("konstanter: tallene fra skatteloven § 7-2 og satsene", () => {
  assert.deepEqual(BUNNFRADRAG, { 2024: 10000, 2025: 15000, 2026: 15000 });
  assert.equal(LOV.grenseStorDel, 20000);
  assert.equal(LOV.sjablongAndel, 0.85);
  assert.equal(LOV.langtidDager, 30);
  assert.equal(SKATTESATS.vanlig, 0.22);
  assert.equal(SKATTESATS.tiltakssonen, 0.185);
  assert.deepEqual(AAR, [2024, 2025, 2026]);
});

test("lesBelop: norske skrivemåter, tomt og tull", () => {
  assert.equal(lesBelop("15 000"), 15000);
  assert.equal(lesBelop("15 000"), 15000);
  assert.equal(lesBelop("15.000"), 15000);
  assert.equal(lesBelop("1.234.567,5"), 1234567.5);
  assert.equal(lesBelop("15000,50"), 15000.5);
  assert.equal(lesBelop("12.5"), 12.5);
  assert.equal(lesBelop("kr 1500"), 1500);
  assert.equal(lesBelop("1500 kr"), 1500);
  assert.equal(lesBelop("1500,-"), 1500);
  assert.equal(lesBelop("0"), 0);
  assert.equal(lesBelop("-200"), -200);
  assert.equal(lesBelop(""), null);
  assert.equal(lesBelop("   "), null);
  assert.equal(lesBelop(undefined), null);
  assert.equal(lesBelop(null), null);
  assert.ok(Number.isNaN(lesBelop("mye")));
  assert.ok(Number.isNaN(lesBelop("1,2,3")));
  assert.ok(Number.isNaN(lesBelop(Infinity)));
  assert.equal(lesBelop(42), 42);
});

test("kr: tusenskille, avrunding og minus", () => {
  assert.equal(kr(0), "0 kr");
  assert.equal(kr(-0.2), "0 kr");
  assert.equal(kr(1234567.4), "1 234 567 kr");
  assert.equal(kr(-4400), "−4 400 kr");
  assert.equal(kr(999.5), "1 000 kr");
});

test("sjablong: 85 % av det som er over fradraget, aldri negativ", () => {
  naer(sjablong(50000, 15000), 29750); // Skatteetatens eget eksempel for 2025
  assert.equal(sjablong(15000, 15000), 0);
  assert.equal(sjablong(10000, 15000), 0);
  assert.equal(sjablong(0, 15000), 0);
  naer(sjablong(15001, 15000), 0.85);
});

test("langtidEgenBolig: halvpartsregelen og 20 000-grensen", () => {
  assert.deepEqual(langtidEgenBolig("halvEllerMindre", 500000), { skattefri: true, grunn: "egenBruk" });
  assert.deepEqual(langtidEgenBolig("merEnnHalv", 20000), { skattefri: true, grunn: "under20000" });
  assert.deepEqual(langtidEgenBolig("merEnnHalv", 20000.01), { skattefri: false, grunn: "over20000" });
  assert.deepEqual(langtidEgenBolig("merEnnHalv", 0), { skattefri: true, grunn: "under20000" });
});

test("utleidDelFraLeieverdi: nøyaktig halvparten regnes som egen bruk", () => {
  assert.equal(utleidDelFraLeieverdi(10000, 10000), "halvEllerMindre");
  assert.equal(utleidDelFraLeieverdi(20000, 17600), "halvEllerMindre"); // Skatte-ABC B-17-14.7.3
  assert.equal(utleidDelFraLeieverdi(9999, 10000), "merEnnHalv");
  assert.equal(utleidDelFraLeieverdi(0, 5000), "merEnnHalv");
});

test("tomt skjema gir feil, ikke et resultat", () => {
  const v = vurder();
  assert.ok(v.feil.length >= 2);
  assert.equal(v.skatt, undefined);
});

test("ukjent år avvises, også årsskiftet rundt de støttede årene", () => {
  for (const aar of [2023, 2027, "", "abc"]) {
    assert.ok(vurder({ aar, hva: "fritid", inntekt: "20000" }).feil.length, `år ${aar}`);
  }
});

test("korttidsutleie av egen bolig: 2024 har 10 000, 2025 og 2026 har 15 000", () => {
  const v24 = vurder({ aar: "2024", hva: "egenBolig", kortInntekt: "50000" });
  naer(v24.skattepliktig, 0.85 * 40000);
  naer(v24.skatt, 0.85 * 40000 * 0.22);
  const v25 = vurder({ aar: "2025", hva: "egenBolig", kortInntekt: "50000" });
  naer(v25.skattepliktig, 29750);
  naer(v25.skatt, 6545);
  assert.equal(v25.status, "skattepliktig");
  const v26 = vurder({ aar: 2026, hva: "egenBolig", kortInntekt: "50 000" });
  naer(v26.skatt, 6545);
});

test("korttidsutleie akkurat på og like over fribeløpet", () => {
  assert.equal(vurder({ aar: 2026, hva: "egenBolig", kortInntekt: "15000" }).status, "skattefri");
  const over = vurder({ aar: 2026, hva: "egenBolig", kortInntekt: "15001" });
  assert.equal(over.status, "skattepliktig");
  naer(over.skatt, 0.85 * 0.22);
});

test("null i inntekt er skattefritt, ikke en feil", () => {
  const v = vurder({ aar: 2026, hva: "egenBolig", kortInntekt: "0" });
  assert.deepEqual(v.feil, []);
  assert.equal(v.status, "skattefri");
  assert.equal(v.skatt, 0);
  const f = vurder({ aar: 2026, hva: "fritid", inntekt: "0" });
  assert.equal(f.status, "skattefri");
});

test("egen bolig uten noen inntekt gir feil", () => {
  assert.ok(vurder({ aar: 2026, hva: "egenBolig" }).feil.length);
});

test("negative og ugyldige beløp gir feil", () => {
  assert.ok(vurder({ aar: 2026, hva: "fritid", inntekt: "-5000" }).feil.some((f) => f.includes("negativ")));
  assert.ok(vurder({ aar: 2026, hva: "fritid", inntekt: "mye" }).feil.some((f) => f.includes("tall")));
  assert.ok(vurder({ aar: 2026, hva: "annen", inntekt: "100000", kostnader: "-1" }).feil.length);
  assert.ok(vurder({ aar: 2026, hva: "egenBolig", kortInntekt: "-1" }).feil.length);
});

test("del av egen bolig, langtid, du bruker minst halvparten: skattefritt uansett beløp", () => {
  const v = vurder({ aar: 2026, hva: "egenBolig", langInntekt: "120000", utleidDel: "halvEllerMindre" });
  assert.equal(v.status, "skattefri");
  assert.equal(v.skatt, 0);
});

test("langtid uten svar på hvor stor del som leies ut gir feil", () => {
  assert.ok(vurder({ aar: 2026, hva: "egenBolig", langInntekt: "50000" }).feil.length);
});

test("hele boligen, langtid: 20 000-regelen", () => {
  const under = vurder({ aar: 2026, hva: "egenBolig", langInntekt: "20000", utleidDel: "merEnnHalv" });
  assert.equal(under.status, "skattefri");
  const over = vurder({ aar: 2026, hva: "egenBolig", langInntekt: "20001", utleidDel: "merEnnHalv", kostnader: "5000" });
  assert.equal(over.status, "skattepliktig");
  naer(over.skattepliktig, 15001);
  naer(over.skatt, 15001 * 0.22);
});

test("over 20 000 i perioden med stor del utleid gjør all langtidsleie skattepliktig", () => {
  // Skatte-ABC B-17-4.5: 21 000 i perioden over halvparten; da er hele årets leie skattepliktig.
  const v = vurder({ aar: 2026, hva: "egenBolig", langInntekt: "111000", langInntektStorDel: "21000", utleidDel: "merEnnHalv" });
  naer(v.skattepliktig, 111000);
  const fri = vurder({ aar: 2026, hva: "egenBolig", langInntekt: "111000", langInntektStorDel: "19000", utleidDel: "merEnnHalv" });
  assert.equal(fri.status, "skattefri");
  assert.ok(vurder({ aar: 2026, hva: "egenBolig", langInntekt: "10000", langInntektStorDel: "20000", utleidDel: "merEnnHalv" }).feil.length);
});

test("regn ut halvparten fra leieverdier", () => {
  const fri = vurder({ aar: 2026, hva: "egenBolig", langInntekt: "144000", utleidDel: "regnUt", leieverdiEgen: "20000", leieverdiUtleid: "12000" });
  assert.equal(fri.status, "skattefri");
  const skp = vurder({ aar: 2026, hva: "egenBolig", langInntekt: "144000", utleidDel: "regnUt", leieverdiEgen: "8000", leieverdiUtleid: "12000" });
  assert.equal(skp.status, "skattepliktig");
  assert.ok(vurder({ aar: 2026, hva: "egenBolig", langInntekt: "144000", utleidDel: "regnUt" }).feil.length);
  assert.ok(vurder({ aar: 2026, hva: "egenBolig", langInntekt: "144000", utleidDel: "regnUt", leieverdiEgen: "0", leieverdiUtleid: "0" }).feil.length);
});

test("korttid og langtid samtidig: korttid alltid etter sjablong, og et varsel", () => {
  const v = vurder({ aar: 2026, hva: "egenBolig", langInntekt: "72000", utleidDel: "halvEllerMindre", kortInntekt: "25000" });
  naer(v.skattepliktig, 0.85 * 10000);
  assert.ok(v.varsler.some((t) => t.includes("B-17-4.6")));
  const uten = vurder({ aar: 2026, hva: "egenBolig", langInntekt: "72000", utleidDel: "halvEllerMindre" });
  assert.ok(!uten.varsler.some((t) => t.includes("B-17-4.6")));
});

test("underskudd ved skattepliktig langtid gir negativ skatt (lavere skatt)", () => {
  const v = vurder({ aar: 2026, hva: "egenBolig", langInntekt: "30000", utleidDel: "merEnnHalv", kostnader: "50000" });
  assert.equal(v.status, "underskudd");
  naer(v.skatt, -20000 * 0.22);
});

test("fritidsbolig du bruker selv: bunnfradrag og 85 %", () => {
  const v = vurder({ aar: 2025, hva: "fritid", inntekt: "50000" });
  naer(v.skattepliktig, 29750);
  assert.equal(vurder({ aar: 2025, hva: "fritid", inntekt: "15000" }).status, "skattefri");
  naer(vurder({ aar: 2024, hva: "fritid", inntekt: "15000" }).skattepliktig, 4250);
});

test("sameie: bunnfradraget og inntekten deles etter eierandel", () => {
  const v = vurder({ aar: 2026, hva: "fritid", inntekt: "50000", eierandel: "50" });
  naer(v.skattepliktig, 0.85 * (25000 - 7500));
  const k = vurder({ aar: 2026, hva: "egenBolig", kortInntekt: "50000", eierandel: "50" });
  naer(k.skattepliktig, 0.85 * (25000 - 7500));
  assert.ok(k.punkter.some((p) => p.includes("eierandel")));
  const a = vurder({ aar: 2026, hva: "annen", inntekt: "100000", kostnader: "20000", eierandel: "25" });
  naer(a.skattepliktig, 20000);
});

test("eierandel utenfor 0–100 gir feil, tomt betyr 100 %", () => {
  for (const e of ["0", "-10", "101", "x"]) assert.ok(vurder({ aar: 2026, hva: "fritid", inntekt: "1", eierandel: e }).feil.length, e);
  naer(vurder({ aar: 2026, hva: "fritid", inntekt: "25000", eierandel: "" }).skattepliktig, 8500);
  naer(vurder({ aar: 2026, hva: "fritid", inntekt: "25000", eierandel: "100" }).skattepliktig, 8500);
});

test("bolig eller hytte du ikke bruker selv: skatt fra første krone, med fradrag", () => {
  const v = vurder({ aar: 2026, hva: "annen", inntekt: "120000", kostnader: "30000" });
  naer(v.skattepliktig, 90000);
  naer(v.skatt, 19800);
  const liten = vurder({ aar: 2026, hva: "annen", inntekt: "1000" });
  naer(liten.skatt, 220);
  assert.ok(vurder({ aar: 2026, hva: "annen" }).feil.length);
});

test("tiltakssonen gir 18,5 %", () => {
  const v = vurder({ aar: 2026, hva: "annen", inntekt: "100000", sone: "tiltakssonen" });
  naer(v.skatt, 18500);
  naer(vurder({ aar: 2026, hva: "annen", inntekt: "100000", sone: "tull" }).skatt, 22000);
});

test("alle resultater minner om rapporteringen fra formidlere og om næring", () => {
  const v = vurder({ aar: 2026, hva: "fritid", inntekt: "5000" });
  assert.ok(v.varsler.some((t) => t.includes("rapporterer")));
  assert.ok(v.varsler.some((t) => t.includes("50,6 %")));
});

test("oppsummering: ren tekst med år, regel og ikke-råd", () => {
  const v = vurder({ aar: 2026, hva: "egenBolig", kortInntekt: "50000" });
  const t = oppsummering(v);
  assert.match(t, /inntektsåret 2026/);
  assert.match(t, /§ 7-2/);
  assert.match(t, /ikke skatterådgivning/);
  assert.match(t, /6 545 kr/);
  assert.equal(oppsummering(vurder()), "");
  assert.equal(oppsummering(null), "");
});

test("skattepliktig langtidsleie der kostnadene er like store som leien: ikke «skattefri»", () => {
  const v = vurder({ aar: 2025, hva: "egenBolig", langInntekt: "30 000", utleidDel: "merEnnHalv", kostnader: "30 000" });
  assert.equal(v.status, "skattepliktig");
  naer(v.skattepliktig, 0);
  const a = vurder({ aar: 2025, hva: "annen", inntekt: "10 000", kostnader: "10 000" });
  assert.equal(a.status, "skattepliktig");
});

test("eierandel med prosenttegn", () => {
  const v = vurder({ aar: 2025, hva: "fritid", inntekt: "40 000", eierandel: "50 %" });
  assert.deepEqual(v.feil, []);
  naer(v.skattepliktig, 0.85 * (20000 - 7500));
});
