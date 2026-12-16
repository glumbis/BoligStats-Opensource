// Kobler logic.js til siden. Ingen regler her: de står i logic.js, med kilder øverst.
import { vurder, oppsummering, kr } from "./logic.js";

const $ = (id) => document.getElementById(id);
const skjema = $("skjema");
let siste = null;

const verdier = () => Object.fromEntries(new FormData(skjema));

function visFelter() {
  const { hva, langInntekt, utleidDel } = verdier();
  const harLang = (langInntekt ?? "").trim() !== "" && (langInntekt ?? "").trim() !== "0";
  for (const el of skjema.querySelectorAll("[data-hva]")) el.hidden = !el.dataset.hva.split(" ").includes(hva);
  skjema.querySelector("[data-lang]").hidden = !harLang;
  for (const el of skjema.querySelectorAll("[data-del]")) el.hidden = !harLang || !el.dataset.del.split(" ").includes(utleidDel);
}

function fyllListe(ul, tekster) {
  ul.replaceChildren(...tekster.map((t) => Object.assign(document.createElement("li"), { textContent: t })));
}

function vis() {
  const inn = verdier();
  // Felt som er skjult, skal ikke telle med.
  for (const el of skjema.querySelectorAll("[hidden] input")) if (el.type !== "radio") delete inn[el.name];
  if (skjema.querySelector("[data-lang]").hidden) delete inn.utleidDel;
  const v = vurder(inn);
  siste = v;

  $("resultat").hidden = false;
  const ok = !v.feil.length;
  $("overskrift").textContent = ok ? v.overskrift : "Noe må rettes først:";
  fyllListe($("feil"), v.feil);
  $("svar").hidden = !ok;
  if (ok) {
    $("skattepliktig").textContent = kr(v.skattepliktig);
    $("skatt").textContent = `${kr(v.skatt)} (${String(v.sats * 100).replace(".", ",")} %)`;
    fyllListe($("deler"), [...v.deler.map((d) => d.tekst), ...v.punkter]);
    fyllListe($("varsler"), v.varsler);
  }
  $("resultat").focus({ preventScroll: true });
  $("resultat").scrollIntoView({ behavior: "smooth", block: "start" });
}

function melding(tekst) {
  $("melding").textContent = "";
  setTimeout(() => { $("melding").textContent = tekst; }, 50);
}

async function kopier() {
  const tekst = oppsummering(siste);
  if (!tekst) return;
  try {
    await navigator.clipboard.writeText(tekst);
  } catch {
    // Eldre nettlesere og sider åpnet fra fil: kopier via et skjult tekstfelt.
    const felt = Object.assign(document.createElement("textarea"), { value: tekst });
    document.body.append(felt);
    felt.select();
    document.execCommand("copy");
    felt.remove();
  }
  melding("Teksten er kopiert.");
}

skjema.addEventListener("input", visFelter);
skjema.addEventListener("change", visFelter);
skjema.addEventListener("submit", (e) => { e.preventDefault(); vis(); });
$("kopier").addEventListener("click", kopier);
$("skriv").addEventListener("click", () => window.print());
visFelter();
