// Kobler logic.js til siden. Ingen regler her: de står i logic.js, med kilder og tall øverst.
import { vurder, svarbrev, trengerBrev, maksLeie, kroner, prosent, norskManed, norskDato } from "./logic.js";

const $ = (id) => document.getElementById(id);
const skjema = $("skjema");

// Dagens dato i brukerens tidssone, som UTC-midnatt slik logic.js regner.
function idag() {
  const n = new Date();
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
}

const verdier = () => Object.fromEntries(new FormData(skjema));

function visFelter() {
  const type = verdier().type;
  for (const el of skjema.querySelectorAll("[data-vis]")) el.hidden = el.dataset.vis !== type;
}

const li = (tekst) => Object.assign(document.createElement("li"), { textContent: tekst });
const p = (tekst) => Object.assign(document.createElement("p"), { textContent: tekst });

function sjekkPunkt(s) {
  const [klasse, tegn, ord] = s.ok === true ? ["ja", "✓", "I orden:"] : s.ok === false ? ["nei", "✗", "Brudd:"] : ["uklart", "?", "Uklart:"];
  const merke = Object.assign(document.createElement("span"), { className: `merke ${klasse}`, textContent: tegn });
  merke.setAttribute("aria-hidden", "true");
  const tekst = document.createElement("span");
  tekst.append(Object.assign(document.createElement("span"), { className: "skjult", textContent: ord + " " }), s.tekst);
  const rad = document.createElement("li");
  rad.append(merke, tekst);
  return rad;
}

function forklaring(v) {
  const deler = [];
  const g = v.grunnlag;
  if (v.tak) {
    const t = v.tak;
    if (t.fraProsent) {
      deler.push(p(`Med KPI-endringen du skrev inn (${prosent(t.lav)}) kan leien bli høyst ${kroner(maksLeie(g.naLeie, t.lav))}.`));
    } else {
      deler.push(p(`KPI-endringen siden leien ble satt er mellom ${prosent(t.lav)} (${norskManed(t.fra[0])} til ${norskManed(t.fra[1])}) og ${prosent(t.hoy)} (${norskManed(t.til[0])} til ${norskManed(t.til[1])}), avhengig av hvilke måneder som brukes. Det gir en ny leie på høyst ${kroner(maksLeie(g.naLeie, t.lav))} til ${kroner(maksLeie(g.naLeie, t.hoy))}.`));
    }
    for (const m of t.merknader) deler.push(p(m));
  }
  if (v.dom === "ulovlig" && v.tidligstFra > g.nyFra) {
    deler.push(p(`Etter reglene kan en ny leie tidligst gjelde fra ${norskDato(v.tidligstFra)}.`));
  }
  if (v.dom === "ulovlig") {
    deler.push(p("Har du allerede betalt for mye, kan du kreve forskjellen tilbake (husleieloven § 4-4). Svarbrevet under sier fra til utleieren. Blir dere ikke enige, kan du klage til Husleietvistutvalget."));
  }
  if (v.dom === "lovlig") {
    deler.push(p("Verktøyet finner ingen brudd på reglene ut fra det du har skrevet inn. Sjekk at datoene stemmer med varselet."));
  }
  return deler;
}

function vis() {
  const inn = verdier();
  const v = vurder(inn);
  $("resultat").hidden = false;
  $("feil").replaceChildren(...v.feil.map(li));
  const ok = !v.feil.length;
  $("overskrift").textContent = ok ? v.overskrift : "Noe må fylles ut eller rettes:";
  $("overskrift").className = `overskrift ${ok ? v.dom : ""}`;
  $("sjekker").replaceChildren(...(ok ? v.sjekker.map(sjekkPunkt) : []));
  $("forklaring").replaceChildren(...(ok ? forklaring(v) : []));

  const brev = ok && trengerBrev(v);
  $("brev").hidden = !brev;
  if (brev) $("brevtekst").value = svarbrev(v, inn, idag());

  $("resultat").focus({ preventScroll: true });
  $("resultat").scrollIntoView({ behavior: "smooth", block: "start" });
}

function melding(tekst) {
  $("melding").textContent = "";
  setTimeout(() => { $("melding").textContent = tekst; }, 50);
}

async function kopier() {
  const felt = $("brevtekst");
  try {
    await navigator.clipboard.writeText(felt.value);
  } catch {
    // Eldre nettlesere og sider åpnet fra fil: marker teksten og kopier den gamle måten.
    felt.select();
    document.execCommand("copy");
  }
  melding("Brevet er kopiert.");
}

function skrivUt() {
  $("utskrift").textContent = $("brevtekst").value;
  document.body.classList.add("skriver-brev");
  window.print();
}

window.addEventListener("afterprint", () => document.body.classList.remove("skriver-brev"));
skjema.addEventListener("change", visFelter);
skjema.addEventListener("submit", (e) => { e.preventDefault(); vis(); });
$("kopier").addEventListener("click", kopier);
$("skriv").addEventListener("click", skrivUt);
visFelter();
