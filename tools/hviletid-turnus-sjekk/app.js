// Kobler logic.js til siden. All tekst settes med textContent.
import {
  lesVakter, lesIcs, sjekkTurnus, lagSammendrag, vakterSomTekst, visTid, visDato, visTimer,
  HVILE_DOGN_TIMER, HVILE_UKE_TIMER, SONDAGER_PA_RAD_MED_AVTALE,
} from "./logic.js";

const $ = (id) => document.getElementById(id);
const resultat = $("resultat");

const EKSEMPEL = [
  "05.01.2026 07:00-15:00",
  "06.01.2026 15:00-22:30",
  "07.01.2026 07:00-15:00",
  "08.01.2026 15:00-22:30",
  "10.01.2026 07:30-15:30",
  "11.01.2026 07:30-15:30",
  "14.01.2026 22:00-07:30",
  "15.01.2026 22:00-07:30",
  "17.01.2026 07:30-15:30",
  "18.01.2026 07:30-15:30",
].join("\n");

const ETIKETT = { ok: "OK", avtale: "Under hovedregelen", grense: "Under grensen for avtale" };

function el(tag, tekst, klasse) {
  const e = document.createElement(tag);
  if (tekst != null) e.textContent = tekst;
  if (klasse) e.className = klasse;
  return e;
}

function merke(vurdering) {
  return el("span", ETIKETT[vurdering], `merke ${vurdering}`);
}

function punkt(vurdering, ...linjer) {
  const li = el("li");
  li.append(merke(vurdering), " ", el("span", linjer[0]));
  for (const l of linjer.slice(1)) li.append(el("span", l, "detalj"));
  return li;
}

function del(tittel, forklaring, punkter, tomTekst) {
  const s = el("div", null, "del");
  s.append(el("h3", tittel));
  if (forklaring) s.append(el("p", forklaring));
  if (punkter.length) {
    const ul = el("ul", null, "funn");
    ul.append(...punkter);
    s.append(ul);
  } else {
    s.append(el("p", tomTekst, "ok-tekst"));
  }
  return s;
}

function visFeil(feil, kilde) {
  resultat.replaceChildren(el("h2", "Noe må rettes først"));
  const ul = el("ul", null, "feil");
  for (const f of feil) ul.append(el("li", `${kilde} ${f.linje}: ${f.melding}`));
  resultat.append(ul);
  $("sammendrag-del").hidden = true;
}

