import { test } from "node:test";
import assert from "node:assert/strict";
import {
  osloTilUtc, utcTilOslo, visTid, visTimer, lesVakter, lesIcs, sjekkTurnus, vurder, lagSammendrag, vakterSomTekst,
  HVILE_DOGN_TIMER, HVILE_UKE_TIMER,
} from "./logic.js";

const H = 3600_000;
const iso = (ms) => new Date(ms).toISOString();
const sjekk = (tekst, opt) => {
  const { vakter, feil } = lesVakter(tekst);
  assert.deepEqual(feil, []);
  return sjekkTurnus(vakter, opt);
};

test("norsk tid: vinter er UTC+1, sommer UTC+2", () => {
  assert.equal(iso(osloTilUtc(2026, 1, 15, 12)), "2026-01-15T11:00:00.000Z");
  assert.equal(iso(osloTilUtc(2026, 7, 15, 12)), "2026-07-15T10:00:00.000Z");
});

test("sommertid 2026 starter 29. mars kl. 02 og slutter 25. oktober kl. 03", () => {
  assert.equal(iso(osloTilUtc(2026, 3, 29, 1, 59)), "2026-03-29T00:59:00.000Z");
  assert.equal(iso(osloTilUtc(2026, 3, 29, 3, 0)), "2026-03-29T01:00:00.000Z");
  assert.equal(iso(osloTilUtc(2026, 10, 25, 3, 0)), "2026-10-25T02:00:00.000Z");
  // Tvetydig tid (02:30 finnes to ganger) leses som sommertid.
  assert.equal(iso(osloTilUtc(2026, 10, 25, 2, 30)), "2026-10-25T00:30:00.000Z");
});

test("dag utenfor måneden ruller over til neste år med riktig sommertid", () => {
  // 31.12.2026 + 200 dager = 19.07.2027, sommertid.
  assert.equal(iso(osloTilUtc(2026, 12, 31 + 200, 12)), "2027-07-19T10:00:00.000Z");
});

test("utcTilOslo er motsatt av osloTilUtc, også rundt sommertid", () => {
  for (const [a, m, d, t] of [[2026, 3, 29, 3], [2026, 10, 25, 4], [2028, 2, 29, 23], [2026, 12, 31, 23]]) {
    const o = utcTilOslo(osloTilUtc(a, m, d, t, 15));
    assert.deepEqual([o.aar, o.maaned, o.dag, o.time, o.minutt], [a, m, d, t, 15]);
  }
  assert.equal(utcTilOslo(osloTilUtc(2026, 1, 4)).ukedag, 0); // søndag
});

test("visning", () => {
  assert.equal(visTid(osloTilUtc(2026, 1, 5, 7, 5)), "man. 05.01.2026 kl. 07:05");
  assert.equal(visTimer(9.5 * H), "9 t 30 min");
  assert.equal(visTimer(0), "0 t");
});

test("lesVakter: formater, nattevakt og 24:00", () => {
  const { vakter, feil } = lesVakter([
    "# kommentar",
    "Dato;Start;Slutt",
    "",
    "2026-01-05 07:30 15:30",
    "06.01.2026 22:00-07:30",
    "08.01.26\t15:00\t24:00",
    "2026-01-10T07:00:00,2026-01-10T19:00:00",
    "11.01.2026 07.00 - 11.01.2026 15.00",
  ].join("\n"));
  assert.deepEqual(feil, []);
  assert.deepEqual(vakter.map((v) => v.linje), [4, 5, 6, 7, 8]);
  assert.equal(vakter[0].slutt - vakter[0].start, 8 * H);
  assert.equal(visTid(vakter[1].slutt), "ons. 07.01.2026 kl. 07:30");
  assert.equal(visTid(vakter[2].slutt), "fre. 09.01.2026 kl. 00:00");
  assert.equal(vakter[3].slutt - vakter[3].start, 12 * H);
  assert.equal(vakter[4].slutt - vakter[4].start, 8 * H);
});

test("lesVakter: tom tekst gir ingen vakter og ingen feil", () => {
  for (const t of ["", "   \n\n", null, undefined]) assert.deepEqual(lesVakter(t), { vakter: [], feil: [] });
});

test("lesVakter: like start og slutt betyr 24 timer", () => {
  const { vakter } = lesVakter("05.01.2026 08:00-08:00");
  assert.equal(vakter[0].slutt - vakter[0].start, 24 * H);
});

test("lesVakter: skuddår og datoer som ikke finnes", () => {
  assert.equal(lesVakter("29.02.2028 07:00-15:00").feil.length, 0);
  assert.match(lesVakter("29.02.2026 07:00-15:00").feil[0].melding, /finnes ikke/);
  assert.match(lesVakter("31.04.2026 07:00-15:00").feil[0].melding, /finnes ikke/);
  assert.match(lesVakter("00.01.2026 07:00-15:00").feil[0].melding, /finnes ikke/);
});

