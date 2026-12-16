// Inn- og utflyttingsprotokoll med bilder: all logikk, uten DOM.
// Kjører i nettleseren og i Node 22+ (bruker globalThis.crypto.subtle for SHA-256).

// ---------------------------------------------------------------------------
// Regler og tall som kan endre seg. Sjekket 2026-12-16.
// ---------------------------------------------------------------------------

// Husleieloven § 3-5 femte og sjette ledd: når én part krever depositumet utbetalt, varsler banken den andre parten.
// Den andre parten har fem uker fra varselet ble sendt til å fremme krav / dokumentere søksmål.
// Kilde: https://lovdata.no/lov/1999-03-26-17/§3-5 (sjekket 2026-12-16)
// og https://www.husbanken.no/husleie/depositum-og-garanti/ (sjekket 2026-12-16)
export const DEPOSITUM_VARSELFRIST_DAGER = 5 * 7;

// Husleieloven § 2-8: leieren må melde fra om mangler «innen rimelig tid». Loven har ikke et fast antall dager.
// Husbanken skriver at rimelig tid «vanligvis» er innen 14 dager. Dette er veiledende, ikke en lovfestet frist.
// Kilde: https://lovdata.no/lov/1999-03-26-17/§2-8 (sjekket 2026-12-16)
// og https://husbanken.no/husleie/inn-og-utflytting/reklamasjon/ (sjekket 2026-12-16)
export const REKLAMASJON_VEILEDENDE_DAGER = 14;

// Rom og punkter vi foreslår. Egen liste, ikke kopiert fra noe skjema. De fleste punktene i «Hele boligen» følger tingene
// husleieloven § 5-3 nevner (dørlåser, kraner, vannklosetter, kontakter, varmtvannsbeholdere, røykvarslere,
// brannslukkingsutstyr); «Sikringsskap» er lagt til av oss. Kilde: https://lovdata.no/lov/1999-03-26-17/§5-3 (sjekket 2026-12-16)
export const STANDARD_ROM = [
  { navn: "Hele boligen", punkter: ["Ytterdør og lås", "Røykvarsler (testet)", "Brannslukningsutstyr", "Varmtvannsbereder", "Sikringsskap"] },
  { navn: "Gang", punkter: ["Vegger", "Tak", "Gulv", "Dører og karmer", "Lys, brytere og stikkontakter"] },
  { navn: "Stue", punkter: ["Vegger", "Tak", "Gulv", "Vinduer", "Lys, brytere og stikkontakter", "Ovner og radiatorer"] },
  { navn: "Kjøkken", punkter: ["Vegger", "Tak", "Gulv", "Benk og skap", "Komfyr og stekeovn", "Kjøleskap og fryser", "Oppvaskmaskin", "Vask og kran", "Kjøkkenvifte"] },
  { navn: "Bad", punkter: ["Vegger og fliser", "Tak", "Gulv og sluk", "Toalett", "Servant og kran", "Dusj eller badekar", "Ventil og vifte", "Speil og skap"] },
  { navn: "Soverom", punkter: ["Vegger", "Tak", "Gulv", "Vinduer", "Dører", "Garderobeskap"] },
];

export const TILSTANDER = { "": "Ikke sjekket", ok: "OK", merknad: "Merknad", skade: "Skade eller mangel" };
const RANG = { ok: 0, merknad: 1, skade: 2 };
// Egen nøkkel, ikke arvet: «constructor» eller «toString» fra en fil skal ikke regnes som en tilstand.
const har = (o, k) => typeof k === "string" && Object.hasOwn(o, k);

export const FORMAT = "boligstats-protokoll";
export const VERSJON = 1;
// Grenser for filer som åpnes (en fil fra andre er ikke til å stole på).
export const GRENSER = { rom: 60, punkter: 80, bilder: 60, tekst: 2000 };

// ---------------------------------------------------------------------------
// Datoer (bare dato, uten klokkeslett: regnes i UTC så sommertid ikke flytter dagen)
// ---------------------------------------------------------------------------

export function erGyldigDato(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}

export function leggTilDager(dato, dager) {
  if (!erGyldigDato(dato) || !Number.isInteger(dager)) return null;
  const d = new Date(dato + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + dager);
  const ut = d.toISOString().slice(0, 10);
  return erGyldigDato(ut) ? ut : null; // etter år 9999 er det ikke lenger ÅÅÅÅ-MM-DD
}

