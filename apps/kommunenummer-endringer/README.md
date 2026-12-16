---
title: "Kommunekoder: gjør gamle kommune- og fylkesnummer om til dagens inndeling"
description: "Et kommandolinjeverktøy som koder om kommune- og fylkesnummer i en CSV-fil til et valgt års inndeling, med SSBs åpne endringstabeller."
lang: nb
type: app
date: 2026-12-16
updated: 2026-12-16
license: MIT
---

# Kommunekoder

`kommunekoder` gjør gamle kommunenummer og fylkesnummer om til inndelingen for et år du velger, framover eller
bakover i tid. Du gir det en CSV-fil og navnet på kolonnen med koder, og får tilbake den samme filen med fire nye
kolonner: den nye koden, navnet, en status og eventuelle kandidater. Når en kommune er delt, og tallene dine ikke kan
fordeles uten å gjette, fyller verktøyet ikke inn noen kode. Det sier fra i stedet.

Det bruker Statistisk sentralbyrås (SSB) åpne endringstabeller fra Klass, SSBs katalog over klassifikasjoner og
kodelister. En kopi av tabellene følger med, så verktøyet virker uten nett.

## Hvem det er for

Journalister, forskere, analytikere i kommuner og fylker, og studenter som skal sette sammen tidsserier på tvers av
kommunereformene i 2020 og 2024. Eksempler fra SSBs endringstabell (Klass 131 og 104):

- Halden hadde kode 0101 til 2020, 3001 fra 2020 og 3101 fra 2024.
- Snillfjord (5012) ble i 2020 delt mellom Heim (5055), Hitra (5056) og Orkland (5059).
- Ålesund (1507) ble i 2024 delt i Ålesund (1508) og Haram (1580).
- Fylket Viken (30) ble i 2024 delt i Østfold (31), Akershus (32) og Buskerud (33).

