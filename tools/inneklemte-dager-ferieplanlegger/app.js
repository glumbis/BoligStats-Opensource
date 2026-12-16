// Kobler logic.js til siden. Ingen data lagres eller sendes noe sted.
import { lagFerieplan, planTekst, lagIcs, rodeDager, inneklemteDager, datoTekst, fraIso, antall, feriedagTekst } from "./logic.js";

const $ = (id) => document.getElementById(id);
const skjema = $("skjema");
let sistePlan = null;

const idag = new Date();
const iDag = `${idag.getFullYear()}-${String(idag.getMonth() + 1).padStart(2, "0")}-${String(idag.getDate()).padStart(2, "0")}`;
// I november og desember planlegger de fleste neste år.
$("aar").value = idag.getMonth() >= 10 ? idag.getFullYear() + 1 : idag.getFullYear();

const element = (tag, tekst, klasse) => {
  const el = document.createElement(tag);
  if (tekst !== undefined) el.textContent = tekst;
  if (klasse) el.className = klasse;
  return el;
};
const dato = (s, medAar = true) => datoTekst(fraIso(s), medAar);

function vis() {
  const data = new FormData(skjema);
  const aar = data.get("aar");
  const inn = {
    aar,
    feriedager: data.get("feriedager"),
    perioder: data.get("perioder"),
    telling: data.get("telling"),
    aftenerFri: data.get("aftenerFri") === "on",
    fra: data.get("fra") || (String(aar) === iDag.slice(0, 4) ? iDag : ""),
  };
  const plan = lagFerieplan(inn);
  sistePlan = plan;

  $("feil").hidden = plan.ok;
  $("plan").hidden = !plan.ok;
  if (!plan.ok) { $("feil").textContent = plan.feil; return; }

  $("plan-tittel").textContent = `Ferieplan for ${plan.aar}`;
  $("sammendrag").textContent = plan.perioder.length
    ? `Med ${feriedagTekst(plan.brukt, plan.telling)} får du ${antall(plan.fridager, "dag", "dager")} fri i ${antall(plan.perioder.length, "periode", "perioder")}.` +
      (plan.igjen > 0 ? ` ${antall(plan.igjen, "dag", "dager")} blir til overs.` : "")
    : "Ingen forslag: du har ikke satt av feriedager, eller det er ingen arbeidsdager igjen i året.";

  const liste = $("perioder-liste");
  liste.replaceChildren(...plan.perioder.map((p) => {
    const li = element("li");
    li.append(element("strong", `${dato(p.fra)} – ${dato(p.til)}`));
    li.append(element("span", `${antall(p.dager, "dag", "dager")} fri, bruker ${feriedagTekst(p.feriedager, plan.telling)}.`, "linje"));
    li.append(element("span", `Ta fri: ${p.taFri.map((d) => dato(d, false)).join(", ")}.`, "linje"));
    return li;
  }));

  const rode = rodeDager(plan.aar);
  const hverdager = rode.filter((d) => d.paaHverdag).length;
  $("rode-tittel").textContent = `Røde dager i ${plan.aar}`;
  $("rode-sammendrag").textContent = `I ${plan.aar} faller ${hverdager} av de røde dagene på en hverdag (mandag–fredag). Søndager er ikke med i listen.`;
  $("rode-liste").replaceChildren(...rode.map((d) => {
    const tr = element("tr", undefined, d.paaHverdag ? "" : "helg");
    tr.append(element("td", dato(d.dato, false).replace(/^\S+ /, "")), element("td", d.ukedag), element("td", d.navn));
    return tr;
  }));

  const inneklemte = inneklemteDager(plan.aar, plan.aftenerFri);
  $("inneklemte-liste").replaceChildren(...(inneklemte.length ? inneklemte.map((d) => element("li", dato(d))) : [element("li", `Ingen inneklemte dager i ${plan.aar}.`)]));
}

skjema.addEventListener("submit", (e) => { e.preventDefault(); vis(); });

$("kopier").addEventListener("click", async () => {
  const status = $("kopiert");
  try {
    await navigator.clipboard.writeText(planTekst(sistePlan));
    status.textContent = "Teksten er kopiert.";
  } catch {
    status.textContent = "Kunne ikke kopiere. Marker teksten og kopier den selv.";
  }
});

$("ics").addEventListener("click", () => {
  const blob = new Blob([lagIcs(sistePlan)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = element("a");
  a.href = url;
  a.download = `ferieplan-${sistePlan.aar}.ics`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

$("skriv").addEventListener("click", () => window.print());

vis();
