---
title: "Er husleieøkningen lovlig? Sjekk varselet"
description: "Sjekk et varsel om høyere husleie mot husleieloven § 4-2 og § 4-3: KPI-grensen, ett år og én måneds varsel. Med svarbrev til utleieren."
lang: nb
type: tool
date: 2026-12-16
updated: 2026-12-16
license: MIT
---

# Er husleieøkningen lovlig?

Et gratis verktøy for leietakere som har fått varsel om høyere husleie. Du legger inn leien du betaler nå, den nye
leien, når leien sist ble endret, når du fikk varselet og når den nye leien skal gjelde. Verktøyet:

- sjekker de tre reglene for vanlig økning i husleieloven § 4-2: ikke mer enn endringen i konsumprisindeksen (KPI),
  tidligst ett år etter forrige endring, og skriftlig varsel minst én måned før
- regner ut KPI-taket i kroner med SSBs månedlige KPI fra januar 2000 til november 2026, eller med en prosent du
  henter fra SSBs husleiekalkulator
- sjekker fristene for tilpasning til gjengs leie i § 4-3: to år og seks måneder, seks måneder etter kravet, og
  ett år etter forrige endring
- sier hvilken dato en ny leie tidligst kan gjelde fra
- lager et svarbrev til utleieren når noe ikke stemmer, som du kan endre, kopiere eller skrive ut

Alt skjer i nettleseren. Ingenting du skriver, sendes noe sted eller lagres.

