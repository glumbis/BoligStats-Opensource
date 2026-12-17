---
title: "Reiseregning med diett og kilometergodtgjørelse"
description: "Regn ut diett, nattillegg og km-godtgjørelse etter statens satser eller Skatteetatens skattefrie satser, se skattepliktig del, og skriv ut reiseregningen."
lang: nb
type: tool
date: 2026-12-16
updated: 2026-12-16
license: MIT
---

# Reiseregning med diett og kilometergodtgjørelse

Et gratis verktøy for reiser i Norge. Du fyller inn reisen, kjøringen og utleggene, og verktøyet:

- regner ut diett (kostgodtgjørelse) døgn for døgn, med trekk for måltider andre betalte, og nattillegg
- regner ut kilometergodtgjørelse for bil, motorsykkel, moped, båt og snøscooter, med tillegg for passasjerer,
  skogs- og anleggsvei og tilhenger (bare bil)
- lar deg velge **statens satser** (særavtalen om reise i Norge) eller **Skatteetatens skattefrie satser**, og viser
  hvor mye som blir skattepliktig når statens satser er høyere enn de skattefrie
- lager en reiseregning med opplysningene Skatteetaten krever, som du kan kopiere som tekst, skrive ut eller lagre som
  PDF fra utskriftsvinduet, eller laste ned som CSV for Excel

Alt skjer i nettleseren. Ingenting du skriver, sendes noe sted eller lagres.

## Hvem det er for

Ansatte i små bedrifter, enkeltpersonforetak, frivillige og kasserere i lag og foreninger som ikke har et
regnskapssystem som lager reiseregninger.

## Reglene og kildene

Alle satser står øverst i [`logic.js`](logic.js) med kilde og datoen de ble sjekket (16. desember 2026).

