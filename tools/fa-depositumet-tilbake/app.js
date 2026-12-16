// Kobler logic.js til siden. Ingen regler her: de står i logic.js, med kilder øverst.
import { vurder, brevTilBanken, brevTilUtleier, kalenderfil, norskDato, iso } from "./logic.js";

const $ = (id) => document.getElementById(id);
const skjema = $("skjema");
let sisteVurdering = null;

// Dagens dato i brukerens tidssone, lagret som UTC-midnatt slik logic.js regner.
function idag() {
  const n = new Date();
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
}

const verdier = () => Object.fromEntries(new FormData(skjema));

function visFelter() {
  const s = verdier().situasjon;
  for (const el of skjema.querySelectorAll("[data-vis]")) el.hidden = !el.dataset.vis.split(" ").includes(s);
}

function fyllListe(ul, tekster) {
  ul.replaceChildren(...tekster.map((t) => Object.assign(document.createElement("li"), { textContent: t })));
}

function vis() {
  const inn = verdier();
  const dag = idag();
  const v = vurder(inn, dag);
  sisteVurdering = v;

  $("resultat").hidden = false;
  $("overskrift").textContent = v.feil.length ? "Noe må rettes før vi kan si hvor saken står:" : v.overskrift;
  fyllListe($("feil"), v.feil);
  fyllListe($("punkter"), v.feil.length ? [] : v.punkter);

  const harFrist = !v.feil.length && v.frist;
  $("fristboks").hidden = !harFrist;
  if (harFrist) {
    const hvem = v.fristFor === "deg" ? "Din frist" : "Utleierens frist";
    $("frist-etikett").textContent = `${hvem}${v.fristOmtrent ? " (tidligst)" : ""}${v.fristPassert ? " gikk ut" : ""}:`;
    $("frist-dato").textContent = norskDato(v.frist);
    $("kalender").hidden = !v.kalender;
  }

  const bank = !v.feil.length && v.brev.bank;
  const utleier = !v.feil.length && v.brev.utleier;
  $("brev-bank").hidden = !bank;
  $("brev-utleier").hidden = !utleier;
  if (bank) $("tekst-bank").value = brevTilBanken(bank, inn, dag, v);
  if (utleier) $("tekst-utleier").value = brevTilUtleier(utleier, inn, dag);

  $("resultat").focus({ preventScroll: true });
  $("resultat").scrollIntoView({ behavior: "smooth", block: "start" });
}

function melding(tekst) {
  $("melding").textContent = "";
  setTimeout(() => { $("melding").textContent = tekst; }, 50);
}

async function kopier(id) {
  const felt = $(id);
  try {
    await navigator.clipboard.writeText(felt.value);
  } catch {
    // Eldre nettlesere og sider åpnet fra fil: marker teksten og kopier den gamle måten.
    felt.select();
    document.execCommand("copy");
  }
  melding("Teksten er kopiert.");
}

function skrivUt(id) {
  $("utskrift").textContent = $(id).value;
  document.body.classList.add("skriver-brev");
  window.print();
}
window.addEventListener("afterprint", () => document.body.classList.remove("skriver-brev"));

function lastNedKalender() {
  const v = sisteVurdering;
  if (!v?.frist) return;
  const hvem = v.fristFor === "deg" ? "Min frist" : "Utleierens frist";
  const tekst = kalenderfil({
    dato: v.frist,
    tittel: `${hvem}: depositum (husleieloven § 3-5)`,
    beskrivelse: `Siste dag etter husleieloven § 3-5. Fristen er fem uker etter at banken sendte varselet${v.fristOmtrent ? " (regnet fra datoen du ba om pengene, så den kan bli senere)" : ""}. Lovteksten: https://lovdata.no/lov/1999-03-26-17/§3-5`,
    idag: idag(),
  });
  const url = URL.createObjectURL(new Blob([tekst], { type: "text/calendar;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `depositum-frist-${iso(v.frist)}.ics` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  melding("Kalenderfilen er lastet ned. Åpne den for å legge fristen i kalenderen.");
}

$("resultat").tabIndex = -1;
skjema.addEventListener("change", visFelter);
skjema.addEventListener("submit", (e) => { e.preventDefault(); vis(); });
$("kalender").addEventListener("click", lastNedKalender);
for (const b of document.querySelectorAll("[data-kopier]")) b.addEventListener("click", () => kopier(b.dataset.kopier));
for (const b of document.querySelectorAll("[data-skriv]")) b.addEventListener("click", () => skrivUt(b.dataset.skriv));
visFelter();
