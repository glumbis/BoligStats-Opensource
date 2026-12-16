// Kobler logic.js til siden. Alle regler og tall står øverst i logic.js, med kilde og dato.
import {
  assess, buildLetter, buildIcs, parseAirports, searchAirports, iataFromInput, addDays, CAUSES,
  NEMND_WAIT_WEEKS, NEMND_WAIT_WEEKS_MAX, NEMND_DEADLINE_YEARS,
} from "./logic.js";
import { AIRPORTS_DATA } from "./airports.js";

const airports = parseAirports(AIRPORTS_DATA);
const $ = (id) => document.getElementById(id);
const form = $("form");
const resultEl = $("result");
const letterSection = $("letter-section");
let last = null; // { input, result }

for (const [key, c] of Object.entries(CAUSES)) $("cause").append(new Option(c.label, key));

const label = (a) => `${a.iata} – ${a.name} (${a.city}, ${a.country})`;
for (const id of ["from", "to"]) {
  $(id).addEventListener("input", () => {
    const list = $(`${id}-list`);
    list.replaceChildren(...searchAirports(airports, $(id).value).map((a) => new Option(label(a))));
  });
}

const typeNow = () => form.elements.type.value;
function showFields() {
  const type = typeNow();
  for (const el of document.querySelectorAll("[data-for]")) el.hidden = !el.dataset.for.split(" ").includes(type);
  $("aarr-label").textContent = type === "forsinket" ? "Faktisk ankomst" : "Ankomst med nytt fly, hvis du ble omrutet";
}
form.addEventListener("change", (e) => { if (e.target.name === "type") showFields(); });
showFields();

function airportFrom(id) {
  const raw = $(id).value.trim();
  if (!raw) return { airport: null };
  const a = airports.get(iataFromInput(raw));
  return a ? { airport: a } : { airport: null, unknown: raw };
}

function fmtDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("nb-NO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const type = typeNow();
  const from = airportFrom("from"), to = airportFrom("to");
  const rerouteOk = type !== "forsinket";
  const input = {
    type,
    from: from.airport, to: to.airport,
    distanceKm: $("km").value,
    euCarrier: { ja: true, nei: false }[$("carrier").value] ?? null,
    passengers: $("passengers").value === "" ? NaN : Number($("passengers").value),
    scheduledDeparture: $("sdep").value,
    scheduledArrival: $("sarr").value,
    actualArrival: $("aarr").value,
    newDeparture: rerouteOk ? $("ndep").value : "",
    informedDate: type === "innstilt" ? $("informed").value : "",
    cause: type === "nektet" ? "ukjent" : $("cause").value,
  };
  // Har brukeren skrevet noe som ikke er en kjent flyplass, sier vi det i stedet for å bruke avstanden stille.
  if (!input.distanceKm && (from.unknown || to.unknown)) { input.from = null; input.to = null; }
  const result = assess(input);
  if (from.unknown && !input.distanceKm) result.errors.unshift(`Fant ikke flyplassen «${from.unknown}». Velg fra listen eller skriv koden, for eksempel OSL.`);
  if (to.unknown && !input.distanceKm) result.errors.unshift(`Fant ikke flyplassen «${to.unknown}». Velg fra listen eller skriv koden, for eksempel BGO.`);
  if (result.errors.length) result.status = "ugyldig";
  last = { input, result };
  render(result, input);
});

