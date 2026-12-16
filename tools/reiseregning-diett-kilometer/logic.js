// Reiseregning med diett og kilometergodtgjørelse: all regning, ingen DOM.
// Alle satser og regler står her øverst, med kilde og datoen de ble sjekket.

// Statens satser for reiser i Norge (særavtalen om reise og kost innenlands, gjelder 1.1.2026–31.12.2027).
// Satsene forhandles hvert år (§ 15). Vi fant ikke satsene for 2027 da dette ble sjekket.
// Kilde: https://www.regjeringen.no/contentassets/2baeb58f246849a1ba137bbeb7f20732/no/pdfs/saeravtale-reise-i-norge.pdf
// (§ 6, § 7, § 9 og § 10), sjekket 2026-12-16.
export const STATENS_SATSER = {
  2026: {
    km: { bil: 5.30, mcTung: 2.95, mcLett: 2.00, bat: 7.50, snoscooter: 10.00 },
    passasjer: 1.00,  // § 6 nr. 3 c, per km per passasjer
    skogsvei: 1.00,   // § 6 nr. 3 a, per km
    tilhenger: 1.00,  // § 6 nr. 3 b, per km
    kostOvernatting: 1012, // § 9 nr. 1 a: over 12 timer med overnatting
    kost6til12: 397,       // § 9 nr. 1 b: fra og med 6 til og med 12 timer
    kostOver12: 736,       // § 9 nr. 1 c: over 12 timer uten overnatting
    nattillegg: 452,       // § 10 nr. 2: ulegitimert nattillegg per døgn
    minKmOver: 15,         // § 9 nr. 1: reise "over 15 km"
  },
};

// Skatteetatens skattefrie (trekkfrie) satser, fra Skattedirektoratets satsforskrift.
// 2026: https://www.skatteetaten.no/bedrift-og-organisasjon/arbeidsgiver/a-meldingen/siste-fra-a-ordningen/forskuddssatser-2026/
// 2027: https://lovdata.no/dokument/LTI/forskrift/2026-11-18-2405 (satsforskriften 2027 §§ 2–4)
// Begge sjekket 2026-12-16.
export const SKATTEFRIE_SATSER = {
  2026: {
    km: { bil: 3.50, mcTung: 2.95, mcLett: 2.00, bat: 7.50, snoscooter: 10.00 },
    passasjer: 1.00, skogsvei: 1.00, tilhenger: 1.00,
    losji: { hotell: 693, pensjonat: 400, privat: 107 },
    kost6til12: 200, kostOver12: 400,
    nattillegg: 452,
    minKmFraOgMed: 15, // satsforskriften § 3: dagsreiser "på minst 15 km"
  },
  2027: {
    km: { bil: 3.50, mcTung: 2.95, mcLett: 2.00, bat: 7.50, snoscooter: 10.00 },
    passasjer: 1.00, skogsvei: 1.00, tilhenger: 1.00,
    losji: { hotell: 712, pensjonat: 400, privat: 110 },
    kost6til12: 200, kostOver12: 400,
    nattillegg: 452,
    minKmFraOgMed: 15,
  },
};

// Måltidstrekk: 20 % frokost, 30 % lunsj, 50 % middag. Særavtalen § 9 nr. 1 og satsforskriften §§ 2–3
// (der skal trekket rundes til nærmeste hele krone). Sjekket 2026-12-16.
export const MALTIDSTREKK = { frokost: 0.2, lunsj: 0.3, middag: 0.5 };

// Påbegynt døgn: Skatteetaten teller 1 døgn og 6 timer som 2 døgn, 1 døgn og under 6 timer som 1 døgn.
// https://www.skatteetaten.no/bedrift-og-organisasjon/arbeidsgiver/a-meldingen/veiledning/lonn-og-ytelser/oversikt-over-lonn-og-andre-ytelser/trekkfri-godtgjorelse-til-kost-pa-reise-med-overnatting
// Sjekket 2026-12-16.
export const MIN_TIMER = 6;

export const KJORETOY = {
  bil: "Bil (også elbil)",
  mcTung: "Motorsykkel over 125 cm³",
  mcLett: "Moped, motorsykkel til og med 125 cm³ og andre motoriserte",
  bat: "Båt med motor",
  snoscooter: "Snøscooter eller ATV",
};

