// Kobler logic.js til siden. Ingenting sendes noe sted: utkastet ligger i IndexedDB i denne nettleseren.
import * as L from "./logic.js";

// Bildene gjøres mindre så protokollfila ikke blir for stor for en mobil. Valgt av oss, ikke en regel.
const BILDE_MAKS_PIKSLER = 1600;
const BILDE_KVALITET = 0.75;

const $ = (id) => document.getElementById(id);
const skjema = $("protokoll");
const romBoks = $("rom");
let p = null; // protokollen som er åpen
let fingeravtrykk = "";
let bildeRom = 0; // rommet neste bilde skal i
let fristUt = null;

const iDag = () => new Date().toLocaleDateString("sv-SE"); // ÅÅÅÅ-MM-DD i lokal tid
let statusTimer;
const status = (t) => {
  $("status").textContent = t;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { $("status").textContent = ""; }, 10000);
};

function el(tag, props = {}, ...barn) {
  const { dataset, ...rest } = props;
  const e = Object.assign(document.createElement(tag), rest);
  Object.assign(e.dataset, dataset);
  for (const b of barn) if (b != null) e.append(b);
  return e;
}

// --- Utkast i IndexedDB (localStorage er for lite for bilder) ---
function db() {
  return new Promise((ok, feil) => {
    const r = indexedDB.open("innflyttingsprotokoll", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("utkast");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => feil(r.error);
  });
}
async function lager(handling, verdi) {
  const d = await db();
  return new Promise((ok, feil) => {
    const tx = d.transaction("utkast", handling === "hent" ? "readonly" : "readwrite");
    const s = tx.objectStore("utkast");
    const r = handling === "hent" ? s.get("p") : handling === "slett" ? s.delete("p") : s.put(verdi, "p");
    tx.oncomplete = () => ok(r.result);
    tx.onerror = () => feil(tx.error);
  });
}

let lagreTimer;
function endret() {
  clearTimeout(lagreTimer);
  lagreTimer = setTimeout(async () => {
    try { await lager("lagre", p); } catch { status("Kunne ikke lagre utkastet i nettleseren. Last ned protokollfila nå."); }
    oppdater();
  }, 400);
}

// --- Visning ---
function apne(ny) {
  p = ny;
  skjema.hidden = false;
  $("resultat").hidden = false;
  $("protokoll-tittel").textContent = p.type === "ut" ? "Utflyttingsprotokoll" : "Innflyttingsprotokoll";
  for (const f of ["adresse", "dato", "utleier", "leietaker", "strom", "vann", "nokler", "notat"]) skjema.elements[f].value = p[f];
  $("start-ut").hidden = p.type !== "inn";
  $("frist-inn").hidden = p.type !== "inn";
  $("frist-ut").hidden = p.type !== "ut";
  tegnRom();
  oppdater();
  endret();
}

function forrigeRom(navn) {
  const k = navn.trim().toLocaleLowerCase("nb");
  return p.forrige?.rom.find((r) => r.navn.trim().toLocaleLowerCase("nb") === k);
}

function bildeliste(bilder, ri, kanFjerne) {
  return el("ul", { className: "bilder" }, ...bilder.map((b, bi) => el("li", {},
    el("img", { src: b.dataUrl, alt: `Bilde ${bi + 1}`, loading: "lazy" }),
    el("small", {}, `Lagt inn ${L.formaterTid(b.lagtInn)}`, el("br"), `SHA-256 ${b.sha256.slice(0, 16)}…`),
    kanFjerne ? el("button", { type: "button", className: "liten fare", textContent: `Fjern bilde ${bi + 1}`, dataset: { h: "fjern-bilde", ri, bi } }) : null,
  )));
}

function tegnRom() {
  romBoks.replaceChildren(...p.rom.map((r, ri) => {
    const fr = p.type === "ut" ? forrigeRom(r.navn) : null;
    const innP = new Map((fr?.punkter ?? []).map((x) => [x.navn.trim().toLocaleLowerCase("nb"), x]));
    return el("fieldset", { className: "rom" },
      el("legend", {}, r.navn),
      el("label", {}, "Navn på rommet ", el("input", { value: r.navn, maxLength: 200, dataset: { ri, felt: "navn" } })),
      el("ul", { className: "punkter" }, ...r.punkter.map((pk, pi) => {
        const ip = innP.get(pk.navn.trim().toLocaleLowerCase("nb"));
        const id = `t-${ri}-${pi}`;
        return el("li", {},
          el("label", { htmlFor: id, className: "punktnavn" }, pk.navn),
          el("select", { id, dataset: { ri, pi, felt: "tilstand" } },
            ...Object.entries(L.TILSTANDER).map(([v, t]) => el("option", { value: v, textContent: t, selected: pk.tilstand === v }))),
          el("label", {}, `Notat om ${pk.navn.toLocaleLowerCase("nb")} `, el("input", { value: pk.notat, maxLength: L.GRENSER.tekst, dataset: { ri, pi, felt: "notat" } })),
          ip && (ip.tilstand || ip.notat) ? el("p", { className: "inn" }, `Ved innflytting: ${L.TILSTANDER[ip.tilstand]}${ip.notat ? ` (${ip.notat})` : ""}`) : null,
          el("button", { type: "button", className: "liten lenke", textContent: `Fjern punktet ${pk.navn}`, dataset: { h: "fjern-punkt", ri, pi } }),
        );
      })),
      el("div", { className: "rad" },
        el("label", {}, "Nytt punkt ", el("input", { maxLength: 200, dataset: { ri, felt: "nytt-punkt" }, placeholder: "For eksempel Balkongdør" })),
        el("button", { type: "button", className: "sekundar", textContent: "Legg til punkt", dataset: { h: "legg-til-punkt", ri } })),
      el("label", {}, `Notat om ${r.navn}`, el("textarea", { rows: 2, value: r.notat, maxLength: L.GRENSER.tekst, dataset: { ri, felt: "romnotat" } })),
      el("h3", {}, `Bilder (${r.bilder.length})`),
      bildeliste(r.bilder, ri, true),
      el("div", { className: "knapper" },
        el("button", { type: "button", textContent: "Ta bilde", dataset: { h: "ta-bilde", ri } }),
        el("button", { type: "button", className: "sekundar", textContent: "Velg bilder", dataset: { h: "velg-bilder", ri } })),
      fr?.bilder.length ? el("details", { open: true }, el("summary", {}, `Bilder fra innflyttingen (${fr.bilder.length})`), bildeliste(fr.bilder, ri, false)) : null,
      el("button", { type: "button", className: "liten fare", textContent: `Fjern rommet ${r.navn}`, dataset: { h: "fjern-rom", ri } }),
    );
  }));
}

async function oppdater() {
  if (!p) return;
  fingeravtrykk = await L.protokollFingeravtrykk(p);
  const s = L.oppsummer(p);
  const telling = `${s.rom} rom, ${s.sjekket} av ${s.punkter} punkter sjekket: ${s.ok} OK, ${s.merknad} med merknad, ${s.skade} med skade eller mangel. ${s.bilder} ${s.bilder === 1 ? "bilde" : "bilder"}.`;
  // Bare tellingen leses opp, og bare når den endres (ikke fingeravtrykket ved hvert tastetrykk).
  if ($("telling").textContent !== telling) $("telling").textContent = telling;
  const deler = [el("p", {}, "Protokollens fingeravtrykk (SHA-256): ", el("code", {}, fingeravtrykk))];
  if (s.sjekket < s.punkter) deler.push(el("p", { className: "hint" }, `${s.punkter - s.sjekket} punkter er ikke sjekket. De står som «Ikke sjekket» på utskriften.`));
  if (p.forrige) {
    const endret = L.sammenlign(p.forrige, p).filter((r) => r.endring !== "lik" && r.endring !== "ikke-sjekket");
    deler.push(el("h3", {}, "Endret siden innflyttingen"));
    deler.push(endret.length
      ? el("ul", {}, ...endret.map((r) => el("li", {}, `${r.rom} / ${r.punkt}: ${L.ENDRING_TEKST[r.endring]}`)))
      : el("p", {}, "Ingen endringer i punktene som er sjekket."));
    deler.push(el("p", { className: "hint" }, "Innflyttingens fingeravtrykk: ", el("code", {}, await L.protokollFingeravtrykk(p.forrige))));
  }
  $("detaljer").replaceChildren(...deler);
  const r = L.reklamasjonVeiledende(p.dato);
  $("frist-inn-dato").textContent = r ? `Regnet fra datoen over: helst innen ${L.formaterDato(r)}.` : "";
}

// --- Bilder ---
async function lagBilde(fil) {
  const bmp = await createImageBitmap(fil);
  const k = Math.min(1, BILDE_MAKS_PIKSLER / Math.max(bmp.width, bmp.height));
  const c = el("canvas", { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", BILDE_KVALITET));
  const sha256 = await L.sha256Hex(new Uint8Array(await blob.arrayBuffer()));
  const dataUrl = await new Promise((ok, feil) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => feil(r.error);
    r.readAsDataURL(blob);
  });
  return { dataUrl, sha256, lagtInn: new Date().toISOString(), filtid: fil.lastModified ? new Date(fil.lastModified).toISOString() : null };
}

async function leggTilBilder(filer) {
  const rom = p.rom[bildeRom];
  let n = 0;
  for (const fil of filer) {
    if (rom.bilder.length >= L.GRENSER.bilder) { status(`Høyst ${L.GRENSER.bilder} bilder per rom.`); break; }
    status(`Behandler bilde ${n + 1} av ${filer.length} …`);
    try { rom.bilder.push(await lagBilde(fil)); n++; } catch { status(`Kunne ikke lese bildet ${fil.name}. Prøv JPEG eller PNG.`); }
  }
  if (n) status(`${n} bilde${n > 1 ? "r" : ""} lagt til i ${rom.navn}.`);
  tegnRom();
  endret();
}

for (const id of ["ta-bilde", "velg-bilder"]) {
  $(id).addEventListener("change", (e) => { const f = [...e.target.files]; e.target.value = ""; if (f.length) leggTilBilder(f); });
}

// --- Skjemaet ---
skjema.addEventListener("submit", (e) => e.preventDefault());
skjema.addEventListener("input", (e) => {
  const t = e.target;
  if (t.name && t.name in p) { p[t.name] = t.value; return endret(); }
  const { ri, pi, felt } = t.dataset;
  if (felt === "nytt-punkt" || ri === undefined) return;
  const r = p.rom[ri];
  if (felt === "navn") { r.navn = t.value; t.closest("fieldset").querySelector("legend").textContent = t.value; }
  else if (felt === "romnotat") r.notat = t.value;
  else r.punkter[pi][felt] = t.value;
  endret();
});
// Nytt romnavn kan gi treff mot et annet rom fra innflyttingen.
skjema.addEventListener("change", (e) => { if (e.target.dataset.felt === "navn" && p.forrige) tegnRom(); });
skjema.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
  e.preventDefault();
  if (e.target.dataset.felt === "nytt-punkt") e.target.closest(".rad").querySelector("button").click();
  if (e.target.id === "nytt-rom") $("legg-til-rom").click();
});

