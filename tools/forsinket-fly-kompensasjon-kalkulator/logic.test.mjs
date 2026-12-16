import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assess, greatCircleKm, distanceBand, limitationDeadline, minutesBetween, daysBetween, parseAirports,
  searchAirports, iataFromInput, formatDuration, buildLetter, buildIcs, addDays, AMOUNT_EUR,
} from "./logic.js";
import { AIRPORTS_DATA } from "./airports.js";

const AP = parseAirports(AIRPORTS_DATA);
const ap = (c) => AP.get(c);
const base = (extra) => ({
  type: "forsinket", from: ap("OSL"), to: ap("BGO"), passengers: 1, cause: "ukjent",
  scheduledDeparture: "2026-03-10T08:00", scheduledArrival: "2026-03-10T09:00", ...extra,
});

// --- Avstand -------------------------------------------------------------------------------

test("flyplasslisten har de vanlige norske flyplassene og Svalbard som Norge", () => {
  for (const c of ["OSL", "BGO", "TRD", "SVG", "TOS", "BOO", "LYR"]) assert.ok(AP.has(c), c);
  assert.equal(ap("LYR").country, "NO");
  assert.ok(AP.size > 3000);
});

// Fasit: Great Circle Mapper (gcmap.com, ellipsoide), hentet 2026-12-16. Haversine på kule avviker under 1 %.
test("storsirkelavstand stemmer med kjente ruter (±1 %)", () => {
  const near = (a, b, want) => {
    const km = greatCircleKm(ap(a).lat, ap(a).lon, ap(b).lat, ap(b).lon);
    assert.ok(Math.abs(km - want) / want < 0.01, `${a}-${b}: ${km}`);
  };
  near("OSL", "BGO", 326);
  near("OSL", "TOS", 1119);
  near("OSL", "JFK", 5933);
  near("OSL", "LPA", 4105);
});

test("avstand null mellom samme punkt", () => {
  assert.equal(greatCircleKm(60, 10, 60, 10), 0);
});

test("avstandsklasser: grensene 1500 og 3500 km hører til klassen under", () => {
  assert.equal(distanceBand(1500, false), "short");
  assert.equal(distanceBand(1500.1, false), "medium");
  assert.equal(distanceBand(3500, false), "medium");
  assert.equal(distanceBand(3500.1, false), "long");
  assert.equal(distanceBand(3500.1, true), "medium");
  assert.equal(distanceBand(0, false), null);
  assert.equal(distanceBand(-5, false), null);
  assert.equal(distanceBand(NaN, false), null);
});

// --- Forsinkelse ---------------------------------------------------------------------------

test("forsinkelse under 3 timer gir ikke kompensasjon", () => {
  const r = assess(base({ actualArrival: "2026-03-10T11:59" }));
  assert.equal(r.status, "nei");
  assert.equal(r.amountEur, 0);
});

test("forsinkelse på nøyaktig 3 timer gir 250 euro på kort reise", () => {
  const r = assess(base({ actualArrival: "2026-03-10T12:00" }));
  assert.equal(r.status, "ja");
  assert.equal(r.amountEur, 250);
  assert.equal(r.halved, false);
});

test("forsinkelse over midnatt og årsskifte regnes riktig", () => {
  const r = assess(base({
    scheduledDeparture: "2026-12-31T21:00", scheduledArrival: "2026-12-31T22:30", actualArrival: "2027-01-01T01:45",
  }));
  assert.equal(r.delayMinutes, 195);
  assert.equal(r.status, "ja");
});

test("skuddårsdag: 28. februar til 1. mars i skuddår er to døgn", () => {
  assert.equal(minutesBetween("2028-02-28T12:00", "2028-03-01T12:00"), 2 * 24 * 60);
  assert.equal(minutesBetween("2027-02-28T12:00", "2027-03-01T12:00"), 24 * 60);
  assert.equal(minutesBetween("2027-02-29T12:00", "2027-03-01T12:00"), null);
});

test("Oslo–Gran Canaria (over 3500 km, men innenfor EU/EØS) gir 400 euro, ikke halvert", () => {
  const r = assess(base({ to: ap("LPA"), scheduledArrival: "2026-03-10T13:00", actualArrival: "2026-03-10T16:30" }));
  assert.equal(r.intraEu, true);
  assert.equal(r.band, "medium");
  assert.equal(r.amountEur, 400);
  assert.equal(r.halved, false);
});