/** 2026-12-16 -> 16.12.2026 */
export function formaterDato(dato) {
  return erGyldigDato(dato) ? dato.split("-").reverse().join(".") : "";
}

/** ISO-tidspunkt -> «16.12.2026 kl. 14:05», norsk tid. */
export function formaterTid(iso) {
  const d = new Date(iso);
  if (typeof iso !== "string" || isNaN(d)) return "";
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("nb-NO", {
      timeZone: "Europe/Oslo", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(d).map((x) => [x.type, x.value]),
  );
  return `${p.day}.${p.month}.${p.year} kl. ${p.hour}:${p.minute}`;
}

/** Siste dag for den andre parten etter at banken sendte varsel om utbetaling av depositum (§ 3-5). */
export function depositumFrist(varselSendt) {
  return leggTilDager(varselSendt, DEPOSITUM_VARSELFRIST_DAGER);
}

/** Veiledende dato for å melde fra om mangler etter innflytting (§ 2-8 sier «rimelig tid»). */
export function reklamasjonVeiledende(oppdaget) {
  return leggTilDager(oppdaget, REKLAMASJON_VEILEDENDE_DAGER);
}

// ---------------------------------------------------------------------------
// Protokollen
// ---------------------------------------------------------------------------

export function nyProtokoll(type = "inn", dato = "") {
  return {
    format: FORMAT, versjon: VERSJON, type,
    adresse: "", dato, utleier: "", leietaker: "",
    strom: "", vann: "", nokler: "", notat: "",
    rom: STANDARD_ROM.map((r) => ({ navn: r.navn, notat: "", bilder: [], punkter: r.punkter.map((navn) => ({ navn, tilstand: "", notat: "" })) })),
  };
}

/** Utflytting fra en innflyttingsprotokoll: samme rom og punkter, tomme svar, og innflyttingen tas med til sammenligning. */
export function utflyttingFra(inn, dato = "") {
  return {
    ...nyProtokoll("ut", dato),
    adresse: inn.adresse, utleier: inn.utleier, leietaker: inn.leietaker,
    rom: inn.rom.map((r) => ({ navn: r.navn, notat: "", bilder: [], punkter: r.punkter.map((p) => ({ navn: p.navn, tilstand: "", notat: "" })) })),
    forrige: { ...inn, forrige: undefined },
  };
}

/** JSON med nøklene sortert, så samme innhold alltid gir samme tekst. */
export function kanoniskJson(v) {
  if (v === undefined) return undefined;
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map((x) => kanoniskJson(x) ?? "null").join(",") + "]";
  return "{" + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ":" + kanoniskJson(v[k])).join(",") + "}";
}

/** Fjerner selve bildedataene; fingeravtrykket til hvert bilde blir stående. */
function utenBildedata(p) {
  return JSON.parse(JSON.stringify(p, (k, v) => (k === "dataUrl" ? undefined : v)));
}

