// Hviletid-sjekk for turnus og skift: ren logikk, uten DOM.
// Alle tider regnes som norsk tid (Europe/Oslo), med sommertid.

// ---------------------------------------------------------------------------
// Regler som kan endres. Alle sjekket 2026-12-16.
// ---------------------------------------------------------------------------

/** Arbeidsmiljøloven § 10-8 første ledd: minst 11 timer sammenhengende arbeidsfri i løpet av 24 timer.
 *  https://lovdata.no/lov/2005-06-17-62/§10-8 (sjekket 2026-12-16) */
export const HVILE_DOGN_TIMER = 11;

/** § 10-8 tredje ledd: avtale med tillitsvalgte kan ikke gi kortere enn 8 timer i løpet av 24 timer
 *  (unntak: overtid eller utkalling for å unngå alvorlige driftsforstyrrelser).
 *  https://lovdata.no/lov/2005-06-17-62/§10-8 (sjekket 2026-12-16) */
export const HVILE_DOGN_AVTALE_MIN_TIMER = 8;

/** § 10-8 andre ledd: 35 timer sammenhengende arbeidsfri i løpet av sju dager.
 *  https://lovdata.no/lov/2005-06-17-62/§10-8 (sjekket 2026-12-16) */
export const HVILE_UKE_TIMER = 35;

/** § 10-8 tredje ledd: avtale kan ikke gi kortere enn 28 timer i løpet av sju dager.
 *  Arbeidstilsynet kaller dette «en absolutt grense».
 *  https://lovdata.no/lov/2005-06-17-62/§10-8 og
 *  https://www.arbeidstilsynet.no/arbeidstid-og-organisering/arbeidstid/ (sjekket 2026-12-16) */
export const HVILE_UKE_AVTALE_MIN_TIMER = 28;

/** § 10-10 første ledd: søndagsarbeid er arbeid fra kl. 18 dagen før til kl. 22 på søndagen
 *  (når mandag er neste virkedag). https://lovdata.no/lov/2005-06-17-62/§10-10 (sjekket 2026-12-16) */
export const SONDAG_START_KL_LORDAG = 18;
export const SONDAG_SLUTT_KL = 22;

/** § 10-8 fjerde ledd og Arbeidstilsynet: fri annenhver søndag; skriftlig avtale kan gi inntil tre søndager
 *  på rad, men i snitt fri annenhver søndag over 26 uker.
 *  https://www.arbeidstilsynet.no/arbeidstid-og-organisering/arbeidstid/sondagsarbeid/ (sjekket 2026-12-16) */
export const SONDAGER_PA_RAD_MED_AVTALE = 3;

/** Forskrift om sommertid § 2: sommertid fra kl. 02.00 siste søndag i mars til kl. 03.00 siste søndag i oktober.
 *  Normaltid i Norge er UTC+1, sommertid UTC+2.
 *  https://lovdata.no/forskrift/2007-12-14-1420 (sjekket 2026-12-16) */
export const SOMMERTID_START_KL = 2;
export const SOMMERTID_SLUTT_KL = 3;

/** Ikke en regel, bare en sjekk mot skrivefeil: en vakt lengre enn dette er nok feil skrevet. */
export const MAKS_VAKT_TIMER = 48;

const TIME = 3600_000;
const DAG = 24 * TIME;

// ---------------------------------------------------------------------------
// Norsk tid <-> UTC
// ---------------------------------------------------------------------------

function sisteSondag(aar, maaned0) {
  const siste = new Date(Date.UTC(aar, maaned0 + 1, 0));
  return siste.getUTCDate() - siste.getUTCDay();
}

/** Veggklokke i Oslo til UTC-millisekunder. Måned 1–12.
 *  Tider som ikke finnes (02–03 når sommertiden starter) leses som normaltid;
 *  tider som finnes to ganger (02–03 når den slutter) leses som sommertid. */
export function osloTilUtc(aar, maaned, dag, time = 0, minutt = 0) {
  const vegg = Date.UTC(aar, maaned - 1, dag, time, minutt); // ruller over dag, måned og år
  const a = new Date(vegg).getUTCFullYear();
  const start = Date.UTC(a, 2, sisteSondag(a, 2), SOMMERTID_START_KL + 1);
  const slutt = Date.UTC(a, 9, sisteSondag(a, 9), SOMMERTID_SLUTT_KL);
  const sommer = vegg >= start && vegg < slutt;
  return vegg - (sommer ? 2 : 1) * TIME;
}

