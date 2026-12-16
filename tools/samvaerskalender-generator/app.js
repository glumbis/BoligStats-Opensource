// Kobler logic.js til siden. Ingen regler her. Ingenting lagres og ingenting sendes.
import {
  ORDNINGER, HELG, UKEDAGER, MAANEDER, SAMVAERSKLASSER, VANLIG_SOMMER_NETTER,
  lagKalender, lagTekst, lagIcs, ordningTekst, sommerNetter, tilDag, fraDag, ukedag, formatDato, kortDato,
} from "./logic.js";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...barn) => {
  const e = Object.assign(document.createElement(tag), props);
  for (const b of barn) e.append(b);
  return e;
};
const tall = (x) => x.toLocaleString("nb-NO");

const HJELP = {
  vanlig: ["Forelder 2 har barnet annenhver helg og én kveld i uka. Velg en dag i den første uka med samværshelg, for eksempel fredagen.", "Velg en dag i uka der forelder 2 har den første helgen."],
  annenhverUke: ["Barnet bor en uke hos hver og bytter samme ukedag hver uke.", "Dagen barnet flytter til forelder 2 første gang. Ukedagen blir byttedagen."],
  "2-2-5-5": ["Faste ukedager hos hver, og annenhver helg. Hver forelder får fem netter på rad annenhver uke.", "Velg en dag i uka der forelder 2 har den første helgen."],
  "2-2-3": ["Barnet bytter etter to, to og tre netter, og uka etter er speilvendt.", "Velg en dag i uka der forelder 2 har mandag, tirsdag og helgen."],
};

// Forslag til rader. Datoene står i skoleruta til kommunen; «hos» veksler mellom ferietypene.
const STANDARD_PERIODER = [
  ["Vinterferie", 2], ["Påskeferie", 1], ["Sommerferie", 2], ["Høstferie", 2], ["Juleferie", 1],
];

for (const [k, v] of Object.entries(ORDNINGER)) $("ordning").append(el("option", { value: k, textContent: v }));
for (const [k, v] of Object.entries(HELG)) $("helg").append(el("option", { value: k, textContent: v }));

function navn() {
  return [$("navn1").value.trim() || "Forelder 1", $("navn2").value.trim() || "Forelder 2"];
}

let radNr = 0;
function nyRad(pNavn = "", hos = 2) {
  const nr = ++radNr;
  const [n1, n2] = navn();
  const li = el("li", { className: "periode" });
  const felt = (id, tekst, input) => el("div", { className: "felt" }, el("label", { htmlFor: id, textContent: tekst }), input);
  li.append(
    felt(`p${nr}-navn`, "Navn", el("input", { id: `p${nr}-navn`, type: "text", value: pNavn, maxLength: 40, autocomplete: "off", className: "p-navn" })),
    felt(`p${nr}-fra`, "Fra (barnet kommer)", el("input", { id: `p${nr}-fra`, type: "date", className: "p-fra" })),
    felt(`p${nr}-til`, "Til (byttedag)", el("input", { id: `p${nr}-til`, type: "date", className: "p-til" })),
    felt(`p${nr}-hos`, "Hos", el("select", { id: `p${nr}-hos`, className: "p-hos" },
      el("option", { value: "1", textContent: n1, selected: hos === 1 }),
      el("option", { value: "2", textContent: n2, selected: hos === 2 }))),
    el("button", { type: "button", className: "sekundaer fjern", textContent: "Fjern", ariaLabel: `Fjern ${pNavn || "perioden"}` }),
  );
  li.querySelector(".fjern").addEventListener("click", () => {
    const neste = li.nextElementSibling?.querySelector("input") ?? $("ny-periode");
    li.remove();
    neste.focus();
  });
  $("perioder").append(li);
  return li;
}

function oppdaterNavn() {
  const [n1, n2] = navn();
  for (const s of document.querySelectorAll(".p-hos")) {
    s.options[0].textContent = n1;
    s.options[1].textContent = n2;
  }
  $("ics-hvem").options[1].textContent = `bare dagene hos ${n1}`;
  $("ics-hvem").options[2].textContent = `bare dagene hos ${n2}`;
  $("start").labels[0].textContent = `Første dag hos ${n2}`;
}

