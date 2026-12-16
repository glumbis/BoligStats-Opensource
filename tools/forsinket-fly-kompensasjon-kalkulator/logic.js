// Reglene for standardkompensasjon ved forsinket, innstilt eller overbooket fly.
// Ren modul: ingen DOM. Alt som kan endre seg står øverst, med kilde og dato.

// ---------------------------------------------------------------------------------------------
// Regler og tall (sjekket 2026-12-16)
// ---------------------------------------------------------------------------------------------

export const CHECKED = "2026-12-16";

// Forordning (EF) nr. 261/2004, gjelder i Norge som forskrift 17. februar 2005 nr. 141.
// https://eur-lex.europa.eu/eli/reg/2004/261/oj og https://lovdata.no/dokument/SF/forskrift/2005-02-17-141
// sjekket 2026-12-16
export const SOURCES = {
  forordning: "https://eur-lex.europa.eu/eli/reg/2004/261/oj",
  forskrift: "https://lovdata.no/dokument/SF/forskrift/2005-02-17-141",
  c402_07: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62007CJ0402",
  c452_13: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62013CJ0452",
  c549_07: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62007CJ0549",
  c28_20: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62020CJ0028",
  c315_15: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62015CJ0315",
  foreldelse: "https://lovdata.no/dokument/NL/lov/1979-05-18-18",
  nemnd: "https://lovdata.no/dokument/SF/forskrift/2012-01-20-84",
};

// Artikkel 7 nr. 1: 250 / 400 / 600 euro etter avstand. sjekket 2026-12-16
export const AMOUNT_EUR = { short: 250, medium: 400, long: 600 };

// Artikkel 7 nr. 1: grensene 1500 km og 3500 km. sjekket 2026-12-16
export const SHORT_MAX_KM = 1500;
export const MEDIUM_MAX_KM = 3500;

// Artikkel 7 nr. 2: beløpet kan halveres hvis ny ankomst ikke er mer enn så mange timer for sent.
// sjekket 2026-12-16
export const HALF_IF_LATE_AT_MOST_HOURS = { short: 2, medium: 3, long: 4 };

// EU-domstolen C-402/07: forsinkelse på 3 timer eller mer ved ankomst gir rett til
// kompensasjon (avsnitt 61 og domsslutning 2). C-452/13 Germanwings: ankomst = når minst én dør åpnes.
// sjekket 2026-12-16
export const DELAY_MIN_HOURS = 3;

// Artikkel 5 nr. 1 bokstav c: varsel om innstilling. sjekket 2026-12-16
export const CANCEL_NOTICE = {
  noClaimDays: 14, // i) minst to uker før: ingen kompensasjon
  midDays: 7, // ii) mellom to uker og sju dager: unntak ved omruting innenfor 2 t før / under 4 t etter
  mid: { earlierHours: 2, laterHours: 4 },
  late: { earlierHours: 1, laterHours: 2 }, // iii) under sju dager
};

// Foreldelsesloven § 2: alminnelig foreldelsesfrist 3 år. § 29: samme dato, ellers siste dag i
// måneden; lørdag og helgedag flytter fristen til neste virkedag. EU-domstolen C-139/11: fristen
// følger nasjonal rett. https://lovdata.no/dokument/NL/lov/1979-05-18-18 sjekket 2026-12-16
export const LIMITATION_YEARS = 3;

// Transportklagenemndforskriften § 5-1 og § 5-2: klag skriftlig til selskapet først; uten endelig
// svar innen 4 uker (8 uker hvis selskapet har sagt fra om lengre tid) kan du gå til nemnda; senest
// ett år etter klagen til selskapet. https://lovdata.no/dokument/SF/forskrift/2012-01-20-84
// sjekket 2026-12-16
export const NEMND_WAIT_WEEKS = 4;
export const NEMND_WAIT_WEEKS_MAX = 8;
export const NEMND_DEADLINE_YEARS = 1;