/** UTC-millisekunder til veggklokke i Oslo: { aar, maaned (1–12), dag, time, minutt, ukedag (0 = søndag) }. */
export function utcTilOslo(ms) {
  const aar = new Date(ms + TIME).getUTCFullYear();
  // Sommertid starter og slutter kl. 01.00 UTC.
  const start = Date.UTC(aar, 2, sisteSondag(aar, 2), 1);
  const slutt = Date.UTC(aar, 9, sisteSondag(aar, 9), 1);
  const d = new Date(ms + (ms >= start && ms < slutt ? 2 : 1) * TIME);
  return {
    aar: d.getUTCFullYear(), maaned: d.getUTCMonth() + 1, dag: d.getUTCDate(),
    time: d.getUTCHours(), minutt: d.getUTCMinutes(), ukedag: d.getUTCDay(),
  };
}

const UKEDAGER = ["søn.", "man.", "tir.", "ons.", "tor.", "fre.", "lør."];
const to = (n) => String(n).padStart(2, "0");

export function visTid(ms) {
  const t = utcTilOslo(ms);
  return `${UKEDAGER[t.ukedag]} ${to(t.dag)}.${to(t.maaned)}.${t.aar} kl. ${to(t.time)}:${to(t.minutt)}`;
}

export function visDato(ms) {
  const t = utcTilOslo(ms);
  return `${to(t.dag)}.${to(t.maaned)}.${t.aar}`;
}

