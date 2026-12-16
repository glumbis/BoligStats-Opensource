// Få depositumet tilbake: regler og utregninger. Ren modul uten DOM, testet i logic.test.mjs.
// Alt som kan endre seg står her øverst, med kilde og datoen det ble sjekket.

/** Husleieloven § 3-5 (depositum), § 3-7 (ulovlig depositum) og § 1-6 (fristberegning). Sjekket 2026-12-16. */
export const LOV = {
  paragraf35: "https://lovdata.no/lov/1999-03-26-17/§3-5",
  paragraf37: "https://lovdata.no/lov/1999-03-26-17/§3-7",
  paragraf16: "https://lovdata.no/lov/1999-03-26-17/§1-6",
  // § 3-5 femte og sjette ledd: fristen er fem uker etter at bankens varsel er sendt. Sjekket 2026-12-16.
  fristUker: 5,
  // § 3-5 første ledd: depositum kan være høyst summen av seks måneders leie. Sjekket 2026-12-16.
  maksManederLeie: 6,
};

/**
 * Fristberegning: husleieloven § 1-6 viser til domstolsloven §§ 146, 148 og 149.
 * § 148: en frist i uker ender på samme ukedag som den begynte å løpe.
 * § 149: ender fristen på en lørdag, helgedag eller dag likestilt med helgedag, går den til neste virkedag.
 * Kilde: https://lovdata.no/lov/1915-08-13-5/§148 og https://lovdata.no/lov/1915-08-13-5/§149, sjekket 2026-12-16.
 * Helgedager: helligdagsloven § 2, https://lovdata.no/lov/1995-02-24-12/§2, sjekket 2026-12-16.
 * 1. og 17. mai er «jamstelt med søndager»: lov om 1. og 17. mai § 1, https://lovdata.no/lov/1947-04-26-1/§1, sjekket 2026-12-16.
 */
export const FRISTREGLER = {
  domstolsloven148: "https://lovdata.no/lov/1915-08-13-5/§148",
  domstolsloven149: "https://lovdata.no/lov/1915-08-13-5/§149",
  helligdagsloven: "https://lovdata.no/lov/1995-02-24-12/§2",
  forsteOgSyttendeMai: "https://lovdata.no/lov/1947-04-26-1/§1",
};

/**
 * Rente: § 3-5 annet ledd krever «vanlige rentevilkår». Forbrukertilsynet mener renten minst må svare til
 * renten på bankens vanligste sparekonto med flytende rente (veiledningsbrev til bankene 06.02.2026, punkt 2).
 * Kilde: https://www.forbrukertilsynet.no/wp-content/uploads/2026/02/veiledningsbrev-depositum.pdf, sjekket 2026-12-16.
 */
export const RENTE = {
  forbrukertilsynetBrev: "https://www.forbrukertilsynet.no/wp-content/uploads/2026/02/veiledningsbrev-depositum.pdf",
  brevDato: "2026-02-06",
};

/**
 * Husleietvistutvalget (HTU): behandler tvister om leie av bolig i hele Norge. Gebyr for leietaker kr 269.
 * Kilde: https://www.husbanken.no/husleie/konfliktlosing/send-inn-klage/, sjekket 2026-12-16.
 * Klage til HTU regnes som å ha reist søksmål etter § 3-5 (Forbrukertilsynets brev punkt 5 og Husbankens side om depositum).
 */
export const HTU = {
  klageside: "https://www.husbanken.no/husleie/konfliktlosing/send-inn-klage/",
  depositumside: "https://www.husbanken.no/husleie/depositum-og-garanti/",
  gebyrLeietaker: 269,
};

/**
 * Finansklagenemnda: gratis klagenemnd for forbrukere mot banker som er med i ordningen. Du må klage til banken først.
 * Kilde: https://www.finkn.no/ og https://www.finkn.no/bank/klageguide, sjekket 2026-12-16.
 */
export const FINKN = { klageguide: "https://www.finkn.no/bank/klageguide" };

export const SJEKKET = "2026-12-16";

const DAG_MS = 86400000;
const MANEDER = ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"];
const UKEDAGER = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];

// ---------- Datoer (alle i UTC, så sommertid og tidssone aldri flytter en dag) ----------

