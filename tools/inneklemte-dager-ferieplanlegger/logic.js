// Ferieplanleggeren: røde dager, inneklemte dager og en ferieplan som gir flest mulig fridager.
// Ren modul uten DOM. Alt regnes i brukerens nettleser.

// ---------------------------------------------------------------------------
// Regler og tall som kan endres. Alle sjekket 2026-12-16.
// ---------------------------------------------------------------------------

export const SJEKKET = "2026-12-16";

export const KILDER = {
  // Helligdagsfredloven § 2 lister helligdagene (søndager, nyttårsdag, påske, Kristi himmelfart, pinse, jul).
  helligdager: "https://lovdata.no/lov/1995-02-24-12/§2",
  // Lov om 1. og 17. mai som høgtidsdager § 1: dagene er jamstilt med søndager.
  hoytidsdager: "https://lovdata.no/dokument/NL/lov/1947-04-26-1",
  // Ferieloven § 4: ferieåret følger kalenderåret.
  ferieaar: "https://lovdata.no/lov/1988-04-29-21/§4",
  // Ferieloven § 5: 25 virkedager ferie, 6 ekstra fra året du fyller 60. Virkedager = ikke søndag eller helge-/høytidsdag.
  ferielengde: "https://lovdata.no/lov/1988-04-29-21/§5",
  // Ferieloven § 6: blir dere ikke enige, bestemmer arbeidsgiveren når ferien tas. Varsel senest 2 måneder før.
  feriefastsetting: "https://lovdata.no/lov/1988-04-29-21/§6",
  // Ferieloven § 7: rett til 18 virkedager hovedferie i 1. juni–30. september, resten samlet.
  hovedferie: "https://lovdata.no/lov/1988-04-29-21/§7",
  // Arbeidsmiljøloven § 10-10: fri fra kl. 15 jul-, påske- og pinseaften, fra kl. 18 før søn- og helgedager.
  aftener: "https://lovdata.no/lov/2005-06-17-62/§10-10",
  // Påske: første søndag etter første fullmåne på eller etter 21. mars (helligdagsfredloven § 2 e; også Store norske leksikon).
  paaske: "https://snl.no/påske",
  // Kristi himmelfartsdag: 39 dager etter første påskedag.
  himmelfart: "https://snl.no/Kristi_himmelfartsdag",
  // Første pinsedag: 49 dager etter første påskedag.
  pinse: "https://snl.no/pinse",
};

export const FERIE_VIRKEDAGER = 25; // ferieloven § 5 nr. 1
export const EKSTRA_FERIE_OVER_60 = 6; // ferieloven § 5 nr. 2
export const HOVEDFERIE_VIRKEDAGER = 18; // ferieloven § 7 nr. 1
export const RESTFERIE_VIRKEDAGER = FERIE_VIRKEDAGER - HOVEDFERIE_VIRKEDAGER; // ferieloven § 7 nr. 2

// Faste helligdager og høytidsdager: [måned, dag, navn].
export const FASTE_DAGER = [
  [1, 1, "1. nyttårsdag"],
  [5, 1, "1. mai (offentlig høytidsdag)"],
  [5, 17, "17. mai (grunnlovsdag)"],
  [12, 25, "1. juledag"],
  [12, 26, "2. juledag"],
];

// Bevegelige helligdager: dager fra første påskedag.
export const PAASKE_DAGER = [
  [-3, "Skjærtorsdag"],
  [-2, "Langfredag"],
  [0, "1. påskedag"],
  [1, "2. påskedag"],
  [39, "Kristi himmelfartsdag"],
  [49, "1. pinsedag"],
  [50, "2. pinsedag"],
];

// Ikke lovbestemte fridager, men mange har fri etter avtale. Brukeren velger selv.
export const AFTENER = [
  [12, 24, "Julaften"],
  [12, 31, "Nyttårsaften"],
];

// minAar: 1. og 17. mai ble høytidsdager ved lov 26. april 1947, så eldre år ville vist feil røde dager.
export const GRENSER = { minAar: 1947, maxAar: 2200, maxFeriedager: 60, maxPerioder: 12 };

// ---------------------------------------------------------------------------
// Datoer som dagnummer (dager siden 1970-01-01, UTC), så sommertid ikke kan gi feil.
// ---------------------------------------------------------------------------