export const LOSJI = {
  hotell: "Hotell",
  pensjonat: "Pensjonat, brakke eller hybel uten kokemulighet",
  privat: "Hybel med kokemulighet eller privat",
};

const TIME = 3600 * 1000;
const rund = (x) => Math.round(x * 100) / 100;

/** Les "ÅÅÅÅ-MM-DDTHH:MM" som veggklokketid. Gir millisekunder eller null. */
export function lesTid(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(s ?? ""));
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number);
  // shortcut: regner veggklokketid som UTC, så sommertid gir ikke en time ekstra eller mindre; godt nok for reiseregning.
  const t = Date.UTC(y, mo - 1, d, h, mi);
  const dt = new Date(t);
  if (dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d || h > 23 || mi > 59) return null;
  return t;
}

/** "ÅÅÅÅ-MM-DD" som dato. Gir millisekunder eller null. */
export function lesDato(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(s ?? "")) ? lesTid(s + "T00:00") : null;
}

export function visTid(t) {
  const d = new Date(t);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}.${d.getUTCFullYear()} kl. ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

export function visDato(t) {
  return visTid(t).slice(0, 10);
}

/**
 * Deler reisen i døgn på 24 timer regnet fra avreise (særavtalen § 2 nr. 3), og en rest.
 * Gir [{ start, timer, helt }] eller { feil }.
 */
export function delIDogn(avreise, hjemkomst) {
  const a = lesTid(avreise), b = lesTid(hjemkomst);
  if (a === null) return { feil: "Skriv inn dato og klokkeslett for avreise." };
  if (b === null) return { feil: "Skriv inn dato og klokkeslett for hjemkomst." };
  if (b <= a) return { feil: "Hjemkomsten må være etter avreisen." };
  const timer = (b - a) / TIME;
  if (timer > 28 * 24) return { feil: "Reisen er lengre enn 28 døgn. Da gjelder andre regler (særavtalen § 1 nr. 2)." };
  const perioder = [];
  let t = a;
  while (b - t >= 24 * TIME) {
    perioder.push({ start: t, timer: 24, helt: true });
    t += 24 * TIME;
  }
  if (b > t) perioder.push({ start: t, timer: (b - t) / TIME, helt: false });
  return perioder;
}

function satser(ordning, ar) {
  const tabell = ordning === "stat" ? STATENS_SATSER : SKATTEFRIE_SATSER;
  return tabell[ar] ?? null;
}

export function kjenteAr(ordning) {
  return Object.keys(ordning === "stat" ? STATENS_SATSER : SKATTEFRIE_SATSER).map(Number);
}

// Statens sats for én periode (særavtalen § 9 nr. 1 a–d). En rest etter hele døgn får b eller c (bokstav d).
function statensSats(s, p, overnatting, flerePerioder) {
  if (overnatting && p.timer > 12 && (p.helt || !flerePerioder)) return { sats: s.kostOvernatting, regel: "over 12 timer med overnatting" };
  if (p.timer > 12) return { sats: s.kostOver12, regel: "over 12 timer uten overnatting" };
  if (p.timer >= MIN_TIMER) return { sats: s.kost6til12, regel: "6 til 12 timer" };
  return { sats: 0, regel: "under 6 timer" };
}

// Skattefri sats for én periode (satsforskriften §§ 2–3).
function skattefriSats(s, p, overnatting, losji, km) {
  if (overnatting) {
    if (p.timer >= MIN_TIMER || p.helt) return { sats: s.losji[losji], regel: LOSJI[losji].toLowerCase() };
    return { sats: 0, regel: "påbegynt døgn under 6 timer" };
  }
  if (!(km >= s.minKmFraOgMed)) return { sats: 0, regel: `under ${s.minKmFraOgMed} km` };
  if (p.timer > 12) return { sats: s.kostOver12, regel: "over 12 timer uten overnatting" };
  if (p.timer >= MIN_TIMER) return { sats: s.kost6til12, regel: "6 til 12 timer" };
  return { sats: 0, regel: "under 6 timer" };
}

function trekk(sats, maltider, rundTilKrone, utenFrokost) {
  let sum = 0;
  for (const [k, pst] of Object.entries(MALTIDSTREKK)) {
    if (!maltider?.[k] || (k === "frokost" && utenFrokost)) continue;
    const t = sats * pst;
    sum += rundTilKrone ? Math.round(t) : t;
  }
  return rund(Math.min(sum, sats)); // trekket kan ikke bli større enn satsen for dagen (særavtalen, fotnote 22)
}

