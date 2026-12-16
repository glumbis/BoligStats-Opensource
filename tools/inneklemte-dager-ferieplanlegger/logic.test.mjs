import { test } from "node:test";
import assert from "node:assert/strict";
import {
  paaskedag, helligdager, rodeDager, inneklemteDager, erFri, erVirkedag, lagFerieplan,
  planTekst, lagIcs, brettLinje, iso, dagnr, fraIso, ukedag, datoTekst, antall, GRENSER,
} from "./logic.js";

test("påskedag stemmer med kjente datoer (Wikipedia, List of dates for Easter)", () => {
  const kjent = {
    2000: "2000-04-23", 2008: "2008-03-23", 2011: "2011-04-24", 2024: "2024-03-31", 2025: "2025-04-20",
    2026: "2026-04-05", 2027: "2027-03-28", 2028: "2028-04-16", 2029: "2029-04-01", 2030: "2030-04-21",
    2031: "2031-04-13", 2032: "2032-03-28", 2033: "2033-04-17", 2034: "2034-04-09", 2035: "2035-03-25",
    2038: "2038-04-25", 2285: "2285-03-22",
  };
  for (const [aar, dato] of Object.entries(kjent)) assert.equal(iso(paaskedag(+aar)), dato, aar);
});

test("påskedag er alltid en søndag mellom 22. mars og 25. april", () => {
  for (let aar = 1900; aar <= 2200; aar++) {
    const p = paaskedag(aar);
    assert.equal(ukedag(p), 0, `${aar}`);
    assert.ok(p >= dagnr(aar, 3, 22) && p <= dagnr(aar, 4, 25), `${aar}`);
  }
});

test("helligdager 2027: riktige datoer, og 17. mai faller sammen med 2. pinsedag", () => {
  const h = helligdager(2027);
  assert.deepEqual([...h.keys()].map(iso), [
    "2027-01-01", "2027-03-25", "2027-03-26", "2027-03-28", "2027-03-29", "2027-05-01",
    "2027-05-06", "2027-05-16", "2027-05-17", "2027-12-25", "2027-12-26",
  ]);
  assert.match(h.get(dagnr(2027, 5, 17)), /17\. mai.*2\. pinsedag/);
  // 12 dager i loven, men to faller på samme dato i 2027.
  assert.equal(helligdager(2026).size, 12);
});

test("2027 har seks røde dager på hverdager", () => {
  assert.equal(rodeDager(2027).filter((d) => d.paaHverdag).length, 6);
  assert.equal(rodeDager(2026).filter((d) => d.paaHverdag).length, 8);
});

test("Kristi himmelfart er torsdag 39 dager etter påske, pinse 49 dager etter", () => {
  for (let aar = 2000; aar <= 2100; aar++) {
    const p = paaskedag(aar), h = helligdager(aar);
    assert.match(h.get(p + 39), /Kristi himmelfartsdag/);
    assert.equal(ukedag(p + 39), 4);
    assert.match(h.get(p + 49), /1\. pinsedag/);
  }
});

test("julaften og nyttårsaften er bare fri når brukeren sier det", () => {
  const julaften2026 = dagnr(2026, 12, 24); // torsdag
  assert.equal(erFri(julaften2026), false);
  assert.equal(erFri(julaften2026, true), true);
  assert.equal(erVirkedag(julaften2026), true);
  assert.equal(erVirkedag(dagnr(2026, 12, 26)), false); // 2. juledag
  assert.equal(erVirkedag(dagnr(2026, 12, 19)), true); // lørdag er virkedag
  assert.equal(erVirkedag(dagnr(2026, 12, 20)), false); // søndag
});

test("inneklemte dager", () => {
  assert.deepEqual(inneklemteDager(2026), ["2026-01-02", "2026-05-15"]);
  assert.deepEqual(inneklemteDager(2027), ["2027-05-07"]);
  // 2025: nyttårsaften onsdag, nyttårsdag 2026 torsdag. 2. januar 2026 er inneklemt uansett.
  // 2026: julaften torsdag. Med fri julaften og nyttårsaften blir ingen nye dager inneklemt.
  assert.deepEqual(inneklemteDager(2026, true), ["2026-01-02", "2026-05-15"]);
  // 2029: julaften er mandag, med søndag før og 1. juledag (tirsdag) etter. Den er inneklemt,
  // med mindre brukeren har fri julaften.
  assert.ok(inneklemteDager(2029).includes("2029-12-24"));
  assert.ok(!inneklemteDager(2029, true).includes("2029-12-24"));
});