const DAG_MS = 86400000;
export const dagnr = (y, m, d) => Date.UTC(y, m - 1, d) / DAG_MS;
export const iso = (n) => new Date(n * DAG_MS).toISOString().slice(0, 10);
export const fraIso = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? ""));
  if (!m) return null;
  const n = dagnr(+m[1], +m[2], +m[3]);
  return iso(n) === s ? n : null; // avviser 2027-02-30 og lignende
};
export const ukedag = (n) => (((n + 4) % 7) + 7) % 7; // 0 = søndag, 1970-01-01 var en torsdag
const aarAv = (n) => new Date(n * DAG_MS).getUTCFullYear();
const mndDag = (n) => {
  const d = new Date(n * DAG_MS);
  return [d.getUTCMonth() + 1, d.getUTCDate()];
};

export const UKEDAGER = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];
export const MAANEDER = ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"];

export function datoTekst(n, medAar = true) {
  const d = new Date(n * DAG_MS);
  return `${UKEDAGER[ukedag(n)]} ${d.getUTCDate()}. ${MAANEDER[d.getUTCMonth()]}${medAar ? " " + d.getUTCFullYear() : ""}`;
}

// ---------------------------------------------------------------------------
// Påske og helligdager
// ---------------------------------------------------------------------------

// Gregoriansk påskeberegning (den anonyme algoritmen, også kalt Meeus/Jones/Butcher).
export function paaskedag(aar) {
  const a = aar % 19, b = Math.floor(aar / 100), c = aar % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const maaned = Math.floor((h + l - 7 * m + 114) / 31);
  const dag = ((h + l - 7 * m + 114) % 31) + 1;
  return dagnr(aar, maaned, dag);
}

const helligCache = new Map();
// Lovbestemte helligdager og høytidsdager i et år (ikke vanlige søndager): Map dagnr -> navn.
export function helligdager(aar) {
  if (!helligCache.has(aar)) {
    const kart = new Map();
    const legg = (n, navn) => kart.set(n, kart.has(n) ? `${kart.get(n)} og ${navn}` : navn);
    for (const [m, d, navn] of FASTE_DAGER) legg(dagnr(aar, m, d), navn);
    const p = paaskedag(aar);
    for (const [off, navn] of PAASKE_DAGER) legg(p + off, navn);
    helligCache.set(aar, new Map([...kart].sort((x, y) => x[0] - y[0])));
  }
  return helligCache.get(aar);
}

export const erHelligdag = (n) => helligdager(aarAv(n)).has(n);
const erAften = (n) => {
  const [m, d] = mndDag(n);
  return AFTENER.some(([am, ad]) => am === m && ad === d);
};

// Fri uten å bruke ferie: lørdag, søndag, helligdag, og jul-/nyttårsaften hvis brukeren har fri da.
export const erFri = (n, aftenerFri = false) => {
  const u = ukedag(n);
  return u === 0 || u === 6 || erHelligdag(n) || (aftenerFri && erAften(n));
};

// Virkedag etter ferieloven § 5: alle dager unntatt søndager og lovbestemte helge- og høytidsdager.
export const erVirkedag = (n) => ukedag(n) !== 0 && !erHelligdag(n);

// Røde dager i året med ukedag, og om de faller på en hverdag (mandag–fredag).
export function rodeDager(aar) {
  return [...helligdager(aar)].map(([n, navn]) => ({
    dato: iso(n),
    navn,
    ukedag: UKEDAGER[ukedag(n)],
    paaHverdag: ukedag(n) >= 1 && ukedag(n) <= 5,
  }));
}

// Inneklemte dager: arbeidsdager med en fridag rett før og rett etter.
export function inneklemteDager(aar, aftenerFri = false) {
  const ut = [];
  for (let n = dagnr(aar, 1, 1); n <= dagnr(aar, 12, 31); n++) {
    if (!erFri(n, aftenerFri) && erFri(n - 1, aftenerFri) && erFri(n + 1, aftenerFri)) ut.push(iso(n));
  }
  return ut;
}

// ---------------------------------------------------------------------------
// Ferieplanen
// ---------------------------------------------------------------------------

const heltall = (v) => (v == null || (typeof v === "string" && v.trim() === "") ? NaN : Number(v)); // null er ikke 0

