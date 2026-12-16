import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { deflateRawSync } from "node:zlib";
import { decodeText, detectDelimiter, parseCsv, toCsv } from "../src/csv.js";
import { cleanTable, guessAddressColumns, OUTPUT_COLUMNS } from "../src/index.js";
import { matchAddress } from "../src/match.js";
import { matchOnline } from "../src/online.js";
import { addressToLine, lineToAddress, loadRegister, META_FILE, officialRowToAddress, REGISTER_FILE } from "../src/register.js";
import { openZipEntry } from "../src/zip.js";
import { ADDRESSES, register } from "./fixture.js";

const run = promisify(execFile);
const CLI = join(import.meta.dirname, "..", "src", "cli.js");

test("CSV: separators, quotes, line breaks and round trip", () => {
  const text = 'navn;adresse\r\n"Hansen; Per";"Storgata 1, ""B"""\r\n"to\nlinjer";x\r\n';
  assert.equal(detectDelimiter(text), ";");
  assert.equal(detectDelimiter("a,b,c\n1;2,3"), ",");
  const rows = parseCsv(text);
  assert.deepEqual(rows, [["navn", "adresse"], ["Hansen; Per", 'Storgata 1, "B"'], ["to\nlinjer", "x"]]);
  assert.deepEqual(parseCsv(toCsv(rows, ";"), ";"), rows);
});

test("CSV: UTF-8 with BOM and Windows-1252 both decode", () => {
  assert.equal(decodeText(Buffer.from("﻿Fåberg", "utf8")), "Fåberg");
  assert.equal(decodeText(Buffer.from([0x46, 0xe5, 0x62, 0x65, 0x72, 0x67])), "Fåberg");
});