test("lang reise utenfor EU: 3–4 timer gir 300, 4 timer gir 600", () => {
  const long = { from: ap("OSL"), to: ap("JFK"), scheduledArrival: "2026-03-10T12:00" };
  const a = assess(base({ ...long, actualArrival: "2026-03-10T15:59" }));
  assert.equal(a.perPassengerEur, 300);
  assert.equal(a.halved, true);
  const b = assess(base({ ...long, actualArrival: "2026-03-10T16:00" }));
  assert.equal(b.perPassengerEur, 600);
  assert.equal(b.halved, false);
});

test("flere passasjerer ganger opp beløpet", () => {
  const r = assess(base({ actualArrival: "2026-03-10T13:00", passengers: 4 }));
  assert.equal(r.amountEur, 1000);
  assert.equal(r.perPassengerEur, 250);
});

test("ugyldige passasjertall avvises: 0, negativt, desimal, over 99", () => {
  for (const p of [0, -1, 1.5, 100, "x"]) {
    assert.equal(assess(base({ actualArrival: "2026-03-10T13:00", passengers: p })).status, "ugyldig", String(p));
  }
});

test("tom inndata gir feilmeldinger, ikke krasj", () => {
  const r = assess();
  assert.equal(r.status, "ugyldig");
  assert.ok(r.errors.length >= 2);
  assert.equal(assess({}).status, "ugyldig");
});

test("faktisk ankomst før planlagt avvises", () => {
  assert.equal(assess(base({ actualArrival: "2026-03-10T08:30" })).status, "ugyldig");
});

test("samme flyplass begge veier avvises", () => {
  assert.equal(assess(base({ to: ap("OSL"), actualArrival: "2026-03-10T13:00" })).status, "ugyldig");
});

test("avstand skrevet inn selv: null og negativ avvises, gyldig brukes", () => {
  const manual = (km) => assess(base({ from: null, to: null, distanceKm: km, actualArrival: "2026-03-10T13:00" }));
  assert.equal(manual(0).status, "ugyldig");
  assert.equal(manual(-200).status, "ugyldig");
  assert.equal(manual(30000).status, "ugyldig");
  const r = manual(2000);
  assert.equal(r.status, "ja");
  assert.equal(r.amountEur, 400);
  assert.equal(manual("").status, "ugyldig");
});

// --- Årsak ---------------------------------------------------------------------------------

test("vær kan være ekstraordinært: status kanskje, beløpet vises", () => {
  const r = assess(base({ actualArrival: "2026-03-10T13:00", cause: "vaer" }));
  assert.equal(r.status, "kanskje");
  assert.equal(r.amountEur, 250);
});

test("teknisk feil og egen streik er i utgangspunktet ikke ekstraordinært", () => {
  for (const cause of ["teknisk", "streik_egne"]) {
    assert.equal(assess(base({ actualArrival: "2026-03-10T13:00", cause })).status, "ja", cause);
  }
});

test("ukjent årsak-nøkkel behandles som ukjent", () => {
  assert.equal(assess(base({ actualArrival: "2026-03-10T13:00", cause: "tull" })).status, "ja");
});

// --- Virkeområde ---------------------------------------------------------------------------

test("New York–Oslo med europeisk selskap: omfattet; uten: utenfor", () => {
  const trip = { from: ap("JFK"), to: ap("OSL"), scheduledArrival: "2026-03-10T08:00", actualArrival: "2026-03-10T13:00" };
  assert.equal(assess(base({ ...trip, euCarrier: true })).status, "ja");
  assert.equal(assess(base({ ...trip, euCarrier: false })).status, "utenfor");
  assert.equal(assess(base({ ...trip, euCarrier: null })).status, "ja");
});

test("reise helt utenfor EU/EØS er utenfor", () => {
  assert.equal(assess(base({ from: ap("JFK"), to: ap("LAX"), actualArrival: "2026-03-10T13:00" })).status, "utenfor");
});

test("Oslo–Bangkok fra Norge er omfattet uansett flyselskap", () => {
  const r = assess(base({ to: ap("BKK"), euCarrier: false, scheduledArrival: "2026-03-10T20:00", actualArrival: "2026-03-11T01:00" }));
  assert.equal(r.status, "ja");
  assert.equal(r.amountEur, 600);
});

test("Svalbard og Sveits regnes innenfor", () => {
  assert.equal(assess(base({ from: ap("LYR"), to: ap("TOS"), actualArrival: "2026-03-10T13:00" })).toNorway, true);
  const r = assess(base({ from: ap("ZRH"), to: ap("OSL"), actualArrival: "2026-03-10T13:00" }));
  assert.equal(r.status, "ja");
  assert.equal(r.toNorway, true);
});

