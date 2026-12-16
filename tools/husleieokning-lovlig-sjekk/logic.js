// Er husleieøkningen lovlig? Regler og utregninger. Ren modul uten DOM, testet i logic.test.mjs.
// Alt som kan endre seg står her øverst, med kilde og datoen det ble sjekket.

/**
 * Husleieloven kapittel 4 (leieprisvern), sist endret ved LOV-2026-06-12-22. Sjekket 2026-12-16.
 * § 4-2: KPI-regulering. a) ikke mer enn endringen i konsumprisindeksen etter siste leiefastsetting,
 *        b) tidligst ett år etter at siste leiefastsetting ble satt i verk, c) skriftlig varsel minst én måned før.
 * § 4-3: gjengs leie. Leieforholdet må ha vart minst to år og seks måneder uten andre endringer enn KPI.
 *        Tidligst seks måneder etter skriftlig krav, og tidligst ett år etter forrige endring.
 * § 4-4: leie betalt over det lovlige kan kreves tilbake.
 * Kilde: https://lovdata.no/lov/1999-03-26-17/§4-2 (og §4-3, §4-4), sjekket 2026-12-16.
 */
export const LOV = {
  p42: "https://lovdata.no/lov/1999-03-26-17/§4-2",
  p43: "https://lovdata.no/lov/1999-03-26-17/§4-3",
  p44: "https://lovdata.no/lov/1999-03-26-17/§4-4",
  p45: "https://lovdata.no/lov/1999-03-26-17/§4-5",
  p16: "https://lovdata.no/lov/1999-03-26-17/§1-6",
  p15: "https://lovdata.no/lov/1999-03-26-17/§1-5",
  p122: "https://lovdata.no/lov/1999-03-26-17/§12-2",
  kpiMinsteManeder: 12, // § 4-2 b: ett år
  kpiVarselManeder: 1, // § 4-2 c: én måned
  gjengsVartManeder: 30, // § 4-3 første ledd: to år og seks måneder
  gjengsVarselManeder: 6, // § 4-3 annet ledd: seks måneder etter skriftlig krav
  gjengsMinsteManeder: 12, // § 4-3 annet ledd: ett år etter forrige endring
};

/**
 * Fristberegning: husleieloven § 1-6 viser til domstolsloven § 148: en frist i måneder eller år ender på dagen
 * med samme tall i den siste måneden; finnes ikke dagen (31. i en kortere måned, 29. februar), ender den den siste
 * dagen i måneden. Kilde: https://lovdata.no/lov/1915-08-13-5/§148, sjekket 2026-12-16.
 */
export const DOMSTOLSLOVEN_148 = "https://lovdata.no/lov/1915-08-13-5/§148";

/**
 * Konsumprisindeksen (KPI), totalindeks per måned, 2025=100. SSB tabell 14709, oppdatert 2026-12-10.
 * Siste måned i tabellen: november 2026. Neste tall (desember 2026) kommer ca. 10. januar 2027.
 * Lisens: CC BY 4.0, Statistisk sentralbyrå (https://www.ssb.no/diverse/lisens).
 * Kilde: https://data.ssb.no/api/pxwebapi/v2/tables/14709 og https://www.ssb.no/statbank/table/14709, sjekket 2026-12-16.
 * Oppdatering: legg til nye måneder her og endre KPI_KILDE.sisteManed.
 */