/** "2026-12-16" -> Date (UTC midnatt), eller null hvis tom eller ugyldig (for eksempel 2026-02-30). */
export function parseDato(tekst) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tekst ?? "").trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dato = new Date(Date.UTC(y, mo - 1, d));
  return dato.getUTCFullYear() === y && dato.getUTCMonth() === mo - 1 && dato.getUTCDate() === d ? dato : null;
}

export const iso = (dato) => dato.toISOString().slice(0, 10);
export const leggTilDager = (dato, n) => new Date(dato.getTime() + n * DAG_MS);
export const dagerMellom = (fra, til) => Math.round((til.getTime() - fra.getTime()) / DAG_MS);

/** "onsdag 20. januar 2027" */
export function norskDato(dato, medUkedag = true) {
  const s = `${dato.getUTCDate()}. ${MANEDER[dato.getUTCMonth()]} ${dato.getUTCFullYear()}`;
  return medUkedag ? `${UKEDAGER[dato.getUTCDay()]} ${s}` : s;
}

/** Første påskedag (gregoriansk kalender, den anonyme algoritmen). */
export function paskedag(ar) {
  const a = ar % 19, b = Math.floor(ar / 100), c = ar % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const maned = Math.floor((h + l - 7 * m + 114) / 31), dag = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(ar, maned - 1, dag));
}

/** Helgedager etter helligdagsloven § 2 (utenom vanlige søndager) pluss 1. og 17. mai. Map: ISO-dato -> navn. */
export function helligdager(ar) {
  const p = paskedag(ar);
  const liste = [
    [new Date(Date.UTC(ar, 0, 1)), "nyttårsdag"],
    [leggTilDager(p, -3), "skjærtorsdag"],
    [leggTilDager(p, -2), "langfredag"],
    [p, "første påskedag"],
    [leggTilDager(p, 1), "andre påskedag"],
    [new Date(Date.UTC(ar, 4, 1)), "1. mai"],
    [new Date(Date.UTC(ar, 4, 17)), "17. mai"],
    [leggTilDager(p, 39), "Kristi himmelfartsdag"],
    [leggTilDager(p, 49), "første pinsedag"],
    [leggTilDager(p, 50), "andre pinsedag"],
    [new Date(Date.UTC(ar, 11, 25)), "første juledag"],
    [new Date(Date.UTC(ar, 11, 26)), "andre juledag"],
  ];
  return new Map(liste.map(([d, navn]) => [iso(d), navn]));
}

/** Navnet på dagen hvis den ikke er en virkedag (lørdag, søndag, helgedag), ellers null. */
export function ikkeVirkedag(dato) {
  const navn = helligdager(dato.getUTCFullYear()).get(iso(dato));
  if (navn) return navn;
  if (dato.getUTCDay() === 6) return "lørdag";
  if (dato.getUTCDay() === 0) return "søndag";
  return null;
}

/**
 * Femukersfristen etter § 3-5: samme ukedag fem uker etter at varselet ble sendt (domstolsloven § 148),
 * flyttet til neste virkedag hvis den dagen er lørdag, søndag eller helgedag (§ 149).
 * Returnerer { utgangspunkt, frist, flyttetForbi: [navn på dager som ble hoppet over] }.
 */
export function femUkersFrist(sendt) {
  const utgangspunkt = leggTilDager(sendt, LOV.fristUker * 7);
  let frist = utgangspunkt;
  const flyttetForbi = [];
  for (let navn = ikkeVirkedag(frist); navn; navn = ikkeVirkedag(frist)) {
    flyttetForbi.push(navn);
    frist = leggTilDager(frist, 1);
  }
  return { utgangspunkt, frist, flyttetForbi };
}

// ---------- Tall ----------

/** "3,5" eller "3.5" eller "30 000" eller "30.000" -> tall. Tom tekst -> null. Ugyldig -> NaN. */
export function parseTall(tekst) {
  let s = String(tekst ?? "").replace(/[\s\u00a0]/g, "");
  if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); // punktum som tusenskille: "30.000" er 30 000, ikke 30
  s = s.replace(",", ".");
  if (s === "") return null;
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

/** 30000 -> "30 000 kr" (hele kroner, vanlig mellomrom som tusenskille). */
export function kroner(belop) {
  const n = Math.round(belop);
  return `${n < 0 ? "-" : ""}${String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} kr`;
}