function sjekk() {
  const { vakter, feil } = lesVakter($("vakter").value);
  if (feil.length) return visFeil(feil, "Linje");
  if (vakter.length === 0) {
    resultat.replaceChildren(el("p", "Lim inn minst én vakt, eller trykk «Prøv med et eksempel».", "status"));
    $("sammendrag-del").hidden = true;
    return;
  }
  const r = sjekkTurnus(vakter, { ukestart: Number($("ukestart").value) });
  if (r.feil.length) return visFeil(r.feil, "Linje");

  const forste = r.vakter[0].start;
  const siste = Math.max(...r.vakter.map((v) => v.slutt));
  const jobbetSondager = r.sondager.filter((s) => s.jobbet).length;

  resultat.replaceChildren(el("h2", "Resultat"));
  resultat.append(el("p", `${r.vakter.length} vakter fra ${visDato(forste)} til ${visDato(siste)}.`));
  const tall = el("ul", null, "tall");
  tall.append(
    el("li", `Hvile under ${HVILE_DOGN_TIMER} timer mellom vakter: ${r.antall.kortHvile} av ${r.hviler.length}`),
    el("li", `Sjudagersperioder uten ${HVILE_UKE_TIMER} timer sammenhengende fri: ${r.antall.ukerUnder} av ${r.uker.length}`),
    el("li", `Vakter over ${24 - HVILE_DOGN_TIMER} timer: ${r.antall.langeVakter}`),
    el("li", `Søndager med arbeid: ${jobbetSondager} av ${r.sondager.length}, av dem ${r.antall.sondagerPaRad} rett etter en annen søndag med arbeid`),
  );
  resultat.append(tall);

  resultat.append(del(
    "Hvile mellom vaktene",
    `Hovedregelen er minst ${HVILE_DOGN_TIMER} timer sammenhengende fri i løpet av 24 timer (§ 10-8 første ledd).`,
    r.hviler.filter((h) => h.vurdering !== "ok").map((h) => {
      const linjer = [`${visTimer(h.varighet)} fri fra ${visTid(h.fra)} til ${visTid(h.til)}.`];
      const k = h.kompensasjon;
      if (k.ok === true) linjer.push(`Neste friperiode er ${visTimer(k.neste)}, nok til kompenserende hvile (minst ${visTimer(k.trengs)}).`);
      if (k.ok === false) linjer.push(`Neste friperiode er ${visTimer(k.neste)}. Kompenserende hvile ville krevd minst ${visTimer(k.trengs)}${h.nesteOgsaKort ? ". To korte hviletider på rad" : ""}.`);
      if (k.ok === null) linjer.push("Planen slutter her, så vi ser ikke om du får kompenserende hvile.");
      return punkt(h.vurdering, ...linjer);
    }),
    r.hviler.length ? `Alle ${r.hviler.length} friperioder mellom vaktene er minst ${HVILE_DOGN_TIMER} timer.` : "Bare én sammenhengende arbeidsperiode, så det er ingen friperioder mellom vakter å sjekke.",
  ));

  if (r.langeVakter.length) {
    resultat.append(del(
      "Lange vakter",
      `En vakt på over ${24 - HVILE_DOGN_TIMER} timer gir mindre enn ${HVILE_DOGN_TIMER} timer fri i de 24 timene fra vakten starter.`,
      r.langeVakter.map((v) => punkt(v.vurdering, `${visTimer(v.slutt - v.start)} fra ${visTid(v.start)} til ${visTid(v.slutt)}.`)),
      "",
    ));
  }

  resultat.append(del(
    "Fri i hver sjudagersperiode",
    `Hovedregelen er minst ${HVILE_UKE_TIMER} timer sammenhengende fri i løpet av sju dager (§ 10-8 andre ledd).`,
    r.uker.map((u) => punkt(
      u.vurdering,
      `${visDato(u.fra)}–${visDato(u.til - 1)}: lengste sammenhengende fri er ${visTimer(u.lengstFri)}.`,
      ...(u.delvis ? ["Regner med tid før første eller etter siste vakt i planen. Sjekk den uka mot vaktene rundt."] : []),
    )),
    "",
  ));

  resultat.append(del(
    "Søndager",
    `Søndagsarbeid er arbeid fra lørdag kl. 18 til søndag kl. 22 (§ 10-10). Hovedregelen er fri søndagen etter en søndag med arbeid. Med avtale kan det være inntil ${SONDAGER_PA_RAD_MED_AVTALE} på rad.`,
    r.sondager.filter((s) => s.vurdering !== "ok").map((s) => punkt(s.vurdering, `Søndag ${visDato(s.dato)} er ${s.paRad}. søndag på rad med arbeid.`)),
    "Ingen søndager på rad med arbeid.",
  ));

  $("sammendrag").value = $("sammendrag-utskrift").textContent = lagSammendrag(r);
  $("sammendrag-del").hidden = false;
  $("kopier-status").textContent = "";
}

$("skjema").addEventListener("submit", (e) => {
  e.preventDefault();
  sjekk();
});

$("eksempel").addEventListener("click", () => {
  $("vakter").value = EKSEMPEL;
  sjekk();
});

$("fil").addEventListener("change", async (e) => {
  const fil = e.target.files?.[0];
  if (!fil) return;
  const tekst = await fil.text();
  if (/BEGIN:VCALENDAR/i.test(tekst)) {
    const { vakter, feil, heldag } = lesIcs(tekst);
    if (feil.length) return visFeil(feil, "Hendelse");
    $("vakter").value = vakterSomTekst(vakter);
    sjekk();
    if (heldag) resultat.prepend(el("p", `${heldag} heldagshendelser i kalenderfilen ble hoppet over.`, "status"));
  } else {
    $("vakter").value = tekst;
    sjekk();
  }
});

$("kopier").addEventListener("click", async () => {
  const tekst = $("sammendrag").value;
  try {
    await navigator.clipboard.writeText(tekst);
    $("kopier-status").textContent = "Teksten er kopiert.";
  } catch {
    $("sammendrag").select();
    $("kopier-status").textContent = "Kunne ikke kopiere automatisk. Teksten er markert, så du kan kopiere den selv.";
  }
});

$("skriv-ut").addEventListener("click", () => window.print());