export const KPI = {
  2000: [54.1, 54.3, 54.4, 54.5, 54.6, 54.9, 54.7, 54.7, 55.2, 55.2, 55.4, 55.4],
  2001: [55.8, 56.3, 56.4, 56.7, 56.9, 56.9, 56.2, 56.1, 56.4, 56.4, 56.4, 56.5],
  2002: [56.6, 56.7, 56.9, 57, 57.1, 57.2, 57.1, 56.9, 57.2, 57.4, 57.6, 58.1],
  2003: [59.5, 59.5, 59.1, 58.6, 58.3, 58.1, 58, 58.1, 58.4, 58.4, 58.5, 58.5],
  2004: [58.4, 58.5, 58.7, 58.8, 58.9, 58.9, 58.8, 58.7, 59, 59.2, 59.2, 59.1],
  2005: [59, 59, 59.3, 59.6, 59.8, 59.9, 59.7, 59.8, 60.2, 60.2, 60.2, 60.2],
  2006: [60, 60.5, 60.7, 61.2, 61.2, 61.1, 60.9, 60.9, 61.8, 61.8, 61.8, 61.5],
  2007: [60.7, 61, 61.4, 61.4, 61.4, 61.4, 61.2, 61.2, 61.6, 61.7, 62.7, 63.3],
  2008: [63, 63.3, 63.3, 63.3, 63.3, 63.4, 63.9, 63.9, 64.9, 65.1, 64.7, 64.6],
  2009: [64.4, 64.9, 64.9, 65.1, 65.3, 65.6, 65.3, 65.1, 65.6, 65.5, 65.7, 65.9],
  2010: [66, 66.8, 67.1, 67.3, 66.9, 66.9, 66.5, 66.3, 66.8, 66.9, 67, 67.7],
  2011: [67.3, 67.6, 67.8, 68.2, 68, 67.8, 67.6, 67.2, 67.8, 67.8, 67.8, 67.8],
  2012: [67.7, 68.4, 68.3, 68.4, 68.4, 68, 67.8, 67.5, 68.1, 68.5, 68.5, 68.7],
  2013: [68.6, 69, 69.3, 69.7, 69.7, 69.5, 69.8, 69.7, 70, 70.1, 70.2, 70.1],
  2014: [70.2, 70.5, 70.7, 70.9, 71, 70.8, 71.4, 71.1, 71.5, 71.6, 71.6, 71.6],
  2015: [71.6, 71.8, 72, 72.3, 72.5, 72.7, 72.7, 72.5, 73, 73.3, 73.6, 73.3],
  2016: [73.7, 74.1, 74.4, 74.7, 74.9, 75.4, 75.9, 75.4, 75.7, 76, 76.2, 75.8],
  2017: [75.7, 76, 76.3, 76.4, 76.6, 76.9, 77.1, 76.5, 76.9, 76.9, 77, 77.1],
  2018: [77, 77.7, 77.9, 78.2, 78.2, 78.8, 79.4, 79.1, 79.5, 79.4, 79.7, 79.7],
  2019: [79.4, 80, 80.1, 80.5, 80.3, 80.3, 80.9, 80.3, 80.7, 80.8, 81, 80.8],
  2020: [80.8, 80.8, 80.8, 81.1, 81.2, 81.4, 82, 81.7, 82, 82.2, 81.6, 82],
  2021: [82.8, 83.4, 83.2, 83.5, 83.4, 83.7, 84.5, 84.4, 85.4, 85.1, 85.8, 86.3],
  2022: [85.5, 86.5, 87, 88, 88.3, 89, 90.2, 89.9, 91.2, 91.5, 91.4, 91.4],
  2023: [91.5, 91.9, 92.7, 93.6, 94.1, 94.7, 95, 94.3, 94.3, 95.2, 95.7, 95.7],
  2024: [95.9, 96.1, 96.3, 97, 96.9, 97.2, 97.7, 96.8, 97.1, 97.7, 98, 97.9],
  2025: [98.1, 99.5, 98.8, 99.4, 99.9, 100.1, 100.8, 100.2, 100.6, 100.7, 100.9, 101],
  2026: [101.6, 102.2, 102.4, 102.8, 103, 102.8, 103.8, 103.5, 104, 104.3, 104.2],
};

/**
 * SSB publiserer KPI for en måned rundt den 10. i måneden etter ("Tall for desember kommer ca. 10. januar").
 * Kilde: https://www.ssb.no/kalkulatorer/husleiekalkulator, sjekket 2026-12-16.
 */
export const KPI_KILDE = {
  tabell: "https://www.ssb.no/statbank/table/14709",
  kalkulator: "https://www.ssb.no/kalkulatorer/husleiekalkulator",
  forsteManed: "2000-01",
  sisteManed: "2026-11",
  publiseringsdag: 10,
};