/** "3.25" -> "3,25 %" */
export const prosent = (p) => `${String(Math.round(p * 100) / 100).replace(".", ",")} %`;

/** § 3-5 første ledd: depositum høyst seks måneders leie. null hvis vi mangler tall. */
export function sjekkMaksDepositum(depositum, manedsleie) {
  if (!(depositum > 0) || !(manedsleie > 0)) return null;
  const maks = manedsleie * LOV.maksManederLeie;
  return { maks, over: depositum > maks, overMed: Math.max(0, depositum - maks) };
}

/**
 * Rentesjekk etter Forbrukertilsynets syn: renten på depositumskontoen bør minst være lik renten på bankens
 * vanligste sparekonto med flytende rente. null hvis et av tallene mangler.
 */
export function sjekkRente(depositumsrente, sparerente) {
  if (depositumsrente == null || sparerente == null) return null;
  return { forLav: depositumsrente < sparerente, differanse: Math.round((sparerente - depositumsrente) * 100) / 100 };
}

/** Omtrentlig rente for ett år, uten rentes rente. */
export const arligRente = (belop, rentePst) => Math.round((belop * rentePst) / 100);

// ---------- Vurdering av saken ----------

export const SITUASJONER = {
  pagar: "Jeg bor der fortsatt, leieforholdet er ikke slutt",
  ikkeKrevd: "Leieforholdet er slutt, jeg har ikke bedt banken om pengene ennå",
  krevd: "Jeg har bedt banken betale ut, og banken har varslet utleieren",
  utleierKreverLeie: "Banken har varslet meg om at utleieren krever skyldig leie fra kontoen",
  sak: "Utleieren har klaget saken inn til Husleietvistutvalget eller retten",
  ulovlig: "Depositumet ble betalt kontant eller til utleierens egen konto",
};

/**
 * Leser skjemaet og sier hvor saken står.
 * inn: { situasjon, varselDato, kravDato, depositum, manedsleie, depositumsrente, sparerente, sammeBank }
 * idag: Date (UTC midnatt)
 * Returnerer { feil: [], overskrift, punkter: [], frist?, fristFor?, fristPassert?, brev: { bank?, utleier? } }
 */
