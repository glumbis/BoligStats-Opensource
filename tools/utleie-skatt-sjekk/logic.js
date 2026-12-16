// Leier du ut? Regler og utregninger for skatt på utleie av bolig og fritidsbolig. Ren modul uten DOM,
// testet i logic.test.mjs. Alt som kan endre seg står her øverst, med kilde og datoen det ble sjekket.

export const SJEKKET = "2026-12-16";

/**
 * Skatteloven § 7-2 (utleieinntekt fra egen bolig og fritidseiendom), slik den gjelder fra inntektsåret 2025.
 * Kilde: https://lovdata.no/lov/1999-03-26-14/§7-2, sjekket 2026-12-16.
 * Utdypet i Skatte-ABC 2025, emne B-17 «Bolig – utleie (fritaksbehandling)»:
 * https://www.skatteetaten.no/rettskilder/type/handboker/skatte-abc/2025/b-17-bolig--utleie-fritaksbehandling/, sjekket 2026-12-16.
 */
export const LOV = {
  paragraf72: "https://lovdata.no/lov/1999-03-26-14/§7-2",
  skatteAbc: "https://www.skatteetaten.no/rettskilder/type/handboker/skatte-abc/2025/b-17-bolig--utleie-fritaksbehandling/",
  // § 7-2 første ledd: langtidsutleie er leieforhold som varer sammenhengende minst 30 dager.
  langtidDager: 30,
  // § 7-2 første ledd bokstav b: utleie av hele eller større del av egen bolig er skattefri når leieinntekten
  // i inntektsåret ikke overstiger 20 000 kr. Overskrides grensen, er samtlige leieinntekter for hele året
  // skattepliktige (Skatte-ABC 2025 B-17-4.5).
  grenseStorDel: 20000,
  // § 7-2 annet ledd: 85 prosent av utleieinntekten over bunnfradraget regnes som inntekt.
  sjablongAndel: 0.85,
};

/**
 * Bunnfradrag (fribeløp) for korttidsutleie av egen bolig og utleie av fritidseiendom, per bolig og per år.
 * 15 000 kr fra inntektsåret 2025 (lov 20. desember 2024 nr. 86), 10 000 kr i 2024.
 * Kilder: https://lovdata.no/lov/1999-03-26-14/§7-2 og
 * https://www.skatteetaten.no/ordbok/boligveiledning/bolig---utleie---fritaksbehandling/ («15 000 kroner (10 000 i 2024)»).
 * Prop. 1 LS (2026–2027) punkt 5.1 beskriver 15 000 kr som gjeldende regel, uten forslag om endring:
 * https://www.regjeringen.no/contentassets/36e022cd31e34350b61a5f2c7b33fa74/no/pdfs/prp202620270001ls0dddpdfs.pdf
 * Sjekket 2026-12-16.
 */
export const BUNNFRADRAG = { 2024: 10000, 2025: 15000, 2026: 15000 };

/**
 * Skatt på alminnelig inntekt for personer: 22 % i 2024, 2025 og 2026. 18,5 % i tiltakssonen (innsatssonen):
 * Finnmark og kommunene Karlsøy, Kvænangen, Kåfjord, Lyngen, Nordreisa, Skjervøy og Storfjord.
 * Kilder: https://www.skatteetaten.no/en/rates/general-income/ (22,0 og 18,5 prosent),
 * https://www.skatteetaten.no/rettskilder/type/skattedirektoratets-meldinger/forskuddsmeldingen-2024/,
 * https://www.skatteetaten.no/en/rettskilder/type/skattedirektoratets-meldinger/forskuddsmeldingen-2025/
 * og Prop. 1 LS (2026–2027) tabell 1.5 for 2026. Sjekket 2026-12-16.
 */
export const SKATTESATS = { vanlig: 0.22, tiltakssonen: 0.185 };

/**
 * Leieinntekter fra utleieformidlere (som Airbnb) rapporteres til Skatteetaten og forhåndsutfylles, men du må
 * selv sjekke at de er med. I 2024 rapporterte formidlerne om lag 13,3 milliarder kroner fra rundt 123 000
 * boliger og hytter. Kilde: Skatteetaten, pressemelding 17.07.2025,
 * https://www.skatteetaten.no/en/press/nyhetsrommet/kraftig-vekst-i-innrapporterte-leieinntekter/, sjekket 2026-12-16.
 * Næringsvirksomhet: overskudd kan skattlegges med opp mot 50,6 prosent. Kilde:
 * https://www.skatteetaten.no/person/skatt/hjelp-til-riktig-skatt/bolig-og-eiendeler/bolig-eiendom-tomt/utleie/, sjekket 2026-12-16.
 */