export function visTimer(ms) {
  const min = Math.round(ms / 60000);
  const t = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${t} t ${m} min` : `${t} t`;
}

// ---------------------------------------------------------------------------
// Innlesing
// ---------------------------------------------------------------------------

function gyldigDato(aar, maaned, dag) {
  if (maaned < 1 || maaned > 12 || dag < 1) return false;
  return dag <= new Date(Date.UTC(aar, maaned, 0)).getUTCDate();
}

const TOKEN = /(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2}(?!\d))|(\d{1,2})[:.](\d{2})(?!\d)/g;

/** Leser én vakt per linje. Godtar for eksempel
 *  «2026-01-05 07:30 15:30», «05.01.2026 22:00-07:30» (slutt før start = neste dag)
 *  og «05.01.2026 22:00; 06.01.2026 07:30». Fungerer også for CSV med komma, semikolon eller tab.
 *  Returnerer { vakter: [{ linje, start, slutt }], feil: [{ linje, melding }] }. */
export function lesVakter(tekst) {
  const vakter = [];
  const feil = [];
  String(tekst ?? "").split(/\r?\n/).forEach((rå, i) => {
    const linje = i + 1;
    const s = rå.trim();
    if (!s || s.startsWith("#") || !/\d/.test(s)) return; // tom linje, kommentar eller overskrift
    const tokens = [];
    for (const m of s.matchAll(TOKEN)) {
      if (m[1]) tokens.push({ type: "d", aar: +m[1], maaned: +m[2], dag: +m[3] });
      else if (m[4]) tokens.push({ type: "d", aar: m[6].length === 2 ? 2000 + +m[6] : +m[6], maaned: +m[5], dag: +m[4] });
      else tokens.push({ type: "t", time: +m[7], minutt: +m[8] });
    }
    const mønster = tokens.map((t) => t.type).join("");
    if (mønster !== "dtt" && mønster !== "dtdt") {
      feil.push({ linje, melding: "Fant ikke dato, starttid og sluttid. Skriv for eksempel 05.01.2026 07:30-15:30." });
      return;
    }
    const [d1, t1] = tokens;
    const d2 = mønster === "dtt" ? d1 : tokens[2];
    const t2 = tokens[mønster === "dtt" ? 2 : 3];
    for (const d of [d1, d2]) {
      if (!gyldigDato(d.aar, d.maaned, d.dag)) {
        feil.push({ linje, melding: `Datoen ${to(d.dag)}.${to(d.maaned)}.${d.aar} finnes ikke.` });
        return;
      }
    }
    if (t1.time > 23 || t1.minutt > 59 || t2.time > 24 || t2.minutt > 59 || (t2.time === 24 && t2.minutt > 0)) {
      feil.push({ linje, melding: "Klokkeslett må være mellom 00:00 og 23:59 (24:00 går an som sluttid)." });
      return;
    }
    const start = osloTilUtc(d1.aar, d1.maaned, d1.dag, t1.time, t1.minutt);
    let slutt = osloTilUtc(d2.aar, d2.maaned, d2.dag, t2.time, t2.minutt);
    if (mønster === "dtt" && slutt <= start) {
      slutt = osloTilUtc(d1.aar, d1.maaned, d1.dag + 1, t2.time, t2.minutt); // Date.UTC ruller over måned og år
    }
    if (slutt <= start) {
      feil.push({ linje, melding: "Vakten slutter før den starter." });
      return;
    }
    if (slutt - start > MAKS_VAKT_TIMER * TIME) {
      feil.push({ linje, melding: `Vakten er over ${MAKS_VAKT_TIMER} timer. Sjekk datoene.` });
      return;
    }
    vakter.push({ linje, start, slutt });
  });
  return { vakter, feil };
}

function lesIcsTid(verdi, param) {
  if (/VALUE=DATE(?!-)/i.test(param) || /^\d{8}$/.test(verdi)) return "heldag";
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z?)$/.exec(verdi);
  if (!m) return null;
  const [, aar, maaned, dag, time, minutt, , z] = m.map((x, i) => (i && i < 6 ? +x : x));
  if (!gyldigDato(aar, maaned, dag) || time > 23 || minutt > 59) return null;
  // shortcut: annen TZID enn Oslo leses som norsk tid; vaktplaner herfra bruker norsk tid.
  return z ? Date.UTC(aar, maaned - 1, dag, time, minutt) : osloTilUtc(aar, maaned, dag, time, minutt);
}

/** Leser vakter fra en .ics-kalenderfil (VEVENT med DTSTART og DTEND). «linje» er nummeret på hendelsen.
 *  Heldagshendelser hoppes over og telles i «heldag». */
export function lesIcs(tekst) {
  const vakter = [];
  const feil = [];
  let heldag = 0;
  const linjer = String(tekst ?? "").replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
  let hendelse = null;
  let nr = 0;
  for (const l of linjer) {
    if (/^BEGIN:VEVENT/i.test(l)) { hendelse = {}; nr++; continue; }
    if (!hendelse) continue;
    if (/^END:VEVENT/i.test(l)) {
      const { DTSTART: s, DTEND: e } = hendelse;
      if (s === "heldag" || e === "heldag") heldag++;
      else if (typeof s !== "number" || typeof e !== "number") feil.push({ linje: nr, melding: "Hendelsen mangler start eller slutt med klokkeslett." });
      else if (e <= s) feil.push({ linje: nr, melding: "Hendelsen slutter før den starter." });
      else if (e - s > MAKS_VAKT_TIMER * TIME) feil.push({ linje: nr, melding: `Hendelsen er over ${MAKS_VAKT_TIMER} timer.` });
      else vakter.push({ linje: nr, start: s, slutt: e });
      hendelse = null;
      continue;
    }
    const m = /^(DTSTART|DTEND)([^:]*):(.*)$/i.exec(l);
    if (m) hendelse[m[1].toUpperCase()] = lesIcsTid(m[3].trim(), m[2]);
  }
  return { vakter, feil, heldag };
}

// ---------------------------------------------------------------------------
// Sjekk
// ---------------------------------------------------------------------------

/** "ok": minst hovedregelen. "avtale": under hovedregelen, kan være lovlig med skriftlig avtale.
 *  "grense": under det en avtale med tillitsvalgte kan gi. */
export function vurder(ms, hovedregelTimer, avtaleMinTimer) {
  if (ms >= hovedregelTimer * TIME) return "ok";
  if (ms >= avtaleMinTimer * TIME) return "avtale";
  return "grense";
}

/** Sjekker vaktene mot arbeidsmiljøloven § 10-8. ukestart: 0 = søndag, 1 = mandag … 6 = lørdag
 *  (loven sier «sju dager», men ikke hvilken dag perioden starter). */
export function sjekkTurnus(vakterInn, { ukestart = 1 } = {}) {
  const vakter = [...(vakterInn ?? [])].sort((a, b) => a.start - b.start);
  const feil = [];
  for (let i = 1; i < vakter.length; i++) {
    if (vakter[i].start < vakter[i - 1].slutt) {
      feil.push({ linje: vakter[i].linje, melding: `Vakten overlapper vakten på linje ${vakter[i - 1].linje}.` });
    }
  }
  const tom = { vakter, feil, hviler: [], langeVakter: [], uker: [], sondager: [], antall: { kortHvile: 0, underAvtaleGrense: 0, ukerUnder: 0, langeVakter: 0, sondagerPaRad: 0 } };
  if (feil.length || vakter.length === 0) return tom;

  // Vakter som henger sammen (en slutter når neste starter) er én arbeidsperiode uten hvile mellom.
  const perioder = [];
  for (const v of vakter) {
    const forrige = perioder.at(-1);
    if (forrige && v.start === forrige.slutt) forrige.slutt = v.slutt;
    else perioder.push({ ...v });
  }

  // Daglig hvile: hver friperiode mellom to perioder.
  const hviler = [];
  for (let i = 1; i < perioder.length; i++) {
    const varighet = perioder[i].start - perioder[i - 1].slutt;
    hviler.push({ fra: perioder[i - 1].slutt, til: perioder[i].start, varighet, vurdering: vurder(varighet, HVILE_DOGN_TIMER, HVILE_DOGN_AVTALE_MIN_TIMER) });
  }
  // Kompenserende hvile (Arbeidstilsynet): time for time, senest etter neste arbeidsperiode.
  hviler.forEach((h, i) => {
    if (h.vurdering === "ok") return;
    const trengs = HVILE_DOGN_TIMER * TIME + (HVILE_DOGN_TIMER * TIME - h.varighet);
    const neste = hviler[i + 1];
    h.kompensasjon = { trengs, neste: neste ? neste.varighet : null, ok: neste ? neste.varighet >= trengs : null };
    h.nesteOgsaKort = Boolean(neste && neste.vurdering !== "ok");
  });

  // En vakt over 13 timer gir mindre enn 11 timer fri i de 24 timene fra vaktstart.
  const langeVakter = perioder
    .map((v) => ({ ...v, fri: DAG - (v.slutt - v.start) }))
    .filter((v) => v.fri < HVILE_DOGN_TIMER * TIME)
    .map((v) => ({ ...v, vurdering: vurder(Math.max(0, v.fri), HVILE_DOGN_TIMER, HVILE_DOGN_AVTALE_MIN_TIMER) }));

  // Ukentlig hvile: lengste sammenhengende fri i hver sjudagersperiode.
  const forste = perioder[0].start;
  const siste = Math.max(...perioder.map((v) => v.slutt));
  const f = utcTilOslo(forste);
  let dag = f.dag - ((f.ukedag - ukestart + 7) % 7);
  const uker = [];
  for (;;) {
    const ps = osloTilUtc(f.aar, f.maaned, dag);
    if (ps >= siste) break;
    const pe = osloTilUtc(f.aar, f.maaned, dag + 7);
    let lengst = { fra: ps, til: ps };
    let fritFra = ps;
    const fri = (til) => { if (til - fritFra > lengst.til - lengst.fra) lengst = { fra: fritFra, til }; };
    for (const v of perioder) {
      if (v.slutt <= ps || v.start >= pe) continue;
      fri(Math.max(v.start, ps));
      fritFra = Math.max(fritFra, Math.min(v.slutt, pe));
    }
    fri(pe);
    const lengstFri = lengst.til - lengst.fra;
    // delvis: den lengste friperioden bruker tid før første eller etter siste vakt, som vi ikke vet noe om.
    uker.push({ fra: ps, til: pe, lengstFri, delvis: lengst.fra < forste || lengst.til > siste, vurdering: vurder(lengstFri, HVILE_UKE_TIMER, HVILE_UKE_AVTALE_MIN_TIMER) });
    dag += 7;
  }

  // Søndager (§ 10-10): arbeid fra lørdag kl. 18 til søndag kl. 22. Helligdager er ikke med.
  const sondager = [];
  let s = f.dag - f.ukedag; // søndagen på eller før første vakt
  for (;;) {
    const fra = osloTilUtc(f.aar, f.maaned, s - 1, SONDAG_START_KL_LORDAG);
    const til = osloTilUtc(f.aar, f.maaned, s, SONDAG_SLUTT_KL);
    if (fra >= siste) break;
    if (til > forste) {
      const jobbet = perioder.some((v) => v.start < til && v.slutt > fra);
      const forrige = sondager.at(-1);
      const paRad = jobbet ? (forrige?.jobbet ? forrige.paRad + 1 : 1) : 0;
      const vurdering = paRad > SONDAGER_PA_RAD_MED_AVTALE ? "grense" : paRad >= 2 ? "avtale" : "ok";
      sondager.push({ dato: osloTilUtc(f.aar, f.maaned, s, 12), jobbet, paRad, vurdering });
    }
    s += 7;
  }

  return {
    vakter, feil, hviler, langeVakter, uker, sondager,
    antall: {
      kortHvile: hviler.filter((h) => h.vurdering !== "ok").length,
      underAvtaleGrense: hviler.filter((h) => h.vurdering === "grense").length,
      ukerUnder: uker.filter((u) => u.vurdering !== "ok").length,
      langeVakter: langeVakter.length,
      sondagerPaRad: sondager.filter((x) => x.vurdering !== "ok").length,
    },
  };
}

// ---------------------------------------------------------------------------
// Tekst
// ---------------------------------------------------------------------------

const VURDERING_TEKST = {
  avtale: "under hovedregelen, kan være lovlig bare med skriftlig avtale",
  grense: "under det en avtale med tillitsvalgte kan gi",
};

/** Kort sammendrag i ren tekst, til tillitsvalgt eller verneombud. */
export function lagSammendrag(r) {
  if (!r?.vakter?.length || r.feil?.length) return "";
  const l = [];
  const forste = r.vakter[0].start;
  const siste = Math.max(...r.vakter.map((v) => v.slutt));
  l.push("Sjekk av vaktplan mot arbeidsmiljøloven § 10-8 (regler sjekket 2026-12-16)");
  l.push(`Periode: ${visDato(forste)}–${visDato(siste)}, ${r.vakter.length} vakter.`);
  l.push("");
  l.push(`Hvile mellom vakter under ${HVILE_DOGN_TIMER} timer: ${r.antall.kortHvile}` +
    (r.antall.underAvtaleGrense ? ` (av dem under ${HVILE_DOGN_AVTALE_MIN_TIMER} timer: ${r.antall.underAvtaleGrense})` : ""));
  for (const h of r.hviler.filter((x) => x.vurdering !== "ok")) {
    let t = `- ${visTid(h.fra)} til ${visTid(h.til)}: ${visTimer(h.varighet)} fri (${VURDERING_TEKST[h.vurdering]})`;
    if (h.kompensasjon?.ok === false) t += `. Neste friperiode er ${visTimer(h.kompensasjon.neste)}, kompenserende hvile ville krevd minst ${visTimer(h.kompensasjon.trengs)}`;
    l.push(t + ".");
  }
  if (r.langeVakter.length) {
    l.push("");
    l.push(`Vakter over ${24 - HVILE_DOGN_TIMER} timer (mindre enn ${HVILE_DOGN_TIMER} timer fri i døgnet fra vaktstart): ${r.langeVakter.length}`);
    for (const v of r.langeVakter) l.push(`- ${visTid(v.start)} til ${visTid(v.slutt)}: ${visTimer(v.slutt - v.start)}.`);
  }
  l.push("");
  l.push(`Sjudagersperioder med under ${HVILE_UKE_TIMER} timer sammenhengende fri: ${r.antall.ukerUnder} av ${r.uker.length}`);
  for (const u of r.uker.filter((x) => x.vurdering !== "ok")) {
    l.push(`- ${visDato(u.fra)}–${visDato(u.til - 1)}: lengste fri ${visTimer(u.lengstFri)} (${VURDERING_TEKST[u.vurdering]}).`);
  }
  const jobbet = r.sondager.filter((x) => x.jobbet).length;
  l.push("");
  l.push(`Søndager med arbeid (lørdag kl. 18 til søndag kl. 22): ${jobbet} av ${r.sondager.length}.`);
  for (const x of r.sondager.filter((x) => x.paRad >= 2)) {
    l.push(`- Søndag ${visDato(x.dato)}: ${x.paRad}. søndag på rad med arbeid (${x.vurdering === "grense" ? `flere enn ${SONDAGER_PA_RAD_MED_AVTALE} på rad, mer enn en avtale kan gi` : "hovedregelen er fri søndagen etter, avtale kan gi noe annet"}).`);
  }
  l.push("");
  l.push("Tariffavtaler og skriftlige avtaler med tillitsvalgte kan gi andre regler. Dette er en sjekk mot lovens hovedregler, ikke en juridisk vurdering.");
  l.push("Lovtekst: https://lovdata.no/lov/2005-06-17-62/§10-8");
  return l.join("\n");
}

/** Vakter som tekst, én per linje, i formatet lesVakter leser (brukes når en .ics-fil leses inn). */
export function vakterSomTekst(vakter) {
  const f = (ms) => {
    const t = utcTilOslo(ms);
    return `${to(t.dag)}.${to(t.maaned)}.${t.aar} ${to(t.time)}:${to(t.minutt)}`;
  };
  return [...vakter].sort((a, b) => a.start - b.start).map((v) => `${f(v.start)} - ${f(v.slutt)}`).join("\n");
}
