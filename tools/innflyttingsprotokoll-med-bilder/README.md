---
title: "Inn- og utflyttingsprotokoll med bilder"
description: "Gratis protokoll for leiebolig på mobilen: sjekkliste rom for rom, bilder med fingeravtrykk, utskrift til signering og sammenligning ved utflytting."
lang: nb
type: tool
date: 2026-12-16
updated: 2026-12-16
license: MIT
---

# Inn- og utflyttingsprotokoll med bilder

Gå gjennom leieboligen rom for rom på mobilen: velg tilstand for hvert punkt, skriv notater og ta bilder. Verktøyet
lager en protokoll som kan skrives ut eller lagres som PDF og signeres av begge parter. Ved utflytting åpner du
protokollfila fra innflyttingen og får de samme rommene, med svarene og bildene fra innflyttingen ved siden av.

Ingenting sendes fra nettleseren. Utkastet lagres i nettleserens IndexedDB på enheten, så arbeidet ikke forsvinner om
siden lastes på nytt (bilder er for store for localStorage). Det kan slettes med en knapp, og brukeren blir bedt om å
laste ned protokollfila.

## Hvem det er for

Leietakere og private utleiere, særlig studenter og de som leier ut én bolig og ikke har et eget system for protokoll.

## Hva det gjør

- Sjekkliste med forslag til rom og punkter. Alt kan endres, legges til og fjernes.
- Felt for adresse, dato, parter, strøm- og vannmåler og nøkler.
- Bilder fra kamera eller galleri. Hvert bilde gjøres mindre (høyst 1600 punkter på lengste side), lagres som JPEG uten
  bildeinformasjon som GPS-posisjon, og får tidspunktet det ble lagt inn, filtiden og et SHA-256-fingeravtrykk.
- Et fingeravtrykk for hele protokollen (all tekst, alle valg og alle bildenes fingeravtrykk). Det står på utskriften.
- Utskrift med signaturfelt (`window.print()`, «Lagre som PDF»), «Kopier tekst», og nedlasting av protokollfila (.json).
- Når en protokollfil åpnes, kontrolleres den, og fingeravtrykket til hvert bilde regnes ut på nytt. Bilder som ikke
  stemmer, vises med advarsel.
- Ved utflytting: hvert punkt sammenlignes med innflyttingen (dårligere, bedre, nytt notat, ikke sjekket).
- Veiledende dato for å melde fra om mangler etter innflytting, og fristen på fem uker for depositum med kalenderfil (.ics).

## Regler og kilder (sjekket 2026-12-16)

| Regel i verktøyet | Kilde |
|---|---|
| Fem uker fra banken sendte varsel om utbetaling av depositum (gjelder både utleier og leietaker som får varselet) (`DEPOSITUM_VARSELFRIST_DAGER = 35`) | [Husleieloven § 3-5](https://lovdata.no/lov/1999-03-26-17/§3-5), [Husbanken: Depositum og garanti](https://www.husbanken.no/husleie/depositum-og-garanti/) |
| Melde fra om mangler «innen rimelig tid»; Husbanken skriver at det vanligvis er innen 14 dager (`REKLAMASJON_VEILEDENDE_DAGER = 14`, veiledende) | [Husleieloven § 2-8](https://lovdata.no/lov/1999-03-26-17/§2-8), [Husbanken: Reklamasjon](https://husbanken.no/husleie/inn-og-utflytting/reklamasjon/) |
| De fleste punktene i «Hele boligen» følger tingene leieren skal vedlikeholde («Sikringsskap» er lagt til av oss) | [Husleieloven § 5-3](https://lovdata.no/lov/1999-03-26-17/§5-3) |
| Krav til boligen ved innflytting og tilbakelevering (slit og elde) | [§ 2-2](https://lovdata.no/lov/1999-03-26-17/§2-2), [§ 10-2](https://lovdata.no/lov/1999-03-26-17/§10-2), [§ 10-3](https://lovdata.no/lov/1999-03-26-17/§10-3) |
| Protokoll datert og signert av begge, bilder, avlesning av målere | [Husbanken: Inn- og utflytting](https://www.husbanken.no/husleie/inn-og-utflytting/) |
| Ingen protokollregel i loven i dag; utvalget foreslår en oppfordring til felles gjennomgang og protokoll | [NOU 2024: 19 Ny boligleielov](https://www.regjeringen.no/no/dokumenter/nou-2024-19/id3059742/), kapittel 13 |
| Ønsket om en digital protokoll med bilder | [Innspill fra Norsk studentorganisasjon til Husleielovutvalget (18.04.2024)](https://files.nettsteder.regjeringen.no/wpuploads01/sites/548/ninja-forms/2/20240418-Innspill-fra-Norsk-studentorganisasjon-til-husleielovutvalgets-videre-arbeid.pdf) |
| SHA-256 | [NIST FIPS 180-4](https://doi.org/10.6028/NIST.FIPS.180-4), [Web Crypto `digest()`](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest) |
| Kalenderfil | [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545) |

Husleieloven er lest i versjonen som gjelder fra 1. juli 2026 (sist endret ved lov 12. juni 2026 nr. 22). Tallene som kan
endre seg, står øverst i `logic.js` med kilde og dato.

## Grenser

- Ikke juridisk rådgivning.
- Fingeravtrykket viser bare at et bilde i protokollfila ikke er endret etter at det ble lagt inn. Det viser ikke når
  eller hvor bildet ble tatt. Tidspunktene kommer fra klokka på enheten.
- Fingeravtrykket for hele protokollen er bare nyttig hvis begge parter har samme protokollfil og en signert utskrift
  med koden. Send fila til den andre parten.
- Utkastet ligger bare i denne nettleseren på denne enheten. Sletter nettleseren data, er det borte. Last ned fila.
- Mange bilder gir en stor fil og kan gjøre utskriften treg på eldre mobiler. Høyst
  60 bilder per rom.
- «Dårligere enn ved innflytting» betyr ikke at leietakeren må betale (husleieloven § 10-2 om slit og elde).
- Sammenligningen kobler rom og punkter på navn. Får et rom nytt navn ved utflytting, blir det ikke sammenlignet.
- Trenger en nettleser med ES-moduler, Web Crypto og IndexedDB, og må åpnes over `https://` eller `localhost`.

## Kjør og test

Fra roten av repoet:

```bash
python -m http.server 8000
# åpne http://localhost:8000/tools/innflyttingsprotokoll-med-bilder/

node --test "tools/innflyttingsprotokoll-med-bilder/*.test.mjs"
```

Testene (Node 22+) dekker datoregning (skuddår, årsskifte, null og negative dager, ugyldige datoer, år etter 9999), fristene,
fingeravtrykk og bildekontroll, sammenligning av inn og ut, kontroll av filer som åpnes (også tilstander som «constructor»), tekstutgaven og kalenderfila.

Lisens: MIT. Et gratis verktøy fra [BoligStats](https://boligstats.no).