/**
 * Husleietvistutvalget (HTU) behandler tvister om leie av bolig. Gebyr for leietaker: 269 kr.
 * Kilde: https://www.husbanken.no/husleie/konfliktlosing/send-inn-klage/, sjekket 2026-12-16.
 */
export const HTU = {
  klageside: "https://www.husbanken.no/husleie/konfliktlosing/send-inn-klage/",
  gebyrLeietaker: 269,
};

export const SJEKKET = "2026-12-16";

const MANEDER = ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"];

// ---------- Datoer (UTC-midnatt, så tidssoner og sommertid ikke flytter dager) ----------

/** "2026-12-16" → Date, eller null for tom eller umulig dato. */
export function parseDato(tekst) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tekst ?? "").trim());
  if (!m) return null;
  const [a, mn, d] = [+m[1], +m[2], +m[3]];
  const dato = new Date(Date.UTC(a, mn - 1, d));
  return dato.getUTCFullYear() === a && dato.getUTCMonth() === mn - 1 && dato.getUTCDate() === d ? dato : null;
}

export const iso = (d) => d.toISOString().slice(0, 10);
export const norskDato = (d) => `${d.getUTCDate()}. ${MANEDER[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

/** Legger til måneder etter domstolsloven § 148: samme dagtall, eller siste dag i måneden hvis det ikke finnes. */
export function leggTilManeder(dato, antall) {
  const a = dato.getUTCFullYear();
  const m = dato.getUTCMonth() + antall;
  const sisteDag = new Date(Date.UTC(a, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(a, m, Math.min(dato.getUTCDate(), sisteDag)));
}

// ---------- KPI ----------

/** Månedsnøkkel "2026-03" for en dato, flyttet et antall måneder. */
export function manedNokkel(dato, flytt = 0) {
  const d = new Date(Date.UTC(dato.getUTCFullYear(), dato.getUTCMonth() + flytt, 1));
  return iso(d).slice(0, 7);
}

export const norskManed = (nokkel) => `${MANEDER[+nokkel.slice(5, 7) - 1]} ${nokkel.slice(0, 4)}`;

/** Indeksen for en måned, eller null hvis den ikke finnes i tabellen. */
export function kpi(nokkel) {
  const v = KPI[+nokkel.slice(0, 4)]?.[+nokkel.slice(5, 7) - 1];
  return v ?? null;
}

/** Siste KPI-måned som var publisert på en dato (ca. den 10. i måneden etter). */
export function sistPublisert(dato) {
  return manedNokkel(dato, dato.getUTCDate() >= KPI_KILDE.publiseringsdag ? -1 : -2);
}

const minNokkel = (a, b) => (a < b ? a : b);

/**
 * KPI-taket for ny leie etter § 4-2 a. Loven sier ikke nøyaktig hvilke måneder som skal brukes, så vi regner et
 * spenn: startmåned er måneden leien begynte å gjelde eller måneden før (da den kan ha blitt avtalt), sluttmåned er
 * siste publiserte måned da varselet ble gitt eller måneden før den nye leien skal gjelde.
 * Med kpiProsent (fra SSBs kalkulator) brukes bare det tallet.
 */
export function kpiTak({ leieFra, varselDato, nyFra, kpiProsent = null }) {
  if (kpiProsent !== null) {
    const faktor = 1 + kpiProsent / 100;
    return { lav: faktor, hoy: faktor, fraProsent: true, merknader: [] };
  }
  const merknader = [];
  const starter = [manedNokkel(leieFra, -1), manedNokkel(leieFra)];
  let slutter = [sistPublisert(varselDato), manedNokkel(nyFra, -1)];
  const utdatert = slutter.some((s) => s > KPI_KILDE.sisteManed);
  if (utdatert) {
    merknader.push(`Tabellen her har KPI til og med ${norskManed(KPI_KILDE.sisteManed)}. Nyere tall finner du hos SSB.`);
    slutter = slutter.map((s) => minNokkel(s, KPI_KILDE.sisteManed));
  }
  const faktorer = [];
  const brukt = [];
  for (const s of starter) for (const e of slutter) {
    if (kpi(s) === null || kpi(e) === null) continue;
    faktorer.push(kpi(e) / kpi(s));
    brukt.push([s, e]);
  }
  if (!faktorer.length) return null;
  const lav = Math.min(...faktorer);
  const hoy = Math.max(...faktorer);
  return { lav, hoy, fraProsent: false, utdatert, merknader, fra: brukt[faktorer.indexOf(lav)], til: brukt[faktorer.indexOf(hoy)] };
}

/** Høyeste leie i hele kroner: rundet opp, så avrunding aldri gjør en lovlig økning ulovlig. */
export const maksLeie = (naLeie, faktor) => Math.ceil(naLeie * faktor - 1e-9);

// ---------- Tall ----------

/** Leser "12 500", "12 500 kr", "12500,50" og "12.500". Tom → null, ugyldig → NaN. */
export function parseTall(tekst) {
  let t = String(tekst ?? "").replace(/kr\.?|%/gi, "").replace(/[\s ]/g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

/** 12500 → "12 500 kr" (hardt mellomrom, så beløpet ikke deles over to linjer). */
export function kroner(n) {
  const [hel, des] = Math.abs(n).toFixed(2).split(".");
  const gruppert = hel.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${n < 0 ? "−" : ""}${gruppert}${des === "00" ? "" : "," + des} kr`;
}