Vi har talt kodene i SSBs kodeliste ([Klass 131](https://www.ssb.no/klass/klassifikasjoner/131), datafilen som følger
med, hentet 2026-12-16): 422 kommunenummer var i bruk 1. januar 2019, 356 fra 1. januar 2020 og 357 fra 1. januar
2024, når koden 9999 «Uoppgitt» holdes utenfor.

Bruker du R, gjør pakken [norgeo](https://rdrr.io/cran/norgeo/f/README.md) mye av den samme jobben. Dette verktøyet
er for deg som jobber i JavaScript, TypeScript eller rett på kommandolinjen.

## Installer

Krever [Node.js](https://nodejs.org/) 22 eller nyere. Fra denne mappen i repoet:

```bash
npm install          # henter TypeScript og bygger til dist/
npm install -g .     # gjør kommandoen kommunekoder tilgjengelig overalt
```

Uten global installasjon kan du kjøre `node dist/src/cli.js` i stedet for `kommunekoder`.

## Bruk

```bash
kommunekoder oppdater <fil.csv> --kolonne <navn> --fra <år> [--til <år>] [--ut <fil.csv>]
kommunekoder kode <kode> [<kode> ...] --fra <år> [--til <år>]
kommunekoder hent [--ut <fil.json>]
kommunekoder --help
```

- `--fra` er året dataene dine er kodet etter. Et år betyr inndelingen som gjaldt 1. januar det året. Du kan også
  skrive en dato, som `2019-06-30`.
- `--til` er inndelingen du vil over til. Standard er året datafilen ble hentet (2026 for datafilen som følger
  med). Er `--til` eldre enn `--fra`, går omkodingen bakover.
- `--fylke` sier at kolonnen har fylkesnummer (to siffer) og ikke kommunenummer (fire siffer).
- Koder der Excel har fjernet nullen foran (`301` i stedet for `0301`) blir lest riktig.
- Skilletegnet (`;`, `,` eller tabulator) finnes automatisk, eller settes med `--skilletegn`.

### Slå opp koder

```console
$ kommunekoder kode 0101 1141 5012 --fra 2019 --til 2024
0101 -> 3101 Halden: endret
1141 -> 1103 Stavanger: del-av
5012 -> ?: flertydig (kandidater: 5055, 5056, 5059)

$ kommunekoder kode 1508 --fra 2024 --til 2019
1508 -> ?: flertydig (kandidater: 1504, 1523, 1529, 1534, 1546)
```

### Kod om en CSV-fil

`befolkning.csv`:

```csv
knr;folk
0101;31000
5012;900
```

```console
$ kommunekoder oppdater befolkning.csv --kolonne knr --fra 2019 --til 2024 --ut befolkning-2024.csv
2 rader omkodet fra 2019-01-01 til 2024-01-01. endret: 1, flertydig: 1.
Rader med status «flertydig» har tom kode: se kolonnen _kandidater.
```

`befolkning-2024.csv` (tallene i `folk` er bare et eksempel):

```csv
knr;folk;knr_2024;knr_navn;knr_status;knr_kandidater
0101;31000;3101;Halden;endret;
5012;900;;;flertydig;5055|5056|5059
```

Den opprinnelige kolonnen endres aldri. Uten `--ut` skrives resultatet til skjermen, så du kan sende det videre.

### Status

| Status | Betyr | Hva du gjør |
|---|---|---|
| `uendret` | Samme kode, samme område. | Ingenting. |
| `endret` | Ny kode, samme område. | Bruk den nye koden. |
| `del-av` | Området gikk inn i den nye koden sammen med andre (sammenslåing). | Summer radene per ny kode. |
| `delvis` | Koden finnes fortsatt, men en del av området hører til andre koder (se kandidater). Koden er fylt inn. | Tallene kan avvike. Hvor mye, vet ingen uten tall for hver del. |
| `flertydig` | Området er delt på flere koder. Ingen kode er fylt inn. | Finn tall for hver del, eller slå sammen kandidatene til ett område. |
| `ukjent` | Koden fantes ikke i inndelingen for `--fra`. | Sjekk koden og året. |
| `tom` | Cellen var tom. | |

Et eksempel på `delvis`: SSBs tabell for 1. januar 2026 viser at en del av Indre Østfold (3118) gikk til Nordre
Follo (3207) og Vestby (3216). Kommunen beholdt koden 3118.

### Som bibliotek

```js
import { convert, loadSnapshot } from "kommunekoder";

const ssb = loadSnapshot();
convert("0101", "kommune", 2019, 2024, ssb);
// { input: "0101", code: "3101", name: "Halden", status: "endret", candidates: ["3101"] }
```

### Oppdater tabellene

```bash
kommunekoder hent                 # overskriver data/klass.json i pakken
kommunekoder hent --ut klass.json # eller lagre en egen kopi ...
kommunekoder kode 0101 --fra 2019 --data klass.json  # ... og bruk den
```

## Slik virker det

SSBs endringstabell har én rad per endring: dato, gammel kode og ny kode. Når en gammel kode har flere rader på
samme dato, ble området delt. Verktøyet følger koden gjennom hver endring mellom `--fra` og `--til`, i rekkefølge.
Ender den i én kode, er svaret sikkert. Ender den i flere, er området delt, og verktøyet gjetter ikke. Til slutt
følger det svaret tilbake igjen: kommer flere gamle koder til den samme nye, er det en sammenslåing (`del-av`).

## Data og lisens

- **Data:** [Statistisk sentralbyrå (SSB)](https://www.ssb.no), Klass:
  [Standard for kommuneinndeling (131)](https://www.ssb.no/klass/klassifikasjoner/131) og
  [Standard for fylkesinndeling (104)](https://www.ssb.no/klass/klassifikasjoner/104), hentet fra
  [Klass-API-et](https://data.ssb.no/api/klass/v1/api-guide.html) (endepunktene `changes` og `codes`).
- **Lisens for dataene:** SSBs API-er bruker [CC BY 4.0](https://www.ssb.no/en/api), og SSB ber om å bli kreditert som
  Statistics Norway, SSB eller Statistisk sentralbyrå, med lenke til lisensen og beskjed om endringer
  ([SSBs lisensside](https://www.ssb.no/en/diverse/lisens)). Kilde: Statistisk sentralbyrå (SSB). Endringer: vi har
  bare tatt med kode, navn og datoer, og lagret dem i et kortere format i `data/klass.json`.
- **Datafilen** `data/klass.json` er hentet 2026-12-16 og er om lag 150 kB. Den har alle endringer SSB har registrert
  fra 1838 og fram til den datoen: 2 099 rader for kommuner og 54 for fylker. Lag den på nytt med `npm run hent-data`.
- **Koden** er MIT-lisensiert.

## Personvern og nett

Omkodingen skjer på maskinen din. Filene dine sendes ingen steder. Den eneste kommandoen som bruker nett, er
`kommunekoder hent`, som henter de åpne tabellene fra `data.ssb.no` uten å sende noe om deg eller dataene dine.
Ingen API-nøkkel, ingen konto, ingen sporing.

## Test og bygg

```bash
npm test         # bygger med tsc og kjører testene med node:test
npm run build    # bare bygg, til dist/
```

Testene sjekker reglene på en oppdiktet inndeling, kjente tilfeller fra reformene i 2020 og 2024 i SSBs tabeller,
CSV-lesing og kommandolinjen.

## Begrensninger

- **Ingen vekting.** En delt kommune fordeles ikke etter folketall eller areal. Det ville vært et anslag, og v1
  lager ingen anslag.
- **Fylker gjennom Viken og andre sammenslåtte fylker.** Tabellen går via fylket som fantes imellom. Østfold (01) i
  2019 gir derfor `flertydig` med kandidatene 31, 32 og 33 i 2024, fordi Viken ble delt i tre. Har du fylkestall på
  tvers av 2020 og 2024, er det sikrere å kode om på kommunenivå og summere opp til fylke.
- **Bare kommuner og fylker.** Ikke bydeler, grunnkretser eller postnummer.
- **Bare så ny som datafilen.** Endringer etter 2026-12-16 er ikke med før du kjører `kommunekoder hent`.
- **Eldre historikk** er med slik SSB har registrert den. Testene dekker reformene i 2020 og 2024.
- **Ikke publisert til et pakkeregister ennå** (npm). Installer fra kildekoden som vist over.

---

Et gratis verktøy fra [BoligStats](https://boligstats.no) · [Kildekode (MIT)](https://github.com/glumbis/BoligStats-Opensource/tree/main/apps/kommunenummer-endringer)
