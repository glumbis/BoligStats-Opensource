// Samværskalender: gjør en samværsordning om til en kalender med netter, ferier, røde dager og en .ics-fil.
// Ren modul uten DOM. Alt regnes i brukerens nettleser.

// ---------------------------------------------------------------------------
// Regler og tall som kan endres. Alle sjekket 2026-12-16.
// ---------------------------------------------------------------------------

export const SJEKKET = "2026-12-16";

export const KILDER = {
  // Barneloven § 43: «vanleg samværsrett» = en ettermiddag i uka med overnatting, annenhver helg,
  // til sammen tre uker i sommerferien og annenhver høst-, jule-, vinter- og påskeferie. Sjekket 2026-12-16.
  vanligSamvaer: "https://lovdata.no/lov/1981-04-08-7/§43",
  // Barneloven § 36: foreldrene kan avtale at barnet bor fast hos begge (delt bosted) eller hos én. Sjekket 2026-12-16.
  bosted: "https://lovdata.no/lov/1981-04-08-7/§36",
  // Barneloven § 48: avgjørelser om bosted og samvær skal først og fremst rette seg etter det som er best for barnet. Sjekket 2026-12-16.
  barnetsBeste: "https://lovdata.no/lov/1981-04-08-7/§48",
  // Forskrift om fastsetjing og endring av fostringstilskot og barnebidrag § 9: samværsklasser etter netter i snitt per måned. Sjekket 2026-12-16.
  samvaersklasser: "https://lovdata.no/dokument/SF/forskrift/2003-01-15-123",
  // NAV om barnebidrag og samværskalkulatoren som avgjør klassen. Sjekket 2026-12-16.
  nav: "https://www.nav.no/barnebidrag",
  // Helligdagsfredloven § 2: helligdagene og hvordan påsken regnes. Sjekket 2026-12-16.
  helligdager: "https://lovdata.no/lov/1995-02-24-12/§2",
  // Lov om 1. og 17. mai som høgtidsdager § 1. Sjekket 2026-12-16.
  hoytidsdager: "https://lovdata.no/dokument/NL/lov/1947-04-26-1",
  // Opplæringslova § 14-1: kommunen gir forskrift om skole- og feriedager (skolerute). Sjekket 2026-12-16.
  skolerute: "https://lovdata.no/lov/2023-06-09-30/§14-1",
};

// Barneloven § 43 andre ledd: «til saman tre veker i sommarferien» ved vanlig samværsrett.
export const VANLIG_SOMMER_NETTER = 21;

// Forskrift 2003-01-15-123 § 9: klasse etter samværsnetter i gjennomsnitt per måned.
export const SAMVAERSKLASSER = [
  { klasse: 1, fra: 2, til: 3 },
  { klasse: 2, fra: 4, til: 8 },
  { klasse: 3, fra: 9, til: 13 },
  { klasse: 4, fra: 14, til: 15 },
];

// Lengste kalender verktøyet lager: tre år, så siden holder seg rask og lesbar.
export const MAKS_DAGER = 3 * 366;

export const ORDNINGER = {
  vanlig: "Vanlig samværsrett (barneloven § 43): annenhver helg og én kveld i uka med overnatting",
  annenhverUke: "Annenhver uke (7–7)",
  "2-2-5-5": "2-2-5-5: faste ukedager og annenhver helg",
  "2-2-3": "2-2-3: skifter hver annen eller tredje dag",
};

export const HELG = {
  "fre-son": "Fredag til søndag (2 netter)",
  "fre-man": "Fredag til mandag morgen (3 netter)",
};

export const UKEDAGER = ["mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag", "søndag"];
export const MAANEDER = ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"];

// ---------------------------------------------------------------------------
// Datoer som heltall: dager siden 1970-01-01 (UTC), så sommertid aldri flytter en dag.
// ---------------------------------------------------------------------------

const DAG_MS = 86400000;

export function tilDag(iso) {
  if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [a, m, d] = iso.split("-").map(Number);
  const ms = Date.UTC(a, m - 1, d);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== a || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null; // 2027-02-30 o.l.
  return ms / DAG_MS;
}