function sjekk(inn) {
  const aar = heltall(inn?.aar);
  const dager = heltall(inn?.feriedager);
  const perioder = heltall(inn?.perioder ?? 3);
  const telling = inn?.telling ?? "virkedager";
  if (!Number.isInteger(aar) || aar < GRENSER.minAar || aar > GRENSER.maxAar)
    return `Skriv et år mellom ${GRENSER.minAar} og ${GRENSER.maxAar}.`;
  if (!Number.isInteger(dager) || dager < 0 || dager > GRENSER.maxFeriedager)
    return `Skriv antall feriedager som et helt tall fra 0 til ${GRENSER.maxFeriedager}.`;
  if (!Number.isInteger(perioder) || perioder < 1 || perioder > GRENSER.maxPerioder)
    return `Skriv antall friperioder som et helt tall fra 1 til ${GRENSER.maxPerioder}.`;
  if (telling !== "virkedager" && telling !== "arbeidsdager") return "Velg hvordan feriedager telles.";
  if (inn?.fra && fraIso(inn.fra) === null) return "Datoen «planlegg fra» er ikke en gyldig dato.";
  return null;
}

/**
 * Finner hvilke arbeidsdager du bør ta fri for å få flest mulige sammenhengende fridager.
 * inn: { aar, feriedager, perioder = 3, telling = "virkedager" | "arbeidsdager", aftenerFri = false, fra = "YYYY-MM-DD" }
 * Mål: størst sum av dager i friperiodene, med høyst `perioder` perioder og høyst `feriedager` brukt.
 * Ved likt antall fridager velges planen som bruker færrest feriedager.
 */
export function lagFerieplan(inn) {
  const feil = sjekk(inn);
  if (feil) return { ok: false, feil };

  const aar = heltall(inn.aar), budsjett = heltall(inn.feriedager), maksP = heltall(inn.perioder ?? 3);
  const telling = inn.telling ?? "virkedager";
  const aftenerFri = Boolean(inn.aftenerFri);
  const aarStart = dagnr(aar, 1, 1), aarSlutt = dagnr(aar, 12, 31);
  const fraN = inn.fra ? fraIso(inn.fra) : aarStart;
  const start = Math.max(aarStart, fraN);
  const fri = (n) => erFri(n, aftenerFri);

  // Arbeidsdager du kan ta fri (fra og med start, ut året).
  const W = [];
  for (let n = start; n <= aarSlutt; n++) if (!fri(n)) W.push(n);
  const m = W.length;

  // Virkedager talt fra start, for å finne ferieloven-kostnaden til et tidsrom raskt.
  const virke = [0];
  for (let n = start; n <= aarSlutt; n++) virke.push(virke.at(-1) + (erVirkedag(n) ? 1 : 0));
  const kost = (i, j) => (telling === "arbeidsdager" ? j - i + 1 : virke[W[j] - start + 1] - virke[W[i] - start]);

  // En periode går fra fridagene før første feriedag til fridagene etter siste.
  // Bakover stopper den ved start; framover kan den gå inn i neste år (1. januar er alltid fri).
  const fom = (i) => { let x = W[i] - 1; while (x >= start && fri(x)) x--; return x + 1; };
  const tom = (j) => { let x = W[j] + 1; while (fri(x)) x++; return x - 1; };

  // Kandidater per startdag i: [j, kostnad, lengde] for alle j der kostnaden får plass i budsjettet.
  const kand = W.map((_, i) => {
    const liste = [], f = fom(i);
    for (let j = i; j < m; j++) {
      const c = kost(i, j);
      if (c > budsjett) break;
      liste.push([j, c, tom(j) - f + 1]);
    }
    return liste;
  });

  // Dynamisk programmering bakfra: best[i][k][p] = beste poeng fra arbeidsdag i med k feriedager og p perioder igjen.
  // Poeng = fridager * 1000 - brukte feriedager, så færre brukte dager vinner ved likt antall fridager.
  const K = budsjett + 1, P = maksP + 1;
  const idx = (i, k, p) => (i * K + k) * P + p;
  const best = new Float64Array((m + 2) * K * P);
  const valg = new Int32Array((m + 2) * K * P).fill(-1);
  for (let i = m - 1; i >= 0; i--) {
    for (let k = 0; k < K; k++) {
      for (let p = 1; p < P; p++) {
        let b = best[idx(i + 1, k, p)], v = -1;
        for (const [j, c, len] of kand[i]) {
          if (c > k) break;
          // Neste periode må starte minst én arbeidsdag senere, ellers ville de vært én periode.
          const s = len * 1000 - c + best[idx(j + 2, k - c, p - 1)];
          if (s > b) { b = s; v = j; }
        }
        best[idx(i, k, p)] = b;
        valg[idx(i, k, p)] = v;
      }
    }
  }

  const perioder = [];
  for (let i = 0, k = budsjett, p = maksP; i < m && p > 0; ) {
    const j = valg[idx(i, k, p)];
    if (j < 0) { i++; continue; }
    const c = kost(i, j), f = fom(i), t = tom(j);
    perioder.push({
      fra: iso(f),
      til: iso(t),
      dager: t - f + 1,
      feriedager: c,
      taFri: W.slice(i, j + 1).map(iso),
    });
    k -= c; p--; i = j + 2;
  }

  const brukt = perioder.reduce((s, x) => s + x.feriedager, 0);
  const fridager = perioder.reduce((s, x) => s + x.dager, 0);
  return { ok: true, aar, telling, aftenerFri, fra: iso(start), feriedager: budsjett, brukt, igjen: budsjett - brukt, fridager, perioder };
}

