---
title: "Samværskalender: lag en ferdig kalender for samvær og delt bosted"
description: "Gjør vanlig samværsrett, annenhver uke, 2-2-5-5 eller 2-2-3 og skoleferiene om til en kalender med netter hos hver forelder og en .ics-fil."
lang: nb
type: tool
date: 2026-12-16
updated: 2026-12-16
license: MIT
---

# Samværskalender: lag en ferdig kalender for samvær og delt bosted

Du velger ordningen dere har, når den starter og når skoleferiene er. Verktøyet lager en kalender for perioden (opptil
tre år) som viser hvem barnet sover hos hver natt, med byttedager og røde dager. Du får også:

- hvor mange netter barnet er hos hver av dere, totalt og per måned, og hvor mange ganger barnet bytter hjem,
- et anslag på samværsklassen som NAV bruker i barnebidraget,
- en tekst som kan kopieres eller skrives ut og legges ved avtalen,
- en kalenderfil (`.ics`) med begges dager eller bare den enes, som går inn i Google Kalender, Outlook og Apple Kalender.

Alt skjer i nettleseren. Ingenting du skriver sendes noe sted, og ingenting lagres, heller ikke i nettleseren.
Kalenderen er et hjelpemiddel, ikke en bindende avtale.

## Hvem det er for

Foreldre som ikke bor sammen og vil se hva en ordning betyr i praksis, eller trenger en felles kalender. Også
familievernkontorer, meklere og advokater som vil vise foreldre en ordning på en side.

## Ordningene

| Ordning | Slik regner verktøyet |
|---|---|
| Vanlig samværsrett | Forelder 2 har annenhver helg (fredag til søndag, eller til mandag morgen) og én kveld i uka med overnatting (mandag–torsdag, eller ingen). |
| Annenhver uke (7–7) | Sju netter hos hver. Byttedagen er ukedagen til startdatoen. |
| 2-2-5-5 | Forelder 1 har alltid mandag og tirsdag, forelder 2 alltid onsdag og torsdag. Helgene (fredag–søndag) veksler. |
| 2-2-3 | To, to og tre netter hos hver. Uka etter er speilvendt. |

Uka (mandag–søndag) med startdatoen er uka der forelder 2 har helgen. Rytmen gjelder også før startdatoen.
Ferier og andre perioder som brukeren legger inn, går foran rytmen. Står to perioder over hverandre, gjelder den
nederste, og siden sier fra. I en periode er «til» byttedagen: natten før er den siste.

## Regler og kilder

Sjekket 16. desember 2026. Alle regler og tall står øverst i `logic.js`, med lenke til kilden.

| Regel | Kilde |
|---|---|
| «Vanleg samværsrett» er en ettermiddag i uka med overnatting, annenhver helg, til sammen tre uker i sommerferien og annenhver høst-, jule-, vinter- og påskeferie | [Barneloven § 43](https://lovdata.no/lov/1981-04-08-7/§43) |
| Barnet kan bo fast hos begge (delt bosted) eller hos én | [Barneloven § 36](https://lovdata.no/lov/1981-04-08-7/§36) |
| Det som er best for barnet, skal komme først | [Barneloven § 48](https://lovdata.no/lov/1981-04-08-7/§48) |
| Foreldre avtaler selv bosted og samvær | [Regjeringen.no: avtaler om fast bosted og samvær](https://www.regjeringen.no/no/tema/familie-og-barn/innsiktsartikler/bosted-og-samvar/avtaler-om-fast-bosted-og-samvar/id749587/) |
| Samværsklasse 1: 2–3 netter i snitt per måned, 2: 4–8, 3: 9–13, 4: 14–15 | [Forskrift om fastsetjing og endring av fostringstilskot og barnebidrag § 9](https://lovdata.no/dokument/SF/forskrift/2003-01-15-123) |
| NAV avgjør klassen med sin samværskalkulator; samvær uten overnatting er alltid klasse 1 | [NAV: barnebidrag](https://www.nav.no/barnebidrag) |
| Helligdagene og hvordan påsken regnes | [Helligdagsfredloven § 2](https://lovdata.no/lov/1995-02-24-12/§2) |
| 1. og 17. mai er høytidsdager | [Lov om 1. og 17. mai som høgtidsdager § 1](https://lovdata.no/dokument/NL/lov/1947-04-26-1) |
| Kommunen fastsetter skoleruta (skole- og feriedager) | [Opplæringslova § 14-1](https://lovdata.no/lov/2023-06-09-30/§14-1) |
| Mekling er gratis; familievernkontoret hjelper med samarbeid og avtaler | [Bufdir: mekling](https://www.bufdir.no/familie/samlivsbrudd/mekling/), [Bufdir: foreldresamarbeid](https://www.bufdir.no/familie/foreldresamarbeid/) |
| Kalenderfilen | [RFC 5545 (iCalendar)](https://www.rfc-editor.org/rfc/rfc5545) |

## Begrensninger

- Skoleferiene må skrives inn. De er ulike fra kommune til kommune, så verktøyet har ingen datoer selv.
- Samværsklassen er et anslag: netter delt på antall måneder i perioden, avrundet til nærmeste hele natt. NAV
  bruker sin egen samværskalkulator og avgjør klassen. Klassene gjelder når barnet bor fast hos én forelder.
- Bare overnattinger telles. Samvær uten overnatting, klokkeslett for henting og hvem som kjører, er ikke med.
- Ordninger som endrer seg med barnets alder, eller avtaler som bare gjelder noen uker, må legges inn som egne
  perioder.
- En ny barnelov ([lov 20. juni 2025 nr. 40](https://lovdata.no/dokument/LTI/lov/2025-06-20-40)) er vedtatt, men
  gjelder først fra den dagen Kongen bestemmer. 16. desember 2026 gjaldt fortsatt barneloven fra 1981, og verktøyet
  følger den. Sjekk om den nye loven har trådt i kraft, og hva den sier om samvær.
- Verktøyet vurderer ikke om en ordning er god for barnet. Det kan bare foreldrene, og ved uenighet familievernet
  eller retten.

Dette er et hjelpemiddel, ikke juridisk rådgivning.

## Kjør og test

Fra roten av repoet:

```bash
python -m http.server
# åpne http://localhost:8000/tools/samvaerskalender-generator/

node --test "tools/samvaerskalender-generator/*.test.mjs"
```

Filene:

- `logic.js`: alle regler og utregninger, uten DOM. Tallene som kan endres står øverst med kilde og dato.
- `logic.test.mjs`: tester for hver ordning, ferier, overlapp, feil input, skuddår, årsskifte, grenser og kalenderfilen.
- `app.js`: kobler logikken til siden.
- `index.html`, `style.css`: siden. Ingen eksterne filer, skrifter eller sporing.

Et gratis verktøy fra [BoligStats](https://boligstats.no) · MIT-lisens.