/** A one-file zip archive, as Kartverket ships its CSV. */
function makeZip(name: string, content: string): Buffer {
  const data = Buffer.from(content, "utf8");
  const comp = deflateRawSync(data);
  const n = Buffer.from(name);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(comp.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(n.length, 26);
  const cd = Buffer.alloc(46);
  cd.writeUInt32LE(0x02014b50, 0);
  cd.writeUInt16LE(8, 10);
  cd.writeUInt32LE(comp.length, 20);
  cd.writeUInt32LE(data.length, 24);
  cd.writeUInt16LE(n.length, 28);
  cd.writeUInt32LE(0, 42);
  const cdOffset = 30 + n.length + comp.length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(46 + n.length, 12);
  end.writeUInt32LE(cdOffset, 16);
  return Buffer.concat([local, n, comp, cd, n, end]);
}

test("zip: streams the CSV out of the archive", async () => {
  const dir = await mkdtemp(join(tmpdir(), "adressevask-"));
  const path = join(dir, "a.zip");
  const content = "lokalid;adressenavn\n1;Storgata\n".repeat(500);
  await writeFile(path, makeZip("mappe/matrikkelenAdresse.csv", content));
  const chunks: Buffer[] = [];
  for await (const c of await openZipEntry(path, ".csv")) chunks.push(c);
  assert.equal(Buffer.concat(chunks).toString("utf8"), content);
  await assert.rejects(openZipEntry(path, ".gml"), /Fant ingen fil/);
});

test("register: Kartverket's CSV row and the compact line keep the same address", () => {
  const header =
    "lokalid;kommunenummer;kommunenavn;adressetype;adressetilleggsnavn;adressetilleggsnavnKilde;adressekode;adressenavn;nummer;bokstav;gardsnummer;bruksnummer;festenummer;undernummer;adresseTekst;adresseTekstUtenAdressetilleggsnavn;EPSG-kode;Nord;Øst;postnummer;poststed;adresseId".split(";");
  const values = "1;3405;LILLEHAMMER;vegadresse;;;5660;Storgata;1;;62;26;;;Storgata 1;Storgata 1;4258;61.107551;10.472494;2609;LILLEHAMMER;100".split(";");
  const a = officialRowToAddress(Object.fromEntries(header.map((h, i) => [h, values[i]])));
  assert.equal(a.adresseId, "100");
  assert.equal(a.lat, 61.107551);
  assert.equal(a.lon, 10.472494);
  assert.deepEqual(lineToAddress(addressToLine(a)), a);
});

test("loadRegister reads what hent writes, and says what to do when it is missing", async () => {
  const dir = await mkdtemp(join(tmpdir(), "adressevask-"));
  await assert.rejects(loadRegister(dir), /adressevask hent/);
  await writeFile(join(dir, REGISTER_FILE), ADDRESSES.map(addressToLine).join("\n") + "\n");
  await writeFile(join(dir, META_FILE), JSON.stringify({ kilde: "x", hentet: "2026-12-16", datauttak: "16.12.2026 08:59:20", omrader: [], antall: 1 }));
  const reg = await loadRegister(dir);
  assert.equal(reg.size, ADDRESSES.length);
  assert.equal(matchAddress("Storgata 1, 2609 Lillehammer", reg).status, "sikker");
});

test("cleanTable appends the result columns and the credit to each row", async () => {
  const reg = register();
  const rows = [["Navn", "Adresse", "Postnr", "Sted"], ["A", "Storgt 1", "2609", "Lillehammer"], ["B", "Postboks 5", "", ""], ["C"]];
  const columns = guessAddressColumns(rows[0]);
  assert.deepEqual(columns, [1, 2, 3]);
  let calls = 0;
  const { rows: out, summary } = await cleanTable(rows, columns, (raw) => (calls++, matchAddress(raw, reg)), "© Kartverket");
  assert.deepEqual(out[0], [...rows[0], ...OUTPUT_COLUMNS]);
  assert.ok(out.every((r) => r.length === 4 + OUTPUT_COLUMNS.length));
  assert.equal(out[1][4], "sikker");
  assert.equal(out[1][7], "Storgata 1");
  assert.equal(out[2][4], "ikke funnet");
  assert.equal(out[2][7], "");
  assert.equal(out[1].at(-1), "© Kartverket");
  assert.deepEqual(summary, { sikker: 1, usikker: 0, "ikke funnet": 2 });
  assert.equal(calls, 3);
  assert.deepEqual(guessAddressColumns(["navn", "telefon"]), []);
});

test("online mode scores the API's candidates with the same rules", async (t) => {
  const urls: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string) => {
    urls.push(url);
    const hit = {
      adresseid: "100937207", objtype: "Vegadresse", adressetekst: "Storgata 1", adressetilleggsnavn: null,
      adressenavn: "Storgata", nummer: 1, bokstav: "", postnummer: "2609", poststed: "LILLEHAMMER",
      kommunenummer: "3405", kommunenavn: "LILLEHAMMER", gardsnummer: 62, bruksnummer: 26, festenummer: 0,
      undernummer: null, representasjonspunkt: { epsg: "EPSG:4258", lat: 61.1, lon: 10.4 },
    };
    return new Response(JSON.stringify({ adresser: [hit] }));
  });
  const r = await matchOnline("Storgt 1, 2609 Lillehammer");
  assert.equal(r.status, "sikker");
  assert.equal(r.address?.gardsnummer, "62");
  assert.equal(r.address?.festenummer, "");
  assert.match(urls[0], /^https:\/\/ws\.geonorge\.no\/adresser\/v1\/sok\?sok=Storgt\+1\+lillehammer&fuzzy=true/);
  assert.equal((await matchOnline("Postboks 1, Oslo")).status, "ikke funnet");
  assert.equal(urls.length, 1);
});

test("CLI: --help, a usage error, and vask on a file", async () => {
  const help = await run(process.execPath, [CLI, "--help"]);
  assert.match(help.stdout, /adressevask vask <fil.csv>/);
  await assert.rejects(run(process.execPath, [CLI, "flytt"]), (e: { code: number; stderr: string }) => e.code === 2 && /Ukjent kommando/.test(e.stderr));

  const dir = await mkdtemp(join(tmpdir(), "adressevask-"));
  await writeFile(join(dir, REGISTER_FILE), ADDRESSES.map(addressToLine).join("\n") + "\n");
  await writeFile(join(dir, META_FILE), JSON.stringify({ kilde: "x", hentet: "2026-12-16", datauttak: "16.12.2026 08:59:20", omrader: [], antall: 1 }));
  const input = join(dir, "kunder.csv");
  await writeFile(input, "Navn;Gateadresse;Postnr\nA;Storgt. 1;2609\nB;Storgata 99;2609\n");
  const res = await run(process.execPath, [CLI, "vask", input, "--data", dir]);
  assert.match(res.stdout, /Sikker: 1, usikker: 0, ikke funnet: 1/);
  const out = parseCsv(decodeText(await readFile(join(dir, "kunder-vasket.csv"))));
  assert.equal(out[1][3], "sikker");
  assert.match(out[1].at(-1)!, /© Kartverket, Matrikkelen - Adresse, CC BY 4.0, uttrekk 16.12.2026/);
  await assert.rejects(run(process.execPath, [CLI, "vask", input, "--data", dir, "-k", "Telefon"]), /Fant ikke kolonnen/);
});