export const prosent = (faktor) => `${((faktor - 1) * 100).toFixed(1).replace(".", ",").replace("-", "−")} %`;

// ---------- Vurdering ----------

/**
 * Vurderer et varsel om ny husleie. inn: strenger fra skjemaet.
 * Svar: { feil: [...] } ved ugyldig innhold, ellers { dom, overskrift, sjekker, lovligLeie, tidligstFra, ... }.
 * dom: "lovlig", "ulovlig", "usikker", "nedgang" eller "uendret".
 * Hver sjekk: { ok: true | false | null, tekst }. null betyr at verktøyet ikke kan avgjøre det.
 */
export function vurder(inn) {
  const type = inn.type === "gjengs" ? "gjengs" : "kpi";
  const naLeie = parseTall(inn.naLeie);
  const nyLeie = parseTall(inn.nyLeie);
  const kpiProsent = parseTall(inn.kpiProsent);
  const leieFra = parseDato(inn.leieFra);
  const varselDato = parseDato(inn.varselDato);
  const nyFra = parseDato(inn.nyFra);
  const uendretSiden = parseDato(inn.uendretSiden);

  const feil = [];
  if (naLeie === null) feil.push("Skriv inn leien du betaler nå.");
  else if (!(naLeie > 0)) feil.push("Leien du betaler nå må være et tall over 0.");
  if (nyLeie === null) feil.push("Skriv inn den nye leien fra varselet.");
  else if (!(nyLeie > 0)) feil.push("Den nye leien må være et tall over 0.");
  if (!leieFra) feil.push("Velg datoen leien du betaler nå begynte å gjelde.");
  if (!varselDato) feil.push("Velg datoen du fikk varselet.");
  if (!nyFra) feil.push("Velg datoen den nye leien skal gjelde fra.");
  if (Number.isNaN(kpiProsent) || (kpiProsent !== null && (kpiProsent <= -100 || kpiProsent > 1000))) {
    feil.push("KPI-endringen må være et tall i prosent, for eksempel 3,3.");
  }
  if (type === "gjengs" && !uendretSiden) {
    feil.push("Velg datoen leieforholdet startet, eller sist leien ble endret på annen måte enn med KPI.");
  }
  if (leieFra && varselDato && varselDato < leieFra) feil.push("Varselet kan ikke være gitt før leien du betaler nå begynte å gjelde.");
  if (type === "gjengs" && uendretSiden && leieFra && uendretSiden > leieFra) {
    feil.push("Datoen for siste endring uten KPI kan ikke være senere enn datoen leien du betaler nå begynte å gjelde.");
  }
  if (feil.length) return { feil };

  const grunnlag = { type, naLeie, nyLeie, leieFra, varselDato, nyFra, uendretSiden, skriftlig: inn.skriftlig };
  if (nyLeie === naLeie) return { feil, dom: "uendret", overskrift: "Leien er den samme. Det er ingen økning å sjekke.", sjekker: [], grunnlag };
  if (nyLeie < naLeie) return { feil, dom: "nedgang", overskrift: "Leien går ned. Reglene her handler om økning.", sjekker: [], grunnlag };

  const sjekker = [];

  // Skriftlig varsel: § 4-2 c og § 4-3 annet ledd.
  if (inn.skriftlig === "ja") sjekker.push({ ok: true, tekst: "Varselet er skriftlig, slik loven krever." });
  else if (inn.skriftlig === "nei") sjekker.push({ ok: false, tekst: "Varselet er ikke skriftlig. Loven krever skriftlig varsel, så en muntlig beskjed er ikke nok til å øke leien.", brev: "Varselet er ikke gitt skriftlig, slik loven krever." });
  else sjekker.push({ ok: null, tekst: "Du vet ikke om varselet var skriftlig. Loven krever skriftlig varsel." });

  let tidligstFra;
  const harVarsel = inn.skriftlig !== "nei"; // uten skriftlig varsel løper ingen frist, så vi gir ingen tidligst-dato
  if (type === "kpi") {
    const ettAr = leggTilManeder(leieFra, LOV.kpiMinsteManeder);
    const enManed = leggTilManeder(varselDato, LOV.kpiVarselManeder);
    tidligstFra = !harVarsel ? null : ettAr > enManed ? ettAr : enManed;
    sjekker.push(nyFra >= ettAr
      ? { ok: true, tekst: `Det er minst ett år siden leien sist ble endret (tidligst ${norskDato(ettAr)}).` }
      : { ok: false, tekst: `Det er under ett år siden leien sist ble endret. Ny leie kan tidligst gjelde fra ${norskDato(ettAr)}.` });
    sjekker.push(nyFra >= enManed
      ? { ok: true, tekst: `Varselet kom minst én måned før den nye leien skal gjelde (tidligst ${norskDato(enManed)}).` }
      : { ok: false, tekst: `Varselet kom under én måned før den nye leien skal gjelde. Med dette varselet kan ny leie tidligst gjelde fra ${norskDato(enManed)}.` });

    const tak = kpiTak({ naLeie, leieFra, varselDato, nyFra, kpiProsent });
    if (!tak) {
      sjekker.push({ ok: null, tekst: `Tabellen her har KPI fra ${norskManed(KPI_KILDE.forsteManed)}. Finn endringen i SSBs husleiekalkulator og skriv den inn som prosent.`, brev: "Hvordan du har regnet ut økningen etter konsumprisindeksen." });
      return ferdig({ type, sjekker, tidligstFra, lovligLeie: null, tak: null, grunnlag });
    }
    const lavMaks = maksLeie(naLeie, tak.lav);
    const hoyMaks = maksLeie(naLeie, tak.hoy);
    const okning = nyLeie / naLeie;
    const okningTekst = `Økningen er ${kroner(nyLeie - naLeie)} i måneden (${prosent(okning)}).`;
    if (nyLeie <= lavMaks) {
      sjekker.push({ ok: true, tekst: `${okningTekst} Den er innenfor KPI-endringen: høyst ${kroner(lavMaks)}.` });
    } else if (nyLeie <= hoyMaks) {
      sjekker.push({ ok: null, tekst: `${okningTekst} Den er innenfor KPI-endringen bare med de gunstigste månedene for utleieren (høyst ${kroner(hoyMaks)}); med de strengeste er grensen ${kroner(lavMaks)}. Be utleieren vise hvilke måneder som er brukt.`, brev: `Hvilke måneder i konsumprisindeksen du har brukt. Med de strengeste månedene er grensen ${kroner(lavMaks)} i måneden.` });
    } else if (tak.utdatert) {
      // Utleieren kan ha brukt KPI-tall som er nyere enn tabellen her, så vi kan ikke kalle det et brudd.
      sjekker.push({ ok: null, tekst: `${okningTekst} Det er mer enn KPI-endringen til og med ${norskManed(KPI_KILDE.sisteManed)} (høyst ${kroner(hoyMaks)}), men utleieren kan ha brukt nyere KPI-tall. Regn ut endringen i SSBs husleiekalkulator og skriv den inn som prosent.`, brev: "Hvilke måneder i konsumprisindeksen du har brukt, og hvordan du har regnet ut økningen." });
    } else {
      sjekker.push({ ok: false, tekst: `${okningTekst} Det er mer enn KPI-endringen. Høyeste lovlige leie er ${kroner(hoyMaks)}, altså ${kroner(nyLeie - hoyMaks)} for mye i måneden.`, brev: "Økningen er større enn endringen i konsumprisindeksen siden siste leiefastsetting." });
    }
    return ferdig({ type, sjekker, tidligstFra, lovligLeie: nyLeie <= lavMaks ? nyLeie : tak.utdatert && nyLeie > hoyMaks ? null : hoyMaks, tak, grunnlag });
  }

  // Gjengs leie, § 4-3.
  const vart = leggTilManeder(uendretSiden, LOV.gjengsVartManeder);
  const seksMnd = leggTilManeder(varselDato, LOV.gjengsVarselManeder);
  const ettAr = leggTilManeder(leieFra, LOV.gjengsMinsteManeder);
  // Kom kravet for tidlig, må et nytt krav settes fram, tidligst når leieforholdet har vart lenge nok.
  const nyttKrav = varselDato >= vart ? seksMnd : leggTilManeder(vart, LOV.gjengsVarselManeder);
  tidligstFra = !harVarsel ? null : nyttKrav > ettAr ? nyttKrav : ettAr;
  sjekker.push(varselDato >= vart
    ? { ok: true, tekst: `Leieforholdet hadde vart minst to år og seks måneder uten andre endringer enn KPI da kravet kom (fra ${norskDato(vart)}).` }
    : { ok: false, tekst: `Leieforholdet hadde ikke vart to år og seks måneder uten andre endringer enn KPI da kravet kom. Krav om gjengs leie kan tidligst settes fram ${norskDato(vart)}.` });
  sjekker.push(nyFra >= seksMnd
    ? { ok: true, tekst: `Kravet kom minst seks måneder før den nye leien skal gjelde (tidligst ${norskDato(seksMnd)}).` }
    : { ok: false, tekst: `Kravet kom under seks måneder før den nye leien skal gjelde. Med dette kravet kan ny leie tidligst gjelde fra ${norskDato(seksMnd)}.` });
  sjekker.push(nyFra >= ettAr
    ? { ok: true, tekst: `Det er minst ett år siden leien sist ble endret (tidligst ${norskDato(ettAr)}).` }
    : { ok: false, tekst: `Det er under ett år siden leien sist ble endret. Ny leie kan tidligst gjelde fra ${norskDato(ettAr)}.` });
  sjekker.push({ ok: null, tekst: `Beløpet kan ikke verktøyet sjekke. Gjengs leie er vanlig leie for liknende boliger på liknende vilkår i leieforhold som allerede løper. Blir dere ikke enige, kan hver av dere kreve en takstnemnd (§ 12-2) eller klage til Husleietvistutvalget.`, brev: `Hva du bygger på når du mener at ${kroner(nyLeie)} er gjengs leie, for eksempel leien for liknende boliger i leieforhold som allerede løper.` });
  return ferdig({ type, sjekker, tidligstFra, lovligLeie: null, tak: null, grunnlag });
}

