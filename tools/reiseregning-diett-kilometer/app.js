// Kobler skjemaet til logic.js. All regning skjer i logic.js; ingenting sendes eller lagres.
import { delIDogn, regnReiseregning, tilTekst, tilCSV, kjenteAr, KJORETOY, visTid, formaterKr } from "./logic.js";

const $ = (id) => document.getElementById(id);
const skjema = $("skjema");
let teller = 0;
let sisteResultat = null;

function el(tag, attrs = {}, ...barn) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") e.textContent = v;
    else if (k in e && typeof v !== "string") e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...barn);
  return e;
}

function felt(etikett, input, klasse = "felt") {
  input.id ||= `f${++teller}`;
  return el("div", { class: klasse }, el("label", { for: input.id, text: etikett }), input);
}

function avkrysning(etikett, input) {
  input.id ||= `f${++teller}`;
  return el("div", { class: "valg" }, input, el("label", { for: input.id, text: etikett }));
}

// --- År og ordning ---
function oppdaterAr() {
  const ordning = skjema.ordning.value;
  const valgt = Number($("ar").value) || new Date().getFullYear();
  const ar = kjenteAr(ordning);
  $("ar").replaceChildren(...ar.map((a) => el("option", { value: String(a), text: String(a) })));
  $("ar").value = String(ar.includes(valgt) ? valgt : ar[ar.length - 1]);
}

// --- Diett ---
function lesDogn() {
  return [...$("dogn").querySelectorAll("fieldset")].map((f) => ({
    frokost: f.querySelector("[data-m=frokost]").checked,
    lunsj: f.querySelector("[data-m=lunsj]").checked,
    middag: f.querySelector("[data-m=middag]").checked,
    nattillegg: f.querySelector("[data-m=nattillegg]")?.checked ?? false,
  }));
}

function tegnDogn() {
  const gamle = lesDogn();
  const overnatting = $("overnatting").checked;
  $("losjiFelt").hidden = !overnatting;
  const perioder = delIDogn($("avreise").value, $("hjemkomst").value);
  if (perioder.feil) { $("dogn").replaceChildren(); return; }
  $("dogn").replaceChildren(...perioder.map((p, i) => {
    const g = gamle[i] ?? {};
    const boks = (navn, etikett) => avkrysning(etikett, el("input", { type: "checkbox", "data-m": navn, checked: Boolean(g[navn]) }));
    const timer = String(Math.round(p.timer * 100) / 100).replace(".", ",");
    return el("fieldset", { class: "dogn" },
      el("legend", { text: `Døgn ${i + 1}: fra ${visTid(p.start)}, ${timer} timer` }),
      el("div", { class: "rad tett" }, boks("frokost", "Frokost betalt av andre"), boks("lunsj", "Lunsj betalt av andre"), boks("middag", "Middag betalt av andre"),
        ...(overnatting ? [boks("nattillegg", "Nattillegg (ingen hotellregning)")] : [])));
  }));
}

for (const id of ["avreise", "hjemkomst", "overnatting"]) $(id).addEventListener("change", tegnDogn);
$("medDiett").addEventListener("change", () => { $("diettFelt").hidden = !$("medDiett").checked; });

// --- Kjøring og utlegg ---
function fjernKnapp(rad, liste, hva) {
  return el("button", {
    type: "button", class: "fjern", text: `Fjern ${hva}`,
    onclick: () => { rad.remove(); nummerer(liste, hva); (liste.querySelector("input") ?? $(liste.id === "kjoring" ? "leggTilKjoring" : "leggTilUtlegg")).focus(); },
  });
}

function nummerer(liste, hva) {
  [...liste.children].forEach((r, i) => {
    r.querySelector("legend").textContent = `${hva[0].toUpperCase()}${hva.slice(1)} ${i + 1}`;
    r.querySelector(".fjern").textContent = `Fjern ${hva} ${i + 1}`;
  });
}

