// Arbeidsavtale-sjekk: ren logikk, uten DOM.
// Sjekker en arbeidsavtale mot minstekravene i arbeidsmiljøloven § 14-6 og fristene i § 14-5.

// ---------------------------------------------------------------------------
// Regler som kan endres. Alle sjekket 2026-12-16.
// ---------------------------------------------------------------------------

/** Dagen de nye reglene om arbeidsavtale trådte i kraft (lov 15. desember 2023 nr. 88).
 *  https://lovdata.no/dokument/LTI/lov/2023-12-15-88 (sjekket 2026-12-16) */
export const IKRAFT_NYE_REGLER = "2024-07-01";

/** Arbeidsmiljøloven § 14-5 andre ledd: varer arbeidsforholdet mer enn en måned, skal skriftlig avtale foreligge
 *  «snarest mulig og senest sju dager etter at arbeidsforholdet begynte».
 *  https://lovdata.no/lov/2005-06-17-62/§14-5 (sjekket 2026-12-16) */
export const FRIST_DAGER_LANGT_ARBEIDSFORHOLD = 7;

/** § 14-5 tredje ledd: kortere enn en måned, eller utleie av arbeidskraft: avtale «umiddelbart».
 *  Arbeidstilsynet: «senest samme dag som arbeidsforholdet starter».
 *  https://www.arbeidstilsynet.no/lonn-og-ansettelse/arbeidsavtale/ (sjekket 2026-12-16) */
export const FRIST_DAGER_KORT_ELLER_UTLEIE = 0;

/** Før 1. juli 2024 var fristen én måned (Arbeidstilsynet: «mot tidligere én måned»).
 *  https://www.arbeidstilsynet.no/lonn-og-ansettelse/arbeidsavtale/ (sjekket 2026-12-16) */
export const ELDRE_FRIST_MANEDER = 1;

/** Overgangsregel, lov 15. desember 2023 nr. 88 del III nr. 3: for arbeidsforhold som fantes 1. juli 2024 skal
 *  avtalen suppleres hvis arbeidstaker ber om det, «senest to måneder etter at den er mottatt».
 *  https://lovdata.no/dokument/LTI/lov/2023-12-15-88 (sjekket 2026-12-16) */
export const OVERGANG_FRIST_MANEDER = 2;

/** § 14-6 første ledd bokstav a til q. `nar` sier når punktet gjelder:
 *  "alltid", "midlertidig" (bare midlertidig ansatte), "provetid" (bare med prøvetid),
 *  "utleid" (bare utleid fra bemanningsforetak) eller "hvis-finnes" (loven sier «eventuelle» eller «avtale om»).
 *  `henvisning`: § 14-6 andre ledd lar bokstav g til k, m, p og q stå som en henvisning til lov, forskrift
 *  eller tariffavtale. https://lovdata.no/lov/2005-06-17-62/§14-6 (sjekket 2026-12-16) */
