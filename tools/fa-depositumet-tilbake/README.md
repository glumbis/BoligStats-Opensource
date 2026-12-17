---
title: "Få depositumet tilbake: femukersfrist, brev og rentesjekk"
description: "Se hvor depositumssaken står etter husleieloven § 3-5, når fristen går ut, og få ferdige brev til banken og utleieren."
lang: nb
type: tool
date: 2026-12-16
updated: 2026-12-16
license: MIT
---

# Få depositumet tilbake

Et gratis verktøy for leietakere som vil ha depositumet tilbake. Du svarer på hvor saken står, og verktøyet:

- forteller hva som skjer nå etter husleieloven § 3-5, og hva du kan gjøre
- regner ut femukersfristen fra datoen banken sendte varselet, flyttet til neste virkedag når den ender på en lørdag,
  søndag eller helligdag, og lager en kalenderfil (.ics) for fristen
- lager brev til banken og til utleieren, som du kan endre, kopiere eller skrive ut
- sjekker om renten på depositumskontoen er minst like høy som bankens vanligste sparekonto, og om depositumet er
  høyere enn seks måneders leie

Alt skjer i nettleseren. Ingenting du skriver, sendes noe sted eller lagres.

## Hvem det er for

Leietakere, særlig studenter og unge, som venter på depositumet, som har fått varsel fra banken om at
utleieren krever penger fra kontoen, eller som betalte depositum kontant eller til utleierens egen konto.

## Reglene og kildene

Alle regler og tall står øverst i [`logic.js`](logic.js) med kilde og datoen de ble sjekket (16. desember 2026).

| Regel | Kilde |
|---|---|
| Depositum høyst seks måneders leie, egen konto i leietakerens navn med «vanlige rentevilkår», ingen kan ta ut pengene alene mens leieforholdet varer | [Husleieloven § 3-5](https://lovdata.no/lov/1999-03-26-17/§3-5) første til tredje ledd |
| Utleieren kan kreve dokumentert skyldig leie fra kontoen; leietakeren har fem uker fra bankens varsel til å dokumentere søksmål | § 3-5 fjerde og femte ledd |
| Utbetaling med den andre partens skriftlige samtykke; krever leietakeren pengene, har utleieren fem uker fra bankens varsel | § 3-5 sjette ledd |
| Depositum betalt kontant eller til utleierens konto kan kreves tilbake, med forsinkelsesrente fra den dagen det ble betalt | [Husleieloven § 3-7](https://lovdata.no/lov/1999-03-26-17/§3-7) annet og tredje ledd, og [Husleietvistutvalget](https://www.husbanken.no/husleie/depositum-og-garanti/) |
| Frister regnes etter domstolsloven §§ 146, 148 og 149: fem uker ender på samme ukedag, og flyttes til neste virkedag hvis den dagen er lørdag, helgedag eller likestilt med helgedag | [Husleieloven § 1-6](https://lovdata.no/lov/1999-03-26-17/§1-6), [domstolsloven § 148](https://lovdata.no/lov/1915-08-13-5/§148), [§ 149](https://lovdata.no/lov/1915-08-13-5/§149) |
| Helgedager: søndager, nyttårsdag, skjærtorsdag, langfredag, påskedagene, Kristi himmelfartsdag, pinsedagene og juledagene; 1. og 17. mai er jamstilt med søndager | [Helligdagsloven § 2](https://lovdata.no/lov/1995-02-24-12/§2), [lov om 1. og 17. mai § 1](https://lovdata.no/lov/1947-04-26-1/§1) |
| «Vanlige rentevilkår» betyr minst renten på bankens vanligste sparekonto med flytende rente; et krav om utbetaling har ingen formkrav; utleieren må dokumentere krav eller søksmål for å stoppe utbetaling | [Forbrukertilsynets veiledningsbrev til bankene, 6. februar 2026](https://www.forbrukertilsynet.no/wp-content/uploads/2026/02/veiledningsbrev-depositum.pdf), punkt 2 til 5 |
| Husleietvistutvalget behandler tvister om leie av bolig i hele landet; gebyret for leietaker er 269 kr | [Husleietvistutvalget: Send inn klage](https://www.husbanken.no/husleie/konfliktlosing/send-inn-klage/) |
| Klage på banken: klag til banken først, deretter gratis til Finansklagenemnda | [Finansklagenemnda: klageguide for bank](https://www.finkn.no/bank/klageguide) |

## Begrensninger

- Ikke juridisk rådgivning. Verktøyet gir en oversikt og kan ta feil i en konkret sak.
- Det kan ikke vurdere om et krav fra utleieren er rimelig, for eksempel om noe er skade eller vanlig slitasje. Det
  avgjør Husleietvistutvalget eller retten.
- Gjelder leie av bolig. Garanti i stedet for depositum (§ 3-6) er ikke med.
- Fristen regnes fra datoen banken *sendte* varselet. Kjenner brukeren bare datoen hen ba om pengene, viser verktøyet
  den tidligste mulige fristen og sier det.
- Renteforskjellen per år er et grovt anslag: beløp ganger forskjell i rentesats, uten rentes rente og før skatt.
- Forsinkelsesrente ved ulovlig depositum blir nevnt, men ikke regnet ut.
- Lover og gebyrer endrer seg. Sjekk lenkene og oppdater konstantene øverst i `logic.js` med ny dato.

## Kjør og test

Ingen avhengigheter og ingen byggesteg. Fra roten av repoet:

```bash
python -m http.server 8000
# åpne http://localhost:8000/tools/fa-depositumet-tilbake/

node --test "tools/fa-depositumet-tilbake/*.test.mjs"
```

`logic.js` har alle regler og tekster uten DOM, `app.js` kobler dem til siden, og `logic.test.mjs` tester fristene
(skuddår, nyttår, påske, 1. og 17. mai, helger), beløps- og rentesjekkene, skjemafeil, brevene og kalenderfilen.

---

Et gratis verktøy fra [BoligStats](https://boligstats.no) · MIT-lisens.