SSB har allerede en god [husleiekalkulator](https://www.ssb.no/kalkulatorer/husleiekalkulator) for selve
KPI-utregningen. Dette verktøyet legger til fristene, skriftlighetskravet, reglene om gjengs leie og svarbrevet.

## Hvem det er for

Leietakere som har fått et varsel om ny husleie og vil vite om det følger loven, før de betaler eller svarer.

## Reglene og kildene

Alt er sjekket 16. desember 2026.

| Regel | Kilde |
|---|---|
| KPI-regulering: høyst KPI-endringen, tidligst ett år etter forrige endring, skriftlig varsel minst én måned før | [Husleieloven § 4-2](https://lovdata.no/lov/1999-03-26-17/§4-2) |
| Gjengs leie: minst to år og seks måneder uten andre endringer enn KPI, tidligst seks måneder etter skriftlig krav og ett år etter forrige endring | [Husleieloven § 4-3](https://lovdata.no/lov/1999-03-26-17/§4-3) |
| For mye betalt leie kan kreves tilbake, med forsinkelsesrente fra betalingsdagen | [Husleieloven § 4-4](https://lovdata.no/lov/1999-03-26-17/§4-4) |
| KPI-grensen gjelder ikke for egen betaling for strøm, brensel, vann og avløp etter forbruk | [Husleieloven § 4-5](https://lovdata.no/lov/1999-03-26-17/§4-5) |
| Et varsel som er sendt på forsvarlig måte, regnes som gitt i tide selv om det blir forsinket | [Husleieloven § 1-5](https://lovdata.no/lov/1999-03-26-17/§1-5) |
| Frister regnes etter domstolsloven: en frist i måneder ender på samme dagtall, eller siste dag i måneden | [Husleieloven § 1-6](https://lovdata.no/lov/1999-03-26-17/§1-6), [domstolsloven § 148](https://lovdata.no/lov/1915-08-13-5/§148) |
| §§ 4-2 og 4-3 gjelder ikke for tjenesteboliger som staten stiller til disposisjon for stortingsrepresentanter og politisk ledelse, kirkens tjenesteboliger og Forsvarets boliger for eget personell | [Husleieloven § 11-3](https://lovdata.no/lov/1999-03-26-17/§11-3) |
| Uenighet om gjengs leie: takstnemnd | [Husleieloven § 12-2](https://lovdata.no/lov/1999-03-26-17/§12-2) |
| KPI per måned, 2025=100, januar 2000 til november 2026 (oppdatert 10. desember 2026) | [SSB tabell 14709](https://www.ssb.no/statbank/table/14709), lisens [CC BY 4.0](https://www.ssb.no/diverse/lisens) |
| SSB publiserer KPI for en måned rundt den 10. i måneden etter | [SSB: Husleiekalkulator](https://www.ssb.no/kalkulatorer/husleiekalkulator) |
| Gjengs leie er vanlig leie for liknende boliger i løpende leieforhold; leien kan ikke økes på grunn av dyrere strøm | [Husbanken: Husleie og andre kostnader](https://www.husbanken.no/husleie/husleie-og-andre-kostnader) |
| Klage til Husleietvistutvalget koster 269 kr for leietaker | [Husleietvistutvalget: Send inn klage](https://www.husbanken.no/husleie/konfliktlosing/send-inn-klage/) |

Alle tall og lenker som kan endre seg, står øverst i `logic.js`, med kilde og dato. De står der og ikke i `app.js`,
slik at testene bruker de samme tallene som siden.

## Forutsetninger og grenser

- **Hvilke KPI-måneder som skal brukes, står ikke i loven.** Verktøyet regner derfor et spenn. Startmåned er måneden
  leien begynte å gjelde, eller måneden før (leien kan ha blitt avtalt da). Sluttmåned er siste KPI-tall som var
  publisert da varselet kom, eller måneden før den nye leien gjelder. Ligger den nye leien under det strengeste taket,
  er den innenfor. Ligger den over det gunstigste taket for utleieren, er den over. Ligger den mellom, sier verktøyet
  at det er uklart og ber utleieren vise utregningen.
- Taket rundes opp til hele kroner, så avrunding aldri gjør en lovlig økning ulovlig. SSBs indeks har én desimal,
  så resultatet kan avvike litt fra utregninger med andre tall.
- **KPI-tabellen må oppdateres hver måned.** Er tallene for gamle, sier verktøyet fra og lar deg skrive inn prosenten
  fra SSBs kalkulator. Oppdater ved å legge den nye måneden til `KPI` og endre `KPI_KILDE.sisteManed` i `logic.js`.
  Tallene hentes fra SSBs åpne API:
  `https://data.ssb.no/api/pxwebapi/v2/tables/14709/data?lang=no&format=json-stat2&valueCodes[Maaned]=*&valueCodes[ContentsCode]=KpiIndMnd&valueCodes[Tid]=from(2026)`
- Datoer flyttes ikke for helg og helligdag.
- Om en leie er gjengs leie, kan ikke verktøyet avgjøre. Det sjekker bare fristene.
- Verktøyet gjelder endring av husleien for en bolig i et leieforhold som løper, ikke leien i en ny avtale. Ved leie
  av lokaler kan partene avtale andre regler (§ 1-2).
- Det regner ikke ut hvor mye du har betalt for mye totalt, eller renten på det.
- Svarbrevet er et forslag. Les det og endre det som ikke passer.

**Ikke juridisk rådgivning.** Verktøyet gir en oversikt over reglene og kan ta feil i din sak. Les
[lovteksten](https://lovdata.no/lov/1999-03-26-17/§4-2), og få hjelp fra en leieboerforening eller en advokat hvis det
står mye på spill.

## Kjør og test

Ingen byggesteg og ingen avhengigheter. Fra roten av repoet:

```bash
python -m http.server 8000
# åpne http://localhost:8000/tools/husleieokning-lovlig-sjekk/
```

Testene bruker Nodes innebygde testløper (Node 18 eller nyere):

```bash
node --test "tools/husleieokning-lovlig-sjekk/*.test.mjs"
```

Filer: `index.html` (siden), `style.css`, `app.js` (kobler siden til logikken), `logic.js` (alle regler, tall og
svarbrevet, uten DOM) og `logic.test.mjs`.

---

Et gratis verktøy fra [BoligStats](https://boligstats.no). Kildekoden er fri under MIT-lisensen. KPI-tallene er fra
Statistisk sentralbyrå (SSB), under CC BY 4.0.