function ferdig(r) {
  const dom = r.sjekker.some((s) => s.ok === false) ? "ulovlig" : r.sjekker.some((s) => s.ok === null) ? "usikker" : "lovlig";
  const overskrift = {
    lovlig: "Varselet ser ut til å følge reglene i husleieloven.",
    ulovlig: "Varselet følger ikke reglene i husleieloven på minst ett punkt.",
    usikker: "Ingen regel er klart brutt, men noe kan ikke verktøyet avgjøre.",
  }[dom];
  return { feil: [], dom, overskrift, ...r };
}

// ---------- Svarbrev ----------

/** Punktene til brevet: alle brudd, og det uklare som utleieren kan forklare. */
export function brevpunkter(v) {
  const s = v.sjekker ?? [];
  return {
    brudd: s.filter((x) => x.ok === false).map((x) => x.brev ?? x.tekst),
    uklart: s.filter((x) => x.ok === null && x.brev).map((x) => x.brev),
  };
}

/** Et svarbrev gir mening bare når det er noe å påpeke eller spørre om. */
export const trengerBrev = (v) => {
  const { brudd, uklart } = brevpunkter(v);
  return brudd.length + uklart.length > 0;
};

const felt = (v, plassholder) => (String(v ?? "").trim() || `[${plassholder}]`);

