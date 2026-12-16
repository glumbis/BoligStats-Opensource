---
title: "Adressevask: rens og stedfest norske adresser på din egen maskin"
description: "Gratis kommandolinjeverktøy som retter adresser i en CSV-fil mot Kartverkets adresseregister og legger til postnummer, kommune, gnr/bnr og koordinater."
lang: nb
type: app
date: 2026-12-16
updated: 2026-12-16
license: MIT
---

# Adressevask

Adressevask tar en CSV-fil med norske adresser, slik folk faktisk skriver dem («Storgt. 1», «Karl Johans gt 22,
159 Oslo», «Thorvald Meyers gate 30, Oslo»), og finner hver adresse i Kartverkets offisielle adresseregister.
Den skriver ut en ny fil med alle de gamle kolonnene, pluss:

- den offisielle adresseteksten, gatenavn, husnummer og bokstav,
- postnummer og poststed, kommunenummer og kommunenavn,
- gårdsnummer, bruksnummer, festenummer og undernummer (gnr/bnr/fnr/unr),
- koordinater (breddegrad og lengdegrad),
- en status, en score fra 0 til 100 og en merknad som sier hva som ble rettet eller hvorfor raden er usikker.

Registeret lastes ned én gang og ligger på din egen disk. Etter det sendes ingenting av det du vasker noe sted.

**Ærlig om grensene:** Adressevask gjetter ikke. En rad den ikke er sikker på, får status «usikker» og en
forklaring. En rad den ikke finner, får «ikke funnet» og ingen adresse. Se over de usikre radene før du bruker
fila til noe viktig.

## Hvem det er for

- Journalister og forskere som skal sette adresser på kart eller koble dem mot kommune og grunnkrets.
- Frivillige organisasjoner, små bedrifter og kommuneansatte som skal rydde i medlems-, kunde- eller
  eiendomslister.
- Utviklere som trenger en gratis norsk geokoder (adresse til koordinat) i Node.js.

Det passer særlig når lista er sensitiv, for eksempel adresser til personer, fordi oppslaget skjer lokalt.

## Installer