// Hvor forordningen gjelder ved avreise (artikkel 3). EU-landene, med de franske regionene utenfor
// Europa og Kanariøyene, Azorene og Madeira (de har ES/PT som landkode), men ikke Færøyene, pluss
// Island, Norge og Sveits: https://europa.eu/youreurope/citizens/travel/passenger-rights/air/index_en.htm
// Svalbard: forskriften § 4. sjekket 2026-12-16
export const EU_RULES_COUNTRIES = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT",
  "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
  "GP", "GF", "MQ", "YT", "RE", "BL", "MF",
  "IS", "LI", "NO", "SJ", "CH",
]);
export const NORWAY = new Set(["NO", "SJ"]);

// Middelradius for jorda brukt i storsirkelavstanden (artikkel 7 nr. 4 sier storsirkel, ikke radius).
export const EARTH_RADIUS_KM = 6371;

// Årsaker. "extraordinary" = selskapet kan slippe å betale hvis det beviser at det ikke kunne unngås
// (artikkel 5 nr. 3, fortalen punkt 14 og 15). "not" = EU-domstolen har sagt at det i utgangspunktet
// ikke er ekstraordinært.
export const CAUSES = {
  ukjent: { label: "Vet ikke / ble ikke oppgitt", kind: "unknown" },
  teknisk: { label: "Teknisk feil på flyet", kind: "not", source: "c549_07" },
  streik_egne: { label: "Streik blant flyselskapets egne ansatte", kind: "not", source: "c28_20" },
  vaer: { label: "Vær", kind: "extraordinary", source: "forordning" },
  lufttrafikk: { label: "Flygeledere / lufttrafikkstyring", kind: "extraordinary", source: "forordning" },
  sikkerhet: { label: "Sikkerhetsrisiko eller politisk uro", kind: "extraordinary", source: "forordning" },
  fugl: { label: "Fugl traff flyet", kind: "extraordinary", source: "c315_15" },
  annet: { label: "Annet", kind: "unknown" },
};

// ---------------------------------------------------------------------------------------------
// Hjelpere
// ---------------------------------------------------------------------------------------------

