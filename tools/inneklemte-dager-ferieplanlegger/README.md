---
title: "Ferieplanleggeren: flest fridager for færrest feriedager"
description: "Røde dager og inneklemte dager for hvert år, og et forslag til hvilke dager du bør ta fri for å få lengst mulig fri. Last ned som kalender."
lang: nb
type: tool
date: 2026-12-16
updated: 2026-12-16
license: MIT
---

# Ferieplanleggeren: flest fridager for færrest feriedager

Du velger år, hvor mange feriedager du vil bruke og hvor mange friperioder du vil ha. Verktøyet regner ut alle røde
dager, finner de inneklemte dagene og foreslår hvilke dager du bør ta fri for å få flest mulig dager fri på rad. Du
kan kopiere planen som tekst, skrive den ut eller laste den ned som en kalenderfil (`.ics`) som går inn i Google
Kalender, Outlook og Apple Kalender.

Alt regnes i nettleseren. Ingenting du skriver sendes noe sted, og ingenting lagres.

## Hvem det er for

Alle som jobber i Norge og vil planlegge ferien, særlig rundt nyttår når neste års kalender blir kjent. I 2027
faller bare seks av de røde dagene på en hverdag (mandag–fredag), fordi 1. mai, jula og 2. pinsedag (som er samme
dag som 17. mai) faller på helg eller sammen. Verktøyet viser dette selv for hvert år.

## Regler og kilder

Sjekket 16. desember 2026. Alle regler og tall står øverst i `logic.js`, med lenke til kilden.

| Regel | Kilde |
|---|---|
| Helligdagene: søndager, 1. nyttårsdag, skjærtorsdag, langfredag, 1. og 2. påskedag, Kristi himmelfartsdag, 1. og 2. pinsedag, 1. og 2. juledag | [Helligdagsfredloven § 2](https://lovdata.no/lov/1995-02-24-12/§2) |
| 1. og 17. mai er høytidsdager, jamstilt med søndager | [Lov om 1. og 17. mai som høgtidsdager § 1](https://lovdata.no/dokument/NL/lov/1947-04-26-1) |
| 25 virkedager ferie; 6 ekstra fra året du fyller 60; virkedager er alle dager unntatt søndager og helge- og høytidsdager; fridager inne i ferien telles med | [Ferieloven § 5](https://lovdata.no/lov/1988-04-29-21/§5) |
| Blir dere ikke enige, bestemmer arbeidsgiveren når ferien tas; varsel senest to måneder før | [Ferieloven § 6](https://lovdata.no/lov/1988-04-29-21/§6) |
| Rett til 18 virkedager hovedferie 1. juni–30. september, resten (7) samlet | [Ferieloven § 7](https://lovdata.no/lov/1988-04-29-21/§7) |
| Ferieåret er kalenderåret | [Ferieloven § 4](https://lovdata.no/lov/1988-04-29-21/§4) |
| Julaften er ikke helligdag; fri fra kl. 15 på jul-, påske- og pinseaften | [Arbeidsmiljøloven § 10-10](https://lovdata.no/lov/2005-06-17-62/§10-10) |
| Påsken: første søndag etter første fullmåne på eller etter 21. mars | [Helligdagsfredloven § 2](https://lovdata.no/lov/1995-02-24-12/§2), [Store norske leksikon: påske](https://snl.no/påske) |
| Kristi himmelfartsdag: 39 dager etter 1. påskedag | [Store norske leksikon](https://snl.no/Kristi_himmelfartsdag) |
| 1. pinsedag: 49 dager etter 1. påskedag | [Store norske leksikon](https://snl.no/pinse) |

Påskedatoen regnes med den kjente gregorianske algoritmen (Meeus/Jones/Butcher). Testene sjekker den mot tabellen i
[Wikipedia: List of dates for Easter](https://en.wikipedia.org/wiki/List_of_dates_for_Easter) for 2000, 2008, 2011,
2024–2035, 2038 og 2285, og at påsken alltid er en søndag mellom 22. mars og 25. april for 1900–2200.

## Slik regner det

- Lørdager, søndager og røde dager er fri. Julaften og nyttårsaften er fri bare hvis du krysser av.
- En friperiode er alle dagene du har fri på rad: feriedagene du tar ut og helg og røde dager rett før og etter.
- Planen er den som gir flest dager fri til sammen, med høyst så mange perioder og feriedager som du har valgt. Ved
  likt antall fridager vinner planen som bruker færrest feriedager. Den regnes ut med dynamisk programmering, så den
  er den beste mulige planen etter dette målet (testene sammenligner med å prøve alle par av dager).
- **Virkedager** (standard): Slik ferieloven teller. En lørdag mellom to feriedager koster en feriedag, så en hel uke
  koster 6. **Arbeidsdager**: Bare mandag–fredag koster, så en hel uke koster 5.
- Planen starter 1. januar, eller i dag hvis du velger året vi er i, eller fra datoen du velger. En periode i romjula
  kan fortsette inn i 1. januar neste år.

## Begrensninger

- Gjelder årene 1947–2200: 1. og 17. mai ble høytidsdager i 1947.
- Tar ikke hensyn til tariffavtaler, turnus, deltid, skift, ferie spart fra året før eller dager arbeidsplassen er
  stengt.
- Målet er flest dager fri til sammen. Vil du ha én lang ferie, velg 1 periode.
- Sommerferien må du trekke fra selv: skriv bare inn feriedagene du har igjen.
- Ikke juridisk rådgivning. Sjekk arbeidsavtalen eller tariffavtalen din og
  [ferieloven](https://lovdata.no/dokument/NL/lov/1988-04-29-21).

## Kjør og test

Ingen byggetrinn og ingen avhengigheter. Fra roten av repoet:

```bash
python -m http.server 8000
# åpne http://localhost:8000/tools/inneklemte-dager-ferieplanlegger/
node --test "tools/inneklemte-dager-ferieplanlegger/*.test.mjs"
```

Filer: `index.html` (siden), `style.css`, `app.js` (kobler siden til logikken), `logic.js` (alle regler og
beregninger, uten DOM) og `logic.test.mjs` (tester med Node sin innebygde testløper).

---

Et gratis verktøy fra [BoligStats](https://boligstats.no) · Kildekode under MIT-lisens.
