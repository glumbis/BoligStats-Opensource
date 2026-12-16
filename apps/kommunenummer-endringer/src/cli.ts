#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { convert, DEFAULT_SNAPSHOT, fetchSnapshot, loadSnapshot, saveSnapshot, toDate, type Level, type Result } from "./index.js";
import { parseCsv, stringifyCsv } from "./csv.js";

const HELP = `kommunekoder: gjør gamle kommune- og fylkesnummer om til en valgt års inndeling.

Bruk:
  kommunekoder oppdater <fil.csv> --kolonne <navn> --fra <år> [--til <år>] [--ut <fil.csv>]
  kommunekoder kode <kode> [<kode> ...] --fra <år> [--til <år>]
  kommunekoder hent [--ut <fil.json>]

Kommandoer:
  oppdater   Leser en CSV-fil og legger til fire kolonner bak de andre:
             <kolonne>_<til> (koden i ny inndeling), <kolonne>_navn, <kolonne>_status
             og <kolonne>_kandidater. Den opprinnelige kolonnen endres ikke.
  kode       Slår opp én eller flere koder og skriver svaret på skjermen.
  hent       Henter ferske endringstabeller fra SSBs åpne Klass-API og lagrer dem.

Valg:
  --fra <år>         Året (eller datoen, 2019-01-01) dataene dine er kodet etter. Påkrevd.
                     Et år betyr inndelingen som gjaldt 1. januar det året.
  --til <år>         Inndelingen du vil over til. Standard: året dataene ble hentet.
                     Kan være eldre enn --fra; da går omkodingen bakover.
  --fylke            Kolonnen har fylkesnummer (2 siffer), ikke kommunenummer (4 siffer).
  --kolonne <navn>   Navnet på kolonnen med koder (oppdater).
  --ut <fil>         Skriv til denne filen i stedet for skjermen (oppdater) eller
                     i stedet for den medfølgende datafilen (hent).
  --skilletegn <t>   Skilletegn i CSV-filen. Standard: finnes automatisk (; , eller tab).
  --data <fil.json>  Bruk endringstabeller fra en fil laget med «hent --ut».
  -h, --help         Vis denne hjelpen.
  -v, --version      Vis versjonen.

Status:
  uendret    Samme kode, samme område.
  endret     Ny kode, samme område.
  del-av     Området er en del av den nye koden; andre koder gikk også inn i den
             (sammenslåing). Summer radene per ny kode.
  delvis     Koden finnes fortsatt, men en del av området hører til andre koder
             (se kandidater). Koden er fylt inn; tallene kan avvike, og ingen vet hvor mye
             uten tall for hver del.
  flertydig  Området er delt på flere koder (se kandidater). Ingen kode er fylt inn,
             fordi tallene ikke kan fordeles uten å gjette.
  ukjent     Koden fantes ikke i inndelingen for --fra.
  tom        Cellen var tom.

Eksempler:
  kommunekoder kode 0101 1141 5012 --fra 2019 --til 2024
  kommunekoder oppdater befolkning.csv --kolonne knr --fra 2019 --til 2024 --ut befolkning-2024.csv
  kommunekoder oppdater fylker.csv --kolonne fylke --fylke --fra 2023 --til 2019

Data: Statistisk sentralbyrå (SSB), Klass, CC BY 4.0. Bare forespørslene i «hent» går ut fra maskinen din.`;

class UsageError extends Error {}