/**
 * Diett (kostgodtgjørelse) og nattillegg for én reise.
 * d = { avreise, hjemkomst, km, overnatting, losji, dager: [{ frokost, lunsj, middag, nattillegg }] }
 */
export function regnDiett(d, ordning, ar) {
  const s = satser(ordning, ar);
  const skatt = SKATTEFRIE_SATSER[ar];
  if (!s || !skatt) return { feil: ordning === "stat" ? `Statens satser for ${ar} er ikke lagt inn ennå.` : `Skattefrie satser for ${ar} er ikke lagt inn ennå.` };
  const perioder = delIDogn(d.avreise, d.hjemkomst);
  if (perioder.feil) return perioder;
  const km = Number(d.km);
  if (d.km === "" || d.km == null || !Number.isFinite(km) || km < 0) return { feil: "Skriv inn hvor langt fra utgangspunktet reisen gikk, i km (0 eller mer)." };
  const overnatting = Boolean(d.overnatting);
  const losji = overnatting ? (LOSJI[d.losji] ? d.losji : null) : null;
  if (overnatting && !losji) return { feil: "Velg hvor du overnattet." };
  const flere = perioder.length > 1;
  const ut = [];
  for (const [i, p] of perioder.entries()) {
    const dag = d.dager?.[i] ?? {};
    const natt = overnatting && Boolean(dag.nattillegg);
    // Statens satser krever reise "over 15 km" (§ 9 nr. 1).
    const st = ordning === "stat"
      ? (km > s.minKmOver ? statensSats(s, p, overnatting, flere) : { sats: 0, regel: `ikke over ${s.minKmOver} km` })
      : null;
    const sk = skattefriSats(skatt, p, overnatting, losji ?? "hotell", km);
    const kost = st ? rund(st.sats - trekk(st.sats, dag, false, natt)) : rund(sk.sats - trekk(sk.sats, dag, true, false));
    const kostFri = rund(sk.sats - trekk(sk.sats, dag, true, false));
    const nattBelop = natt ? s.nattillegg : 0;
    // Nattillegg over den trekkfrie satsen er trekkpliktig i sin helhet (Skatteetaten om ulegitimert nattillegg).
    const nattFri = natt && nattBelop <= skatt.nattillegg ? nattBelop : 0;
    const belop = rund(kost + nattBelop);
    const skattefritt = rund(Math.min(kost, kostFri) + nattFri);
    ut.push({
      nr: i + 1, start: p.start, timer: rund(p.timer), helt: p.helt,
      sats: st ? st.sats : sk.sats, regel: st ? st.regel : sk.regel,
      kost, nattillegg: nattBelop, belop, skattefritt, skattepliktig: rund(belop - skattefritt),
    });
  }
  const sum = (k) => rund(ut.reduce((a, r) => a + r[k], 0));
  return { perioder: ut, belop: sum("belop"), skattefritt: sum("skattefritt"), skattepliktig: sum("skattepliktig") };
}

/**
 * Kilometergodtgjørelse. Tillegg (passasjer, skogsvei, tilhenger) regnes bare for bil.
 * k = { dato, rute, km, kjoretoy, passasjerer, skogsveiKm, tilhenger }
 */