test("skuddår: 29. februar finnes i 2028, ikke i 2100", () => {
  assert.equal(fraIso("2028-02-29"), dagnr(2028, 2, 29));
  assert.equal(fraIso("2100-02-29"), null);
  assert.equal(fraIso("2027-02-30"), null);
  assert.equal(fraIso(""), null);
  assert.equal(datoTekst(dagnr(2028, 2, 29)), "tirsdag 29. februar 2028");
  // Planen virker over skuddagen.
  const p = lagFerieplan({ aar: 2028, feriedager: 5, perioder: 1, telling: "arbeidsdager", fra: "2028-02-28", });
  assert.ok(p.ok);
});

test("ugyldig input gir en feilmelding, ikke et kast", () => {
  const ugyldig = [
    {}, { aar: "", feriedager: 5 }, { aar: 2027, feriedager: "" }, { aar: 2027, feriedager: -1 },
    { aar: 2027, feriedager: 2.5 }, { aar: 2027, feriedager: GRENSER.maxFeriedager + 1 },
    { aar: 1899, feriedager: 5 }, { aar: 1946, feriedager: 5 }, { aar: 2027, feriedager: null }, { aar: 2201, feriedager: 5 }, { aar: 2027, feriedager: 5, perioder: 0 },
    { aar: 2027, feriedager: 5, perioder: 13 }, { aar: 2027, feriedager: 5, telling: "timer" },
    { aar: 2027, feriedager: 5, fra: "2027-13-01" }, null, undefined,
  ];
  for (const inn of ugyldig) {
    const r = lagFerieplan(inn);
    assert.equal(r.ok, false, JSON.stringify(inn));
    assert.ok(r.feil.length > 0);
  }
});

test("null feriedager gir en tom plan", () => {
  const p = lagFerieplan({ aar: 2027, feriedager: 0 });
  assert.equal(p.ok, true);
  assert.deepEqual(p.perioder, []);
  assert.equal(p.fridager, 0);
  assert.match(planTekst(p), /Ingen feriedager/);
});

test("tall som tekst fra skjemaet godtas", () => {
  const p = lagFerieplan({ aar: "2027", feriedager: "3", perioder: "1" });
  assert.equal(p.ok, true);
  assert.equal(p.feriedager, 3);
});

test("én feriedag i 2026: beste er inntil påsken (6 dager fri)", () => {
  const p = lagFerieplan({ aar: 2026, feriedager: 1, perioder: 1 });
  assert.equal(p.perioder.length, 1);
  assert.equal(p.perioder[0].dager, 6);
  assert.equal(p.brukt, 1);
});

test("virkedager teller lørdagen inne i ferien, arbeidsdager gjør det ikke", () => {
  const enUke = lagFerieplan({ aar: 2027, feriedager: 6, perioder: 1, fra: "2027-10-01" });
  // Oktober–desember 2027 har ingen helligdager på hverdager før jul; en hel uke koster 6 virkedager (man–lør).
  assert.equal(enUke.perioder[0].feriedager, 6);
  const enUkeArbeid = lagFerieplan({ aar: 2027, feriedager: 5, perioder: 1, telling: "arbeidsdager", fra: "2027-10-01" });
  assert.equal(enUkeArbeid.perioder[0].dager, 9);
  assert.equal(enUkeArbeid.perioder[0].feriedager, 5);
});