test("lesVakter: nattevakt over nyttår", () => {
  const { vakter } = lesVakter("31.12.2026 22:00-07:00");
  assert.equal(visTid(vakter[0].slutt), "fre. 01.01.2027 kl. 07:00");
  assert.equal(vakter[0].slutt - vakter[0].start, 9 * H);
});

test("lesVakter: nattevakt over sommertid er en time kortere eller lengre", () => {
  assert.equal(lesVakter("28.03.2026 22:00-07:00").vakter[0].slutt - lesVakter("28.03.2026 22:00-07:00").vakter[0].start, 8 * H);
  const høst = lesVakter("24.10.2026 22:00-07:00").vakter[0];
  assert.equal(høst.slutt - høst.start, 10 * H);
});

test("lesVakter: feil gir linjenummer og melding", () => {
  const { vakter, feil } = lesVakter("05.01.2026 07:30\nhei 5\n05.01.2026 25:00-26:00\n05.01.2026 08:00-24:30\n06.01.2026 08:00 05.01.2026 09:00\n01.01.2026 08:00 04.01.2026 09:00\n05.01 07:30-15:30");
  assert.equal(vakter.length, 0);
  assert.deepEqual(feil.map((f) => f.linje), [1, 2, 3, 4, 5, 6, 7]);
  assert.match(feil[4].melding, /slutter før/);
  assert.match(feil[5].melding, /over 48 timer/);
});

test("lesIcs: Oslo-tid, UTC, brettede linjer og heldag", () => {
  const ics = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "DTSTART;TZID=Europe/Oslo:20260105T073000",
    "DTEND;TZID=Europe/Oslo:20260105T153000",
    "SUMMARY:Dag",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "DTSTART:20260106T210000Z",
    "DTEND:20260107T063000Z",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "DTSTART;VALUE=DATE:20260110",
    "DTEND;VALUE=DATE:20260111",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "DTSTART:20260112T",
    " 080000",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "DTSTART:20260229T080000",
    "DTEND:20260229T090000",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const r = lesIcs(ics);
  assert.equal(r.vakter.length, 2);
  assert.equal(visTid(r.vakter[0].start), "man. 05.01.2026 kl. 07:30");
  assert.equal(visTid(r.vakter[1].start), "tir. 06.01.2026 kl. 22:00");
  assert.equal(r.heldag, 1);
  assert.deepEqual(r.feil.map((f) => f.linje), [4, 5]);
  assert.deepEqual(lesIcs(""), { vakter: [], feil: [], heldag: 0 });
});

test("vurder: grensene er inkludert i det lovlige", () => {
  assert.equal(vurder(11 * H, 11, 8), "ok");
  assert.equal(vurder(11 * H - 1, 11, 8), "avtale");
  assert.equal(vurder(8 * H, 11, 8), "avtale");
  assert.equal(vurder(8 * H - 1, 11, 8), "grense");
  assert.equal(vurder(0, 11, 8), "grense");
  assert.equal(vurder(-H, 11, 8), "grense");
});

test("sjekkTurnus: tom liste og én vakt", () => {
  const tom = sjekkTurnus([]);
  assert.equal(tom.hviler.length, 0);
  assert.equal(tom.uker.length, 0);
  assert.equal(sjekkTurnus(undefined).vakter.length, 0);
  const en = sjekk("05.01.2026 07:00-15:00");
  assert.equal(en.hviler.length, 0);
  assert.equal(en.uker.length, 1);
  assert.equal(en.uker[0].delvis, true);
});

test("sjekkTurnus: overlappende vakter gir feil og ingen vurdering", () => {
  const r = sjekk("05.01.2026 07:00-15:00\n05.01.2026 14:00-22:00");
  assert.equal(r.feil.length, 1);
  assert.match(r.feil[0].melding, /overlapper vakten på linje 1/);
  assert.equal(r.hviler.length, 0);
});

test("sjekkTurnus: kveld til dag (quick return) gir 8,5 timer hvile", () => {
  const r = sjekk("06.01.2026 15:00-22:30\n07.01.2026 07:00-15:00");
  assert.equal(r.hviler[0].varighet, 8.5 * H);
  assert.equal(r.hviler[0].vurdering, "avtale");
  assert.equal(r.antall.kortHvile, 1);
  assert.equal(r.antall.underAvtaleGrense, 0);
});