| Regel | Kilde |
|---|---|
| Statens satser 2026: bil 5,30 kr/km; tillegg 1 kr/km for skogs- og anleggsvei, tilhenger og per passasjer; motorsykkel over 125 cm³ 2,95, snøscooter og ATV 10,00, båt 7,50, moped og andre 2,00 kr/km | [Særavtale om reise og kost innenlands](https://www.regjeringen.no/contentassets/2baeb58f246849a1ba137bbeb7f20732/no/pdfs/saeravtale-reise-i-norge.pdf) §§ 6–7 (gjelder 1.1.2026–31.12.2027, satsene forhandles hvert år, § 15) |
| Statens kost: reise over 15 km og minst 6 timer; 397 kr for 6 til og med 12 timer, 736 kr over 12 timer uten overnatting, 1 012 kr over 12 timer med overnatting; resten etter hele døgn får 397 eller 736 kr; måltidstrekk 20/30/50 %, ikke frokosttrekk ved nattillegg | Særavtalen § 9 med fotnoter 21–22 |
| Statens nattillegg 452 kr per døgn når det ikke er hotellregning og arbeidsgiveren ikke ordnet overnatting; døgn er 24 timer fra avreise | Særavtalen § 10 nr. 2 og § 2 nr. 3 |
| Skattefrie satser 2026: bil 3,50 kr/km; hotell 693 kr (554 med frokost), pensjonat, brakke eller hybel uten kokemulighet 400 kr, hybel med kokemulighet eller privat 107 kr; dagsreiser 200 og 400 kr; nattillegg 452 kr | [Skatteetaten: forskuddssatser 2026](https://www.skatteetaten.no/bedrift-og-organisasjon/arbeidsgiver/a-meldingen/siste-fra-a-ordningen/forskuddssatser-2026/) |
| Skattefrie satser 2027: hotell 712 kr, pensjonat mv. 400 kr, privat 110 kr; dagsreiser minst 15 km, 200 og 400 kr; bil 3,50 kr/km; måltidstrekk rundet til hele kroner | [Satsforskriften 2027](https://lovdata.no/dokument/LTI/forskrift/2026-11-18-2405) §§ 2–4 |
| Påbegynt døgn: 1 døgn og 6 timer telles som 2 døgn, under 6 timer som 1; det som betales over satsen er trekkpliktig; satsen for året pengene utbetales gjelder | [Skatteetaten om kost på reise med overnatting](https://www.skatteetaten.no/bedrift-og-organisasjon/arbeidsgiver/a-meldingen/veiledning/lonn-og-ytelser/oversikt-over-lonn-og-andre-ytelser/trekkfri-godtgjorelse-til-kost-pa-reise-med-overnatting) |
| Kost på dagsreiser over den skattefrie satsen: bare det overskytende er trekkpliktig | [Skatteetaten om kost på tjenestereise uten overnatting](https://www.skatteetaten.no/bedrift-og-organisasjon/arbeidsgiver/a-meldingen/veiledning/lonn-og-ytelser/oversikt-over-lonn-og-andre-ytelser/trekkfri-godtgjorelse-til-kost-pa-tjenestereise-uten-overnatting) |
| Bilgodtgjørelse over den skattefrie satsen deles i en trekkfri og en trekkpliktig del | [Skatteetaten om trekkpliktig bilgodtgjørelse](https://www.skatteetaten.no/bedrift-og-organisasjon/arbeidsgiver/a-meldingen/veiledning/lonn-og-ytelser/oversikt-over-lonn-og-andre-ytelser/trekkpliktig-bilgodtgjorelse) |
| Ulegitimert nattillegg er trekkfritt opp til 452 kr per døgn; betales mer, er hele nattillegget trekkpliktig | [Skatteetaten om ulegitimert nattillegg](https://www.skatteetaten.no/bedrift-og-organisasjon/arbeidsgiver/a-meldingen/veiledning/lonn-og-ytelser/oversikt-over-lonn-og-andre-ytelser/trekkfri-ulegitimert-nattillegg-pa-innenlandsreiser) |
| Hva reiseregningen må inneholde: navn, adresse, underskrift, avreise og hjemkomst, formål, arrangement, overnattingssted og type losji, rute, km og navn på passasjerer | [Skattebetalingsforskriften § 5-6-12](https://lovdata.no/forskrift/2007-12-21-1766/§5-6-12) tredje og ellevte ledd |

Slik regnes den skattepliktige delen: for hvert døgn og hver kjøring regnes beløpet etter den valgte ordningen og
beløpet etter de skattefrie satsene med de samme måltidene. Det som er over det skattefrie, er skattepliktig.

## Begrensninger

- Bare reiser i Norge. Utenlandsreiser har egne satser per land.
- Statens satser er bare lagt inn for 2026. Vi fant ikke satsene for 2027 da dette ble sjekket.
- Ikke med: reiser over 28 døgn, pendlere, langtransportsjåfører, kost etter regning, tillegget på 0,10 kr/km når bom
  er med i drivstoffprisen, og tillegg for passasjer eller tilhenger på andre kjøretøy enn bil. Statens satser gir
  ikke kilometergodtgjørelse for elektrisk moped, motorsykkel eller sykkel (særavtalen § 7, fotnote 15); verktøyet
  sjekker ikke det.
- Statens satser sier både «utover 6 timer» (§ 9 nr. 1) og «fra og med 6 timer» (bokstav b). Verktøyet bruker
  «fra og med 6 timer».
- Med statens satser tolkes bokstav d slik at hele døgn med overnatting får 1 012 kr, og resten etter siste hele døgn
  får 397 eller 736 kr. Har resten en overnatting til, bør du sjekke dette med arbeidsgiveren.
- Timene regnes som veggklokketid. Bytte til eller fra sommertid er ikke regnet med.
- Verktøyet sjekker ikke om reisen er en yrkesreise etter skattereglene, eller om du faktisk hadde merkostnader.
- Utlegg med kvittering regnes ikke med i den skattepliktige delen.

Dette er ikke skatte- eller regnskapsrådgivning. Sjekk satsene hos
[Skatteetaten](https://www.skatteetaten.no/satser/) og i avtalen eller reglementet arbeidsgiveren eller laget følger.

## Kjør og test

Fra roten av repoet:

```bash
python -m http.server 8000
# åpne http://localhost:8000/tools/reiseregning-diett-kilometer/
node --test "tools/reiseregning-diett-kilometer/*.test.mjs"
```

Ingen avhengigheter og ingen byggesteg. Når satsene endres (vanligvis fra 1. januar), oppdater tabellene øverst i
`logic.js`, kildene og datoene, og testene som bruker satsene.
