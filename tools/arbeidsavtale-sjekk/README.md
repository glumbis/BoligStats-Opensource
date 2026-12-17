---
title: "Har arbeidsavtalen din alt den skal ha? Sjekk den mot loven"
description: "Kryss av for hva som står i arbeidsavtalen, se hva som mangler etter arbeidsmiljøloven § 14-6, og få en e-post til arbeidsgiver."
lang: nb
type: tool
date: 2026-12-16
updated: 2026-12-16
license: MIT
---

# Har arbeidsavtalen din alt den skal ha? Sjekk den mot loven

Et gratis verktøy i nettleseren for deg som er ansatt. Du krysser av for hva som står i arbeidsavtalen din, og
verktøyet viser:

- hvilke av punktene i [arbeidsmiljøloven § 14-6](https://lovdata.no/lov/2005-06-17-62/§14-6) (bokstav a til q,
  slik paragrafen lyder fra 1. juli 2024) som mangler, og hvilke du ikke har sjekket ennå,
- hva som legges til grunn når avtalen ikke sier at jobben er midlertidig, eller hvor mye du skal jobbe
  (§ 14-6 tredje og fjerde ledd),
- har du ikke fått avtale: når den skulle vært klar etter [§ 14-5](https://lovdata.no/lov/2005-06-17-62/§14-5),
  og hvor mange dager som er igjen eller har gått,
- begynte du før 1. juli 2024: fristen arbeidsgiver har for å oppdatere avtalen når du ber om det.

Mangler noe, lager verktøyet en høflig e-post til arbeidsgiveren på bokmål eller engelsk, med en «Kopier
tekst»-knapp og utskrift. Alt skjer i nettleseren. Ingenting sendes noe sted, og ingenting lagres.

## Hvem det er for

Nyansatte, unge i deltidsjobb, vikarer, folk i bemanningsbyrå og arbeidsinnvandrere som vil vite om avtalen har det
loven krever. Arbeidstilsynet kan ikke vurdere den enkelte avtalen og viser til fagforening eller advokat
([Arbeidstilsynet](https://www.arbeidstilsynet.no/lonn-og-ansettelse/arbeidsavtale/)). Dette verktøyet gjør den
første, enkle sjekken: står punktene der eller ikke?

## Reglene og kildene

Alle regler ble sjekket 2026-12-16. Tallene står som konstanter øverst i [`logic.js`](logic.js), med kilde.

| Regel | Tall | Kilde |
|---|---|---|
| Hva avtalen minst skal inneholde, bokstav a til q | 17 punkter | [aml. § 14-6 første ledd](https://lovdata.no/lov/2005-06-17-62/§14-6) |
| Bokstav g til k, m, p og q kan stå som henvisning til lov, forskrift eller tariffavtale | | [aml. § 14-6 andre ledd](https://lovdata.no/lov/2005-06-17-62/§14-6) |
| Mangler opplysning om midlertidig ansettelse: fast ansettelse legges til grunn, hvis ikke noe annet er overveiende sannsynlig | | [aml. § 14-6 tredje ledd](https://lovdata.no/lov/2005-06-17-62/§14-6) |
| Mangler stillingens omfang: arbeidstakers påstand legges til grunn, hvis ikke noe annet er overveiende sannsynlig | | [aml. § 14-6 fjerde ledd](https://lovdata.no/lov/2005-06-17-62/§14-6) |
| Varer jobben mer enn en måned: avtalen snarest mulig og senest sju dager etter start | 7 dager | [aml. § 14-5 andre ledd](https://lovdata.no/lov/2005-06-17-62/§14-5) |
| Kortere enn en måned, eller utleie: avtalen umiddelbart; Arbeidstilsynet: senest samme dag | 0 dager | [aml. § 14-5 tredje ledd](https://lovdata.no/lov/2005-06-17-62/§14-5), [Arbeidstilsynet](https://www.arbeidstilsynet.no/lonn-og-ansettelse/arbeidsavtale/) |
| Endringer tas inn i avtalen senest den dagen de gjelder fra | | [aml. § 14-8](https://lovdata.no/lov/2005-06-17-62/§14-8) |
| Nye regler i kraft | 1. juli 2024 | [lov 15. desember 2023 nr. 88](https://lovdata.no/dokument/LTI/lov/2023-12-15-88) |
| Avtaler fra før 1. juli 2024: suppleres hvis arbeidstaker ber om det, senest to måneder etter at forespørselen er mottatt | 2 måneder | [lov 15. desember 2023 nr. 88 del III nr. 3](https://lovdata.no/dokument/LTI/lov/2023-12-15-88) |
| Fristen var tidligere én måned | 1 måned | [Arbeidstilsynet](https://www.arbeidstilsynet.no/lonn-og-ansettelse/arbeidsavtale/) |

Lovendringen gjennomførte EUs direktiv (EU) 2019/1152 om tydelige og forutsigbare arbeidsvilkår
([regjeringen.no, høringen](https://www.regjeringen.no/no/dokumenter/horing-forslag-til-endringer-i-arbeidsmiljoloven-og-statsansatteloven-mv.-for-a-sikre-arbeidstakere-mer-tydelige-og-forutsigbare-arbeidsvilkar-gjennomforing-av-direktiv-eu-20191152/id2920934/)).
Forklaringene av hvert punkt bygger på lovteksten og
[Arbeidstilsynets side om arbeidsavtale](https://www.arbeidstilsynet.no/lonn-og-ansettelse/arbeidsavtale/), som også
sier at Arbeidstilsynet kan gi pålegg om en arbeidsavtale i tråd med loven. Arbeidstilsynet har
[maler for arbeidsavtale på flere språk](https://www.arbeidstilsynet.no/lonn-og-ansettelse/arbeidsavtale/maler-for-arbeidsavtaler/).

### Når et punkt gjelder

- Bokstav e (varighet og grunnlag) bare for midlertidig ansatte, bokstav f (prøvetid) med mindre du svarer at du
  ikke har prøvetid, bokstav o (innleier) bare for utleide fra bemanningsforetak.
- Bokstav l (særlig arbeidstidsordning), n (tariffavtaler) og p (kompetanseutvikling) gjelder bare hvis slike
  finnes. Der loven sier «eventuelle», «eventuelt» eller «avtale om», kan du svare «Finnes ikke hos meg».
- De andre punktene gjelder alltid.

### Slik regnes fristene

- Mer enn én måned: startdato + 7 dager. Én måned eller kortere, eller utleie: startdatoen selv. Loven sier
  «kortere enn en måned», Arbeidstilsynet «inntil én måned»; verktøyet følger Arbeidstilsynet for nøyaktig én måned.
- Måneder: samme dato så mange måneder senere, eller siste dag i måneden hvis datoen ikke finnes (31. desember + 2
  måneder blir 28. februar, eller 29. februar i skuddår). Dette er vår måte å regne på; loven sier det ikke ord for ord.
- Datoer regnes som hele kalenderdager, uten klokkeslett.
- Overgangsfristen regnes fra i dag, som om arbeidsgiver får e-posten samme dag.

## Begrensninger

- Verktøyet sjekker bare om punktene står i avtalen, ikke om innholdet er rimelig eller lovlig (for eksempel
  lengden på prøvetid eller oppsigelsesfrist). Det leser ikke avtalen din; du krysser av selv.
- Det sier ikke hvilke punkter som var nye 1. juli 2024, fordi det ikke står i kildene som er brukt.
- For arbeidsforhold som startet før 1. juli 2024 uten avtale, er fristen etter eldre regler bare en grov pekepinn.
- Ikke med: utenlandsarbeid i mer enn fire uker (§ 14-7), tariffavtaler som krever mer enn loven, og egne regler i
  statsansatteloven, som ble endret i samme lov. E-posten finnes ikke på polsk ennå; Arbeidstilsynet har en side på
  [polsk](https://www.arbeidstilsynet.no/pl/zatrudnienie/umowa-o-prac/) og
  [engelsk](https://www.arbeidstilsynet.no/en/pay-and-engagement-of-employees/contract-of-employment/).
- Arbeidsmiljøloven endres jevnlig. Sjekk datoene over.

Dette er ikke juridisk rådgivning. Les [arbeidsmiljøloven § 14-6](https://lovdata.no/lov/2005-06-17-62/§14-6), eller
spør tillitsvalgt, fagforening eller advokat om din avtale.

## Kjør og test

Ingen byggesteg og ingen avhengigheter. Fra roten av repoet:

```bash
python -m http.server
# åpne http://localhost:8000/tools/arbeidsavtale-sjekk/
```

Testene bruker Nodes innebygde testløper (Node 18 eller nyere):

```bash
node --test "tools/arbeidsavtale-sjekk/*.test.mjs"
```

Filer: `index.html` (siden), `style.css`, `app.js` (kobler logikken til siden), `logic.js` (alle regler, uten DOM)
og `logic.test.mjs` (tester av reglene, datoene og e-posten).

---

Et gratis verktøy fra [BoligStats](https://boligstats.no) · Kildekode under MIT-lisens.