/** Storsirkelavstand i km (haversine). */
export function greatCircleKm(lat1, lon1, lat2, lon2) {
  const r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r;
  const dLon = (lon2 - lon1) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Leser airports.js-strengen til et Map fra IATA-kode til flyplass. */
export function parseAirports(data) {
  const map = new Map();
  for (const line of String(data || "").split("\n")) {
    const [iata, name, city, country, lat, lon] = line.split("|");
    if (!iata || iata.length !== 3) continue;
    map.set(iata, { iata, name, city, country, lat: Number(lat), lon: Number(lon) });
  }
  return map;
}

/** Søk i flyplasser på kode, navn eller sted. Eksakt kode først. */
export function searchAirports(airports, query, limit = 12) {
  const q = String(query || "").trim().toLowerCase();
  if (q.length < 2) return [];
  const exact = [], starts = [], rest = [];
  for (const a of airports.values()) {
    const code = a.iata.toLowerCase();
    const text = `${a.name} ${a.city}`.toLowerCase();
    if (code === q) exact.push(a);
    else if (code.startsWith(q) || a.city.toLowerCase().startsWith(q)) starts.push(a);
    else if (text.includes(q)) rest.push(a);
  }
  return [...exact, ...starts, ...rest].slice(0, limit);
}

/** "OSL – Oslo Airport (Oslo (Gardermoen), NO)" -> "OSL". Tar også bare koden. */
export function iataFromInput(value) {
  const m = String(value || "").trim().toUpperCase().match(/^([A-Z]{3})(\b|$)/);
  return m ? m[1] : null;
}

/** Minutter mellom to tidspunkt på formen "2026-03-01T14:05" (lokal tid på samme sted). */
export function minutesBetween(from, to) {
  const a = parseLocal(from), b = parseLocal(to);
  if (a === null || b === null) return null;
  return Math.round((b - a) / 60000);
}

// shortcut: tolker lokal tid som UTC, så et skifte til/fra sommertid midt i forsinkelsen gir 1 t feil;
// oppgrader hvis verktøyet får tidssoner per flyplass.
function parseLocal(s) {
  const m = String(s || "").match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
  if (!m) return null;
  const [y, mo, d, h = 0, mi = 0] = m.slice(1).map((x) => Number(x || 0));
  const t = Date.UTC(y, mo - 1, d, h, mi);
  const back = new Date(t);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
  if (h > 23 || mi > 59) return null;
  return t;
}

/** Hele kalenderdager fra dato a til dato b (begge "ÅÅÅÅ-MM-DD" eller med klokkeslett). */
export function daysBetween(a, b) {
  const x = parseLocal(String(a || "").slice(0, 10)), y = parseLocal(String(b || "").slice(0, 10));
  if (x === null || y === null) return null;
  return Math.round((y - x) / 86400000);
}

/** Avstandsklasse etter artikkel 7 nr. 1. intraEu: både avreise og ankomst innenfor reglenes område. */
export function distanceBand(km, intraEu) {
  if (!(km > 0)) return null;
  if (km <= SHORT_MAX_KM) return "short";
  if (intraEu || km <= MEDIUM_MAX_KM) return "medium";
  return "long";
}

/** Foreldelsesfrist: dato + 3 år etter foreldelsesloven § 29 (bare lørdag/søndag flyttes). */
export function limitationDeadline(date, years = LIMITATION_YEARS) {
  const m = String(date || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m || parseLocal(m[0]) === null) return null;
  const y = Number(m[1]) + years, mo = Number(m[2]) - 1, d = Number(m[3]);
  const lastDay = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
  const t = new Date(Date.UTC(y, mo, Math.min(d, lastDay)));
  // shortcut: flytter bare lørdag og søndag, ikke helligdager; oppgrader med en helligdagskalender.
  while (t.getUTCDay() === 0 || t.getUTCDay() === 6) t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
}

/** Legger til dager på en dato "ÅÅÅÅ-MM-DD". */
export function addDays(date, days) {
  const t = parseLocal(String(date || "").slice(0, 10));
  if (t === null) return null;
  return new Date(t + days * 86400000).toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------------------------
// Vurderingen
// ---------------------------------------------------------------------------------------------

/**
 * input = {
 *   type: "forsinket" | "innstilt" | "nektet",
 *   from, to: { iata, country, lat, lon } eller null,
 *   distanceKm: tall (brukes hvis flyplassene mangler),
 *   euCarrier: true | false | null (bare viktig ved avreise utenfor EU/EØS),
 *   scheduledDeparture, scheduledArrival, actualArrival: "ÅÅÅÅ-MM-DDTTT:MM",
 *   newDeparture: ny avgang ved omruting (innstilt/nektet), tom hvis ingen omruting,
 *   informedDate: "ÅÅÅÅ-MM-DD" da du fikk vite om innstillingen,
 *   cause: nøkkel i CAUSES, passengers: heltall 1-99
 * }
 * Returnerer { status, amountEur, perPassengerEur, fullEur, halved, band, distanceKm, delayMinutes,
 *   reasons[], errors[], deadline, intraEu, toNorway }.
 * status: "ugyldig" | "utenfor" | "nei" | "ja" | "kanskje"
 */
export function assess(input = {}) {
  const errors = [];
  const reasons = [];
  const out = (status, extra = {}) => ({ status, reasons, errors, amountEur: 0, perPassengerEur: 0, ...extra });

  const type = input.type;
  if (!["forsinket", "innstilt", "nektet"].includes(type)) errors.push("Velg hva som skjedde med flyet.");

  const passengers = Number(input.passengers ?? 1);
  if (!Number.isInteger(passengers) || passengers < 1 || passengers > 99) {
    errors.push("Antall passasjerer må være et helt tall fra 1 til 99.");
  }

  const from = input.from || null, to = input.to || null;
  let distanceKm = null;
  if (from && to) {
    if (from.iata === to.iata) errors.push("Avreise og ankomst kan ikke være samme flyplass.");
    else distanceKm = greatCircleKm(from.lat, from.lon, to.lat, to.lon);
  } else if (input.distanceKm !== undefined && input.distanceKm !== null && input.distanceKm !== "") {
    const km = Number(input.distanceKm);
    if (!Number.isFinite(km) || km <= 0 || km > 20100) errors.push("Avstanden må være mellom 1 og 20 100 km.");
    else distanceKm = km;
  } else {
    errors.push("Velg flyplass for avreise og endelig bestemmelsessted, eller skriv inn avstanden.");
  }

  const sched = input.scheduledArrival, actual = input.actualArrival;
  const needsArrival = type === "forsinket" || ((type === "innstilt" || type === "nektet") && input.newDeparture);
  let delayMinutes = null;
  if (needsArrival) {
    delayMinutes = minutesBetween(sched, actual);
    if (delayMinutes === null) errors.push("Fyll inn planlagt og faktisk ankomst (dato og klokkeslett).");
    else if (delayMinutes < 0 && type === "forsinket") errors.push("Faktisk ankomst er før planlagt ankomst.");
  }
  if (type === "innstilt") {
    if (!input.informedDate || daysBetween(input.informedDate, input.scheduledDeparture) === null) {
      errors.push("Fyll inn planlagt avgang og datoen du fikk vite om innstillingen.");
    } else if (daysBetween(input.informedDate, input.scheduledDeparture) < 0) {
      errors.push("Du kan ikke ha fått beskjed etter planlagt avgang. Sjekk datoene.");
    }
  }
  if ((type === "innstilt" || type === "nektet") && input.newDeparture
      && minutesBetween(input.scheduledDeparture, input.newDeparture) === null) {
    errors.push("Fyll inn planlagt avgang og ny avgang (dato og klokkeslett).");
  }
  if (errors.length) return out("ugyldig", { distanceKm });

  // Virkeområdet, artikkel 3 nr. 1. Uten flyplasser (bare avstand) kan vi ikke vite det.
  const fromEu = from ? EU_RULES_COUNTRIES.has(from.country) : null;
  const toEu = to ? EU_RULES_COUNTRIES.has(to.country) : null;
  const intraEu = fromEu === true && toEu === true;
  const toNorway = (from && NORWAY.has(from.country)) || (to && NORWAY.has(to.country)) || false;
  if (fromEu === false) {
    if (toEu === false) { // null = ukjent ankomst (bare avstand): da vet vi ikke, og går videre
      reasons.push("Reisen starter og slutter utenfor EU/EØS og Sveits. Da gjelder ikke forordning 261/2004 (artikkel 3).");
      return out("utenfor", { distanceKm });
    }
    if (input.euCarrier === false) {
      reasons.push("Fra et land utenfor EU/EØS gjelder reglene bare når flyselskapet som fløy flyet, har lisens i et EU- eller EØS-land (artikkel 3 nr. 1 b).");
      return out("utenfor", { distanceKm });
    }
    reasons.push(input.euCarrier === true
      ? "Avreise utenfor EU/EØS, men flyselskapet har europeisk lisens, så reglene gjelder (artikkel 3 nr. 1 b). Unntak: hvis du alt har fått kompensasjon og hjelp i avreiselandet."
      : "Avreise utenfor EU/EØS: reglene gjelder bare hvis flyselskapet som fløy flyet, har lisens i et EU- eller EØS-land. Sjekk det.");
  }

  if (!from || !to) {
    reasons.push("Du skrev inn avstanden selv. Da kan ikke verktøyet sjekke om reglene gjelder for reisen (avreise fra EU/EØS, Sveits eller Norge, eller europeisk flyselskap), og over 3500 km regner det som om reisen ikke er innenfor EU/EØS.");
  }
  const band = distanceBand(distanceKm, intraEu);
  const fullEur = AMOUNT_EUR[band];
  const kmText = `${Math.round(distanceKm).toLocaleString("nb-NO")} km`;
  reasons.push(
    band === "short" ? `Avstanden er ${kmText}, altså 1500 km eller mindre: ${fullEur} euro (artikkel 7 nr. 1 a).`
    : band === "medium" && distanceKm > MEDIUM_MAX_KM ? `Avstanden er ${kmText}, men hele reisen er innenfor EU/EØS: ${fullEur} euro (artikkel 7 nr. 1 b).`
    : band === "medium" ? `Avstanden er ${kmText}, mellom 1500 og 3500 km: ${fullEur} euro (artikkel 7 nr. 1 b).`
    : `Avstanden er ${kmText}, over 3500 km og ikke innenfor EU/EØS: ${fullEur} euro (artikkel 7 nr. 1 c).`,
  );

  let halved = false;
  const halfLimitMin = HALF_IF_LATE_AT_MOST_HOURS[band] * 60;

  if (type === "forsinket") {
    const h = formatDuration(delayMinutes);
    if (delayMinutes < DELAY_MIN_HOURS * 60) {
      reasons.push(`Flyet kom fram ${h} for sent. Kompensasjon krever minst 3 timer ved ankomst (EU-domstolen, sak C-402/07). Du kan likevel ha rett på mat og drikke mens du venter (artikkel 6 og 9).`);
      return out("nei", { distanceKm, band, delayMinutes, intraEu, toNorway });
    }
    reasons.push(`Flyet kom fram ${h} for sent, altså 3 timer eller mer (EU-domstolen, sak C-402/07). Ankomst regnes fra da en dør på flyet ble åpnet (sak C-452/13).`);
    if (band === "long" && delayMinutes < halfLimitMin) {
      halved = true;
      reasons.push("Forsinkelsen er under 4 timer på en lang reise, så flyselskapet kan halvere beløpet (artikkel 7 nr. 2 c og sak C-402/07 avsnitt 63).");
    }
  }

  if (type === "innstilt") {
    const notice = daysBetween(input.informedDate, input.scheduledDeparture);
    if (notice >= CANCEL_NOTICE.noClaimDays) {
      reasons.push(`Du fikk vite om innstillingen ${notice} dager før avgang, altså minst to uker før. Da er det ingen standardkompensasjon (artikkel 5 nr. 1 c i). Du har fortsatt rett til å velge pengene tilbake eller en ny reise (artikkel 8).`);
      return out("nei", { distanceKm, band, intraEu, toNorway });
    }
    const rule = notice >= CANCEL_NOTICE.midDays ? CANCEL_NOTICE.mid : CANCEL_NOTICE.late;
    reasons.push(`Du fikk vite om innstillingen ${notice} ${notice === 1 ? "dag" : "dager"} før avgang (regnet i hele kalenderdager).`);
    if (input.newDeparture) {
      const earlier = -minutesBetween(input.scheduledDeparture, input.newDeparture);
      if (earlier <= rule.earlierHours * 60 && delayMinutes < rule.laterHours * 60) {
        reasons.push(`Den nye reisen gikk høyst ${rule.earlierHours} ${rule.earlierHours === 1 ? "time" : "timer"} før planlagt og kom fram under ${rule.laterHours} timer etter planlagt. Da er det ingen standardkompensasjon (artikkel 5 nr. 1 c ${rule === CANCEL_NOTICE.mid ? "ii" : "iii"}).`);
        return out("nei", { distanceKm, band, delayMinutes, intraEu, toNorway });
      }
    }
  }

  if (type === "nektet") {
    reasons.push("Du ble nektet å gå om bord mot din vilje. Da skal flyselskapet betale kompensasjon med en gang (artikkel 4 nr. 3). Det gjelder ikke hvis du meldte deg frivillig, eller hvis grunnen var helse, sikkerhet eller manglende reisedokumenter (artikkel 2 j).");
  }

  if ((type === "innstilt" || type === "nektet") && input.newDeparture) {
    if (delayMinutes <= halfLimitMin) {
      halved = true;
      reasons.push(`Den nye reisen kom fram høyst ${HALF_IF_LATE_AT_MOST_HOURS[band]} timer etter planlagt ankomst, så flyselskapet kan halvere beløpet (artikkel 7 nr. 2).`);
    }
  }

  const perPassengerEur = halved ? fullEur / 2 : fullEur;
  const result = {
    distanceKm, band, delayMinutes, intraEu, toNorway, fullEur, halved,
    perPassengerEur, amountEur: perPassengerEur * passengers,
    deadline: limitationDeadline(input.scheduledDeparture || input.scheduledArrival),
  };

  // Årsaken. Nektet ombordstigning har ikke unntaket for ekstraordinære omstendigheter (artikkel 4).
  const cause = CAUSES[input.cause] || CAUSES.ukjent;
  if (type !== "nektet") {
    if (cause.kind === "extraordinary") {
      reasons.push(`Flyselskapet oppga «${cause.label.toLowerCase()}». Det kan være en ekstraordinær omstendighet. Da slipper selskapet å betale, men bare hvis det beviser at det ikke kunne unngås selv med alle rimelige tiltak (artikkel 5 nr. 3). Be om dokumentasjon.`);
      return out("kanskje", result);
    }
    if (cause.kind === "not") {
      reasons.push(input.cause === "teknisk"
        ? "En teknisk feil er i utgangspunktet ikke en ekstraordinær omstendighet (EU-domstolen, sak C-549/07)."
        : "Streik blant flyselskapets egne ansatte er ikke en ekstraordinær omstendighet (EU-domstolen, sak C-28/20 om SAS).");
    } else {
      reasons.push("Vil flyselskapet slippe å betale, må det bevise at årsaken var ekstraordinær og ikke kunne unngås (artikkel 5 nr. 3).");
    }
  }
  return out("ja", result);
}

/** 245 -> "4 timer og 5 minutter". */
export function formatDuration(minutes) {
  if (!Number.isFinite(minutes)) return "";
  const neg = minutes < 0;
  const m = Math.abs(Math.round(minutes));
  const h = Math.floor(m / 60), r = m % 60;
  const parts = [];
  if (h) parts.push(`${h} ${h === 1 ? "time" : "timer"}`);
  if (r || !h) parts.push(`${r} ${r === 1 ? "minutt" : "minutter"}`);
  return (neg ? "minus " : "") + parts.join(" og ");
}

function formatDurationEn(minutes) {
  const m = Math.abs(Math.round(minutes));
  const h = Math.floor(m / 60), r = m % 60;
  const parts = [];
  if (h) parts.push(`${h} ${h === 1 ? "hour" : "hours"}`);
  if (r || !h) parts.push(`${r} ${r === 1 ? "minute" : "minutes"}`);
  return parts.join(" and ");
}

// ---------------------------------------------------------------------------------------------
// Kravbrev og kalender
// ---------------------------------------------------------------------------------------------

/**
 * Lager kravbrevet som ren tekst. details = { name, airline, flight, booking, date (ÅÅÅÅ-MM-DD) }.
 * Tomme felt blir stående som [klammer] som brukeren fyller ut selv.
 */
export function buildLetter(input, result, details = {}, lang = "nb") {
  const en = lang === "en";
  const f = (v, ph) => (String(v || "").trim() || `[${ph}]`);
  const name = f(details.name, en ? "your name" : "navnet ditt");
  const airline = f(details.airline, en ? "airline" : "flyselskapet");
  const flight = f(details.flight, en ? "flight number" : "flightnummer");
  const booking = f(details.booking, en ? "booking reference" : "bookingreferanse");
  const date = f(details.date || String(input.scheduledDeparture || "").slice(0, 10), en ? "date" : "dato");
  const place = (a) => (a ? `${a.name} (${a.iata})` : "");
  const route = input.from && input.to ? `${place(input.from)} – ${place(input.to)}` : f("", en ? "route" : "strekning");
  const n = Number(input.passengers || 1);
  const per = result.perPassengerEur, total = result.amountEur;
  const km = result.distanceKm ? Math.round(result.distanceKm) : null;

  if (en) {
    const what = input.type === "forsinket"
      ? `The flight reached its final destination ${formatDurationEn(result.delayMinutes)} after the scheduled arrival time.`
      : input.type === "innstilt" ? "The flight was cancelled." : "I was denied boarding against my will.";
    const basis = input.type === "forsinket"
      ? "Articles 5, 6 and 7 of Regulation (EC) No 261/2004 as interpreted by the Court of Justice in Case C-402/07"
      : input.type === "innstilt" ? "Articles 5 and 7 of Regulation (EC) No 261/2004" : "Articles 4 and 7 of Regulation (EC) No 261/2004";
    return [
      `${name}`, "", `To: ${airline}`, "",
      `Subject: Claim for compensation under Regulation (EC) No 261/2004 – flight ${flight}, ${date}`, "",
      `I travelled on flight ${flight} on ${date}, ${route}, booking reference ${booking}.`,
      what, "",
      `Under ${basis}, I claim compensation of EUR ${per} per passenger for ${n} ${n === 1 ? "passenger" : "passengers"}, EUR ${total} in total.` +
        (km ? ` The great-circle distance is about ${km} km.` : ""),
      "",
      input.type === "nektet" ? "" :
        "If you consider that the disruption was caused by extraordinary circumstances, please send me documentation of what happened and of the reasonable measures you took. The burden of proof lies with the operating air carrier (Article 5(3)).",
      "",
      "Please pay the amount to the account below within four weeks:",
      "[account number / IBAN and BIC]", "",
      result.toNorway
        ? "If I have not received a final written answer within four weeks, I will take the matter to the Norwegian Transport Complaints Board (Transportklagenemnda)."
        : "If I have not received a final written answer within four weeks, I will take the matter to the national enforcement body or to court.",
      "", "Kind regards", name,
    ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
  }

  const what = input.type === "forsinket"
    ? `Flyet kom fram til endelig bestemmelsessted ${formatDuration(result.delayMinutes)} etter planlagt ankomsttid.`
    : input.type === "innstilt" ? "Flyet ble innstilt." : "Jeg ble nektet å gå om bord mot min vilje.";
  const basis = input.type === "forsinket"
    ? "forordning (EF) nr. 261/2004 artikkel 5, 6 og 7, slik EU-domstolen har tolket dem i sak C-402/07"
    : input.type === "innstilt" ? "forordning (EF) nr. 261/2004 artikkel 5 og 7" : "forordning (EF) nr. 261/2004 artikkel 4 og 7";
  return [
    `${name}`, "", `Til: ${airline}`, "",
    `Krav om standardkompensasjon etter forordning (EF) nr. 261/2004 – fly ${flight}, ${date}`, "",
    `Jeg reiste med fly ${flight} den ${date}, ${route}, bookingreferanse ${booking}.`,
    what, "",
    `Med grunnlag i ${basis} krever jeg standardkompensasjon på ${per} euro per passasjer for ${n} ${n === 1 ? "passasjer" : "passasjerer"}, til sammen ${total} euro.` +
      (km ? ` Storsirkelavstanden er om lag ${km} km.` : "") +
      " Forordningen gjelder i Norge gjennom forskrift 17. februar 2005 nr. 141.",
    "",
    input.type === "nektet" ? "" :
      "Mener dere at årsaken var ekstraordinære omstendigheter, ber jeg om dokumentasjon på hva som skjedde og hvilke rimelige tiltak dere satte inn. Det er flyselskapet som har bevisbyrden (artikkel 5 nr. 3).",
    "",
    "Jeg ber om at beløpet betales til kontoen under innen fire uker:",
    "[kontonummer]", "",
    result.toNorway
      ? "Har jeg ikke fått et endelig skriftlig svar innen fire uker, vil jeg bringe saken inn for Transportklagenemnda."
      : "Har jeg ikke fått et endelig skriftlig svar innen fire uker, vil jeg ta saken videre til det nasjonale håndhevingsorganet eller domstolene.",
    "", "Med vennlig hilsen", name,
  ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}

/** Én heldagshendelse i iCalendar-format (RFC 5545). date = "ÅÅÅÅ-MM-DD". */
export function buildIcs(date, summary, description, uid = "fly-kompensasjon") {
  const d = String(date || "").replace(/-/g, "");
  if (!/^\d{8}$/.test(d)) return null;
  const next = addDays(date, 1).replace(/-/g, "");
  const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/[;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BoligStats Open//forsinket-fly-kompensasjon-kalkulator//NB",
    "BEGIN:VEVENT", `UID:${uid}-${d}@boligstats.no`, `DTSTAMP:${d}T000000Z`,
    `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${next}`,
    `SUMMARY:${esc(summary)}`, `DESCRIPTION:${esc(description)}`,
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}