export function vurder(inn, idag) {
  const feil = [];
  const punkter = [];
  const ut = { feil, punkter, brev: {} };
  if (!SITUASJONER[inn.situasjon]) {
    feil.push("Velg hvor saken står.");
    return ut;
  }

  const tall = {};
  for (const [felt, navn] of [["depositum", "Depositumet"], ["manedsleie", "Månedsleien"], ["depositumsrente", "Renten på depositumskontoen"], ["sparerente", "Renten på sparekontoen"]]) {
    const v = parseTall(inn[felt]);
    if (Number.isNaN(v)) feil.push(`${navn} må være et tall.`);
    else if (v != null && v < 0) feil.push(`${navn} kan ikke være negativ.`);
    else if (v != null && felt.endsWith("rente") && v > 100) feil.push(`${navn} må oppgis i prosent, for eksempel 3,5.`);
    tall[felt] = Number.isNaN(v) ? null : v;
  }

  const datoFelt = (felt, navn) => {
    if (!inn[felt]) return null;
    const d = parseDato(inn[felt]);
    if (!d) feil.push(`${navn} er ikke en gyldig dato.`);
    else if (d > idag) feil.push(`${navn} kan ikke være fram i tid.`);
    return d && d <= idag ? d : null;
  };
  const varsel = datoFelt("varselDato", "Datoen banken sendte varselet");
  const krav = datoFelt("kravDato", "Datoen du ba banken om pengene");
  if (feil.length) return ut;

  // Fristen for en part som har fått varsel: regnes fra datoen banken sendte varselet.
  const settFrist = (fra, hvem, omtrent) => {
    const f = femUkersFrist(fra);
    ut.frist = f.frist;
    ut.fristFor = hvem;
    ut.fristOmtrent = omtrent;
    const igjen = dagerMellom(idag, f.frist);
    ut.dagerIgjen = igjen;
    ut.fristPassert = igjen < 0;
    if (f.flyttetForbi.length) {
      punkter.push(`Fem uker ender ${norskDato(f.utgangspunkt)}. Det er ikke en virkedag (${f.flyttetForbi.join(", ")}), så fristen går til neste virkedag.`);
    }
    return f;
  };

  switch (inn.situasjon) {
    case "pagar":
      ut.overskrift = "Så lenge leieforholdet varer, kan verken du eller utleieren ta ut depositumet på egen hånd.";
      punkter.push("Du kan likevel be banken betale ut rentene som har kommet på kontoen (§ 3-5 tredje ledd).");
      punkter.push("Når leieforholdet er slutt, kan du kreve hele beløpet. Kom tilbake hit da.");
      break;

    case "ikkeKrevd": {
      ut.overskrift = "Du kan kreve depositumet nå. Den raskeste veien er at utleieren skriver under på at pengene kan gå til deg.";
      punkter.push("Hvis utleieren gir skriftlig samtykke, kan banken betale ut med en gang (§ 3-5 sjette ledd første punktum).");
      punkter.push("Hvis utleieren ikke svarer, krever du pengene direkte fra banken. Det finnes ingen skjemakrav: en e-post eller et brev holder, og banken må varsle utleieren (Forbrukertilsynet, 2026).");
      const f = femUkersFrist(idag);
      punkter.push(`Sender banken varselet i dag, har utleieren frist til ${norskDato(f.frist)}. Gjør ikke utleieren noe innen da, skal banken betale til deg. Fristen regnes fra den dagen banken faktisk sender varselet.`);
      ut.brev = { bank: "krav", utleier: "samtykke" };
      break;
    }

    case "krevd": {
      const fra = varsel ?? krav;
      if (!fra) {
        ut.overskrift = "Fristen regnes fra datoen banken sendte varselet til utleieren. Skriv inn den datoen, eller datoen du ba om pengene.";
        punkter.push("Spør banken hvilken dag varselet ble sendt.");
        break;
      }
      settFrist(fra, "utleieren", !varsel);
      if (!varsel) punkter.push("Du har bare oppgitt datoen du ba om pengene. Banken sender varselet den dagen eller senere, så fristen kan bli senere enn dette. Spør banken om datoen.");
      if (ut.fristPassert) {
        ut.overskrift = `Utleierens frist gikk ut ${norskDato(ut.frist)}. Har utleieren ikke dokumentert skyldig leie eller at saken er klaget inn, skal banken betale til deg.`;
        punkter.push("Banken kan ikke holde igjen pengene fordi utleieren bare sier seg uenig eller sier at hen vil klage. Utleieren må vise dokumentasjon (Forbrukertilsynet, 2026).");
        punkter.push("Har banken ikke betalt? Send brevet til banken under. Sier banken nei, kan du klage gratis til Finansklagenemnda. Du må klage skriftlig til banken først.");
        ut.brev = { bank: "etterFrist" };
      } else {
        ut.overskrift = `Utleieren har frist til ${norskDato(ut.frist)} (${ut.dagerIgjen === 0 ? "i dag" : `${ut.dagerIgjen} dager igjen`}).`;
        punkter.push("Innen fristen kan utleieren bare stoppe utbetalingen med: skriftlig samtykke fra deg, en dom eller avgjørelse, dokumentert skyldig leie til en leiekonto i samme bank, eller dokumentasjon på at saken er klaget inn til Husleietvistutvalget eller retten.");
        punkter.push("Skjer ingenting av dette innen fristen, skal banken betale beløpet til deg, så sant du ikke har trukket kravet.");
        ut.brev = { utleier: "samtykke" };
      }
      ut.kalender = true;
      break;
    }

    case "utleierKreverLeie": {
      if (inn.sammeBank === "nei") {
        ut.overskrift = "Utleieren kan bare bruke denne veien når leien ble betalt til en annen konto i samme bank som depositumet.";
        punkter.push("Står depositumet i en annen bank enn den leien ble betalt til, kan utleieren ikke hindre utbetaling på grunnlag av skyldig leie (§ 3-5 fjerde ledd bokstav a, Forbrukertilsynet 2026). Be banken om å rette dette.");
        ut.brev = { bank: "bestrid" };
        break;
      }
      if (!varsel) {
        ut.overskrift = "Skriv inn datoen banken sendte varselet til deg. Fristen din regnes fra den dagen.";
        break;
      }
      settFrist(varsel, "deg", false);
      if (ut.fristPassert) {
        ut.overskrift = `Fristen din gikk ut ${norskDato(ut.frist)}. Hvis du ikke dokumenterte søksmål innen da, kan banken betale den skyldige leien til utleieren.`;
        punkter.push("Er du uenig i kravet, kan du fortsatt klage saken inn til Husleietvistutvalget. Det stopper ikke en utbetaling som alt er gjort.");
      } else {
        ut.overskrift = `Er du uenig i at du skylder leie, må du innen ${norskDato(ut.frist)} vise banken at du har klaget saken inn (${ut.dagerIgjen === 0 ? "i dag" : `${ut.dagerIgjen} dager igjen`}).`;
        punkter.push(`Klage til Husleietvistutvalget regnes som å reise søksmål. Bekreftelsen på at klagen er mottatt, sender du til banken. Gebyret for leietaker er ${kroner(HTU.gebyrLeietaker)} (Husbanken, sjekket ${SJEKKET}).`);
        punkter.push("Send klagen i god tid. Ikke vent til siste dag.");
        ut.kalender = true;
      }
      punkter.push("Dette gjelder bare beløpet for skyldig leie. For andre krav, som skader eller vask, er det utleieren som må klage saken inn for å holde igjen pengene.");
      if (inn.sammeBank !== "ja") punkter.push("Sjekk om leien ble betalt til en konto i samme bank som depositumet. Hvis ikke, gjelder ikke denne regelen.");
      ut.brev = { bank: "bestrid" };
      break;
    }

    case "sak":
      ut.overskrift = "Når utleieren har klaget saken inn innen fristen, holder banken igjen pengene til saken er avgjort.";
      punkter.push("Du får en kopi av klagen og kan svare (tilsvar). Husleietvistutvalget avgjør om utleieren har krav på noe av pengene.");
      punkter.push("Vanlig slitasje kan utleieren ikke trekke for, med mindre det er avtalt. Hva som er vanlig slitasje, avgjøres konkret i hver sak (Husbanken).");
      punkter.push("Dette verktøyet kan ikke vurdere om kravet er rimelig. Les mer hos Husleietvistutvalget, eller få hjelp fra en leieboerforening eller advokat.");
      break;

    case "ulovlig":
      ut.overskrift = "Depositum skal stå på en sperret konto i ditt navn. Er det betalt kontant eller til utleierens konto, kan du kreve pengene tilbake når som helst.";
      punkter.push("Det følger av husleieloven § 3-7. Som hovedregel kan du også kreve forsinkelsesrente fra den dagen du betalte (§ 3-7 tredje ledd).");
      punkter.push("Betaler ikke utleieren, kan du klage saken inn til Husleietvistutvalget.");
      ut.brev = { utleier: "ulovlig" };
      break;
  }

  const maks = sjekkMaksDepositum(tall.depositum, tall.manedsleie);
  if (maks?.over) {
    punkter.push(`Depositumet er ${kroner(maks.overMed)} høyere enn seks måneders leie (${kroner(maks.maks)}), som er det høyeste loven tillater (§ 3-5 første ledd).`);
  }

  // Et ulovlig depositum står ikke på en depositumskonto, så rentesjekken gir ingen mening der.
  const rente = inn.situasjon === "ulovlig" ? null : sjekkRente(tall.depositumsrente, tall.sparerente);
  if (rente) {
    ut.renteForLav = rente.forLav;
    if (rente.forLav) {
      let s = `Renten på depositumskontoen (${prosent(tall.depositumsrente)}) er ${String(rente.differanse).replace(".", ",")} prosentpoeng lavere enn bankens vanligste sparekonto (${prosent(tall.sparerente)}). Forbrukertilsynet mener renten minst skal være lik sparekontoen.`;
      if (tall.depositum > 0) s += ` På ${kroner(tall.depositum)} er forskjellen omtrent ${kroner(arligRente(tall.depositum, rente.differanse))} i året.`;
      punkter.push(s);
      ut.brev.bank ??= "rente";
    } else {
      punkter.push(`Renten på depositumskontoen (${prosent(tall.depositumsrente)}) er minst like høy som bankens vanligste sparekonto (${prosent(tall.sparerente)}). Det er det Forbrukertilsynet mener er minimum.`);
    }
  }
  ut.depositum = tall.depositum;
  return ut;
}