romBoks.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-h]");
  if (!b) return;
  const ri = Number(b.dataset.ri);
  const r = p.rom[ri];
  switch (b.dataset.h) {
    case "ta-bilde": case "velg-bilder":
      bildeRom = ri;
      $(b.dataset.h).click();
      return;
    case "fjern-bilde":
      if (!confirm(`Fjerne bilde ${Number(b.dataset.bi) + 1} fra ${r.navn}?`)) return;
      r.bilder.splice(b.dataset.bi, 1);
      break;
    case "fjern-punkt":
      r.punkter.splice(b.dataset.pi, 1);
      break;
    case "legg-til-punkt": {
      const inp = b.closest(".rad").querySelector("input");
      const navn = inp.value.trim().slice(0, 200);
      if (!navn) return inp.focus();
      if (r.punkter.length >= L.GRENSER.punkter) return status(`Høyst ${L.GRENSER.punkter} punkter per rom.`);
      r.punkter.push({ navn, tilstand: "", notat: "" });
      break;
    }
    case "fjern-rom":
      if (!confirm(`Fjerne rommet ${r.navn} med alle punkter og bilder?`)) return;
      p.rom.splice(ri, 1);
      break;
  }
  tegnRom();
  endret();
});

$("legg-til-rom").addEventListener("click", () => {
  const inp = $("nytt-rom");
  const navn = inp.value.trim().slice(0, 200);
  if (!navn) return inp.focus();
  if (p.rom.length >= L.GRENSER.rom) return status(`Høyst ${L.GRENSER.rom} rom.`);
  p.rom.push({ navn, notat: "", bilder: [], punkter: ["Vegger", "Tak", "Gulv"].map((n) => ({ navn: n, tilstand: "", notat: "" })) });
  inp.value = "";
  tegnRom();
  endret();
  status(`Rommet ${navn} er lagt til.`);
});