export const PUNKTER = [
  { id: "a", nar: "alltid", tittel: "Hvem partene er",
    forklaring: "Navnet ditt, og arbeidsgiverens navn og organisasjonsnummer.",
    en: "the identity of the parties" },
  { id: "b", nar: "alltid", tittel: "Arbeidsplassen",
    forklaring: "Hvor du jobber. Har du ikke fast arbeidsplass, skal det stå at du jobber flere steder eller velger selv, og arbeidsgiverens forretningsadresse.",
    en: "the place of work (or that I work in different places, with the employer's business address)" },
  { id: "c", nar: "alltid", tittel: "Hva du skal gjøre",
    forklaring: "En beskrivelse av arbeidet, eller tittel, stilling eller arbeidskategori.",
    en: "a description of the work, or my title, position or job category" },
  { id: "d", nar: "alltid", tittel: "Når du begynte",
    forklaring: "Datoen arbeidsforholdet starter.",
    en: "the start date" },
  { id: "e", nar: "midlertidig", tittel: "Hvor lenge og hvorfor midlertidig",
    forklaring: "Forventet varighet, og grunnlaget for at ansettelsen er midlertidig (for eksempel vikariat), jf. § 14-9.",
    en: "the expected duration of the temporary employment and the legal basis for it (section 14-9)" },
  { id: "f", nar: "provetid", tittel: "Prøvetid",
    forklaring: "Hvis du har prøvetid: hvor lang den er og hva som gjelder.",
    en: "the probation terms" },
  { id: "g", nar: "alltid", henvisning: true, tittel: "Ferie og feriepenger",
    forklaring: "Retten til ferie og feriepenger, hvordan det bestemmes når du tar ferie, og annet fravær arbeidsgiver betaler.",
    en: "holiday and holiday pay, how the holiday dates are set, and any other paid leave" },
  { id: "h", nar: "alltid", henvisning: true, tittel: "Oppsigelse",
    forklaring: "Oppsigelsesfristen for deg og for arbeidsgiver, og hvordan arbeidsforholdet avsluttes.",
    en: "the notice periods for both parties and the procedure for ending the employment" },
  { id: "i", nar: "alltid", henvisning: true, tittel: "Lønn, tillegg og utbetaling",
    forklaring: "Lønnen når du starter, tillegg og andre godtgjøringer (for eksempel pensjon, kost- eller nattgodtgjørelse), hvordan og når lønnen betales. Hver del skal stå for seg.",
    en: "the starting pay, each supplement and other benefit stated separately, and how and when pay is paid" },
  { id: "j", nar: "alltid", henvisning: true, tittel: "Arbeidstid",
    forklaring: "Hvor lenge og når du jobber per dag og uke. Varierer det, skal avtalen si det og si hvordan det bestemmes når du skal jobbe.",
    en: "the length and placement of daily and weekly working hours, or, if they vary, how my working times are set" },
  { id: "k", nar: "alltid", henvisning: true, tittel: "Pauser",
    forklaring: "Hvor lange pausene er.",
    en: "the length of breaks" },
  { id: "l", nar: "hvis-finnes", tittel: "Særlig arbeidstidsordning",
    forklaring: "Har du en avtale om særlig arbeidstid, for eksempel fleksibel eller redusert arbeidstid (§ 10-2 andre til fjerde ledd), skal den stå i avtalen.",
    en: "any agreement on a special working-time arrangement (section 10-2)" },
  { id: "m", nar: "alltid", henvisning: true, tittel: "Vaktendringer og ekstra arbeid",
    forklaring: "Hvordan vakter i arbeidsplanen kan endres (§ 10-3), og hva som gjelder for arbeid ut over avtalt tid, også betalingen for det.",
    en: "the arrangements for shift changes (section 10-3) and for work beyond agreed hours, including pay for it" },
  { id: "n", nar: "hvis-finnes", tittel: "Tariffavtale",
    forklaring: "Hvilke tariffavtaler som gjelder for deg, og hvem partene er hvis de er utenfor bedriften.",
    en: "any collective agreements that apply, and who the parties to them are" },
  { id: "o", nar: "utleid", tittel: "Hvem du leies ut til",
    forklaring: "Navnet på bedriften du leies ut til, så snart det er kjent.",
    en: "the identity of the user undertaking I am hired out to" },
  { id: "p", nar: "hvis-finnes", henvisning: true, tittel: "Kompetanseutvikling",
    forklaring: "Retten til opplæring og kompetanseutvikling arbeidsgiver eventuelt tilbyr.",
    en: "any right to training offered by the employer" },
  { id: "q", nar: "alltid", henvisning: true, tittel: "Pensjon, forsikring og andre trygdeytelser",
    forklaring: "Ytelser til sosial trygghet som arbeidsgiver betaler for (for eksempel pensjon, forsikring, sykelønn), og navnet på dem som får innbetalingene.",
    en: "the social security benefits the employer pays for, and the names of the institutions receiving the payments" },
];

// ---------------------------------------------------------------------------
// Datoer: «ÅÅÅÅ-MM-DD», regnet i UTC så sommertid ikke flytter dager.
// ---------------------------------------------------------------------------

/** Gir Date (UTC midnatt) for en gyldig «ÅÅÅÅ-MM-DD», ellers null (også 2025-02-30 og tom tekst). */
export function lesDato(tekst) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tekst ?? "").trim());
  if (!m) return null;
  const [ar, mnd, dag] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(ar, mnd - 1, dag));
  return d.getUTCFullYear() === ar && d.getUTCMonth() === mnd - 1 && d.getUTCDate() === dag ? d : null;
}

export function iso(d) {
  return d.toISOString().slice(0, 10);
}

export function leggTilDager(dato, dager) {
  const d = lesDato(dato);
  return d ? iso(new Date(d.getTime() + dager * 86400000)) : null;
}

