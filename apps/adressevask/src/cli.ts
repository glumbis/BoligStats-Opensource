#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, parse } from "node:path";
import { parseArgs } from "node:util";
import { decodeText, detectDelimiter, parseCsv, toCsv } from "./csv.js";
import { downloadRegister } from "./download.js";
import { cleanTable, guessAddressColumns } from "./index.js";
import { matchAddress, type MatchResult } from "./match.js";
import { matchOnline, ONLINE_LIMIT } from "./online.js";
import { CREDIT, loadRegister } from "./register.js";

const HELP = `adressevask: rens og stedfest norske adresser mot Kartverkets adresseregister

Bruk:
  adressevask hent [områdekode …]      Last ned adresseregisteret én gang.
                                       Standard er 0000 (hele landet, ca. 150 MB å laste ned).
                                       Kommunenummer (0301) eller fylkesnummer (34) gir mindre filer.
  adressevask vask <fil.csv> [valg]    Rens en CSV-fil og skriv en ny fil med offisiell adresse,
                                       postnummer, kommune, gårds- og bruksnummer og koordinater.
  adressevask sok "<adresse>" [valg]   Slå opp én adresse.

Valg:
  -o, --ut <fil>         Fila som skrives (standard: <fil>-vasket.csv ved siden av originalen).
  -k, --kolonne <navn>   Kolonne med adressen. Gjenta for flere, i rekkefølge:
                         -k gate -k postnr -k sted. Uten -k gjettes kolonnene fra overskriftene.
      --nett             Slå opp hos Kartverkets åpne adresse-API i stedet for i registeret på disken.
                         Adresseteksten sendes da til Kartverket. Høyst ${ONLINE_LIMIT} ulike adresser.
      --data <mappe>     Hvor registeret ligger (standard: ADRESSEVASK_DATA eller ~/.adressevask).
  -h, --help             Vis denne hjelpen.
  -v, --versjon          Vis versjonen.

Hver rad får vask_status: «sikker», «usikker» (sjekk den) eller «ikke funnet» (ingen adresse fylt inn).
Adressedata: ${CREDIT}.

Eksempler:
  adressevask hent
  adressevask vask kunder.csv
  adressevask vask liste.csv -k Gateadresse -k Postnr -k Poststed -o liste-renset.csv
  adressevask sok "Storgt. 1, 2609 Lillehammer" --nett`;

class UsageError extends Error {}