// --- Start, åpne, slett ---
const erstatte = () => !p || confirm("Dette erstatter protokollen du har åpen. Har du lastet ned protokollfila? Fortsette?");
$("ny-inn").addEventListener("click", () => erstatte() && apne(L.nyProtokoll("inn", iDag())));
$("ny-ut").addEventListener("click", () => erstatte() && apne(L.nyProtokoll("ut", iDag())));
$("apne").addEventListener("click", () => $("apne-fil").click());
$("apne-fil").addEventListener("change", async (e) => {
  const fil = e.target.files[0];
  e.target.value = "";
  if (!fil || !erstatte()) return;
  let data;
  try { data = JSON.parse(await fil.text()); } catch { return status("Fila kunne ikke leses. Velg en .json-fil laget med dette verktøyet."); }
  const feil = L.kontrollerFil(data);
  if (feil) return status(feil);
  const avvik = [...await L.kontrollerBilder(data),
    ...(data.forrige ? (await L.kontrollerBilder(data.forrige)).map((a) => ({ ...a, rom: `innflyttingen, ${a.rom}` })) : [])];
  apne(data);
  status(avvik.length
    ? `Advarsel: ${avvik.length} bilde(r) stemmer ikke med fingeravtrykket sitt: ${avvik.map((a) => `${a.rom} bilde ${a.bilde}`).join(", ")}.`
    : `Protokollen er åpnet. Alle bilder stemmer med fingeravtrykkene sine.`);
});
$("start-ut").addEventListener("click", () => {
  apne(L.utflyttingFra(p, iDag()));
  status("Utflyttingsprotokoll startet med de samme rommene. Svarene fra innflyttingen vises under hvert punkt.");
  skjema.scrollIntoView();
});
$("slett").addEventListener("click", async () => {
  if (!confirm("Slette utkastet fra denne nettleseren? Det kan ikke angres. Protokollfiler du har lastet ned, blir ikke slettet.")) return;
  await lager("slett");
  location.reload();
});