/** Samme dato så mange måneder senere; finnes ikke datoen (31. til februar), blir det siste dag i måneden. */
export function leggTilManeder(dato, maneder) {
  const d = lesDato(dato);
  if (!d) return null;
  const ar = d.getUTCFullYear(), mnd = d.getUTCMonth() + maneder;
  const sisteDag = new Date(Date.UTC(ar, mnd + 1, 0)).getUTCDate();
  return iso(new Date(Date.UTC(ar, mnd, Math.min(d.getUTCDate(), sisteDag))));
}

/** Hele dager fra a til b (negativt hvis b er før a). */
export function dagerMellom(a, b) {
  const da = lesDato(a), db = lesDato(b);
  return da && db ? Math.round((db - da) / 86400000) : null;
}

/** «1. juli 2024» */
export function datoTekst(dato, sprak = "nb") {
  const d = lesDato(dato);
  if (!d) return "";
  const nb = ["januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"];
  const en = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return sprak === "en"
    ? `${d.getUTCDate()} ${en[d.getUTCMonth()]} ${d.getUTCFullYear()}`
    : `${d.getUTCDate()}. ${nb[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

// ---------------------------------------------------------------------------
// Regler
// ---------------------------------------------------------------------------

/** Begynte arbeidsforholdet før de nye reglene? Da gjelder overgangsregelen. */
export function forNyeRegler(start) {
  const d = lesDato(start);
  return d !== null && iso(d) < IKRAFT_NYE_REGLER;
}

/** Punktene som gjelder for deg. profil: { midlertidig: bool, provetid: "ja"|"nei"|"vet-ikke", utleid: bool } */
export function gjeldendePunkter(profil = {}) {
  return PUNKTER.filter((p) =>
    p.nar === "midlertidig" ? !!profil.midlertidig
      : p.nar === "provetid" ? profil.provetid !== "nei"
        : p.nar === "utleid" ? !!profil.utleid
          : true);
}

/**
 * Sorterer svarene. svar: { a: "ja"|"nei"|"ikke-aktuelt", ... }; mangler et svar, er punktet ikke sjekket.
 * «ikke-aktuelt» godtas bare for punkter loven sier gjelder «eventuelle» ting; ellers regnes det som ikke sjekket.
 */
export function vurderAvtale(svar = {}, profil = {}) {
  const r = { ok: [], mangler: [], ikkeSjekket: [], ikkeAktuelt: [], merknader: [] };
  for (const p of gjeldendePunkter(profil)) {
    const s = svar[p.id];
    if (s === "ja") r.ok.push(p);
    else if (s === "nei") r.mangler.push(p);
    else if (s === "ikke-aktuelt" && p.nar === "hvis-finnes") r.ikkeAktuelt.push(p);
    else r.ikkeSjekket.push(p);
  }
  const mangler = new Set(r.mangler.map((p) => p.id));
  // § 14-6 tredje og fjerde ledd: hva som legges til grunn når opplysningen mangler.
  if (mangler.has("e")) r.merknader.push("midlertidig-uklart");
  if (mangler.has("j")) r.merknader.push("omfang-uklart");
  if (r.mangler.some((p) => p.henvisning)) r.merknader.push("henvisning-holder");
  return r;
}

/**
 * Fristen for skriftlig avtale (§ 14-5).
 * inn: { start: "ÅÅÅÅ-MM-DD", kort: bool (varer én måned eller kortere), utleid: bool, idag: "ÅÅÅÅ-MM-DD" }
 * ut: { feil } eller { regel: "sju-dager"|"samme-dag"|"eldre-regler", frist, dagerIgjen }
 *     dagerIgjen < 0 betyr at fristen er passert.
 */
export function fristForAvtale({ start, kort = false, utleid = false, idag } = {}) {
  if (!lesDato(start)) return { feil: "start" };
  if (!lesDato(idag)) return { feil: "idag" };
  let regel, frist;
  if (forNyeRegler(start)) {
    regel = "eldre-regler";
    frist = leggTilManeder(start, ELDRE_FRIST_MANEDER);
  } else if (kort || utleid) {
    regel = "samme-dag";
    frist = leggTilDager(start, FRIST_DAGER_KORT_ELLER_UTLEIE);
  } else {
    regel = "sju-dager";
    frist = leggTilDager(start, FRIST_DAGER_LANGT_ARBEIDSFORHOLD);
  }
  return { regel, frist, dagerIgjen: dagerMellom(idag, frist), harStartet: dagerMellom(start, idag) >= 0 };
}

/** Overgangsregelen: frist for å supplere avtalen, regnet fra dagen arbeidsgiver får forespørselen. */
export function fristOppdatering(mottatt) {
  return leggTilManeder(mottatt, OVERGANG_FRIST_MANEDER);
}

// ---------------------------------------------------------------------------
// Brevet
// ---------------------------------------------------------------------------

/**
 * Lager en høflig e-post til arbeidsgiver.
 * inn: { sprak: "nb"|"en", harAvtale: bool, start, mangler: [punkt], frist, oppdateringsfrist, navn, arbeidsgiver }
 * Gir tom tekst når det ikke er noe å be om (avtalen finnes og ingenting mangler).
 */
export function lagBrev({ sprak = "nb", harAvtale = true, start = "", mangler = [], frist = "", oppdateringsfrist = "", navn = "", arbeidsgiver = "" } = {}) {
  if (harAvtale && mangler.length === 0) return "";
  const en = sprak === "en";
  const navnRen = String(navn).trim(), agRen = String(arbeidsgiver).trim();
  const gammel = forNyeRegler(start);
  const linjer = [];
  const liste = mangler.map((p) => `- ${en ? p.en : p.tittel.toLowerCase()} (${en ? "letter" : "bokstav"} ${p.id})`);

  if (en) {
    linjer.push(`Subject: Request for ${harAvtale ? "an updated" : "a written"} employment contract`, "");
    linjer.push(agRen ? `Dear ${agRen},` : "Hello,", "");
    if (!harAvtale) {
      linjer.push(`${start ? `My start date is ${datoTekst(start, "en")}, and I` : "I"} have not yet received a written employment contract. Under the Norwegian Working Environment Act (arbeidsmiljøloven) section 14-5, all employees must have a written contract${frist && !gammel ? `, and the deadline for mine is ${datoTekst(frist, "en")}` : ""}.`);
      linjer.push("", "Could you please send me a written contract that includes the information required by section 14-6?");
    } else {
      linjer.push("I have read through my employment contract and cannot find the following information, which the Working Environment Act (arbeidsmiljøloven) section 14-6 requires:", "", ...liste, "");
      linjer.push("Could you please send me an updated contract that includes this? Where the law allows it, a reference to the relevant law or collective agreement is fine.");
      if (gammel) {
        linjer.push("", `My employment began before 1 July 2024. Under the transitional rule in Act of 15 December 2023 no. 88, part III, the contract must be updated with the requirements added by that amendment as soon as possible and no later than two months after such a request is received${oppdateringsfrist ? `, that is by ${datoTekst(oppdateringsfrist, "en")}` : ""}.`);
      }
    }
    linjer.push("", "Thank you in advance.", "", "Kind regards,", navnRen || "[your name]");
  } else {
    linjer.push(`Emne: Forespørsel om ${harAvtale ? "oppdatert" : "skriftlig"} arbeidsavtale`, "");
    linjer.push(agRen ? `Hei ${agRen},` : "Hei,", "");
    if (!harAvtale) {
      linjer.push(`${start ? `Arbeidsforholdet mitt har startdato ${datoTekst(start)}, og jeg` : "Jeg"} har ennå ikke fått en skriftlig arbeidsavtale. Etter arbeidsmiljøloven § 14-5 skal alle ansatte ha en skriftlig arbeidsavtale${frist && !gammel ? `, og fristen for min er ${datoTekst(frist)}` : ""}.`);
      linjer.push("", "Kan du sende meg en skriftlig arbeidsavtale med opplysningene som § 14-6 krever?");
    } else {
      linjer.push("Jeg har gått gjennom arbeidsavtalen min og finner ikke disse opplysningene, som arbeidsmiljøloven § 14-6 krever:", "", ...liste, "");
      linjer.push("Kan du sende meg en oppdatert arbeidsavtale med dette? Der loven tillater det, holder det å vise til loven eller tariffavtalen.");
      if (gammel) {
        linjer.push("", `Arbeidsforholdet mitt begynte før 1. juli 2024. Etter overgangsregelen i lov 15. desember 2023 nr. 88 del III skal avtalen suppleres med kravene fra lovendringen tidligst mulig og senest to måneder etter at en slik forespørsel er mottatt${oppdateringsfrist ? `, altså innen ${datoTekst(oppdateringsfrist)}` : ""}.`);
      }
    }
    linjer.push("", "Takk på forhånd.", "", "Vennlig hilsen", navnRen || "[navnet ditt]");
  }
  return linjer.join("\n");
}
