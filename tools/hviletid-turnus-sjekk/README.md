---
title: "Sjekk turnusen din: hviletid etter arbeidsmiljøloven"
description: "Lim inn vaktene og se hvor du får under 11 timer fri mellom vaktene, under 35 timer fri på sju dager eller søndager på rad."
lang: nb
type: tool
date: 2026-12-16
updated: 2026-12-16
license: MIT
---

# Sjekk turnusen din: hviletid etter arbeidsmiljøloven

Et gratis verktøy i nettleseren som sjekker en vaktplan mot hviletidsreglene i
[arbeidsmiljøloven § 10-8](https://lovdata.no/lov/2005-06-17-62/§10-8). Du limer inn vaktene, eller henter dem fra en
.ics- eller CSV-fil, og får vite:

- hvilke vaktskifter som gir mindre enn 11 timer fri (for eksempel kveldsvakt fulgt av dagvakt),
- om neste friperiode er lang nok til kompenserende hvile, og hvor det er to korte hviletider på rad,
- hvilke vakter som er over 13 timer, slik at døgnet fra vaktstart har mindre enn 11 timer fri,
- hvilke sjudagersperioder som mangler 35 timer sammenhengende fri,
- hvor mange søndager du jobber, og hvor du jobber flere søndager på rad.

Til slutt får du et kort sammendrag i ren tekst til tillitsvalgt eller verneombud, med en «Kopier tekst»-knapp og
utskrift. Alt skjer i nettleseren. Ingenting sendes noe sted, og ingenting lagres.

## Hvem det er for

Sykepleiere, helsefagarbeidere og andre som jobber turnus eller skift, og tillitsvalgte og verneombud som går
gjennom vaktplaner. Universitetet i Bergen skriver at opp mot 83 % av sykepleierne har rapportert vakter med kort
hviletid i turnusen
([UiB, 2025](https://www.uib.no/forskning/aktuelt/ett-enkelt-grep-kan-kutte-sykefravaer-og-spare-millioner)). En
studie ved Haukeland universitetssjukehus med 811 helsearbeidere fant at en turnus med færre hviletider under 11
timer ga færre sykefraværsdager enn en vanlig turnus
([Djupedal mfl., JAMA Network Open, 2025](https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2838879)).

## Reglene og kildene

Alle regler ble sjekket 2026-12-16. Tallene står som konstanter øverst i [`logic.js`](logic.js), med kilde.

| Regel | Tall | Kilde |
|---|---|---|
| Arbeidsfri i løpet av 24 timer, mellom to hovedarbeidsperioder | minst 11 timer | [aml. § 10-8 første ledd](https://lovdata.no/lov/2005-06-17-62/§10-8) |
| Arbeidsfri i løpet av sju dager | minst 35 timer | [aml. § 10-8 andre ledd](https://lovdata.no/lov/2005-06-17-62/§10-8) |
| Kortest det kan avtales med tillitsvalgte (i virksomhet med tariffavtale) | 8 timer / 28 timer | [aml. § 10-8 tredje ledd](https://lovdata.no/lov/2005-06-17-62/§10-8) |
| 28 timer i uka er «en absolutt grense» | | [Arbeidstilsynet](https://www.arbeidstilsynet.no/arbeidstid-og-organisering/arbeidstid/) |
| Kompenserende hvile: time for time, senest etter neste arbeidsperiode (16 + 8 + 13 timer gir krav på 14 timer fri) | 11 + underskuddet | [Arbeidstilsynet](https://www.arbeidstilsynet.no/arbeidstid-og-organisering/arbeidstid/) |
| Unntak i tariffavtale fra fagforening med innstillingsrett | | [aml. § 10-12 fjerde ledd](https://lovdata.no/lov/2005-06-17-62/§10-12) |
| Arbeidstilsynet kan samtykke i unntak for helse- og omsorgsarbeid der arbeidet delvis er passivt | | [aml. § 10-12 sjuende ledd](https://lovdata.no/lov/2005-06-17-62/§10-12) |
| Søndagsarbeid er arbeid fra kl. 18 dagen før til kl. 22 på søndagen | | [aml. § 10-10 første ledd](https://lovdata.no/lov/2005-06-17-62/§10-10) |
| Fri søndagen etter en søndag med arbeid; med avtale inntil tre søndager på rad, i snitt fri annenhver over 26 uker | 3 | [aml. § 10-8 fjerde ledd](https://lovdata.no/lov/2005-06-17-62/§10-8), [Arbeidstilsynet](https://www.arbeidstilsynet.no/arbeidstid-og-organisering/arbeidstid/sondagsarbeid/) |
| Sommertid fra kl. 02 siste søndag i mars til kl. 03 siste søndag i oktober | UTC+1 / UTC+2 | [forskrift om sommertid § 2](https://lovdata.no/forskrift/2007-12-14-1420) |

Verktøyet viser tre nivåer:

- **OK:** minst hovedregelen.
- **Under hovedregelen:** kan være lovlig med en skriftlig avtale med tillitsvalgte eller en tariffavtale.
- **Under grensen for avtale:** under 8 timer i døgnet eller 28 timer på sju dager, eller mer enn tre søndager på rad.
  8-timersgrensen har unntak for overtid og utkalling som trengs for å unngå alvorlige driftsforstyrrelser, og en
  tariffavtale etter § 10-12 fjerde ledd eller samtykke fra Arbeidstilsynet (sjuende ledd) kan gå lenger.

Verktøyet kan derfor ikke si at noe er ulovlig. Det sier hvor vaktplanen er under lovens hovedregel, så du vet hva du
kan spørre om.

## Forutsetninger og grenser

- **Norsk tid.** Alle tider leses som tid i Norge. Hvile regnes i virkelige timer, så natten sommertiden starter er en
  time kortere. En tid som ikke finnes (02:00–02:59 når sommertiden starter) leses som normaltid; en tid som finnes to
  ganger (02:00–02:59 når den slutter) leses som sommertid.
- **Hver pause mellom to vakter er en friperiode.** En delt vakt med kort pause skal skrives som én vakt. Vakter som
  henger sammen (en slutter når neste starter) regnes som én arbeidsperiode.
- **Sjudagersperiodene** starter på dagen du velger (mandag som standard). Loven sier «sju dager», men ikke hvilken dag perioden starter.
  Tiden før første og etter siste vakt regnes som fri; perioder der det avgjør svaret, er merket.
- **Lange vakter:** en vakt på over 13 timer flagges fordi døgnet som starter med vakten, da har under 11 timer fri.
  Andre 24-timersvinduer sjekkes ikke.
- **Søndager:** bare søndager, ikke helligdager. Gjennomsnittet over 26 uker regnes ikke ut; verktøyet viser antallet.
- **.ics:** tider med «Z» er UTC, andre tider leses som norsk tid uansett TZID. Heldagshendelser hoppes over.
  Gjentakende hendelser (RRULE) leses ikke.
- **Ikke med:** beredskapsvakt, overtid, grensene for arbeidstid per dag og uke, nattarbeid og egne regler i
  tariffavtaler.
- En vakt over 48 timer avvises som trolig skrivefeil.

Dette er ikke juridisk rådgivning. Om noe er lovlig hos deg, avhenger av avtalene på arbeidsplassen. Spør tillitsvalgt,
verneombud eller [Arbeidstilsynet](https://www.arbeidstilsynet.no/kontakt-oss/).

## Formater som leses

Én vakt per linje, med dato, start og slutt. Komma, semikolon, tab og bindestrek går an som skilletegn, så en CSV-fil
fra et regneark fungerer også. Linjer uten tall (overskrifter) og linjer som starter med `#` hoppes over.

```text
06.01.2026 15:00-22:30
2026-01-07 07:00 15:00
14.01.26 22:00-07:30            (slutt før start = neste dag)
15.01.2026 22:00 - 16.01.2026 07:30
2026-01-17T07:30:00,2026-01-17T15:30:00
```

## Kjør og test

Ingen avhengigheter og ingen byggesteg. Fra roten av repoet:

```bash
python -m http.server 8000
# åpne http://localhost:8000/tools/hviletid-turnus-sjekk/

node --test "tools/hviletid-turnus-sjekk/*.test.mjs"
```

`logic.js` har all logikk og ingen DOM. `app.js` kobler den til siden. `logic.test.mjs` tester reglene og
grensetilfellene: tom tekst, null og negative verdier, nøyaktig 11, 8, 35 og 28 timer, nattevakt over nyttår,
skuddår, sommertid, overlappende vakter, .ics-filer og søndager på rad.

## Lisens

MIT. Et gratis verktøy fra [BoligStats](https://boligstats.no).