export function fraDag(dn) {
  return new Date(dn * DAG_MS).toISOString().slice(0, 10);
}

export const mod = (a, n) => ((a % n) + n) % n;

// 0 = mandag … 6 = søndag. 1970-01-01 var en torsdag.
export const ukedag = (dn) => mod(dn + 3, 7);
export const mandagI = (dn) => dn - ukedag(dn);

export function formatDato(dn) {
  const d = new Date(dn * DAG_MS);
  return `${d.getUTCDate()}. ${MAANEDER[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function kortDato(dn) {
  const d = new Date(dn * DAG_MS);
  return `${d.getUTCDate()}.${d.getUTCMonth() + 1}.${d.getUTCFullYear()}`;
}

// ---------------------------------------------------------------------------
// Røde dager
// ---------------------------------------------------------------------------

// Første påskedag: første søndag etter første fullmåne på eller etter 21. mars (helligdagsfredloven § 2 e),
// regnet med den gregorianske påskeformelen (Meeus/Jones/Butcher).
export function paaskedag(aar) {
  const a = aar % 19, b = Math.floor(aar / 100), c = aar % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const maaned = Math.floor((h + l - 7 * m + 114) / 31), dag = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(aar, maaned - 1, dag) / DAG_MS;
}

// Røde dager som ikke er vanlige søndager: helligdagsfredloven § 2 og lov om 1. og 17. mai § 1.
export function rodeDager(aar) {
  const p = paaskedag(aar);
  const fast = (m, d) => Date.UTC(aar, m - 1, d) / DAG_MS;
  return [
    { dag: fast(1, 1), navn: "1. nyttårsdag" },
    { dag: p - 3, navn: "Skjærtorsdag" },
    { dag: p - 2, navn: "Langfredag" },
    { dag: p, navn: "1. påskedag" },
    { dag: p + 1, navn: "2. påskedag" },
    { dag: fast(5, 1), navn: "1. mai" },
    { dag: fast(5, 17), navn: "17. mai" },
    { dag: p + 39, navn: "Kristi himmelfartsdag" },
    { dag: p + 49, navn: "1. pinsedag" },
    { dag: p + 50, navn: "2. pinsedag" },
    { dag: fast(12, 25), navn: "1. juledag" },
    { dag: fast(12, 26), navn: "2. juledag" },
  ].sort((x, y) => x.dag - y.dag);
}

// ---------------------------------------------------------------------------
// Ordningen: hvem har barnet natten som starter dag dn? 1 = forelder 1, 2 = forelder 2.
// «Uke A» er uka (mandag–søndag) som inneholder startdatoen: da har forelder 2 helgen.
// ---------------------------------------------------------------------------

export function regelNatt(dn, o) {
  const w = ukedag(dn);
  const ukeA = mod((mandagI(dn) - mandagI(o.start)) / 7, 2) === 0;
  switch (o.ordning) {
    case "vanlig": {
      const helg = o.helg === "fre-man" ? [4, 5, 6] : [4, 5];
      if (ukeA && helg.includes(w)) return 2;
      return w === o.midtuke ? 2 : 1;
    }
    case "annenhverUke":
      return mod(Math.floor((dn - o.start) / 7), 2) === 0 ? 2 : 1;
    case "2-2-5-5":
      if (w <= 1) return 1;
      if (w <= 3) return 2;
      return ukeA ? 2 : 1;
    case "2-2-3":
      if (w <= 1 || w >= 4) return ukeA ? 2 : 1;
      return ukeA ? 1 : 2;
    default:
      throw new Error(`Ukjent ordning: ${o.ordning}`);
  }
}

// ---------------------------------------------------------------------------
// Hele kalenderen
// ---------------------------------------------------------------------------

function rensNavn(n, standard) {
  const s = typeof n === "string" ? n.trim().replace(/\s+/g, " ").slice(0, 40) : "";
  return s || standard;
}

// input: { fra, til, ordning, start, helg, midtuke (0–6 eller -1), navn: [f1, f2], perioder: [{ navn, fra, til, hos }] }
// Datoer er "ÅÅÅÅ-MM-DD". I en periode er «til» dagen barnet drar (byttedagen), så natten før er den siste.
export function lagKalender(input = {}) {
  const feil = [];
  const advarsler = [];
  const fra = tilDag(input.fra);
  const til = tilDag(input.til);
  const start = tilDag(input.start);
  if (fra === null) feil.push("Skriv inn en gyldig første dag for kalenderen.");
  if (til === null) feil.push("Skriv inn en gyldig siste dag for kalenderen.");
  if (fra !== null && til !== null) {
    if (til < fra) feil.push("Siste dag kan ikke være før første dag.");
    else if (til - fra + 1 > MAKS_DAGER) feil.push(`Kalenderen kan være høyst ${MAKS_DAGER} dager (tre år).`);
  }
  if (start === null) feil.push("Skriv inn en gyldig startdato for ordningen.");
  if (!Object.hasOwn(ORDNINGER, input.ordning ?? "")) feil.push("Velg en ordning.");
  const helg = input.helg ?? "fre-son";
  if (!Object.hasOwn(HELG, helg)) feil.push("Velg hvilke netter helgen har.");
  const midtuke = input.midtuke == null || input.midtuke === "" /* null ville ellers blitt 0 = mandag */ ? -1 : Number(input.midtuke);
  if (!Number.isInteger(midtuke) || midtuke < -1 || midtuke > 3) feil.push("Kvelden i uka må være mandag–torsdag eller ingen.");
  if (feil.length) return { feil, advarsler };

  const navn = [rensNavn(input.navn?.[0], "Forelder 1"), rensNavn(input.navn?.[1], "Forelder 2")];
  if (navn[0] === navn[1]) navn[1] += " (2)";
  const o = { ordning: input.ordning, start, helg, midtuke };
  const dager = til - fra + 1;
  const netter = [];
  for (let i = 0; i < dager; i++) netter.push({ dag: fra + i, hos: regelNatt(fra + i, o), kilde: null });

  // Ferier og andre perioder går foran den faste ordningen. En senere periode går foran en tidligere.
  const perioder = [];
  const satt = new Map(); // natt-indeks -> periodenavn
  (input.perioder ?? []).forEach((p, nr) => {
    const pNavn = rensNavn(p?.navn, `Periode ${nr + 1}`);
    if (!p?.fra && !p?.til) return; // tom rad
    const pf = tilDag(p.fra), pt = tilDag(p.til);
    if (pf === null || pt === null) return advarsler.push(`${pNavn}: mangler en gyldig dato og er ikke tatt med.`);
    if (pt <= pf) return advarsler.push(`${pNavn}: dagen barnet drar må være etter dagen barnet kommer. Perioden er ikke tatt med.`);
    if (p.hos !== 1 && p.hos !== 2) return advarsler.push(`${pNavn}: velg hvem barnet er hos. Perioden er ikke tatt med.`);
    const a = Math.max(pf, fra), b = Math.min(pt - 1, til);
    if (a > b) return advarsler.push(`${pNavn}: ligger utenfor kalenderen og er ikke tatt med.`);
    if (pf < fra || pt - 1 > til) advarsler.push(`${pNavn}: går utenfor kalenderen. Bare dagene inne i kalenderen er tatt med.`);
    const overlapper = new Set();
    for (let d = a; d <= b; d++) {
      const i = d - fra;
      if (satt.has(i)) overlapper.add(satt.get(i));
      satt.set(i, pNavn);
      netter[i] = { dag: d, hos: p.hos, kilde: pNavn, pnr: perioder.length };
    }
    for (const eldre of overlapper) advarsler.push(`${pNavn} overlapper ${eldre}. ${pNavn} gjelder der de overlapper.`);
    perioder.push({ navn: pNavn, fra: pf, til: pt, hos: p.hos, netter: 0 });
  });
  for (const n of netter) if (n.pnr !== undefined) perioder[n.pnr].netter++; // etter at senere perioder har tatt sine netter

  // Blokker: netter på rad hos samme forelder fra samme kilde. Én blokk = én hendelse i kalenderfilen.
  const blokker = [];
  for (const n of netter) {
    const siste = blokker[blokker.length - 1];
    if (siste && siste.hos === n.hos && siste.kilde === n.kilde) siste.til = n.dag + 1;
    else blokker.push({ fra: n.dag, til: n.dag + 1, hos: n.hos, kilde: n.kilde });
  }

  let bytter = 0;
  for (let i = 1; i < netter.length; i++) if (netter[i].hos !== netter[i - 1].hos) bytter++;

  const sum = [0, 0];
  const perMaaned = [];
  for (const n of netter) {
    sum[n.hos - 1]++;
    const d = new Date(n.dag * DAG_MS);
    const nokkel = fraDag(n.dag).slice(0, 7);
    let m = perMaaned[perMaaned.length - 1];
    if (!m || m.maaned !== nokkel) {
      m = { maaned: nokkel, navn: `${MAANEDER[d.getUTCMonth()]} ${d.getUTCFullYear()}`, netter: [0, 0] };
      perMaaned.push(m);
    }
    m.netter[n.hos - 1]++;
  }
  const andel = sum.map((s) => Math.round((s / dager) * 1000) / 10);

  const roede = [];
  for (let aar = new Date(fra * DAG_MS).getUTCFullYear(); aar <= new Date(til * DAG_MS).getUTCFullYear(); aar++) {
    for (const r of rodeDager(aar)) if (r.dag >= fra && r.dag <= til) roede.push(r);
  }

  const res = { feil, advarsler, navn, fra, til, dager, ordning: o.ordning, helg, midtuke, start, netter, blokker, perioder, bytter, sum, andel, perMaaned, roede };
  res.samvaersklasse = samvaersklasse(res);
  if (dager < 365) advarsler.push("Kalenderen er kortere enn ett år. NAV ser på samværet over et helt år, så snittet per måned er bare et grovt anslag.");
  return res;
}

// Klassen for den forelderen som har færrest netter, regnet som snitt per måned over perioden.
export function samvaersklasse({ sum, dager }) {
  const hvem = sum[1] <= sum[0] ? 2 : 1;
  const snitt = (sum[hvem - 1] / dager) * (365.25 / 12);
  const avrundet = Math.round(snitt);
  const k = SAMVAERSKLASSER.find((x) => avrundet >= x.fra && avrundet <= x.til);
  return { hvem, snitt: Math.round(snitt * 10) / 10, avrundet, klasse: k ? k.klasse : avrundet < 2 ? 0 : null };
}

// Netter i perioder som heter noe med «sommer», hos den som har samvær (forelder 2).
// Ved vanlig samværsrett kan det sammenlignes med tre uker (VANLIG_SOMMER_NETTER).
export function sommerNetter(r) {
  return r.netter.filter((n) => n.hos === 2 && n.kilde && /sommer/i.test(n.kilde)).length;
}

// ---------------------------------------------------------------------------
// Tekst og kalenderfil
// ---------------------------------------------------------------------------

export function ordningTekst(r) {
  const [, f2] = r.navn;
  switch (r.ordning) {
    case "vanlig": {
      const helg = r.helg === "fre-man" ? "fredag til mandag morgen" : "fredag til søndag";
      const kveld = r.midtuke >= 0 ? ` og hver ${UKEDAGER[r.midtuke]} med overnatting` : "";
      return `Vanlig samværsrett etter barneloven § 43: ${f2} har barnet annenhver helg fra ${helg}${kveld}. Første helg er i uka som starter ${formatDato(mandagI(r.start))}.`;
    }
    case "annenhverUke":
      return `Annenhver uke (7–7). Byttedag er ${UKEDAGER[ukedag(r.start)]}. ${f2} har den første uka fra ${formatDato(r.start)}.`;
    case "2-2-5-5":
      return `2-2-5-5: ${r.navn[0]} har alltid mandag og tirsdag, ${f2} har alltid onsdag og torsdag, og helgene (fredag–søndag) veksler. ${f2} har den første helgen, i uka som starter ${formatDato(mandagI(r.start))}.`;
    case "2-2-3":
      return `2-2-3: barnet bytter hjem etter to, to og tre netter, og hver uke er speilvendt av uka før. ${f2} har mandag, tirsdag og helgen i uka som starter ${formatDato(mandagI(r.start))}.`;
    default:
      return "";
  }
}

export function lagTekst(r) {
  const [f1, f2] = r.navn;
  const linjer = [
    `Samværskalender ${formatDato(r.fra)} – ${formatDato(r.til)}`,
    "",
    `Ordning: ${ordningTekst(r)}`,
    "",
    `Netter i perioden (${r.dager}):`,
    `- ${f1}: ${r.sum[0]} netter (${r.andel[0].toLocaleString("nb-NO")} %)`,
    `- ${f2}: ${r.sum[1]} netter (${r.andel[1].toLocaleString("nb-NO")} %)`,
    `- Barnet bytter hjem ${r.bytter} ganger.`,
  ];
  if (r.perioder.length) {
    linjer.push("", "Ferier og andre perioder (går foran den faste ordningen):");
    for (const p of r.perioder) linjer.push(`- ${p.navn}: hos ${r.navn[p.hos - 1]} fra ${kortDato(p.fra)} til ${kortDato(p.til)} (${p.netter} netter)`);
  }
  linjer.push("", "Netter per måned:");
  for (const m of r.perMaaned) linjer.push(`- ${m.navn}: ${f1} ${m.netter[0]}, ${f2} ${m.netter[1]}`);
  linjer.push(
    "",
    "Laget med Samværskalenderen, et gratis verktøy fra BoligStats (https://boligstats.no). Kalenderen er et hjelpemiddel og ikke en bindende avtale.",
  );
  return linjer.join("\n");
}

const icsTekst = (s) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const icsDato = (dn) => fraDag(dn).replace(/-/g, "");

// RFC 5545 3.1: linjer over 75 byte brettes med CRLF og ett mellomrom. Bretter aldri midt i et tegn.
export function brett(linje) {
  const enc = new TextEncoder();
  const ut = [];
  let del = "", bytes = 0, grense = 75;
  for (const tegn of linje) {
    const b = enc.encode(tegn).length;
    if (bytes + b > grense) {
      ut.push(del);
      del = "";
      bytes = 0;
      grense = 74; // fortsettelseslinjen starter med et mellomrom
    }
    del += tegn;
    bytes += b;
  }
  ut.push(del);
  return ut.join("\r\n ");
}

// hvem: 0 = begge, 1 eller 2 = bare den forelderens dager. naa: Date for DTSTAMP (kan settes i tester).
export function lagIcs(r, hvem = 0, naa = new Date()) {
  const stempel = naa.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const linjer = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BoligStats Open//Samvaerskalender//NB",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsTekst("Samværskalender")}`,
  ];
  r.blokker.forEach((b, i) => {
    if (hvem && b.hos !== hvem) return;
    const neste = r.blokker[i + 1];
    const bytte = neste && neste.hos !== b.hos ? ` ${formatDato(b.til)} er byttedag.` : "";
    const navn = r.navn[b.hos - 1];
    linjer.push(
      "BEGIN:VEVENT",
      `UID:samvaer-${icsDato(r.fra)}-${icsDato(b.fra)}-${b.hos}@boligstats-open`,
      `DTSTAMP:${stempel}`,
      `DTSTART;VALUE=DATE:${icsDato(b.fra)}`,
      `DTEND;VALUE=DATE:${icsDato(b.til)}`,
      `SUMMARY:${icsTekst(`Hos ${navn}${b.kilde ? ` (${b.kilde})` : ""}`)}`,
      `DESCRIPTION:${icsTekst(`Barnet sover hos ${navn} fra ${formatDato(b.fra)}. Siste natt der er natten før ${formatDato(b.til)}.${bytte}`)}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  });
  linjer.push("END:VCALENDAR");
  return linjer.map(brett).join("\r\n") + "\r\n";
}