// --- Innstilling ---------------------------------------------------------------------------

const cancel = (extra) => base({ type: "innstilt", scheduledDeparture: "2026-03-20T08:00", scheduledArrival: "2026-03-20T09:00", ...extra });

test("innstilling varslet 14 dager eller mer før: ingen kompensasjon", () => {
  assert.equal(assess(cancel({ informedDate: "2026-03-06" })).status, "nei");
  assert.equal(assess(cancel({ informedDate: "2026-03-07" })).status, "ja");
});

test("innstilling 7–13 dager før med god omruting: ingen kompensasjon", () => {
  const ok = { informedDate: "2026-03-13", newDeparture: "2026-03-20T06:00", actualArrival: "2026-03-20T12:59" };
  assert.equal(assess(cancel(ok)).status, "nei");
  // fire timer eller mer etter planlagt ankomst: krav, ikke halvert (2 t-grensen for halvering er passert)
  const late = assess(cancel({ ...ok, actualArrival: "2026-03-20T13:00" }));
  assert.equal(late.status, "ja");
  assert.equal(late.perPassengerEur, 250);
  // mer enn to timer tidligere avgang: krav, og halvert fordi den kom fram tidlig
  const early = assess(cancel({ ...ok, newDeparture: "2026-03-20T05:59", actualArrival: "2026-03-20T07:00" }));
  assert.equal(early.status, "ja");
  assert.equal(early.perPassengerEur, 125);
});

test("innstilling under 7 dager før: 1 t før / under 2 t etter", () => {
  const ok = { informedDate: "2026-03-14", newDeparture: "2026-03-20T07:00", actualArrival: "2026-03-20T10:59" };
  assert.equal(assess(cancel(ok)).status, "nei");
  const r = assess(cancel({ ...ok, actualArrival: "2026-03-20T11:00" }));
  assert.equal(r.status, "ja");
  assert.equal(r.perPassengerEur, 125); // to timer etter: halvering etter artikkel 7 nr. 2 a
  assert.equal(assess(cancel({ ...ok, actualArrival: "2026-03-20T11:01" })).perPassengerEur, 250);
});

test("innstilling samme dag uten omruting: fullt beløp", () => {
  const r = assess(cancel({ informedDate: "2026-03-20" }));
  assert.equal(r.status, "ja");
  assert.equal(r.amountEur, 250);
});

test("innstilling: beskjed etter avgang eller manglende dato avvises", () => {
  assert.equal(assess(cancel({ informedDate: "2026-03-21" })).status, "ugyldig");
  assert.equal(assess(cancel({ informedDate: "" })).status, "ugyldig");
});

test("innstilling over årsskiftet teller dager riktig", () => {
  assert.equal(daysBetween("2026-12-25", "2027-01-08T10:00"), 14);
  assert.equal(assess(cancel({ scheduledDeparture: "2027-01-08T10:00", informedDate: "2026-12-25" })).status, "nei");
});

// --- Nektet ombordstigning -----------------------------------------------------------------

test("nektet ombordstigning gir kompensasjon også ved vær", () => {
  const r = assess(base({ type: "nektet", cause: "vaer" }));
  assert.equal(r.status, "ja");
  assert.equal(r.amountEur, 250);
});

test("nektet ombordstigning med omruting innenfor grensen halveres", () => {
  const r = assess(base({ type: "nektet", to: ap("LPA"), scheduledDeparture: "2026-03-10T08:00",
    newDeparture: "2026-03-10T10:00", scheduledArrival: "2026-03-10T13:00", actualArrival: "2026-03-10T16:00" }));
  assert.equal(r.perPassengerEur, 200);
});

// --- Frister -------------------------------------------------------------------------------

test("foreldelsesfrist: tre år, samme dato", () => {
  assert.equal(limitationDeadline("2026-03-10"), "2029-03-12"); // 10.3.2029 er lørdag -> mandag
  assert.equal(limitationDeadline("2026-03-11T08:00"), "2029-03-12");
  assert.equal(limitationDeadline("2025-06-02"), "2028-06-02");
});

test("foreldelsesfrist fra 29. februar ender 28. februar (eller neste virkedag)", () => {
  assert.equal(limitationDeadline("2028-02-29"), "2031-02-28"); // fredag
  assert.equal(limitationDeadline("2024-02-29"), "2027-03-01"); // 28.2.2027 er søndag
});