function leggTilKjoring() {
  const liste = $("kjoring");
  const kjoretoy = el("select", { "data-k": "kjoretoy" }, ...Object.entries(KJORETOY).map(([v, t]) => el("option", { value: v, text: t })));
  const bilFelt = el("div", { class: "rad" },
    felt("Antall passasjerer på samme oppdrag", el("input", { type: "number", min: "0", step: "1", inputmode: "numeric", "data-k": "passasjerer" })),
    felt("Navn på passasjerene", el("input", { type: "text", "data-k": "passasjerNavn" })),
    felt("Km på skogs- eller anleggsvei", el("input", { type: "number", min: "0", step: "0.1", inputmode: "decimal", "data-k": "skogsveiKm" })),
  );
  const tilh = avkrysning("Tilhenger for utstyr som ikke passer i bagasjerom eller på takgrind", el("input", { type: "checkbox", "data-k": "tilhenger" }));
  kjoretoy.addEventListener("change", () => { bilFelt.hidden = tilh.hidden = kjoretoy.value !== "bil"; });
  const rad = el("fieldset", { class: "linje" }, el("legend"),
    el("div", { class: "rad" },
      felt("Dato", el("input", { type: "date", "data-k": "dato" })),
      felt("Kilometer", el("input", { type: "number", min: "0", step: "0.1", inputmode: "decimal", "data-k": "km" }))),
    felt("Rute: fra, til og eventuell omkjøring", el("input", { type: "text", "data-k": "rute" })),
    felt("Kjøretøy", kjoretoy), bilFelt, tilh);
  rad.append(fjernKnapp(rad, liste, "kjøring"));
  liste.append(rad);
  nummerer(liste, "kjøring");
  return rad;
}

function leggTilUtlegg() {
  const liste = $("utlegg");
  const rad = el("fieldset", { class: "linje" }, el("legend"),
    el("div", { class: "rad" },
      felt("Dato", el("input", { type: "date", "data-k": "dato" })),
      felt("Beløp i kr", el("input", { type: "text", inputmode: "decimal", "data-k": "belop" }))),
    felt("Hva gjaldt utlegget?", el("input", { type: "text", "data-k": "hva" })));
  rad.append(fjernKnapp(rad, liste, "utlegg"));
  liste.append(rad);
  nummerer(liste, "utlegg");
  return rad;
}

$("leggTilKjoring").addEventListener("click", () => leggTilKjoring().querySelector("input").focus());
$("leggTilUtlegg").addEventListener("click", () => leggTilUtlegg().querySelector("input").focus());

function lesLinjer(liste) {
  return [...liste.children].map((rad) => Object.fromEntries([...rad.querySelectorAll("[data-k]")].map((i) => [i.dataset.k, i.type === "checkbox" ? i.checked : i.value])));
}

// --- Regn ut ---
const kr = (x) => `${formaterKr(x)} kr`;