/** Svarbrev til utleieren. person: { navn, utleier, adresse, sted }. idag: Date. */
export function svarbrev(v, person = {}, idag = new Date()) {
  const g = v.grunnlag;
  const paragraf = g.type === "kpi" ? "§ 4-2" : "§ 4-3";
  const { brudd, uklart } = brevpunkter(v);
  const linjer = [
    `${felt(person.sted, "Sted")}, ${norskDato(idag)}`,
    "",
    `Til: ${felt(person.utleier, "Utleierens navn")}`,
    `Fra: ${felt(person.navn, "Ditt navn")}`,
    `Gjelder: Varsel om ny husleie for ${felt(person.adresse, "adressen")}`,
    "",
    `Jeg viser til varselet ditt av ${norskDato(g.varselDato)} om at husleien skal øke fra ${kroner(g.naLeie)} til ${kroner(g.nyLeie)} i måneden fra ${norskDato(g.nyFra)}.`,
    "",
    g.type === "kpi"
      ? "Etter husleieloven § 4-2 kan leien økes med høyst endringen i konsumprisindeksen siden siste leiefastsetting, tidligst ett år etter at leien sist ble endret, og med skriftlig varsel minst én måned før."
      : "Etter husleieloven § 4-3 kan leien tilpasses gjengs leie når leieforholdet har vart minst to år og seks måneder uten andre endringer enn KPI-regulering. Endringen kan tidligst gjelde seks måneder etter skriftlig krav, og tidligst ett år etter forrige endring.",
  ];
  if (brudd.length) linjer.push("", "Slik jeg ser det, følger varselet ikke disse reglene:", ...brudd.map((t) => `- ${t}`));
  if (uklart.length) linjer.push("", "Dette ber jeg deg vise eller forklare:", ...uklart.map((t) => `- ${t}`));
  const krav = [];
  if (g.type === "kpi" && v.lovligLeie !== null && v.lovligLeie < g.nyLeie) {
    krav.push(`Etter min utregning er høyeste lovlige leie ${kroner(v.lovligLeie)} i måneden${v.tidligstFra ? `, tidligst fra ${norskDato(v.tidligstFra)}` : ""}.`);
  } else if (v.tidligstFra && v.tidligstFra > g.nyFra) {
    krav.push(`Etter min utregning kan ny leie tidligst gjelde fra ${norskDato(v.tidligstFra)}.`);
  }
  linjer.push("", ...krav, "Jeg ber deg bekrefte skriftlig hvilken leie som gjelder, og fra hvilken dato.");
  linjer.push(
    "",
    "Har jeg allerede betalt mer enn lovlig leie, krever jeg forskjellen tilbakebetalt etter husleieloven § 4-4.",
    "Blir vi ikke enige, kan saken klages inn til Husleietvistutvalget.",
    "",
    "Vennlig hilsen",
    felt(person.navn, "Ditt navn"),
    "",
    `Lovtekst: husleieloven ${paragraf} og § 4-4, https://lovdata.no/lov/1999-03-26-17`,
  );
  return linjer.join("\n");
}
