---
title: "Forsinket eller innstilt fly? Se hva du har krav på, og få kravbrevet ferdig"
description: "Regner ut om du kan kreve 250, 400 eller 600 euro for forsinket, innstilt eller overbooket fly, og lager kravbrevet."
lang: nb
type: tool
date: 2026-12-16
updated: 2026-12-16
license: MIT
---

# Forsinket fly: kompensasjonskalkulator og kravbrev

Du velger flyplassene, fyller inn tidene og hva flyselskapet sa var årsaken. Verktøyet regner ut flyavstanden,
bruker EU-reglene og viser beløpet: 250, 400 eller 600 euro per passasjer, eventuelt halvparten. Det forklarer
hvorfor, gir fristene og lager et kravbrev på norsk eller engelsk som du sender selv. Alt skjer i nettleseren.
Ingenting du skriver, sendes noe sted, og ingenting lagres.

## Hvem det er for

Alle som har hatt et forsinket, innstilt eller overbooket fly til, fra eller i Norge, eller fra et EU-land, og vil
kreve pengene selv i stedet for å betale et kravfirma en del av beløpet.

## Reglene og kildene (sjekket 2026-12-16)

Alle tall og grenser står som konstanter øverst i [`logic.js`](logic.js), med kilde og dato.

| Regel | Kilde |
|---|---|
| 250 euro opp til 1500 km; 400 euro over 1500 km innenfor EU/EØS og for andre reiser på 1500–3500 km; 600 euro for resten. Avstanden er storsirkel. | [Forordning (EF) nr. 261/2004](https://eur-lex.europa.eu/eli/reg/2004/261/oj) artikkel 7 nr. 1 og 4 |
| Gjelder i Norge, også på Svalbard | [Forskrift 17. februar 2005 nr. 141](https://lovdata.no/dokument/SF/forskrift/2005-02-17-141) § 1 og § 4 |
| Beløpet kan halveres ved omruting når ny ankomst ikke er mer enn 2 / 3 / 4 timer for sent | Forordningen artikkel 7 nr. 2 |
| Forsinkelse på 3 timer eller mer ved ankomst gir kompensasjon; på lange reiser utenfor EU/EØS kan den halveres ved 3–4 timer | [EU-domstolen C-402/07 (2009)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62007CJ0402), domsslutning 2 og avsnitt 63 |
| Ankomst = når minst én dør åpnes | [C-452/13 Germanwings (2014)](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62013CJ0452) |
| Innstilling: ingen kompensasjon ved varsel minst 14 dager før, eller 7–13 dager før med omruting (høyst 2 t før, under 4 t etter), eller under 7 dager før med omruting (høyst 1 t før, under 2 t etter) | Forordningen artikkel 5 nr. 1 c |
| Nektet ombordstigning: kompensasjon med en gang, uten unntak for ekstraordinære omstendigheter | Forordningen artikkel 4 nr. 3 og artikkel 2 j |
| Ekstraordinære omstendigheter: vær, sikkerhet, politisk uro, lufttrafikkstyring | Forordningen artikkel 5 nr. 3, fortalen punkt 14 og 15 |
| Teknisk feil er i utgangspunktet ikke ekstraordinært | [C-549/07](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62007CJ0549) |
| Streik blant selskapets egne ansatte er ikke ekstraordinært | [C-28/20 Airhelp mot SAS](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62020CJ0028), også [C-195/17](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62017CJ0195) |
| Fugl som treffer flyet, er ekstraordinært | [C-315/15](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62015CJ0315) |
| Hvor reglene gjelder: avreise fra EU (med Kanariøyene, Azorene, Madeira og de franske regionene utenfor Europa, men ikke Færøyene), Island, Norge, Sveits; eller inn dit med et selskap med europeisk lisens | Forordningen artikkel 3 nr. 1; [Your Europe](https://europa.eu/youreurope/citizens/travel/passenger-rights/air/index_en.htm) |
| Foreldelse: 3 år, samme dato, ellers siste dag i måneden; lørdag og helgedag flytter fristen | [Foreldelsesloven](https://lovdata.no/dokument/NL/lov/1979-05-18-18) § 2, § 3 og § 29; [C-139/11](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62011CJ0139) (nasjonal frist gjelder) |
| Transportklagenemnda: klag skriftlig til selskapet først; nemnda etter 4 uker uten endelig svar (8 uker hvis selskapet har sagt fra), senest 1 år etter klagen | [Transportklagenemndforskriften](https://lovdata.no/dokument/SF/forskrift/2012-01-20-84) § 5-1 og § 5-2; [Luftfartstilsynet](https://www.luftfartstilsynet.no/passasjer/passasjerrettigheter/klage-til-transportklagenemnda-fly/) |
| Nye EU-regler: politisk enighet i juni 2026, samme 3 timer og samme beløp, gjelder 12 måneder etter kunngjøring | [EU-kommisjonen 15.06.2026](https://transport.ec.europa.eu/news-events/news/commission-welcomes-landmark-agreement-revised-air-passenger-rights-2026-06-15_en), [EUs delegasjon til Norge 24.06.2026](https://www.eeas.europa.eu/delegations/norway/enighet-i-eu-om-nye-flypassasjerrettigheter_nb) |

Flyplassene (4009 med rutetrafikk og IATA-kode) kommer fra [OurAirports](https://ourairports.com/data/), som er
public domain og uten garanti. `airports.js` lages av `build-airports.mjs`. Avstandene er testet mot
[Great Circle Mapper](http://www.gcmap.com/) for OSL–BGO, OSL–TOS, OSL–JFK og OSL–LPA (avvik under 1 %).

## Begrensninger

- Verktøyet kan ikke avgjøre om en årsak var ekstraordinær. Det sier bare hva reglene og EU-domstolen sier, og at
  flyselskapet har bevisbyrden.
- Avstanden regnes på en kule (radius 6371 km), ikke på jordellipsoiden. Avviket er under 1 %, men svært nær
  1500 eller 3500 km kan det avgjøre klassen.
- Tidene leses som lokal tid på samme sted. Skifter klokka til eller fra sommertid i ventetiden, blir forsinkelsen
  en time feil.
- Dager før innstilling regnes i hele kalenderdager, uten klokkeslett.
- Foreldelsesfristen flyttes forbi lørdag og søndag, men ikke forbi helligdager.
- Reiser med flere bestillinger, pakkereiser og krav om erstatning for tap utover standardkompensasjonen er ikke
  dekket.
- Om en reise inn til EU/EØS er dekket, avhenger av hvor flyselskapet har lisens. Det må du sjekke selv.
- Sveits regnes som innenfor EU/EØS også når verktøyet avgjør om en reise på over 3500 km gir 400 eller
  600 euro. Ingen kilde vi fant, sier noe om akkurat det.
- Reglene gjelder slik de var 16. desember 2026. De nye EU-reglene er ikke lagt inn.

Ikke juridisk rådgivning. Les reglene hos [Luftfartstilsynet](https://www.luftfartstilsynet.no/passasjer/passasjerrettigheter/).

## Kjør og test

```bash
# fra roten av repoet
python -m http.server
# åpne http://localhost:8000/tools/forsinket-fly-kompensasjon-kalkulator/

node --test "tools/forsinket-fly-kompensasjon-kalkulator/*.test.mjs"
```

Oppdatere flyplassene: last ned `https://davidmegginson.github.io/ourairports-data/airports.csv` og kjør
`node tools/forsinket-fly-kompensasjon-kalkulator/build-airports.mjs sti/til/airports.csv`.

Filer: `index.html` (siden), `style.css`, `app.js` (kobler logikken til siden), `logic.js` (alle regler, ingen DOM),
`logic.test.mjs` (tester), `airports.js` (flyplassdata), `build-airports.mjs` (lager flyplassdata).