test("sjekkTurnus: nøyaktig 11 timer er nok, 7 timer er under avtalegrensen", () => {
  assert.equal(sjekk("05.01.2026 07:00-15:00\n06.01.2026 02:00-08:00").hviler[0].vurdering, "ok");
  const r = sjekk("05.01.2026 15:00-23:00\n06.01.2026 06:00-14:00");
  assert.equal(r.hviler[0].vurdering, "grense");
  assert.equal(r.antall.underAvtaleGrense, 1);
});

test("sjekkTurnus: rekkefølgen i teksten spiller ingen rolle", () => {
  const r = sjekk("07.01.2026 07:00-15:00\n06.01.2026 15:00-22:30");
  assert.equal(r.vakter[0].linje, 2);
  assert.equal(r.hviler[0].varighet, 8.5 * H);
});

test("sjekkTurnus: hvile over sommertid regnes i virkelige timer", () => {
  // Veggklokken viser 11 timer, men natten til 29.03.2026 er bare 10 timer lang.
  const r = sjekk("28.03.2026 15:00-23:00\n29.03.2026 10:00-18:00");
  assert.equal(r.hviler[0].varighet, 10 * H);
  assert.equal(r.hviler[0].vurdering, "avtale");
});

test("sjekkTurnus: kompenserende hvile, Arbeidstilsynets eksempel 16 + 8 + 13 => minst 14 timer", () => {
  const ok = sjekk("05.01.2026 06:00-22:00\n06.01.2026 06:00-19:00\n07.01.2026 09:00-15:00");
  assert.equal(ok.hviler[0].kompensasjon.trengs, 14 * H);
  assert.equal(ok.hviler[0].kompensasjon.ok, true);
  const ikke = sjekk("05.01.2026 06:00-22:00\n06.01.2026 06:00-19:00\n07.01.2026 08:00-15:00");
  assert.equal(ikke.hviler[0].kompensasjon.ok, false);
  assert.equal(ikke.hviler[0].kompensasjon.neste, 13 * H);
  // Siste korte hvile i planen: ukjent.
  assert.equal(sjekk("06.01.2026 15:00-22:30\n07.01.2026 07:00-15:00").hviler[0].kompensasjon.ok, null);
});

test("sjekkTurnus: to korte hviletider på rad", () => {
  const r = sjekk("05.01.2026 15:00-23:00\n06.01.2026 07:00-15:00\n06.01.2026 23:00-07:00\n07.01.2026 15:00-23:00");
  assert.equal(r.hviler[0].nesteOgsaKort, true);
  assert.equal(r.hviler[0].kompensasjon.ok, false);
});

test("sjekkTurnus: lange vakter (over 13 timer)", () => {
  const r = sjekk("05.01.2026 07:00-20:00\n07.01.2026 07:00-20:30\n09.01.2026 07:00-23:30\n11.01.2026 08:00-08:00");
  assert.deepEqual(r.langeVakter.map((v) => v.linje), [2, 3, 4]);
  assert.deepEqual(r.langeVakter.map((v) => v.vurdering), ["avtale", "grense", "grense"]);
  assert.equal(r.langeVakter[2].fri, 0);
});

test("sjekkTurnus: sjudagersperioder fra mandag, 35 og 28 timer", () => {
  // Uke 2 2026 (05.01–11.01): fri lørdag 07:00 til søndag 18:00 = 35 timer.
  const ok = sjekk([
    "05.01.2026 07:00-15:00", "06.01.2026 07:00-15:00", "07.01.2026 07:00-15:00", "08.01.2026 07:00-15:00",
    "09.01.2026 22:00-07:00", "11.01.2026 18:00-23:59", "12.01.2026 07:00-15:00",
  ].join("\n"));
  assert.equal(ok.uker.length, 2);
  assert.equal(ok.uker[0].lengstFri, 35 * H);
  assert.equal(ok.uker[0].vurdering, "ok");
  assert.equal(ok.uker[0].delvis, false);
  assert.equal(ok.uker[1].delvis, true);

  const kort = sjekk([
    "05.01.2026 07:00-15:00", "06.01.2026 07:00-15:00", "07.01.2026 07:00-15:00", "08.01.2026 14:00-22:00",
    "09.01.2026 22:00-07:00", "11.01.2026 12:00-23:59", "12.01.2026 07:00-15:00",
  ].join("\n"));
  assert.equal(kort.uker[0].lengstFri, 29 * H);
  assert.equal(kort.uker[0].vurdering, "avtale");
  assert.equal(kort.antall.ukerUnder, 1);
});

test("sjekkTurnus: hver dag i en uke gir under 28 timer fri", () => {
  const linjer = [];
  for (let d = 5; d <= 11; d++) linjer.push(`${String(d).padStart(2, "0")}.01.2026 07:00-19:00`);
  const r = sjekk(linjer.join("\n"));
  assert.equal(r.uker[0].vurdering, "grense");
  assert.equal(r.uker[0].lengstFri, 12 * H);
});