export function regnKjoring(liste, ordning, ar) {
  const s = satser(ordning, ar);
  const skatt = SKATTEFRIE_SATSER[ar];
  if (!s || !skatt) return { feil: ordning === "stat" ? `Statens satser for ${ar} er ikke lagt inn ennå.` : `Skattefrie satser for ${ar} er ikke lagt inn ennå.` };
  const rader = [];
  for (const [i, k] of (liste ?? []).entries()) {
    const nr = i + 1;
    const km = Number(k.km);
    if (k.km === "" || k.km == null || !Number.isFinite(km) || km <= 0) return { feil: `Kjøring ${nr}: skriv inn antall km (mer enn 0).` };
    if (!s.km[k.kjoretoy]) return { feil: `Kjøring ${nr}: velg kjøretøy.` };
    const bil = k.kjoretoy === "bil";
    const pass = bil ? Number(k.passasjerer || 0) : 0;
    const skog = bil ? Number(k.skogsveiKm || 0) : 0;
    if (!Number.isInteger(pass) || pass < 0) return { feil: `Kjøring ${nr}: antall passasjerer må være et helt tall, 0 eller mer.` };
    if (!Number.isFinite(skog) || skog < 0 || skog > km) return { feil: `Kjøring ${nr}: km på skogs- eller anleggsvei må være mellom 0 og ${km}.` };
    const tilh = bil && Boolean(k.tilhenger);
    const regn = (r) => rund(km * r.km[k.kjoretoy] + km * pass * r.passasjer + skog * r.skogsvei + (tilh ? km * r.tilhenger : 0));
    const belop = regn(s);
    const skattefritt = Math.min(belop, regn(skatt));
    rader.push({
      nr, dato: k.dato ?? "", rute: k.rute ?? "", kjoretoy: k.kjoretoy, km, sats: s.km[k.kjoretoy],
      passasjerer: pass, passasjerNavn: k.passasjerNavn ?? "", skogsveiKm: skog, tilhenger: tilh,
      belop, skattefritt, skattepliktig: rund(belop - skattefritt),
    });
  }
  const sum = (f) => rund(rader.reduce((a, r) => a + r[f], 0));
  return { rader, km: sum("km"), belop: sum("belop"), skattefritt: sum("skattefritt"), skattepliktig: sum("skattepliktig") };
}

/** Utlegg med kvittering (billett, bom, parkering, hotell). u = { dato, hva, belop } */
export function regnUtlegg(liste) {
  const rader = [];
  for (const [i, u] of (liste ?? []).entries()) {
    const b = Number(String(u.belop ?? "").replace(",", "."));
    if (u.belop === "" || u.belop == null || !Number.isFinite(b) || b <= 0) return { feil: `Utlegg ${i + 1}: skriv inn beløpet (mer enn 0).` };
    if (!String(u.hva ?? "").trim()) return { feil: `Utlegg ${i + 1}: skriv hva utlegget gjaldt.` };
    rader.push({ nr: i + 1, dato: u.dato ?? "", hva: String(u.hva).trim(), belop: rund(b) });
  }
  return { rader, belop: rund(rader.reduce((a, r) => a + r.belop, 0)) };
}

/** Hele reiseregningen. r = { ordning, ar, diett|null, kjoring: [], utlegg: [] } */
export function regnReiseregning(r) {
  const ordning = r.ordning === "stat" ? "stat" : "skatt";
  const ar = Number(r.ar);
  const diett = r.diett ? regnDiett(r.diett, ordning, ar) : null;
  if (diett?.feil) return { feil: diett.feil };
  const kjoring = regnKjoring(r.kjoring, ordning, ar);
  if (kjoring.feil) return { feil: kjoring.feil };
  const utlegg = regnUtlegg(r.utlegg);
  if (utlegg.feil) return { feil: utlegg.feil };
  if (!diett && !kjoring.rader.length && !utlegg.rader.length) return { feil: "Fyll inn diett, kjøring eller utlegg." };
  const d = diett ?? { belop: 0, skattefritt: 0, skattepliktig: 0 };
  return {
    ordning, ar, diett, kjoring, utlegg,
    godtgjorelse: rund(d.belop + kjoring.belop),
    skattefritt: rund(d.skattefritt + kjoring.skattefritt),
    skattepliktig: rund(d.skattepliktig + kjoring.skattepliktig),
    totalt: rund(d.belop + kjoring.belop + utlegg.belop),
  };
}

