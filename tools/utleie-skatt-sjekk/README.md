---
title: "Leier du ut? Sjekk om du må skatte, og av hvor mye"
description: "Finn skatteregelen for utleie av bolig, sokkel, Airbnb og hytte etter skatteloven § 7-2, og få et anslag på skatten."
lang: nb
type: tool
date: 2026-12-16
updated: 2026-12-16
license: MIT
---

# Leier du ut? Sjekk om du må skatte

Et gratis verktøy for deg som leier ut boligen, en del av den eller hytta. Du svarer på hva du leier ut, hvor lenge
hvert leieforhold varer og hvor mye du får i leie, og verktøyet:

- finner regelen i skatteloven § 7-2 som gjelder: del av egen bolig (halvpartsregelen), mer enn halvparten eller hele
  boligen (20 000-kronersregelen), korttidsutleie under 30 dager, fritidsbolig du bruker selv, eller bolig og hytte du
  ikke bruker selv
- regner ut skattepliktig inntekt og et anslag på skatten, med utregningen vist trinn for trinn
- deler bunnfradraget etter eierandel når dere eier sammen
- minner om at utleieformidlere rapporterer leieinntekten til Skatteetaten, og at du selv må sjekke skattemeldingen
- lar deg kopiere eller skrive ut svaret

Alt skjer i nettleseren. Ingenting du skriver, sendes noe sted eller lagres.

## Hvem det er for