test("årsskiftet: en periode i romjula fortsetter inn i 1. januar neste år", () => {
  // 2026: fredag 25. og lørdag 26. desember er helligdager. Ta fri 28.–31. desember (man–tor),
  // og fredag 1. januar 2027 er nyttårsdag, så perioden går til søndag 3. januar 2027.
  const p = lagFerieplan({ aar: 2026, feriedager: 4, perioder: 1, telling: "arbeidsdager", fra: "2026-12-26" });
  assert.equal(p.perioder.length, 1);
  assert.equal(p.perioder[0].til, "2027-01-03");
  assert.equal(p.perioder[0].fra, "2026-12-26"); // stopper ved «planlegg fra»
  assert.deepEqual(p.perioder[0].taFri, ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31"]);
});

test("«planlegg fra» etter årets slutt gir en tom plan", () => {
  const p = lagFerieplan({ aar: 2026, feriedager: 5, fra: "2027-02-01" });
  assert.equal(p.ok, true);
  assert.deepEqual(p.perioder, []);
});

test("budsjett og antall perioder holdes, og perioder overlapper ikke", () => {
  for (const telling of ["virkedager", "arbeidsdager"]) {
    for (const [dager, perioder] of [[1, 1], [7, 3], [25, 5], [60, 12]]) {
      const p = lagFerieplan({ aar: 2027, feriedager: dager, perioder, telling });
      assert.ok(p.brukt <= dager);
      assert.ok(p.perioder.length <= perioder);
      for (let i = 1; i < p.perioder.length; i++) assert.ok(p.perioder[i].fra > p.perioder[i - 1].til);
      for (const per of p.perioder) {
        // Hver periode er sammenhengende fri: alle dager er enten fri eller tatt ut som ferie.
        for (let n = fraIso(per.fra); n <= fraIso(per.til); n++) assert.ok(erFri(n) || per.taFri.includes(iso(n)));
        if (telling === "arbeidsdager") assert.equal(per.feriedager, per.taFri.length);
      }
    }
  }
});

test("planen er optimal: sammenligning med å prøve alle par av dager", () => {
  // To arbeidsdager, høyst to perioder, 2027. Prøv alle par og finn flest dager fri.
  const aar = 2027, start = dagnr(aar, 1, 1), slutt = dagnr(aar, 12, 31);
  const W = [];
  for (let n = start; n <= slutt; n++) if (!erFri(n)) W.push(n);
  const verdi = (tatt) => {
    const fri = (n) => erFri(n) || tatt.has(n);
    let sum = 0;
    for (const t of tatt) {
      // Lengden på perioden rundt t, tellet én gang per periode (fra første tatt dag i den).
      let a = t; while (a - 1 >= start && fri(a - 1)) a--;
      const forste = [...tatt].filter((x) => x >= a).sort((x, y) => x - y)[0];
      if (forste !== t) continue;
      let b = t; while (fri(b + 1)) b++;
      sum += b - a + 1;
    }
    return sum;
  };
  let best = 0;
  for (let i = 0; i < W.length; i++) for (let j = i; j < W.length; j++) best = Math.max(best, verdi(new Set([W[i], W[j]])));
  const p = lagFerieplan({ aar, feriedager: 2, perioder: 2, telling: "arbeidsdager" });
  assert.equal(p.fridager, best);
});

test("plantekst og flertall", () => {
  assert.equal(antall(1, "dag", "dager"), "1 dag");
  assert.equal(antall(0, "dag", "dager"), "0 dager");
  const t = planTekst(lagFerieplan({ aar: 2026, feriedager: 1, perioder: 1 }));
  assert.match(t, /6 dager fri, bruker 1 virkedag\./);
  assert.match(t, /ferieloven § 6/);
  assert.equal(planTekst({ ok: false }), "");
});

test("kalenderfil (.ics): gyldig oppbygging, DTEND dagen etter, CRLF, brettede linjer", () => {
  const p = lagFerieplan({ aar: 2027, feriedager: 7, perioder: 3 });
  const ics = lagIcs(p, new Date("2026-12-16T10:00:00Z"));
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, p.perioder.length);
  assert.ok(!/[^\r]\n/.test(ics), "bare CRLF");
  assert.match(ics, /DTSTAMP:20261216T100000Z/);
  const forste = p.perioder[0];
  const etter = iso(fraIso(forste.til) + 1).replace(/-/g, "");
  assert.ok(ics.includes(`DTEND;VALUE=DATE:${etter}`));
  for (const linje of ics.split("\r\n")) assert.ok(new TextEncoder().encode(linje).length <= 75, linje);
  assert.equal(lagIcs({ ok: false }), "");
});

test("brettLinje deler aldri et tegn og holder 75 byte", () => {
  const lang = "DESCRIPTION:" + "æøå".repeat(60);
  const deler = brettLinje(lang).split("\r\n");
  assert.ok(deler.length > 1);
  for (const d of deler) assert.ok(new TextEncoder().encode(d).length <= 75);
  assert.equal(deler.map((d, i) => (i ? d.slice(1) : d)).join(""), lang);
  assert.equal(brettLinje("kort"), "kort");
});

test("første gyldige år er 1947, da 1. og 17. mai ble høytidsdager", () => {
  assert.equal(lagFerieplan({ aar: 1947, feriedager: 5 }).ok, true);
  assert.equal(lagFerieplan({ aar: 1946, feriedager: 5 }).ok, false);
  assert.equal(lagFerieplan({ aar: 2027, feriedager: null }).ok, false); // null er ikke 0
});