Du trenger [Node.js](https://nodejs.org/) 22 eller nyere. Adressevask er ikke publisert i et pakkeregister
ennå, så du installerer fra kildekoden i denne mappen:

```bash
cd apps/adressevask
npm install          # installerer TypeScript (bare for byggingen) og bygger til dist/
npm install -g .     # gjør kommandoen «adressevask» tilgjengelig overalt
```

Vil du ikke installere globalt, kjør `node dist/src/cli.js` i stedet for `adressevask`.

## Bruk

### 1. Last ned adresseregisteret (én gang)

```bash
adressevask hent              # hele landet
adressevask hent 0301 3405    # bare Oslo og Lillehammer
adressevask hent 03 32        # bare fylkene Oslo og Akershus
```

Områdekodene er kommunenummer (fire siffer) eller fylkesnummer (to siffer). `0000` er hele landet.
Registeret lagres i `~/.adressevask`. Velg en annen mappe med `--data <mappe>` eller miljøvariabelen
`ADRESSEVASK_DATA`.

Målt 16.12.2026 på en vanlig Windows-PC: landsfila var 152 MB å laste ned og ga 2 606 045 adresser.
Nedlasting og utpakking tok halvannet minutt, og den lokale kopien tar 289 MB på disk. Å lese den inn tar
rundt 16 sekunder og bruker rundt 0,6 GB minne for hver vask. Laster du bare ned kommunene eller fylkene du
trenger, går alt raskere.

Kartverket oppdaterer kommunefilene daglig og fylkes- og landsfilene ukentlig
([data.norge.no](https://data.norge.no/en/datasets/8f1151bf-ad63-3e47-adbb-143f876776ee)). Kjør
`adressevask hent` på nytt når du vil ha ferske data.

### 2. Vask en fil

```bash
adressevask vask kunder.csv
```

Dette skriver `kunder-vasket.csv` ved siden av originalen. Adressevask finner selv kolonnene med adresse,
postnummer og sted når overskriftene heter noe vanlig (Adresse, Gateadresse, Postnr, Postnummer, Poststed,
Sted, Kommune og liknende). Ellers velger du dem med `-k`, i rekkefølge:

```bash
adressevask vask liste.csv -k Gate -k Postnr -k By -o liste-renset.csv
```

Fila kan være skilt med semikolon (som når norsk Excel lagrer CSV), komma eller tabulator, og være lagret
som UTF-8 eller Windows-1252. Den nye fila skrives som UTF-8 med samme skilletegn, og med en
byte-rekkefølgemerke (BOM) så Excel viser æ, ø og å riktig.

### 3. Slå opp én adresse

```bash
adressevask sok "Storgt. 1, 2609 Lillehammer"
```

```text
Status: sikker (score 100)
Adresse: Storgata 1, 2609 LILLEHAMMER
Kommune: 3405 LILLEHAMMER
Gnr/bnr: 62/26
Koordinater (lat, lon): 61.107551, 10.472494
Kilde: © Kartverket, Matrikkelen - Adresse, CC BY 4.0, uttrekk 16.12.2026
```

### Uten nedlasting: `--nett`

For noen få adresser kan du slå opp direkte hos Kartverkets åpne adresse-API i stedet for å laste ned
registeret:

```bash
adressevask sok "Karl Johans gt. 22, 0159 Oslo" --nett
adressevask vask kort-liste.csv --nett
```

Da sendes adresseteksten i hver rad (ikke resten av raden) til Kartverket. `--nett` tar høyst 1000 ulike
adresser per kjøring, fordi Kartverket skriver at API-et ikke egner seg for å hente ut komplette datasett, og
anbefaler å laste ned filene for større mengder
([data.norge.no](https://data.norge.no/en/datasets/8f1151bf-ad63-3e47-adbb-143f876776ee),
[API-beskrivelsen](https://ws.geonorge.no/adresser/v1/)).

## Hva kolonnene betyr

| Kolonne | Innhold |
|---|---|
| `vask_status` | `sikker`, `usikker` (sjekk raden) eller `ikke funnet` (ingen adresse fylt inn) |
| `vask_score` | 0 til 100. 90 eller mer og bare ett treff gir «sikker», 50 til 89 gir «usikker» |
| `vask_merknad` | Hva som ble rettet, eller hvorfor raden er usikker eller ikke funnet |
| `vask_adressetekst` | Den offisielle adressen, for eksempel «Storgata 1» eller «Dompenhytta, Mesnaelva 120» |
| `vask_adressenavn`, `vask_nummer`, `vask_bokstav` | Gatenavn, husnummer og bokstav hver for seg |
| `vask_postnummer`, `vask_poststed` | Postnummer og poststed fra registeret |
| `vask_kommunenummer`, `vask_kommunenavn` | Kommunen adressen ligger i |
| `vask_gardsnummer`, `vask_bruksnummer`, `vask_festenummer`, `vask_undernummer` | Eiendommen adressen hører til (matrikkelnummer) |
| `vask_lat`, `vask_lon` | Adressepunktet i EUREF89 geografisk (EPSG:4258); på kartnivå det samme som GPS-koordinater (WGS84) |
| `vask_adresseid` | Kartverkets id for adressen |
| `vask_kilde` | Kildehenvisningen og datoen for uttrekket |

## Slik finner den adressen

1. Teksten deles i gatenavn, husnummer, bokstav, postnummer og sted. Et postnummer som har mistet nullen
   foran i et regneark (150 i stedet for 0150), får den tilbake. Bruksenhetsnummer som H0101 ignoreres.
2. Gatenavnet sammenlignes uten vanlige skrivemåte-forskjeller: «Storgata», «Storgaten», «Storgate» og
   «Storgt.» er det samme, og det samme er «Kirkeveien», «Kirkevegen» og «Kirkevn.», «Kongens gate» og
   «Kongensgate», og den gamle skrivemåten «aa» for «å».
3. Finnes ikke navnet, prøves den nærmeste stavemåten (Levenshtein-avstand), først blant gatene på stedet.
   Da står det i merknaden hva navnet ble tolket som, og en større feil gir lavere score.
4. Husnummeret må finnes. Adressevask tar aldri nærmeste nummer. Bokstaven må stemme hvis den er oppgitt.
5. Postnummer og sted brukes for å velge mellom like gatenavn i ulike kommuner, og mellom to gater med samme
   navn i én kommune. Et feil postnummer med riktig sted rettes, med en merknad.
6. Er det flere mulige adresser, blir raden «usikker», med de første stedene i merknaden.

Matrikkeladresser (adresser uten gatenavn, skrevet som gnr/bnr, for eksempel «182/4, Lillehammer» eller
«gnr 182 bnr 4 Lillehammer») blir også funnet.

## Hva som forlater maskinen din

- `adressevask hent` laster ned registeret fra Geonorge (`nedlasting.geonorge.no`). Bestillingen inneholder
  bare hvilke områder du vil ha, ingen e-post eller andre opplysninger.
- `adressevask vask` og `adressevask sok` uten `--nett` sender ingenting. Alt skjer på din maskin.
- Med `--nett` sendes adresseteksten til Kartverkets adresse-API (`ws.geonorge.no`).

Adressevask har ingen konto, ingen API-nøkkel og ingen sporing.

## Datakilde og lisens

Adressene kommer fra datasettet [Matrikkelen - Adresse](https://kartkatalog.geonorge.no/metadata/uuid/f7df7a18-b30f-4745-bd64-d0863812350c)
fra Kartverket, lastet ned som CSV fra Geonorge, og fra
[Kartverkets åpne adresse-API](https://ws.geonorge.no/adresser/v1/) med `--nett`. Datasettet er åpne data
under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.no). Kartverket ber om kildehenvisningen
«© Kartverket» ([vilkår for bruk](https://www.kartverket.no/api-og-data/vilkar-for-bruk)).

Hver rad i fila Adressevask skriver, har derfor kolonnen `vask_kilde` med «© Kartverket, Matrikkelen - Adresse,
CC BY 4.0» og datoen for uttrekket. Behold den, eller skriv kilden et annet sted, når du deler fila videre.

Koden er fri under MIT-lisensen.

## Bruk som bibliotek

```js
import { homedir } from "node:os";
import { join } from "node:path";
import { loadRegister, matchAddress } from "adressevask";

const register = await loadRegister(join(homedir(), ".adressevask"));
const result = matchAddress("Thorvald Meyers gt 30, Oslo", register);
// { status: "sikker", score: 100, merknad: "", address: { adressetekst: "Thorvald Meyers gate 30", ... } }
```

`matchOnline(tekst)` gjør det samme mot API-et, `cleanTable(rader, kolonner, match, kilde)` vasker en hel
tabell, og `downloadRegister(områder, mappe)` gjør det `hent` gjør. Typene følger med.

## Test og bygg

```bash
npm install
npm test         # bygger med tsc og kjører testene med Node sin innebygde testløper
npm run build    # bare bygg, til dist/
```

Testene bruker et lite oppdiktet register med de vanskelige tilfellene: samme gate i to kommuner, to gater
med samme navn i én kommune, bokstav på husnummeret, adressetilleggsnavn, matrikkeladresser, postbokser,
skrivefeil, feil postnummer og nummer som ikke finnes. De kjører uten nett.

## Grenser

- Postboksadresser («Postboks 123») finnes ikke i adresseregisteret, som bare har vegadresser og
  matrikkeladresser, og postnummer bare for vegadressene, ikke for postbokser
  ([data.norge.no](https://data.norge.no/en/datasets/8f1151bf-ad63-3e47-adbb-143f876776ee)). De får «ikke funnet».
- Gatenavn med tall inne i navnet blir ikke delt riktig. Et ordenstall først i navnet, som i
  «7. juni-plassen» og «17. mai gata», går bra.
- Gamle stedsnavn som ikke ligner det nye (for eksempel «Trondhjem» for Trondheim) blir ikke kjent igjen som
  sted.
- En adresse som bare består av et adressetilleggsnavn og et sted, uten gate og nummer, blir ikke funnet.
- Leiligheter: bruksenhetsnummer (H0101) brukes ikke. Svaret gjelder adressen, ikke leiligheten.
- Koordinatene er adressepunktet i registeret. Registeret har egne atkomstpunkt (inngang eller innkjørsel)
  for noen adresser; dem tar Adressevask ikke med.
- Registeret er så ferskt som siste `hent`. Nye eller endrede adresser kommer med først når du henter på nytt.
- Det er ikke publisert i et pakkeregister (npm) ennå.

---

Et gratis verktøy fra [BoligStats](https://boligstats.no) · Kildekode (MIT)