function vis(res, info) {
  $("totalt").textContent = kr(res.totalt);
  $("sumDiett").textContent = kr(res.diett?.belop ?? 0);
  $("sumKm").textContent = `${kr(res.kjoring.belop)} (${String(res.kjoring.km).replace(".", ",")} km)`;
  $("sumUtlegg").textContent = kr(res.utlegg.belop);
  $("sumFri").textContent = kr(res.skattefritt);
  $("sumPliktig").textContent = kr(res.skattepliktig);

  const forklaring = [];
  if (res.ordning === "stat") {
    forklaring.push(res.skattepliktig > 0
      ? `Med statens satser blir ${kr(res.skattepliktig)} skattepliktig. Det er det som er betalt over Skatteetatens skattefrie satser. Den som betaler, skal trekke skatt av dette beløpet og føre det i a-meldingen.`
      : "Med statens satser blir ingenting skattepliktig på denne reisen.");
  } else {
    forklaring.push("Med Skatteetatens skattefrie satser blir ingenting skattepliktig, så lenge reiseregningen har opplysningene Skatteetaten krever.");
  }
  const datoer = [...(res.diett ? [info.avreise, info.hjemkomst] : []), ...res.kjoring.rader.map((k) => k.dato), ...res.utlegg.rader.map((u) => u.dato)];
  const arIReisen = new Set(datoer.map((d) => Number(String(d).slice(0, 4))).filter(Boolean));
  arIReisen.delete(res.ar);
  if (arIReisen.size) forklaring.push(`Merk: noen datoer er i ${[...arIReisen].join(" og ")}, men satsene er for ${res.ar}. Sjekk at du har valgt riktig år.`);
  if (res.diett?.perioder.some((p) => p.kost === 0 && p.nattillegg === 0)) forklaring.push("Minst ett døgn gir ingen diett, fordi det var for kort eller reisen ikke gikk langt nok. Se linjene under.");
  $("forklaring").replaceChildren(...forklaring.map((t) => el("p", { text: t })));

  const linjer = [];
  for (const p of res.diett?.perioder ?? []) {
    const t = String(p.timer).replace(".", ",");
    linjer.push([`Døgn ${p.nr} (${t} t, ${p.regel}): kost${p.nattillegg ? " og nattillegg" : ""}`, p.belop, p.skattepliktig]);
  }
  for (const k of res.kjoring.rader) linjer.push([`Kjøring ${k.nr}: ${String(k.km).replace(".", ",")} km × ${formaterKr(k.sats)} kr${k.rute ? `, ${k.rute}` : ""}`, k.belop, k.skattepliktig]);
  for (const u of res.utlegg.rader) linjer.push([`Utlegg: ${u.hva}`, u.belop, 0]);
  $("tabell").tBodies[0].replaceChildren(...linjer.map(([a, b, c]) => el("tr", {}, el("td", { text: a }), el("td", { text: kr(b) }), el("td", { text: kr(c) }))));

  $("tekst").value = tilTekst(res, info);
  $("melding").textContent = "";
  $("resultat").hidden = false;
  $("status").textContent = `Til utbetaling ${kr(res.totalt)}, av dette skattepliktig ${kr(res.skattepliktig)}.`;
}

skjema.addEventListener("submit", (e) => {
  e.preventDefault();
  const medDiett = $("medDiett").checked;
  const info = {
    navn: $("navn").value.trim(), adresse: $("adresse").value.trim(), mottaker: $("mottaker").value.trim(),
    formal: $("formal").value.trim(), arrangement: $("arrangement").value.trim(),
    avreise: $("avreise").value, hjemkomst: $("hjemkomst").value,
    losji: medDiett && $("overnatting").checked ? $("losji").value : "", sted: $("sted").value.trim(),
  };
  const res = regnReiseregning({
    ordning: skjema.ordning.value, ar: $("ar").value,
    diett: medDiett ? { avreise: info.avreise, hjemkomst: info.hjemkomst, km: $("km").value, overnatting: $("overnatting").checked, losji: $("losji").value, dager: lesDogn() } : null,
    kjoring: lesLinjer($("kjoring")), utlegg: lesLinjer($("utlegg")),
  });
  if (res.feil) {
    $("feil").textContent = res.feil;
    $("resultat").hidden = true;
    sisteResultat = null;
    return;
  }
  $("feil").textContent = "";
  sisteResultat = res;
  vis(res, info);
  $("resultat").focus();
});

// --- Kopier, skriv ut, CSV ---
$("kopier").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("tekst").value);
    $("melding").textContent = "Teksten er kopiert.";
  } catch {
    $("tekst").select();
    $("melding").textContent = "Kunne ikke kopiere automatisk. Teksten er merket: trykk Ctrl+C eller Cmd+C.";
  }
});

$("skrivUt").addEventListener("click", () => {
  $("utskrift").textContent = $("tekst").value;
  document.body.classList.add("skriver");
  window.print();
});
window.addEventListener("afterprint", () => document.body.classList.remove("skriver"));

$("csv").addEventListener("click", () => {
  if (!sisteResultat) return;
  const url = URL.createObjectURL(new Blob(["﻿" + tilCSV(sisteResultat)], { type: "text/csv;charset=utf-8" }));
  const a = el("a", { href: url, download: "reiseregning.csv" });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("melding").textContent = "CSV-filen er lastet ned.";
});

skjema.addEventListener("change", (e) => { if (e.target.name === "ordning") oppdaterAr(); });
oppdaterAr();
tegnDogn();