export const SKATTEETATEN = {
  utleie: "https://www.skatteetaten.no/person/skatt/hjelp-til-riktig-skatt/bolig-og-eiendeler/bolig-eiendom-tomt/utleie/",
  rapportering: "https://www.skatteetaten.no/en/press/nyhetsrommet/kraftig-vekst-i-innrapporterte-leieinntekter/",
  naeringMaksSats: 0.506,
};

export const AAR = Object.keys(BUNNFRADRAG).map(Number);

/**
 * Leser et kronebeløp slik folk skriver det: «15 000», «15.000», «15 000,50», «kr 1500».
 * Gir null for tomt felt og NaN for noe som ikke er et tall.
 */
export function lesBelop(verdi) {
  if (verdi === null || verdi === undefined) return null;
  if (typeof verdi === "number") return Number.isFinite(verdi) ? verdi : NaN;
  let s = String(verdi).trim().toLowerCase().replace(/^kr\.?/, "").replace(/(kr|,-)$/, "").replace(/[\s  ]/g, "");
  if (s === "") return null;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, ""); // punktum som tusenskille
  s = s.replace(",", ".");
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  return Number(s);
}

/** Kronebeløp med norske tusenskiller, rundet til hele kroner. */
export function kr(n) {
  const r = Math.round(n);
  return `${r < 0 ? "−" : ""}${Math.abs(r).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} kr`;
}

const prosent = (x) => `${String(Math.round(x * 1000) / 10).replace(".", ",")} %`;
const S = prosent(LOV.sjablongAndel);
const R = prosent(1 - LOV.sjablongAndel);

/** 85 % av det som overstiger bunnfradraget. Beløp og fradrag er allerede din andel. */
export function sjablong(inntekt, fradrag) {
  return LOV.sjablongAndel * Math.max(0, inntekt - fradrag);
}

/**
 * Langtidsutleie av egen bolig, § 7-2 første ledd.
 * utleidDel: "halvEllerMindre" (du bruker minst halvparten selv, regnet etter utleieverdi) eller "merEnnHalv".
 * inntektStorDel: leie i perioden der mer enn halvparten var utleid (det 20 000-grensen måles mot).
 * Gir { skattefri, grunn } der grunn er "egenBruk", "under20000" eller "over20000".
 */
export function langtidEgenBolig(utleidDel, inntektStorDel) {
  if (utleidDel === "halvEllerMindre") return { skattefri: true, grunn: "egenBruk" };
  if (inntektStorDel <= LOV.grenseStorDel) return { skattefri: true, grunn: "under20000" };
  return { skattefri: false, grunn: "over20000" };
}

/** Bruker du minst halvparten selv, regnet etter hva delene ville gitt i leie? */
export function utleidDelFraLeieverdi(egenDel, utleidDel) {
  return egenDel >= utleidDel ? "halvEllerMindre" : "merEnnHalv";
}

/**
 * Hovedfunksjonen. Inndata (strenger fra skjemaet eller tall):
 *   aar: 2024 | 2025 | 2026
 *   hva: "egenBolig" | "fritid" | "annen"
 *   langInntekt, langInntektStorDel, kortInntekt, kostnader (egen bolig)
 *   utleidDel: "halvEllerMindre" | "merEnnHalv" | "regnUt", med leieverdiEgen og leieverdiUtleid ved "regnUt"
 *   inntekt (fritid og annen), kostnader (annen)
 *   eierandel: prosent, standard 100
 *   sone: "vanlig" | "tiltakssonen"
 * Alle beløp gjelder hele boligen for hele året; verktøyet regner ut din andel.
 */