async function main(argv: string[]): Promise<void> {
  const { values: o, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ut: { type: "string", short: "o" },
      kolonne: { type: "string", short: "k", multiple: true },
      nett: { type: "boolean", default: false },
      data: { type: "string" },
      help: { type: "boolean", short: "h", default: false },
      versjon: { type: "boolean", short: "v", default: false },
    },
  });
  const [command, ...args] = positionals;
  if (o.versjon) {
    const pkg = JSON.parse(await readFile(new URL("../../package.json", import.meta.url), "utf8"));
    return console.log(pkg.version);
  }
  if (o.help || !command) return console.log(HELP);
  const dataDir = o.data ?? process.env.ADRESSEVASK_DATA ?? join(homedir(), ".adressevask");

  if (command === "hent") {
    const meta = await downloadRegister(args.length ? args : ["0000"], dataDir, (m) => console.error(m));
    console.log(`Ferdig: ${meta.antall.toLocaleString("nb-NO")} adresser (${meta.omrader.join(", ")}), uttrekk ${meta.datauttak}.`);
    console.log(`Lagret i ${dataDir}. Kartverket oppdaterer kommunefilene daglig og fylkes- og landsfilene ukentlig. Kjør «adressevask hent» igjen for ferske data.`);
    return;
  }
  if (command !== "vask" && command !== "sok") throw new UsageError(`Ukjent kommando «${command}».`);
  if (!args[0]) throw new UsageError(command === "vask" ? "Oppgi en CSV-fil: adressevask vask <fil.csv>" : 'Oppgi en adresse: adressevask sok "Storgata 1, Lillehammer"');

  let match: (raw: string) => MatchResult | Promise<MatchResult>;
  let kilde: string;
  if (o.nett) {
    let calls = 0;
    match = (raw) => {
      if (++calls > ONLINE_LIMIT) throw new Error(`--nett tar høyst ${ONLINE_LIMIT} ulike adresser. Kjør «adressevask hent» og vask uten --nett.`);
      return matchOnline(raw);
    };
    kilde = `${CREDIT}, slått opp ${new Date().toISOString().slice(0, 10)}`;
  } else {
    console.error("Leser adresseregisteret (for hele landet tar det rundt et halvt minutt) …");
    const reg = await loadRegister(dataDir);
    match = (raw) => matchAddress(raw, reg);
    kilde = `${CREDIT}, uttrekk ${reg.meta!.datauttak.slice(0, 10)}`;
  }

  if (command === "sok") {
    const r = await match(args.join(" "));
    const a = r.address;
    console.log(`Status: ${r.status} (score ${r.score})`);
    if (r.merknad) console.log(`Merknad: ${r.merknad}`);
    if (a) {
      console.log(`Adresse: ${a.adressetekst}, ${a.postnummer} ${a.poststed}`);
      console.log(`Kommune: ${a.kommunenummer} ${a.kommunenavn}`);
      console.log(`Gnr/bnr: ${[a.gardsnummer, a.bruksnummer, a.festenummer].filter(Boolean).join("/")}`);
      console.log(`Koordinater (lat, lon): ${a.lat}, ${a.lon}`);
    }
    console.log(`Kilde: ${kilde}`);
    return;
  }

  const file = args[0];
  const text = decodeText(await readFile(file));
  const delimiter = detectDelimiter(text);
  const rows = parseCsv(text, delimiter);
  if (rows.length < 2) throw new Error(`${file} har ingen rader under overskriften.`);
  const header = rows[0];
  const columns = o.kolonne?.length
    ? o.kolonne.map((name) => {
        const i = header.findIndex((h) => h.trim().toLowerCase() === name.trim().toLowerCase());
        if (i < 0) throw new UsageError(`Fant ikke kolonnen «${name}». Kolonnene er: ${header.join(", ")}`);
        return i;
      })
    : guessAddressColumns(header);
  if (!columns.length) throw new UsageError(`Fant ingen adressekolonne. Velg med -k. Kolonnene er: ${header.join(", ")}`);
  console.error(`Bruker kolonnene: ${columns.map((i) => header[i]).join(" + ")}`);

  const total = rows.length - 1;
  const { rows: out, summary } = await cleanTable(rows, columns, match, kilde, (n) => {
    if (n % 5000 === 0) console.error(`  ${n.toLocaleString("nb-NO")} av ${total.toLocaleString("nb-NO")} rader`);
  });
  const p = parse(file);
  const target = o.ut ?? join(p.dir, `${p.name}-vasket${p.ext || ".csv"}`);
  await writeFile(target, "﻿" + toCsv(out, delimiter), "utf8"); // BOM so Excel reads æ, ø, å right
  console.log(`Skrev ${target}`);
  console.log(`Sikker: ${summary.sikker}, usikker: ${summary.usikker}, ikke funnet: ${summary["ikke funnet"]} (av ${total} rader)`);
}

main(process.argv.slice(2)).catch((e: Error) => {
  const badOption = (e as NodeJS.ErrnoException).code?.startsWith("ERR_PARSE_ARGS");
  const usage = badOption || e instanceof UsageError;
  console.error(badOption ? `Feil: ugyldig valg ${/'([^']+)'/.exec(e.message)?.[1] ?? ""}`.trimEnd() : `Feil: ${e.message}`);
  if (usage) console.error("Se «adressevask --help».");
  process.exit(usage ? 2 : 1);
});