test("sjekkTurnus: valgt ukestart flytter periodene", () => {
  const tekst = "07.01.2026 07:00-15:00\n14.01.2026 07:00-15:00";
  assert.equal(utcTilOslo(sjekk(tekst, { ukestart: 3 }).uker[0].fra).dag, 7); // onsdag
  assert.equal(utcTilOslo(sjekk(tekst, { ukestart: 1 }).uker[0].fra).dag, 5); // mandag
  assert.equal(utcTilOslo(sjekk(tekst, { ukestart: 0 }).uker[0].fra).dag, 4); // søndag
});

test("sjekkTurnus: periode over nyttår og over sommertid", () => {
  const r = sjekk("30.12.2026 07:00-15:00\n02.01.2027 07:00-15:00");
  assert.equal(r.uker.length, 1);
  assert.equal(utcTilOslo(r.uker[0].til).aar, 2027);
  const s = sjekk("23.03.2026 07:00-15:00\n30.03.2026 07:00-15:00");
  assert.equal(s.uker[0].til - s.uker[0].fra, 167 * H); // uka med sommertidsskifte er en time kortere
});

test("sjekkTurnus: søndager etter § 10-10 (lørdag 18 til søndag 22)", () => {
  // Lørdag 17:00 og søndag 22:00 er utenfor; lørdag 20:00 er innenfor.
  assert.equal(sjekk("10.01.2026 09:00-17:00").sondager.filter((s) => s.jobbet).length, 0);
  assert.equal(sjekk("11.01.2026 22:00-23:00").sondager.filter((s) => s.jobbet).length, 0);
  assert.equal(sjekk("10.01.2026 20:00-23:00").sondager.filter((s) => s.jobbet).length, 1);

  const fire = ["04.01.2026", "11.01.2026", "18.01.2026", "25.01.2026"].map((d) => `${d} 08:00-16:00`).join("\n");
  const r = sjekk(fire);
  assert.deepEqual(r.sondager.map((s) => s.paRad), [1, 2, 3, 4]);
  assert.deepEqual(r.sondager.map((s) => s.vurdering), ["ok", "avtale", "avtale", "grense"]);
  assert.equal(r.antall.sondagerPaRad, 3);

  const annenhver = sjekk("04.01.2026 08:00-16:00\n18.01.2026 08:00-16:00");
  assert.deepEqual(annenhver.sondager.map((s) => s.jobbet), [true, false, true]);
  assert.equal(annenhver.antall.sondagerPaRad, 0);
});

test("lagSammendrag: tom ved ingen vakter eller feil, ellers tekst med tall", () => {
  assert.equal(lagSammendrag(sjekkTurnus([])), "");
  assert.equal(lagSammendrag(null), "");
  const t = lagSammendrag(sjekk("06.01.2026 15:00-22:30\n07.01.2026 07:00-15:00"));
  assert.match(t, /Hvile mellom vakter under 11 timer: 1/);
  assert.match(t, /tir\. 06\.01\.2026 kl\. 22:30 til ons\. 07\.01\.2026 kl\. 07:00: 8 t 30 min/);
  assert.match(t, /lovdata\.no/);
});

test("konstantene er lovens tall", () => {
  assert.equal(HVILE_DOGN_TIMER, 11);
  assert.equal(HVILE_UKE_TIMER, 35);
});

test("vakterSomTekst kan leses inn igjen", () => {
  const { vakter } = lesVakter("31.12.2026 22:00-07:00\n05.01.2026 07:30-15:30");
  const tekst = vakterSomTekst(vakter);
  assert.equal(tekst, "05.01.2026 07:30 - 05.01.2026 15:30\n31.12.2026 22:00 - 01.01.2027 07:00");
  assert.deepEqual(lesVakter(tekst).vakter.map((v) => [v.start, v.slutt]), [...vakter].reverse().map((v) => [v.start, v.slutt]));
  assert.equal(vakterSomTekst([]), "");
});

test("vakter som henger sammen er én arbeidsperiode, ikke 0 timer hvile", () => {
  const r = sjekk("05.01.2026 07:00-15:00\n05.01.2026 15:00-23:00\n06.01.2026 07:00-15:00");
  assert.equal(r.vakter.length, 3);
  assert.equal(r.hviler.length, 1);
  assert.equal(r.hviler[0].varighet, 8 * H);
  assert.equal(r.hviler[0].vurdering, "avtale");
  assert.equal(r.langeVakter.length, 1); // 07:00-23:00 er 16 timer
  assert.equal(r.langeVakter[0].slutt - r.langeVakter[0].start, 16 * H);
});