// --- Last ned, kopier, skriv ut ---
function lastNed(innhold, navn, type) {
  const url = URL.createObjectURL(new Blob([innhold], { type }));
  el("a", { href: url, download: navn }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const filnavn = () => `${p.type === "ut" ? "utflyttingsprotokoll" : "innflyttingsprotokoll"}-${p.dato || iDag()}`;

$("last-ned").addEventListener("click", () => {
  lastNed(JSON.stringify(p), filnavn() + ".json", "application/json");
  status("Protokollfila er lastet ned. Send den til den andre parten, så har dere samme fil.");
});
$("kopier").addEventListener("click", async () => {
  await oppdater();
  try { await navigator.clipboard.writeText(L.protokollTekst(p, fingeravtrykk)); status("Teksten er kopiert."); }
  catch { status("Nettleseren stoppet kopieringen. Bruk «Skriv ut» eller last ned fila i stedet."); }
});

function byggUtskrift() {
  if (!p) return;
  const tittel = p.type === "ut" ? "Utflyttingsprotokoll" : "Innflyttingsprotokoll";
  const felt = [["Adresse", p.adresse], ["Dato", L.formaterDato(p.dato)], ["Utleier", p.utleier], ["Leietaker", p.leietaker],
    ["Strømmåler", p.strom], ["Vannmåler", p.vann], ["Nøkler og brikker", p.nokler], ["Annet", p.notat]];
  const endr = p.forrige ? new Map(L.sammenlign(p.forrige, p).map((r) => [r.rom + "\u0000" + r.punkt, r])) : null;
  $("utskrift").replaceChildren(
    el("h1", {}, tittel),
    el("dl", {}, ...felt.flatMap(([k, v]) => [el("dt", {}, k), el("dd", {}, v.trim() || "–")])),
    ...p.rom.map((r) => el("section", {},
      el("h2", {}, r.navn),
      el("table", {},
        el("thead", {}, el("tr", {}, el("th", {}, "Punkt"), el("th", {}, "Tilstand"), el("th", {}, "Notat"), endr ? el("th", {}, "Ved innflytting") : null)),
        el("tbody", {}, ...r.punkter.map((pk) => {
          const e = endr?.get(r.navn + "\u0000" + pk.navn);
          return el("tr", {}, el("td", {}, pk.navn), el("td", {}, L.TILSTANDER[pk.tilstand]), el("td", {}, pk.notat),
            endr ? el("td", {}, e?.inn ? `${L.TILSTANDER[e.inn.tilstand]}${e.inn.notat ? ` (${e.inn.notat})` : ""}` : "–") : null);
        }))),
      r.notat.trim() ? el("p", {}, `Notat: ${r.notat}`) : null,
      el("div", { className: "u-bilder" }, ...r.bilder.map((b, i) => el("figure", {},
        el("img", { src: b.dataUrl, alt: "" }),
        el("figcaption", {}, `${r.navn}, bilde ${i + 1}. Lagt inn ${L.formaterTid(b.lagtInn)}${b.filtid ? `, filtid ${L.formaterTid(b.filtid)}` : ""}.`, el("br"), el("code", {}, `SHA-256 ${b.sha256}`))))),
    )),
    p.forrige ? el("p", {}, "Innflyttingsprotokollen ligger i protokollfila, med bilder.") : null,
    el("p", {}, "Protokollens fingeravtrykk (SHA-256): ", el("code", {}, fingeravtrykk)),
    el("div", { className: "signatur" },
      ...["Sted og dato", "Utleier", "Leietaker"].map((t) => el("p", {}, el("span", {}, ""), t))),
    el("p", { className: "u-fot" }, "Laget med Inn- og utflyttingsprotokoll med bilder, et gratis verktøy fra BoligStats (boligstats.no)."),
  );
}
$("skriv-ut").addEventListener("click", async () => { await oppdater(); byggUtskrift(); window.print(); });
window.addEventListener("beforeprint", byggUtskrift);

// --- Depositumsfrist ---
$("varsel-dato").addEventListener("input", (e) => {
  fristUt = L.depositumFrist(e.target.value);
  $("frist-ut-svar").textContent = fristUt
    ? `Fristen går ut ${L.formaterDato(fristUt)} (fem uker etter ${L.formaterDato(e.target.value)}).`
    : "";
  $("ics").hidden = !fristUt;
});
$("ics").addEventListener("click", () => {
  const ics = L.lagIcs({
    dato: fristUt,
    tittel: "Frist: depositum (husleieloven § 3-5)",
    beskrivelse: `Fem uker etter at banken sendte varselet om utbetaling av depositum${p?.adresse ? ` for ${p.adresse}` : ""}. Sjekk datoen i varselet fra banken.`,
    uid: `${crypto.randomUUID()}@innflyttingsprotokoll`,
    stempel: new Date().toISOString(),
  });
  lastNed(ics, `depositum-frist-${fristUt}.ics`, "text/calendar");
});

// --- Ved oppstart: hent utkastet ---
(async () => {
  let utkast;
  try { utkast = await lager("hent"); } catch { /* privat modus kan stenge IndexedDB */ }
  if (utkast && !L.kontrollerFil(utkast)) {
    apne(utkast);
    status("Utkastet ditt er hentet fra denne nettleseren.");
  }
})();