// ---------- Brev ----------

const felt = (verdi, plassholder) => (String(verdi ?? "").trim() || `[${plassholder}]`);

/** Brev til banken. variant: "krav", "etterFrist", "bestrid" eller "rente". */
export function brevTilBanken(variant, inn, idag, vurdering = {}) {
  const navn = felt(inn.navn, "ditt navn");
  const bolig = felt(inn.bolig, "adressen du leide");
  const konto = felt(inn.depositumskonto, "kontonummeret til depositumskontoen");
  const utbetaling = felt(inn.utbetalingskonto, "kontonummeret pengene skal til");
  const belop = parseTall(inn.depositum) > 0 ? kroner(parseTall(inn.depositum)) : "hele beløpet";
  const linjer = [`${felt(inn.bank, "bankens navn")}`, "", `Dato: ${norskDato(idag, false)}`, ""];

  if (variant === "krav") {
    linjer.push(
      `Krav om utbetaling av depositum, konto ${konto}`, "",
      `Leieforholdet mitt for ${bolig} er avsluttet. Jeg krever med dette at depositumet på konto ${konto}, ${belop} med opptjente renter, betales ut til meg, jf. husleieloven § 3-5 sjette ledd.`, "",
      "Jeg ber om at banken sender skriftlig varsel til utleieren om kravet, slik loven krever, og at beløpet betales ut til meg hvis utleieren ikke innen fem uker etter at varselet er sendt fremmer krav etter § 3-5 fjerde ledd eller dokumenterer å ha reist søksmål.", "",
      "Jeg ber også om å få vite hvilken dato varselet blir sendt.", "",
      `Pengene kan betales til konto ${utbetaling}.`,
    );
  } else if (variant === "etterFrist") {
    const frist = vurdering.frist ? norskDato(vurdering.frist, false) : "[datoen fristen gikk ut]";
    linjer.push(
      `Utbetaling av depositum, konto ${konto}`, "",
      `Jeg har krevd at depositumet på konto ${konto} betales ut til meg. Etter det jeg vet, ble utleieren varslet, og femukersfristen i husleieloven § 3-5 sjette ledd gikk ut ${frist}.`, "",
      "Hvis utleieren ikke innen fristen har fremmet krav etter § 3-5 fjerde ledd eller dokumentert å ha reist søksmål, skal banken betale beløpet til meg. Jeg ber om at det skjer nå.", "",
      "Hvis banken mener utleieren har gjort noe av dette, ber jeg om en kopi av dokumentasjonen og en skriftlig begrunnelse.", "",
      `Pengene kan betales til konto ${utbetaling}.`,
    );
  } else if (variant === "bestrid") {
    linjer.push(
      `Utleierens krav om skyldig leie fra depositumskonto ${konto}`, "",
      `Jeg har fått varsel om at utleieren krever skyldig leie utbetalt fra depositumskontoen min for ${bolig}. Jeg er ikke enig i kravet.`, "",
      "[Velg ett av disse og slett det andre:]",
      "Vedlagt er bekreftelsen på at jeg har klaget saken inn til Husleietvistutvalget. Beløpet kan derfor ikke betales ut til utleieren før saken er avgjort, jf. husleieloven § 3-5 fjerde ledd bokstav c og femte ledd.",
      "Leien ble ikke betalt til en konto i samme bank som depositumet, og vi har ikke avtalt det skriftlig. Vilkårene i husleieloven § 3-5 fjerde ledd bokstav a er derfor ikke oppfylt.", "",
      "Jeg ber om skriftlig bekreftelse på at beløpet blir stående på kontoen.",
    );
  } else {
    linjer.push(`Depositumskonto ${konto}`);
  }

  if (vurdering.renteForLav) {
    linjer.push("",
      "Rente på depositumskontoen",
      `Renten på depositumskontoen er ${prosent(parseTall(inn.depositumsrente))}, mens bankens vanligste sparekonto med flytende rente har ${prosent(parseTall(inn.sparerente))}. Husleieloven § 3-5 annet ledd krever vanlige rentevilkår. Forbrukertilsynet mener i brev til bankene 6. februar 2026 at renten minst skal tilsvare renten på bankens vanligste sparekonto med flytende rente. Jeg ber banken vurdere renten for hele perioden kontoen har stått, og svare skriftlig.`);
  }
  linjer.push("", "Med vennlig hilsen", navn);
  return linjer.join("\n");
}