function oppdaterOrdning() {
  const o = $("ordning").value;
  $("vanlig-valg").hidden = o !== "vanlig";
  $("ordning-hjelp").textContent = HJELP[o][0];
  $("start-hjelp").textContent = HJELP[o][1];
}

function lesInput() {
  return {
    fra: $("fra").value,
    til: $("til").value,
    ordning: $("ordning").value,
    start: $("start").value,
    helg: $("helg").value,
    midtuke: Number($("midtuke").value),
    navn: [$("navn1").value, $("navn2").value],
    perioder: [...document.querySelectorAll(".periode")].map((li) => ({
      navn: li.querySelector(".p-navn").value,
      fra: li.querySelector(".p-fra").value,
      til: li.querySelector(".p-til").value,
      hos: Number(li.querySelector(".p-hos").value),
    })),
  };
}

let siste = null;

function visMaaneder(r) {
  const boks = $("maaneder");
  boks.replaceChildren();
  const rode = new Map(r.roede.map((x) => [x.dag, x.navn]));
  for (const m of r.perMaaned) {
    const [aar, mnd] = m.maaned.split("-").map(Number);
    const forste = tilDag(`${m.maaned}-01`);
    const antall = new Date(Date.UTC(aar, mnd, 0)).getUTCDate();
    const tbody = el("tbody");
    let rad = el("tr");
    for (let i = 0; i < ukedag(forste); i++) rad.append(el("td"));
    for (let dag = forste; dag < forste + antall; dag++) {
      const td = el("td");
      const i = dag - r.fra;
      if (i >= 0 && i < r.netter.length) {
        const n = r.netter[i];
        const bytte = i > 0 && r.netter[i - 1].hos !== n.hos;
        td.className = `f${n.hos}${bytte ? " bytte" : ""}${rode.has(dag) ? " rod" : ""}`;
        const ekstra = [`hos ${r.navn[n.hos - 1]}`, bytte && "byttedag", rode.get(dag), n.kilde].filter(Boolean).join(", ");
        td.append(
          el("span", { className: "nr", textContent: String(dag - forste + 1) }),
          el("span", { className: "hvem", textContent: String(n.hos), ariaHidden: "true" }),
          el("span", { className: "skjult", textContent: `, ${ekstra}` }),
        );
        if (rode.has(dag) || n.kilde) td.title = [rode.get(dag), n.kilde].filter(Boolean).join(" · ");
      } else {
        td.className = "utenfor";
        td.append(el("span", { className: "nr", textContent: String(dag - forste + 1) }), el("span", { className: "skjult", textContent: ", utenfor kalenderen" }));
      }
      rad.append(td);
      if (ukedag(dag) === 6) { tbody.append(rad); rad = el("tr"); }
    }
    if (rad.children.length) { while (rad.children.length < 7) rad.append(el("td")); tbody.append(rad); }

    const hode = el("tr", {}, ...UKEDAGER.map((u) => el("th", { scope: "col", abbr: u, textContent: u.slice(0, 3) })));
    const caption = el("caption", { textContent: `${MAANEDER[mnd - 1][0].toUpperCase()}${MAANEDER[mnd - 1].slice(1)} ${aar}` });
    const sammendrag = el("p", { className: "maaned-tall", textContent: `${r.navn[0]}: ${m.netter[0]} netter · ${r.navn[1]}: ${m.netter[1]} netter` });
    const merknader = r.roede.filter((x) => fraDag(x.dag).startsWith(m.maaned)).map((x) => `${kortDato(x.dag)} ${x.navn}`);
    const fig = el("section", { className: "maaned" }, el("table", {}, caption, el("thead", {}, hode), tbody), sammendrag);
    if (merknader.length) fig.append(el("p", { className: "maaned-rode", textContent: `Røde dager: ${merknader.join(", ")}` }));
    boks.append(fig);
  }
}