// ---------------------------------------------------------------------------
// Tekst og kalender
// ---------------------------------------------------------------------------

// "1 virkedag", "2 virkedager".
export const antall = (n, entall, flertall) => `${n} ${n === 1 ? entall : flertall}`;
export const feriedagTekst = (n, telling) => (telling === "arbeidsdager" ? antall(n, "arbeidsdag", "arbeidsdager") : antall(n, "virkedag", "virkedager"));

export function planTekst(plan) {
  if (!plan?.ok) return "";
  const linjer = [`Ferieplan for ${plan.aar}`, ""];
  if (plan.perioder.length === 0) linjer.push("Ingen feriedager er satt av, eller det er ingen arbeidsdager igjen i året.");
  for (const p of plan.perioder) {
    linjer.push(`${datoTekst(fraIso(p.fra))} – ${datoTekst(fraIso(p.til))}: ${antall(p.dager, "dag", "dager")} fri, bruker ${feriedagTekst(p.feriedager, plan.telling)}.`);
    linjer.push(`  Ta fri: ${p.taFri.map((d) => datoTekst(fraIso(d), false)).join(", ")}.`);
  }
  linjer.push("", `Til sammen ${antall(plan.fridager, "dag", "dager")} fri for ${feriedagTekst(plan.brukt, plan.telling)}.${plan.igjen > 0 ? ` ${plan.igjen} til overs.` : ""}`);
  linjer.push("Arbeidsgiveren bestemmer når ferien tas hvis dere ikke blir enige (ferieloven § 6).");
  return linjer.join("\n");
}

const icsTekst = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// Bretter linjer til høyst 75 byte (RFC 5545, 3.1) uten å dele et tegn.
export function brettLinje(linje) {
  const enc = new TextEncoder();
  const deler = [];
  let del = "", bytes = 0;
  for (const tegn of linje) {
    const b = enc.encode(tegn).length;
    if (bytes + b > (deler.length ? 74 : 75)) { deler.push(del); del = ""; bytes = 0; }
    del += tegn; bytes += b;
  }
  deler.push(del);
  return deler.join("\r\n ");
}

// Kalenderfil (.ics) med én heldagshendelse per friperiode. `stempel` er tidspunktet filen lages (Date).
export function lagIcs(plan, stempel = new Date()) {
  if (!plan?.ok) return "";
  const dtstamp = stempel.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const linjer = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BoligStats//Ferieplanleggeren//NB", "CALSCALE:GREGORIAN"];
  for (const p of plan.perioder) {
    const slutt = iso(fraIso(p.til) + 1).replace(/-/g, ""); // DTEND er dagen etter siste fridag
    linjer.push(
      "BEGIN:VEVENT",
      `UID:${p.fra}-${p.til}@ferieplanleggeren.boligstats.no`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${p.fra.replace(/-/g, "")}`,
      `DTEND;VALUE=DATE:${slutt}`,
      `SUMMARY:${icsTekst(`Fri i ${antall(p.dager, "dag", "dager")}`)}`,
      `DESCRIPTION:${icsTekst(`Bruker ${feriedagTekst(p.feriedager, plan.telling)}. Ta fri: ${p.taFri.map((d) => datoTekst(fraIso(d), false)).join(", ")}.`)}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  linjer.push("END:VCALENDAR");
  return linjer.map(brettLinje).join("\r\n") + "\r\n";
}