function render(r, input) {
  resultEl.className = r.status;
  const parts = [];
  const head = {
    ugyldig: "Noe mangler",
    utenfor: "EU-reglene gjelder trolig ikke for denne reisen",
    nei: "Trolig ingen standardkompensasjon",
    ja: "Du har trolig krav på kompensasjon",
    kanskje: "Du kan ha krav på kompensasjon",
  }[r.status];
  parts.push(el("h2", head));

  if (r.status === "ugyldig") {
    const ul = el("ul");
    for (const msg of r.errors) ul.append(el("li", msg));
    parts.push(ul);
  } else {
    if (r.status === "ja" || r.status === "kanskje") {
      const n = Number(input.passengers);
      parts.push(el("p", `${r.amountEur} euro`, "amount"));
      parts.push(el("p", n > 1 ? `${r.perPassengerEur} euro per passasjer × ${n} passasjerer.` : `${r.perPassengerEur} euro for én passasjer.`));
      if (r.status === "kanskje") {
        parts.push(el("p", "Om du får pengene, avhenger av om flyselskapet kan bevise at årsaken var ekstraordinær og ikke kunne unngås. Krev beløpet og be om dokumentasjon."));
      }
    }
    parts.push(el("h3", "Slik kom vi fram til det"));
    const ul = el("ul");
    for (const msg of r.reasons) ul.append(el("li", msg));
    parts.push(ul);

    if (r.status === "ja" || r.status === "kanskje") {
      parts.push(el("h3", "Neste steg"));
      const ol = el("ol");
      ol.append(el("li", "Send kravbrevet under skriftlig til flyselskapet, og ta vare på bekreftelsen. Du trenger ikke et kravfirma: da får du hele beløpet selv."));
      ol.append(el("li", r.toNorway
        ? `Får du ikke endelig svar innen ${NEMND_WAIT_WEEKS} uker (${NEMND_WAIT_WEEKS_MAX} uker hvis selskapet har sagt fra at det trenger mer tid), eller får du avslag, kan du klage til Transportklagenemnda via Norsk Reiselivsforum. Det må skje senest ${NEMND_DEADLINE_YEARS} år etter klagen til selskapet.`
        : "Får du avslag eller ikke svar, kan du klage til håndhevingsorganet i landet der det skjedde (EU-kommisjonen har en oversikt på Your Europe)."));
      if (r.deadline) {
        ol.append(el("li", `Kravet foreldes etter 3 år. For denne reisen går fristen trolig ut ${fmtDate(r.deadline)}. Ikke vent til siste dag: helligdager er ikke regnet med.`));
      }
      parts.push(ol);
    }
  }
  resultEl.replaceChildren(...parts);
  resultEl.focus();

  const canLetter = r.status === "ja" || r.status === "kanskje";
  letterSection.hidden = !canLetter;
  if (canLetter) updateLetter();
}

function details() {
  return {
    name: $("d-name").value, airline: $("d-airline").value,
    flight: $("d-flight").value, booking: $("d-booking").value,
  };
}
function updateLetter() {
  if (!last) return;
  $("letter").value = buildLetter(last.input, last.result, details(), $("d-lang").value);
}
for (const id of ["d-name", "d-airline", "d-flight", "d-booking", "d-lang"]) $(id).addEventListener("input", updateLetter);

$("copy").addEventListener("click", async () => {
  const text = $("letter").value;
  try {
    await navigator.clipboard.writeText(text);
    $("copy-status").textContent = "Brevet er kopiert. Lim det inn i en e-post eller i flyselskapets skjema.";
  } catch {
    $("letter").select();
    $("copy-status").textContent = "Kunne ikke kopiere automatisk. Teksten er merket: trykk Ctrl+C (eller Cmd+C).";
  }
});

$("print").addEventListener("click", () => {
  let p = $("print-letter");
  if (!p) { p = el("div"); p.id = "print-letter"; document.body.append(p); }
  p.textContent = $("letter").value;
  window.print();
});

$("ics").addEventListener("click", () => {
  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const date = addDays(iso, NEMND_WAIT_WEEKS * 7);
  const ics = buildIcs(date, "Svar fra flyselskapet om kompensasjon?",
    "Har du ikke fått endelig svar på kravet, kan du klage til Transportklagenemnda (reiselivsforum.no). Ta med kravbrevet og billetten.");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = el("a");
  a.href = url;
  a.download = "paaminnelse-flykrav.ics";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("copy-status").textContent = `Kalenderfilen er lastet ned, med påminnelse ${fmtDate(date)}.`;
});