export function vurder(inn = {}) {
  const feil = [];
  const aar = Number(inn.aar);
  if (!AAR.includes(aar)) feil.push(`Velg inntektsår (${AAR.join(", ")}).`);
  const hva = inn.hva;
  if (!["egenBolig", "fritid", "annen"].includes(hva)) feil.push("Velg hva du leier ut.");
  const sats = SKATTESATS[inn.sone] ?? SKATTESATS.vanlig;

  const belop = (felt, navn, { paakrevd = false } = {}) => {
    const v = lesBelop(inn[felt]);
    if (v === null) {
      if (paakrevd) feil.push(`Skriv inn ${navn}.`);
      return 0;
    }
    if (Number.isNaN(v)) { feil.push(`${stor(navn)} må være et tall.`); return 0; }
    if (v < 0) { feil.push(`${stor(navn)} kan ikke være negativ.`); return 0; }
    return v;
  };

  let andel = 1;
  const eier = lesBelop(String(inn.eierandel ?? "").replace("%", ""));
  if (eier !== null) {
    if (Number.isNaN(eier) || eier <= 0 || eier > 100) feil.push("Eierandelen må være et tall over 0 og høyst 100 prosent.");
    else andel = eier / 100;
  }

  if (feil.length) return { feil };
  const fradrag = BUNNFRADRAG[aar] * andel;
  const deler = []; // { tekst, skattepliktig, pliktig } per del; pliktig = skal skattlegges, også om beløpet blir 0
  const punkter = [];
  const varsler = [];

  if (hva === "egenBolig") {
    const lang = belop("langInntekt", "leieinntekten fra leieforhold på 30 dager eller mer");
    const kort = belop("kortInntekt", "leieinntekten fra leieforhold under 30 dager");
    const kost = belop("kostnader", "kostnadene");
    if (lesBelop(inn.langInntekt) === null && lesBelop(inn.kortInntekt) === null) feil.push("Skriv inn minst én leieinntekt.");
    let utleid = inn.utleidDel;
    if (lang > 0) {
      if (utleid === "regnUt") {
        const egen = belop("leieverdiEgen", "leieverdien av delen du bruker selv", { paakrevd: true });
        const ut = belop("leieverdiUtleid", "leieverdien av delen du leier ut", { paakrevd: true });
        if (!feil.length && egen + ut === 0) feil.push("Minst én av leieverdiene må være over 0.");
        utleid = utleidDelFraLeieverdi(egen, ut);
      } else if (!["halvEllerMindre", "merEnnHalv"].includes(utleid)) {
        feil.push("Svar på hvor stor del av boligen du leier ut.");
      }
    }
    let storDel = lang;
    if (lang > 0 && utleid === "merEnnHalv" && lesBelop(inn.langInntektStorDel) !== null) {
      storDel = belop("langInntektStorDel", "leien i perioden du leide ut mer enn halvparten");
      if (storDel > lang) feil.push("Leien i perioden du leide ut mer enn halvparten kan ikke være høyere enn all langtidsleie.");
    }
    if (feil.length) return { feil };

    if (lang > 0) {
      const l = langtidEgenBolig(utleid, storDel);
      if (l.grunn === "egenBruk") {
        deler.push({ tekst: "Langtidsleie: skattefri fordi du bruker minst halvparten av boligen selv, regnet etter utleieverdi (§ 7-2 første ledd a).", skattepliktig: 0 });
      } else if (l.grunn === "under20000") {
        deler.push({ tekst: `Langtidsleie: skattefri fordi leien for perioden du leide ut mer enn halvparten, ${kr(storDel)}, ikke er over ${kr(LOV.grenseStorDel)} (§ 7-2 første ledd b).`, skattepliktig: 0 });
      } else {
        const netto = (lang - kost) * andel;
        deler.push({
          tekst: `Langtidsleie: skattepliktig. Du leide ut mer enn halvparten, og leien for den perioden, ${kr(storDel)}, er over ${kr(LOV.grenseStorDel)}. Da er all langtidsleie for hele året skattepliktig, og du får fradrag for kostnader: (${kr(lang)} − ${kr(kost)})${andel < 1 ? ` × ${prosent(andel)}` : ""} = ${kr(netto)}.`,
          skattepliktig: netto, pliktig: true,
        });
        if (netto < 0) punkter.push("Kostnadene er høyere enn leien. Underskuddet gir fradrag i annen inntekt, så skatten din blir lavere.");
      }
      if (kort > 0) {
        varsler.push("Korttidsutleie i samme periode som langtidsutleie teller med når man vurderer om du bruker minst halvparten selv, og om 20 000-grensen er nådd (Skatte-ABC B-17-4.6). Verktøyet regner ikke med dette. Har du hatt begge deler samtidig, sjekk regelen.");
      }
    }
    if (kort > 0) {
      const skp = sjablong(kort * andel, fradrag);
      deler.push({
        tekst: skp > 0
          ? `Korttidsleie: de første ${kr(fradrag)} er skattefrie. ${S} av resten er skattepliktig: ${S} × (${kr(kort * andel)} − ${kr(fradrag)}) = ${kr(skp)}. Du får ikke fradrag for kostnader; de er regnet inn i de ${R}.`
          : `Korttidsleie: skattefri fordi ${kr(kort * andel)} ikke er over bunnfradraget på ${kr(fradrag)} (§ 7-2 annet ledd).`,
        skattepliktig: skp, pliktig: skp > 0,
      });
    }
    if (!deler.length) deler.push({ tekst: "Du har ikke ført opp noen leieinntekt, så det er ingenting å skatte av.", skattepliktig: 0 });
    if (andel < 1 && kort > 0) punkter.push(`Bunnfradraget gjelder per bolig og deles etter eierandel. Din andel er ${prosent(andel)}, så ditt bunnfradrag er ${kr(fradrag)}.`);
  } else if (hva === "fritid") {
    const inntekt = belop("inntekt", "leieinntekten", { paakrevd: true });
    if (feil.length) return { feil };
    const skp = sjablong(inntekt * andel, fradrag);
    deler.push({
      tekst: skp > 0
        ? `Fritidsbolig du bruker selv: de første ${kr(fradrag)} er skattefrie. ${S} av resten er skattepliktig: ${S} × (${kr(inntekt * andel)} − ${kr(fradrag)}) = ${kr(skp)}. Kostnader er regnet inn i de ${R}.`
        : `Fritidsbolig du bruker selv: skattefri fordi ${kr(inntekt * andel)} ikke er over bunnfradraget på ${kr(fradrag)} (§ 7-2 annet ledd).`,
      skattepliktig: skp, pliktig: skp > 0,
    });
    punkter.push("Regelen gjelder bare når du selv bruker hytta i rimelig omfang over tid. Har den fått preg av å være en utleiehytte, er all leie skattepliktig etter vanlige regler: velg «Bolig eller hytte jeg ikke bruker selv».");
    if (andel < 1) punkter.push(`Bunnfradraget gjelder per fritidseiendom og deles etter eierandel: ditt er ${kr(fradrag)}.`);
  } else {
    const inntekt = belop("inntekt", "leieinntekten", { paakrevd: true });
    const kost = belop("kostnader", "kostnadene");
    if (feil.length) return { feil };
    const netto = (inntekt - kost) * andel;
    deler.push({
      tekst: `Bolig eller hytte du ikke bruker selv: all leie er skattepliktig fra første krone, og du får fradrag for kostnader: (${kr(inntekt)} − ${kr(kost)})${andel < 1 ? ` × ${prosent(andel)}` : ""} = ${kr(netto)}.`,
      skattepliktig: netto, pliktig: true,
    });
    if (netto < 0) punkter.push("Kostnadene er høyere enn leien. Underskuddet gir fradrag i annen inntekt, så skatten din blir lavere.");
  }

  const skattepliktig = deler.reduce((s, d) => s + d.skattepliktig, 0);
  const skatt = skattepliktig * sats;
  const status = !deler.some((d) => d.pliktig) ? "skattefri" : skatt < 0 ? "underskudd" : "skattepliktig";

  varsler.push("Leier du ut gjennom en formidler, som Airbnb, rapporterer formidleren leieinntekten til Skatteetaten, og den kan stå ferdig utfylt i skattemeldingen. Du må likevel selv sjekke at beløpene er med og riktige.");
  varsler.push(`Er utleien så omfattende at den regnes som næringsvirksomhet, gjelder andre regler, og overskuddet kan skattlegges med opp mot ${prosent(SKATTEETATEN.naeringMaksSats)}.`);

  return {
    feil: [],
    aar,
    hva,
    status,
    sats,
    skattepliktig,
    skatt,
    deler,
    punkter,
    varsler,
    overskrift:
      status === "skattefri" ? "Leieinntekten ser ut til å være skattefri."
      : status === "underskudd" ? `Utleien gir underskudd: skatten din blir om lag ${kr(-skatt)} lavere.`
      : `Anslått skatt: om lag ${kr(skatt)} for ${aar}.`,
  };
}

const stor = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Ren tekst av resultatet, til «Kopier tekst» og utskrift. */
export function oppsummering(v) {
  if (!v || v.feil?.length) return "";
  const linjer = [
    `Skatt på utleie, inntektsåret ${v.aar}`,
    "",
    v.overskrift,
    `Skattepliktig inntekt (anslag): ${kr(v.skattepliktig)}. Skattesats: ${prosent(v.sats)}.`,
    "",
    ...v.deler.map((d) => `- ${d.tekst}`),
    ...v.punkter.map((p) => `- ${p}`),
    "",
    ...v.varsler.map((p) => `- ${p}`),
    "",
    `Regler: skatteloven § 7-2 (${LOV.paragraf72}) og Skatteetaten (${SKATTEETATEN.utleie}). Sjekket ${SJEKKET}.`,
    "Dette er et anslag, ikke skatterådgivning.",
  ];
  return linjer.join("\n");
}