export async function sha256Hex(data) {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  const hash = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Fingeravtrykk for hele protokollen: tekst, valg og bildenes fingeravtrykk. Endres hvis noe endres. */
export function protokollFingeravtrykk(p) {
  return sha256Hex(kanoniskJson(utenBildedata(p)));
}

export function dataUrlTilBytes(dataUrl) {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl ?? "");
  if (!m) return null;
  const bin = atob(m[2]);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** Regner ut fingeravtrykket til hvert bilde på nytt. Gir listen over bilder som ikke stemmer. */
export async function kontrollerBilder(p) {
  const feil = [];
  for (const [ri, r] of p.rom.entries()) {
    for (const [bi, b] of r.bilder.entries()) {
      const bytes = dataUrlTilBytes(b.dataUrl);
      if (!bytes || (await sha256Hex(bytes)) !== b.sha256) feil.push({ rom: r.navn, bilde: bi + 1, ri, bi });
    }
  }
  return feil;
}

export function oppsummer(p) {
  const s = { rom: 0, punkter: 0, sjekket: 0, ok: 0, merknad: 0, skade: 0, bilder: 0 };
  for (const r of p?.rom ?? []) {
    s.rom++;
    s.bilder += r.bilder.length;
    for (const pk of r.punkter) {
      s.punkter++;
      if (har(RANG, pk.tilstand)) { s.sjekket++; s[pk.tilstand]++; }
    }
  }
  return s;
}

const nokkel = (s) => String(s ?? "").trim().toLocaleLowerCase("nb");

/**
 * Sammenligner innflytting og utflytting punkt for punkt (rom og punkter matches på navn).
 * endring: lik | verre | bedre | nytt-notat | ikke-sjekket | bare-inn | bare-ut
 */
export function sammenlign(inn, ut) {
  const rader = [];
  const innRom = new Map((inn?.rom ?? []).map((r) => [nokkel(r.navn), r]));
  const sett = new Set();
  for (const ur of ut?.rom ?? []) {
    const k = nokkel(ur.navn);
    sett.add(k);
    const ir = innRom.get(k);
    const innP = new Map((ir?.punkter ?? []).map((p) => [nokkel(p.navn), p]));
    const settP = new Set();
    for (const up of ur.punkter) {
      const pk = nokkel(up.navn);
      settP.add(pk);
      const ip = innP.get(pk);
      rader.push({ rom: ur.navn, punkt: up.navn, inn: ip ?? null, ut: up, endring: endring(ip, up) });
    }
    for (const ip of ir?.punkter ?? []) {
      if (!settP.has(nokkel(ip.navn))) rader.push({ rom: ur.navn, punkt: ip.navn, inn: ip, ut: null, endring: "bare-inn" });
    }
  }
  for (const ir of inn?.rom ?? []) {
    if (sett.has(nokkel(ir.navn))) continue;
    for (const ip of ir.punkter) rader.push({ rom: ir.navn, punkt: ip.navn, inn: ip, ut: null, endring: "bare-inn" });
  }
  return rader;
}

function endring(ip, up) {
  if (!ip) return "bare-ut";
  if (!har(RANG, up.tilstand)) return "ikke-sjekket";
  if (!har(RANG, ip.tilstand)) return "bare-ut";
  const d = RANG[up.tilstand] - RANG[ip.tilstand];
  if (d > 0) return "verre";
  if (d < 0) return "bedre";
  return up.notat.trim() && up.notat.trim() !== ip.notat.trim() ? "nytt-notat" : "lik";
}

export const ENDRING_TEKST = {
  lik: "Som ved innflytting",
  verre: "Dårligere enn ved innflytting",
  bedre: "Bedre enn ved innflytting",
  "nytt-notat": "Samme tilstand, nytt notat",
  "ikke-sjekket": "Ikke sjekket ved utflytting",
  "bare-inn": "Bare med i innflyttingen",
  "bare-ut": "Ikke registrert ved innflytting",
};

// ---------------------------------------------------------------------------
// Kontroll av en protokollfil som åpnes
// ---------------------------------------------------------------------------

const erTekst = (s, maks = GRENSER.tekst) => typeof s === "string" && s.length <= maks;
const erIso = (s) => s === null || (typeof s === "string" && s.length <= 40 && !isNaN(new Date(s)));

/** Gir en feilmelding på norsk, eller null hvis fila ser ut som en protokoll fra dette verktøyet. */
export function kontrollerFil(p, dybde = 0) {
  if (!p || typeof p !== "object" || Array.isArray(p)) return "Fila er ikke en protokoll.";
  if (p.format !== FORMAT) return "Fila er ikke laget med dette verktøyet.";
  if (p.versjon !== VERSJON) return `Ukjent versjon (${String(p.versjon).slice(0, 10)}).`;
  if (p.type !== "inn" && p.type !== "ut") return "Ukjent protokolltype.";
  if (p.dato !== "" && !erGyldigDato(p.dato)) return "Datoen i fila er ugyldig.";
  for (const f of ["adresse", "utleier", "leietaker", "strom", "vann", "nokler", "notat"]) {
    if (!erTekst(p[f])) return `Feltet «${f}» er ugyldig.`;
  }
  if (!Array.isArray(p.rom) || p.rom.length > GRENSER.rom) return "Romlisten er ugyldig.";
  for (const r of p.rom) {
    if (!r || !erTekst(r.navn, 200) || !erTekst(r.notat)) return "Et rom er ugyldig.";
    if (!Array.isArray(r.punkter) || r.punkter.length > GRENSER.punkter) return `Punktene i «${r.navn}» er ugyldige.`;
    for (const pk of r.punkter) {
      if (!pk || !erTekst(pk.navn, 200) || !erTekst(pk.notat) || !har(TILSTANDER, pk.tilstand)) return `Et punkt i «${r.navn}» er ugyldig.`;
    }
    if (!Array.isArray(r.bilder) || r.bilder.length > GRENSER.bilder) return `Bildene i «${r.navn}» er ugyldige.`;
    for (const b of r.bilder) {
      if (!b || !/^[0-9a-f]{64}$/.test(b.sha256) || !erIso(b.lagtInn) || !erIso(b.filtid)) return `Et bilde i «${r.navn}» er ugyldig.`;
      if (!/^data:image\/(jpeg|png|webp);base64,/.test(b.dataUrl ?? "")) return `Et bilde i «${r.navn}» er ikke et bilde.`;
    }
  }
  if (p.forrige !== undefined) {
    if (p.type !== "ut" || dybde > 0) return "Fila har en ugyldig innflyttingsprotokoll.";
    const f = kontrollerFil(p.forrige, 1);
    if (f) return "Innflyttingen i fila: " + f;
    if (p.forrige.type !== "inn") return "Innflyttingen i fila er ikke en innflyttingsprotokoll.";
  }
  return null;
}

// ---------------------------------------------------------------------------
// Tekst og kalender
// ---------------------------------------------------------------------------

export function protokollTekst(p, fingeravtrykk = "") {
  const tittel = p.type === "ut" ? "UTFLYTTINGSPROTOKOLL" : "INNFLYTTINGSPROTOKOLL";
  const l = [tittel, ""];
  const felt = (navn, v) => l.push(`${navn}: ${String(v ?? "").trim() || "–"}`);
  felt("Adresse", p.adresse);
  felt("Dato", formaterDato(p.dato));
  felt("Utleier", p.utleier);
  felt("Leietaker", p.leietaker);
  felt("Strømmåler", p.strom);
  felt("Vannmåler", p.vann);
  felt("Nøkler", p.nokler);
  if (p.notat.trim()) felt("Annet", p.notat);
  for (const r of p.rom) {
    l.push("", r.navn.toUpperCase());
    for (const pk of r.punkter) {
      l.push(`- ${pk.navn}: ${TILSTANDER[pk.tilstand]}${pk.notat.trim() ? ` (${pk.notat.trim()})` : ""}`);
    }
    if (r.notat.trim()) l.push(`Notat: ${r.notat.trim()}`);
    for (const [i, b] of r.bilder.entries()) {
      l.push(`Bilde ${i + 1}: lagt inn ${formaterTid(b.lagtInn)}, SHA-256 ${b.sha256}`);
    }
  }
  if (p.type === "ut" && p.forrige) {
    const endret = sammenlign(p.forrige, p).filter((r) => r.endring !== "lik" && r.endring !== "ikke-sjekket");
    l.push("", "ENDRINGER SIDEN INNFLYTTING");
    if (!endret.length) l.push("Ingen.");
    for (const r of endret) {
      l.push(`- ${r.rom} / ${r.punkt}: ${ENDRING_TEKST[r.endring]} (inn: ${TILSTANDER[r.inn?.tilstand ?? ""]}, ut: ${TILSTANDER[r.ut?.tilstand ?? ""]})`);
    }
  }
  if (fingeravtrykk) l.push("", `Protokollens fingeravtrykk (SHA-256): ${fingeravtrykk}`);
  return l.join("\n");
}

function icsTekst(s) {
  return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Bretter linjer til høyst 75 byte, som RFC 5545 krever, uten å dele et tegn. */
export function brettIcsLinje(linje) {
  const enc = new TextEncoder();
  const deler = [];
  let del = "";
  let maks = 75;
  for (const tegn of linje) {
    if (enc.encode(del + tegn).length > maks) { deler.push(del); del = ""; maks = 74; }
    del += tegn;
  }
  deler.push(del);
  return deler.join("\r\n ");
}

/** Heldagshendelse som .ics-tekst. stempel: ISO-tidspunkt for DTSTAMP. */
export function lagIcs({ dato, tittel, beskrivelse = "", uid, stempel }) {
  if (!erGyldigDato(dato) || !leggTilDager(dato, 1)) return null;
  const d = (x) => x.replace(/-/g, "");
  const st = new Date(stempel).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BoligStats Open//Innflyttingsprotokoll//NO", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", `UID:${uid}`, `DTSTAMP:${st}`,
    `DTSTART;VALUE=DATE:${d(dato)}`, `DTEND;VALUE=DATE:${d(leggTilDager(dato, 1))}`,
    `SUMMARY:${icsTekst(tittel)}`, `DESCRIPTION:${icsTekst(beskrivelse)}`,
    "END:VEVENT", "END:VCALENDAR",
  ].map(brettIcsLinje).join("\r\n") + "\r\n";
}