const kr = (x) => x.toLocaleString("nb-NO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export { kr as formaterKr };

/** CSV med semikolon og desimalkomma, slik norsk Excel leser det. */
export function tilCSV(res) {
  const q = (v) => {
    const s = String(v ?? "");
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const n = (x) => String(x).replace(".", ",");
  const rader = [["Type", "Dato", "Beskrivelse", "Antall", "Sats", "Beløp", "Skattefritt", "Skattepliktig"]];
  for (const p of res.diett?.perioder ?? []) {
    rader.push(["Diett", visTid(p.start), `Døgn ${p.nr} (${n(p.timer)} t, ${p.regel})`, 1, n(p.sats), n(p.kost), "", ""]);
    if (p.nattillegg) rader.push(["Nattillegg", visTid(p.start), `Døgn ${p.nr}`, 1, n(p.nattillegg), n(p.nattillegg), "", ""]);
    rader.push(["Sum døgn", "", `Døgn ${p.nr}`, "", "", n(p.belop), n(p.skattefritt), n(p.skattepliktig)]);
  }
  for (const k of res.kjoring.rader) {
    rader.push(["Kjøring", k.dato, `${KJORETOY[k.kjoretoy]}: ${k.rute}${k.passasjerer ? `, ${k.passasjerer} passasjer(er): ${k.passasjerNavn}` : ""}`, n(k.km), n(k.sats), n(k.belop), n(k.skattefritt), n(k.skattepliktig)]);
  }
  for (const u of res.utlegg.rader) rader.push(["Utlegg", u.dato, u.hva, 1, "", n(u.belop), "", ""]);
  rader.push(["Totalt", "", "", "", "", n(res.totalt), n(res.skattefritt), n(res.skattepliktig)]);
  return rader.map((r) => r.map(q).join(";")).join("\r\n") + "\r\n";
}

/** Reiseregningen som ren tekst. info = { navn, adresse, mottaker, formal, arrangement, sted } */
export function tilTekst(res, info = {}) {
  const l = [];
  const ord = res.ordning === "stat" ? `statens satser for ${res.ar}` : `Skatteetatens skattefrie satser for ${res.ar}`;
  l.push("REISEREGNING", "");
  l.push(`Navn: ${info.navn || ""}`, `Adresse: ${info.adresse || ""}`);
  if (info.mottaker) l.push(`Til: ${info.mottaker}`);
  l.push(`Formål med reisen: ${info.formal || ""}`, `Arrangement: ${info.arrangement || ""}`);
  l.push(`Satser: ${ord}`, "");
  if (res.diett) {
    const d = res.diett;
    l.push("DIETT (KOSTGODTGJØRELSE)");
    l.push(`Avreise: ${visTid(lesTid(info.avreise))}`, `Hjemkomst: ${visTid(lesTid(info.hjemkomst))}`);
    if (info.losji) l.push(`Overnatting: ${LOSJI[info.losji]}${info.sted ? `, ${info.sted}` : ""}`);
    for (const p of d.perioder) {
      l.push(`  Døgn ${p.nr} fra ${visTid(p.start)}, ${String(p.timer).replace(".", ",")} t (${p.regel}): kost ${kr(p.kost)} kr${p.nattillegg ? `, nattillegg ${kr(p.nattillegg)} kr` : ""}`);
    }
    l.push(`  Sum diett: ${kr(d.belop)} kr`, "");
  }
  if (res.kjoring.rader.length) {
    l.push("KJØRING");
    for (const k of res.kjoring.rader) {
      const ekstra = [k.passasjerer ? `${k.passasjerer} passasjer(er)${k.passasjerNavn ? `: ${k.passasjerNavn}` : ""}` : "", k.skogsveiKm ? `${k.skogsveiKm} km skogs-/anleggsvei` : "", k.tilhenger ? "tilhenger" : ""].filter(Boolean).join(", ");
      l.push(`  ${k.dato ? visDato(lesDato(k.dato)) + " " : ""}${k.rute} – ${KJORETOY[k.kjoretoy]}, ${String(k.km).replace(".", ",")} km × ${kr(k.sats)} kr${ekstra ? ` (${ekstra})` : ""}: ${kr(k.belop)} kr`);
    }
    l.push(`  Sum kjøring: ${String(res.kjoring.km).replace(".", ",")} km, ${kr(res.kjoring.belop)} kr`, "");
  }
  if (res.utlegg.rader.length) {
    l.push("UTLEGG (KVITTERINGER VEDLAGT)");
    for (const u of res.utlegg.rader) l.push(`  ${u.dato ? visDato(lesDato(u.dato)) + " " : ""}${u.hva}: ${kr(u.belop)} kr`);
    l.push(`  Sum utlegg: ${kr(res.utlegg.belop)} kr`, "");
  }
  l.push(`TIL UTBETALING: ${kr(res.totalt)} kr`);
  l.push(`  Diett og kilometergodtgjørelse: ${kr(res.godtgjorelse)} kr, av dette skattefritt ${kr(res.skattefritt)} kr og skattepliktig ${kr(res.skattepliktig)} kr`);
  if (res.utlegg.rader.length) l.push(`  Utlegg: ${kr(res.utlegg.belop)} kr`);
  l.push("", "Dato og underskrift: ______________________________");
  return l.join("\n");
}