test("foreldelsesfrist over årsskiftet og ugyldig dato", () => {
  assert.equal(limitationDeadline("2026-12-31"), "2029-12-31");
  assert.equal(limitationDeadline(""), null);
  assert.equal(limitationDeadline("2026-02-30"), null);
  assert.equal(limitationDeadline(undefined), null);
});

test("resultatet har frist fra planlagt avgang", () => {
  assert.equal(assess(base({ actualArrival: "2026-03-10T13:00" })).deadline, "2029-03-12");
});

test("addDays krysser måned, år og skuddår", () => {
  assert.equal(addDays("2026-12-20", 28), "2027-01-17");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(addDays("bad", 1), null);
});

// --- Hjelpere ------------------------------------------------------------------------------

test("minutesBetween avviser tomt og feil format", () => {
  assert.equal(minutesBetween("", "2026-01-01T10:00"), null);
  assert.equal(minutesBetween("2026-01-01T25:00", "2026-01-01T10:00"), null);
  assert.equal(minutesBetween("2026-13-01T10:00", "2026-01-01T10:00"), null);
});

test("formatDuration", () => {
  assert.equal(formatDuration(245), "4 timer og 5 minutter");
  assert.equal(formatDuration(60), "1 time");
  assert.equal(formatDuration(0), "0 minutter");
  assert.equal(formatDuration(61), "1 time og 1 minutt");
});

test("flyplass-søk og koder", () => {
  assert.equal(searchAirports(AP, "osl")[0].iata, "OSL");
  assert.ok(searchAirports(AP, "Tromsø").some((a) => a.iata === "TOS"));
  assert.deepEqual(searchAirports(AP, "o"), []);
  assert.deepEqual(searchAirports(AP, ""), []);
  assert.equal(iataFromInput("bgo – Bergen Airport"), "BGO");
  assert.equal(iataFromInput("Bergen"), null);
  assert.equal(iataFromInput(""), null);
  assert.equal(parseAirports("").size, 0);
});

// --- Brev og kalender ----------------------------------------------------------------------

test("kravbrev på norsk og engelsk har beløp, grunnlag og plassholdere", () => {
  const input = base({ actualArrival: "2026-03-10T13:15", passengers: 2 });
  const r = assess(input);
  const nb = buildLetter(input, r, { flight: "XY123" });
  assert.match(nb, /250 euro per passasjer for 2 passasjerer, til sammen 500 euro/);
  assert.match(nb, /C-402\/07/);
  assert.match(nb, /\[navnet ditt\]/);
  assert.match(nb, /Transportklagenemnda/);
  assert.match(nb, /4 timer og 15 minutter/);
  const en = buildLetter(input, r, { name: "Kari", flight: "XY123" }, "en");
  assert.match(en, /EUR 250 per passenger for 2 passengers, EUR 500 in total/);
  assert.match(en, /^Kari/);
  assert.doesNotMatch(en, /\n\n\n/);
});

test("kravbrev ved nektet ombordstigning nevner ikke ekstraordinære omstendigheter", () => {
  const input = base({ type: "nektet" });
  assert.doesNotMatch(buildLetter(input, assess(input)), /ekstraordinære/);
});

test("kalenderfil er gyldig og escaper tegn", () => {
  const ics = buildIcs("2027-01-17", "Svar fra flyselskapet?", "Klag; til nemnda, nå");
  assert.match(ics, /DTSTART;VALUE=DATE:20270117/);
  assert.match(ics, /DTEND;VALUE=DATE:20270118/);
  assert.match(ics, /Klag\\; til nemnda\\, nå/);
  assert.ok(ics.includes("\r\n"));
  assert.equal(buildIcs("", "x", "y"), null);
});

test("beløpene er de fra artikkel 7", () => {
  assert.deepEqual(AMOUNT_EUR, { short: 250, medium: 400, long: 600 });
});

test("kjent avreise utenfor EU og ukjent ankomst (bare avstand) er ikke 'utenfor' uten videre", () => {
  const r = assess(base({ from: ap("JFK"), to: null, distanceKm: 6000, euCarrier: null,
    scheduledArrival: "2026-03-10T09:00", actualArrival: "2026-03-10T14:00" }));
  assert.equal(r.status, "ja");
  const nei = assess(base({ from: ap("JFK"), to: null, distanceKm: 6000, euCarrier: false,
    scheduledArrival: "2026-03-10T09:00", actualArrival: "2026-03-10T14:00" }));
  assert.equal(nei.status, "utenfor");
});