/** Brev til utleieren. variant: "samtykke" eller "ulovlig". */
export function brevTilUtleier(variant, inn, idag) {
  const navn = felt(inn.navn, "ditt navn");
  const bolig = felt(inn.bolig, "adressen du leide");
  const utleier = felt(inn.utleier, "utleierens navn");
  const belop = parseTall(inn.depositum) > 0 ? kroner(parseTall(inn.depositum)) : "[beløpet]";
  const utbetaling = felt(inn.utbetalingskonto, "kontonummeret pengene skal til");
  const linjer = [`Til ${utleier}`, "", `Dato: ${norskDato(idag, false)}`, ""];
  if (variant === "ulovlig") {
    linjer.push(
      `Krav om tilbakebetaling av depositum for ${bolig}`, "",
      `Jeg betalte ${belop} i depositum, men pengene ble ikke satt på en depositumskonto i mitt navn, slik husleieloven § 3-5 krever. Etter husleieloven § 3-7 kan jeg kreve beløpet tilbake.`, "",
      `Jeg ber om at ${belop} betales til konto ${utbetaling} innen 14 dager fra i dag. Jeg krever også forsinkelsesrente fra den dagen beløpet ble betalt, jf. § 3-7 tredje ledd.`, "",
      "Hvis beløpet ikke er betalt innen fristen, vil jeg klage saken inn til Husleietvistutvalget.",
    );
  } else {
    linjer.push(
      `Depositum for ${bolig}`, "",
      "Leieforholdet er avsluttet, og jeg ønsker depositumet tilbake.", "",
      `Jeg ber deg gi skriftlig samtykke til at depositumet, ${belop} med renter, betales ut til meg. Da kan banken betale med en gang, jf. husleieloven § 3-5 sjette ledd. Du kan skrive under på samtykket nedenfor og sende det til meg eller direkte til banken.`, "",
      "Hvis du mener du har krav på noe av beløpet, ber jeg om at du skriver hva kravet gjelder og hvor stort det er, så vi kan prøve å bli enige.", "",
      "Til orientering: Jeg har bedt, eller vil be, banken om å betale ut depositumet. Banken varsler deg da, og loven gir deg fem uker fra varselet er sendt til å dokumentere et krav.", "",
      "Samtykke:",
      `Jeg samtykker i at depositumet for ${bolig} betales ut til ${navn}.`, "",
      "Sted og dato: ______________________", "",
      `Underskrift: ______________________ (${utleier})`,
    );
  }
  linjer.push("", "Med vennlig hilsen", navn);
  return linjer.join("\n");
}