Privatpersoner som leier ut en sokkel eller hybel, hele boligen mens de er borte, boligen eller hytta på korttidsleie
(for eksempel via Airbnb), eller en sekundærbolig. Ifølge Skatteetaten rapporterte utleieformidlere om lag 13,3
milliarder kroner i leieinntekter fra rundt 123 000 boliger og hytter for 2024, mot rundt 51 000 i 2020
([pressemelding 17. juli 2025](https://www.skatteetaten.no/en/press/nyhetsrommet/kraftig-vekst-i-innrapporterte-leieinntekter/)).

## Reglene og kildene

Alle tall står øverst i [`logic.js`](logic.js) med kilde og datoen de ble sjekket (16. desember 2026).

| Regel | Kilde |
|---|---|
| Langtidsutleie (leieforhold sammenhengende minst 30 dager) av egen bolig er skattefri når eieren bruker minst halvparten selv, regnet etter utleieverdi | [Skatteloven § 7-2](https://lovdata.no/lov/1999-03-26-14/§7-2) første ledd a; [Skatte-ABC 2025 B-17-4.4](https://www.skatteetaten.no/rettskilder/type/handboker/skatte-abc/2025/b-17-bolig--utleie-fritaksbehandling/) |
| Leies hele eller mer enn halvparten ut, er leien skattefri hvis den ikke overstiger 20 000 kr i året. Grensen måles mot leien fra perioden med stor del utleid; overskrides den, er all leie for hele året skattepliktig, med fradrag for kostnader | § 7-2 første ledd b; Skatte-ABC 2025 B-17-4.5 |
| Korttidsutleie (under 30 dager) av egen bolig og utleie av fritidseiendom: 85 % av leien over 15 000 kr regnes som inntekt (10 000 kr i 2024). Kostnader er regnet inn i sjablongen. Brutto før formidlerens provisjon; strøm og vask gjesten betaler for, regnes med | § 7-2 annet ledd (endret med virkning fra 2025); Skatte-ABC 2025 B-17-4.3 og B-17-5.4; [Skatteetaten: fritaksbehandlet egen bolig](https://www.skatteetaten.no/ordbok/boligveiledning/bolig---utleie---fritaksbehandling/) |
| Bunnfradraget gjelder per bolig og per fritidseiendom for hele året, og deles mellom sameiere etter eierbrøken | Skatte-ABC 2025 B-17-4.3 og B-17-5.4 |
| Korttidsleie skattlegges alltid etter sjablongen, også når langtidsleien i samme bolig blir skattepliktig; korttidsleie samtidig med langtidsleie teller med i halvparts- og 20 000-vurderingen | Skatte-ABC 2025 B-17-4.6 og B-17-14.7.3 |
| Flermannsbolig (tre eller flere familieleiligheter, eller to og en selvstendig hybelleilighet) og utleiehytter er ikke omfattet; da er leien skattepliktig etter vanlige regler | § 7-2 tredje ledd; Skatte-ABC 2025 B-17-3 og B-17-14.2 |
| Skatt på alminnelig inntekt: 22 %, 18,5 % i tiltakssonen i Finnmark og Nord-Troms | [Skatteetaten: satser](https://www.skatteetaten.no/en/rates/general-income/); [forskuddsmeldingen 2024](https://www.skatteetaten.no/rettskilder/type/skattedirektoratets-meldinger/forskuddsmeldingen-2024/) og [2025](https://www.skatteetaten.no/en/rettskilder/type/skattedirektoratets-meldinger/forskuddsmeldingen-2025/); [Prop. 1 LS (2026–2027)](https://www.regjeringen.no/contentassets/36e022cd31e34350b61a5f2c7b33fa74/no/pdfs/prp202620270001ls0dddpdfs.pdf) tabell 1.5 |
| Utleie som næringsvirksomhet: overskudd kan skattlegges med opp mot 50,6 % | [Skatteetaten: skatt når du leier ut bolig og eiendom](https://www.skatteetaten.no/person/skatt/hjelp-til-riktig-skatt/bolig-og-eiendeler/bolig-eiendom-tomt/utleie/) |
| Formidlere rapporterer leieinntekten, den kan være forhåndsutfylt, men du må selv sjekke at den er med | [Skatteetaten, pressemelding 17. juli 2025](https://www.skatteetaten.no/en/press/nyhetsrommet/kraftig-vekst-i-innrapporterte-leieinntekter/) |

Prop. 1 LS (2026–2027), punkt 5.1, omtaler 15 000 kr som gjeldende grense for korttidsutleie. Vi fant ingen forslag
om å endre § 7-2 for 2027.

## Begrensninger

- Ikke skatterådgivning. Svaret er et anslag ut fra det brukeren skriver inn.
- Skatten er skattepliktig inntekt ganger 22 % (eller 18,5 %). Personfradrag, andre inntekter og fradrag er ikke med.
- Verktøyet regner ikke med korttidsleie som skjer samtidig med langtidsleie i halvparts- og 20 000-vurderingen. Det
  sier fra når brukeren har begge deler.
- Ved sameie deles inntekt, kostnader og bunnfradrag etter eierandel, men 20 000-grensen måles mot leien for hele
  boligen. Vi har ikke funnet en kilde på hvordan grensen fordeles mellom sameiere.
- Ikke med: utleie som næringsvirksomhet, bolig i utlandet, utleie til egen arbeidsgiver eller nærstående, og
  begrenset fradrag for vedlikehold det første året etter at en fritaksbehandlet bolig blir leid ut.
- Verktøyet sier ikke hvilken post eller hvilket kort i skattemeldingen beløpet skal stå i; det fant vi ikke i en
  primærkilde som gjelder i dag.
- Inntektsårene 2024, 2025 og 2026. Nye år legges inn i `BUNNFRADRAG` øverst i `logic.js` etter at reglene er sjekket.

## Kjør og test

Ingen avhengigheter og ingen byggesteg. Fra roten av repoet:

```bash
python -m http.server 8000
# åpne http://localhost:8000/tools/utleie-skatt-sjekk/

node --test "tools/utleie-skatt-sjekk/*.test.mjs"
```

`logic.js` har alle regler og tekster uten DOM, `app.js` kobler dem til siden, og `logic.test.mjs` tester
halvpartsregelen, 20 000-grensen (akkurat på og like over), bunnfradraget før og etter årsskiftet 2024/2025,
sameie, underskudd, tiltakssonen, beløp skrevet på norsk, tomme felt, null og negative tall.

---

Et gratis verktøy fra [BoligStats](https://boligstats.no) · MIT-lisens.
