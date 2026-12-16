import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { detectDelimiter, parseCsv, stringifyCsv } from "../src/csv.js";

test("csv: quotes, delimiters, line breaks and BOM survive a round trip", () => {
  const text = '\uFEFFknr;navn;merknad\r\n0301;Oslo;"sier ""hei""; ja"\r\n1103;Stavanger;"to\nlinjer"\r\n';
  const table = parseCsv(text);
  assert.equal(table.delimiter, ";");
  assert.equal(table.bom, true);
  assert.deepEqual(table.rows[1], ["0301", "Oslo", 'sier "hei"; ja']);
  assert.deepEqual(table.rows[2], ["1103", "Stavanger", "to\nlinjer"]);
  assert.equal(stringifyCsv(table), text);
  assert.equal(detectDelimiter("a,b,c\n1;2"), ",");
  assert.equal(detectDelimiter("a\tb"), "\t");
  assert.throws(() => parseCsv('a,"b\n'));
});

const cli = fileURLToPath(new URL("../src/cli.js", import.meta.url));
const run = (...args: string[]) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });

test("cli: oppdater adds four columns and keeps the original", () => {
  const dir = mkdtempSync(join(tmpdir(), "kommunekoder-"));
  const input = join(dir, "inn.csv");
  const output = join(dir, "ut.csv");
  writeFileSync(input, "knr,folk\n101,31000\n5012,900\n\n");
  const r = run("oppdater", input, "--kolonne", "knr", "--fra", "2019", "--til", "2024", "--ut", output);
  assert.equal(r.status, 0, r.stderr);
  const rows = parseCsv(readFileSync(output, "utf8")).rows;
  assert.deepEqual(rows[0], ["knr", "folk", "knr_2024", "knr_navn", "knr_status", "knr_kandidater"]);
  assert.deepEqual(rows[1], ["101", "31000", "3101", "Halden", "endret", ""]);
  assert.deepEqual(rows[2], ["5012", "900", "", "", "flertydig", "5055|5056|5059"]);
  assert.match(r.stderr, /flertydig: 1/);
});

test("cli: clear errors and help", () => {
  assert.match(run("--help").stdout, /kommunekoder oppdater/);
  const missing = run("kode", "0301");
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /Mangler --fra/);
  assert.match(run("oppdater", "finnes-ikke.csv", "--kolonne", "x", "--fra", "2019").stderr, /Fant ikke filen/);
  assert.match(run("kode", "--feil").stderr, /Ukjent valg: --feil/);
  assert.match(run("kode", "1141", "--fra", "2019", "--til", "2020").stdout, /1141 -> 1103 Stavanger: del-av/);
});