function vis(r, kunngjor) {
  siste = r;
  const feil = $("feil");
  if (r.feil.length) {
    feil.replaceChildren(...r.feil.map((f) => el("p", { textContent: f })));
    feil.hidden = false;
    $("svar").hidden = true;
    $("status").textContent = "";
    return;
  }
  feil.hidden = true;
  const [n1, n2] = r.navn;
  $("periode-tekst").textContent = `${formatDato(r.fra)} – ${formatDato(r.til)}: ${tall(r.dager)} netter`;
  $("tall").replaceChildren(
    el("li", { textContent: `${n1}: ${tall(r.sum[0])} netter (${tall(r.andel[0])} %)` }),
    el("li", { textContent: `${n2}: ${tall(r.sum[1])} netter (${tall(r.andel[1])} %)` }),
    el("li", { textContent: `Barnet bytter hjem ${tall(r.bytter)} ganger.` }),
  );
  $("ordning-tekst").textContent = ordningTekst(r);
  $("advarsler").replaceChildren(...r.advarsler.map((a) => el("li", { textContent: a })));

  const sommer = $("sommer-tekst");
  sommer.hidden = r.ordning !== "vanlig";
  sommer.textContent = `Vanlig samværsrett gir ${n2} til sammen tre uker (${VANLIG_SOMMER_NETTER} netter) i sommerferien. Periodene med «sommer» i navnet gir ${n2} ${sommerNetter(r)} netter.`;

  const k = r.samvaersklasse;
  const hvem = r.navn[k.hvem - 1];
  let ktekst = `${hvem} har barnet ${tall(k.snitt)} netter i snitt per måned. `;
  if (k.klasse === 0) ktekst += "Det er under samværsklasse 1 (2–3 netter) i reglene for barnebidrag.";
  else {
    const kl = SAMVAERSKLASSER.find((x) => x.klasse === k.klasse);
    ktekst += `Avrundet til ${k.avrundet} svarer det til samværsklasse ${k.klasse} (${kl.fra}–${kl.til} netter) i reglene for barnebidrag.`;
  }
  $("klasse-tekst").textContent = `${ktekst} Dette er et anslag. NAV avgjør klassen, og den gjelder bare når barnet bor fast hos én av dere.`;

  $("forklar1").textContent = n1;
  $("forklar2").textContent = n2;
  $("tekst").value = lagTekst(r);
  visMaaneder(r);
  $("svar").hidden = false;
  if (kunngjor) $("status").textContent = `Kalenderen er laget. ${n1}: ${r.sum[0]} netter, ${n2}: ${r.sum[1]} netter.`;
}

function regn(kunngjor) {
  oppdaterNavn();
  vis(lagKalender(lesInput()), kunngjor);
}

// Standardverdier: neste kalenderår, første fredag i januar som startdato.
const iDag = new Date();
const aar = iDag.getMonth() === 11 ? iDag.getFullYear() + 1 : iDag.getFullYear();
$("fra").value = `${aar}-01-01`;
$("til").value = `${aar}-12-31`;
const jan1 = tilDag(`${aar}-01-01`);
$("start").value = fraDag(jan1 + ((4 - ukedag(jan1) + 7) % 7));
for (const [n, h] of STANDARD_PERIODER) nyRad(n, h);
oppdaterOrdning();

$("ordning").addEventListener("change", oppdaterOrdning);
$("navn1").addEventListener("input", oppdaterNavn);
$("navn2").addEventListener("input", oppdaterNavn);
$("ny-periode").addEventListener("click", () => nyRad("", 2).querySelector("input").focus());
$("skjema").addEventListener("submit", (e) => {
  e.preventDefault();
  regn(true);
});

$("kopier").addEventListener("click", async () => {
  if (!siste) return;
  try {
    await navigator.clipboard.writeText(lagTekst(siste));
    $("kopiert").textContent = "Teksten er kopiert.";
  } catch {
    const t = $("tekst");
    t.closest("details").open = true;
    t.focus();
    t.select();
    $("kopiert").textContent = "Kunne ikke kopiere automatisk. Teksten er markert: trykk Ctrl+C (Cmd+C på Mac).";
  }
});

$("ics").addEventListener("click", () => {
  if (!siste) return;
  const blob = new Blob([lagIcs(siste, Number($("ics-hvem").value))], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = el("a", { href: url, download: `samvaerskalender-${fraDag(siste.fra)}.ics` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("kopiert").textContent = "Kalenderfilen er lastet ned.";
});

$("skriv").addEventListener("click", () => window.print());

regn(false);