// ---------- Kalender (.ics) ----------

const icsTekst = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Bretter linjer til høyst 75 byte, slik RFC 5545 krever. */
export function brettLinje(linje) {
  const enc = new TextEncoder();
  const deler = [];
  let del = "", bytes = 0;
  for (const tegn of linje) {
    const n = enc.encode(tegn).length;
    const grense = deler.length ? 74 : 75; // fortsettelseslinjer starter med et mellomrom
    if (bytes + n > grense) { deler.push(del); del = ""; bytes = 0; }
    del += tegn; bytes += n;
  }
  deler.push(del);
  return deler.join("\r\n ");
}

/** En heldagshendelse som .ics-tekst. */
export function kalenderfil({ dato, tittel, beskrivelse, idag }) {
  const d = iso(dato).replace(/-/g, "");
  const neste = iso(leggTilDager(dato, 1)).replace(/-/g, "");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BoligStats Open//fa-depositumet-tilbake//NO", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:depositum-${d}@boligstats-open`,
    `DTSTAMP:${iso(idag).replace(/-/g, "")}T000000Z`,
    `DTSTART;VALUE=DATE:${d}`,
    `DTEND;VALUE=DATE:${neste}`,
    `SUMMARY:${icsTekst(tittel)}`,
    `DESCRIPTION:${icsTekst(beskrivelse)}`,
    "END:VEVENT", "END:VCALENDAR", "",
  ].map(brettLinje).join("\r\n");
}