function main(argv: string[]): void | Promise<void> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      fra: { type: "string" },
      til: { type: "string" },
      fylke: { type: "boolean", default: false },
      kolonne: { type: "string" },
      ut: { type: "string" },
      skilletegn: { type: "string" },
      data: { type: "string" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });
  const [command, ...args] = positionals;
  if (values.version) {
    const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
    console.log(pkg.version);
    return;
  }
  if (values.help || !command) {
    console.log(HELP);
    return;
  }
  if (command === "hent") return hent(values.ut);
  if (command !== "oppdater" && command !== "kode") throw new UsageError(`Ukjent kommando «${command}».`);

  const snapshot = loadSnapshot(values.data ?? DEFAULT_SNAPSHOT);
  if (!values.fra) throw new UsageError("Mangler --fra: hvilket år er dataene dine kodet etter? (f.eks. --fra 2019)");
  const from = toDate(values.fra);
  const to = toDate(values.til ?? snapshot.hentet.slice(0, 4));
  if (to > snapshot.hentet || from > snapshot.hentet) {
    console.error(`Merk: endringstabellene er hentet ${snapshot.hentet}. Senere endringer er ikke med; kjør «kommunekoder hent».`);
  }
  const level: Level = values.fylke ? "fylke" : "kommune";
  const run = (code: string) => convert(code, level, from, to, snapshot);

  if (command === "kode") {
    if (args.length === 0) throw new UsageError("Skriv minst én kode, f.eks. «kommunekoder kode 0101 --fra 2019».");
    for (const code of args) console.log(describe(run(code), from, to));
    return;
  }

  const [file] = args;
  if (!file) throw new UsageError("Mangler CSV-fil, f.eks. «kommunekoder oppdater data.csv --kolonne knr --fra 2019».");
  if (!values.kolonne) throw new UsageError("Mangler --kolonne: hvilken kolonne har kodene?");
  const table = parseCsv(readFileSync(file, "utf8"), values.skilletegn);
  const [header, ...rows] = table.rows;
  if (!header) throw new UsageError(`${file} er tom.`);
  const col = header.indexOf(values.kolonne);
  if (col < 0) throw new UsageError(`Fant ikke kolonnen «${values.kolonne}». Kolonnene er: ${header.join(", ")}`);
  const k = values.kolonne;
  const added = [`${k}_${to.endsWith("-01-01") ? to.slice(0, 4) : to}`, `${k}_navn`, `${k}_status`, `${k}_kandidater`];
  const clash = added.find((c) => header.includes(c));
  if (clash) throw new UsageError(`Kolonnen «${clash}» finnes allerede i filen.`);

  const counts = new Map<string, number>();
  const out = [
    [...header, ...added],
    ...rows.map((row) => {
      const r = run(row[col] ?? "");
      counts.set(r.status, (counts.get(r.status) ?? 0) + 1);
      return [...row, r.code ?? "", r.name ?? "", r.status, r.candidates.length > 1 ? r.candidates.join("|") : ""];
    }),
  ];
  const text = stringifyCsv({ ...table, rows: out });
  if (values.ut) writeFileSync(values.ut, text);
  else process.stdout.write(text);
  const summary = [...counts].map(([s, n]) => `${s}: ${n}`).join(", ");
  console.error(`${rows.length} rader omkodet fra ${from} til ${to}. ${summary}.`);
  if (counts.has("flertydig")) console.error("Rader med status «flertydig» har tom kode: se kolonnen _kandidater.");
  if (counts.has("del-av")) console.error("Rader med status «del-av» er slått sammen: summer dem per ny kode.");
}

function describe(r: Result, from: string, to: string): string {
  const others = r.candidates.length > 1 ? ` (kandidater: ${r.candidates.join(", ")})` : "";
  switch (r.status) {
    case "tom": return "(tom): ingen kode";
    case "ukjent": return `${r.input}: ukjent kode ${from}`;
    case "flertydig": return `${r.input} -> ?: flertydig${others}`;
    default: return `${r.input} -> ${r.code} ${r.name ?? ""}: ${r.status}${others}`;
  }
}

async function hent(out?: string): Promise<void> {
  console.error("Henter endringstabeller fra SSBs Klass-API (data.ssb.no) ...");
  const snapshot = await fetchSnapshot();
  const target = out ?? fileURLToPath(DEFAULT_SNAPSHOT);
  saveSnapshot(snapshot, target);
  console.error(
    `Lagret ${snapshot.kommune.endringer.length} kommuneendringer og ${snapshot.fylke.endringer.length} fylkesendringer i ${target}.`,
  );
}

try {
  await main(process.argv.slice(2));
} catch (err) {
  const e = err as NodeJS.ErrnoException;
  if (e.code === "ENOENT") console.error(`Fant ikke filen: ${e.path}`);
  else if (e.code === "EACCES" || e.code === "EPERM") console.error(`Kan ikke skrive til ${e.path}. Bruk --ut <fil>.`);
  else if (e.code?.startsWith("ERR_PARSE_ARGS")) {
    const option = e.message.match(/'(-[^' ]+)/)?.[1] ?? "";
    const what = e.code === "ERR_PARSE_ARGS_UNKNOWN_OPTION" ? "Ukjent valg" : "Valget mangler en verdi eller har feil verdi";
    console.error(`${what}: ${option}\nSe «kommunekoder --help».`);
  }
  else console.error(err instanceof UsageError ? `${e.message}\nSe «kommunekoder --help».` : `Feil: ${e.message}`);
  process.exitCode = 1;
}
