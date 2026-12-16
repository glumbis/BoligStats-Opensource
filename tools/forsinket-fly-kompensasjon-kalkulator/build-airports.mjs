// Lager airports.js fra OurAirports sin airports.csv (public domain, https://ourairports.com/data/).
// Bruk: last ned https://davidmegginson.github.io/ourairports-data/airports.csv og kjør
//   node tools/forsinket-fly-kompensasjon-kalkulator/build-airports.mjs sti/til/airports.csv
// Tar med fly-plasser (large, medium, small) med rutetrafikk og IATA-kode. Helikopter- og sjøflyplasser er
// utelatt fordi forordning 261/2004 bare gjelder fly med faste vinger (artikkel 3 nr. 4).
import { readFileSync, writeFileSync } from "node:fs";

const src = process.argv[2];
if (!src) throw new Error("Oppgi stien til airports.csv");

// Enkel CSV-leser for felt i anførselstegn med komma og "" inni.
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const [head, ...rows] = parseCsv(readFileSync(src, "utf8"));
const col = Object.fromEntries(head.map((h, i) => [h, i]));
const clean = (s) => s.replace(/[|\n\r]/g, " ").trim();
const seen = new Set();
const lines = [];
for (const r of rows) {
  const iata = (r[col.iata_code] || "").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(iata) || seen.has(iata)) continue;
  if (r[col.scheduled_service] !== "yes") continue;
  if (!["large_airport", "medium_airport", "small_airport"].includes(r[col.type])) continue;
  seen.add(iata);
  const lat = Number(r[col.latitude_deg]).toFixed(3);
  const lon = Number(r[col.longitude_deg]).toFixed(3);
  lines.push([iata, clean(r[col.name]), clean(r[col.municipality]), r[col.iso_country], lat, lon].join("|"));
}
lines.sort();
const out =
  `// Generert av build-airports.mjs fra OurAirports (public domain, ingen garanti for riktighet).\n` +
  `// https://ourairports.com/data/ - lastet ned 2026-12-16. Felt: IATA|navn|sted|land|bredde|lengde\n` +
  `export const AIRPORTS_DATA = ${JSON.stringify(lines.join("\n"))};\n`;
writeFileSync(new URL("./airports.js", import.meta.url), out);
console.log(`${lines.length} flyplasser skrevet til airports.js`);
