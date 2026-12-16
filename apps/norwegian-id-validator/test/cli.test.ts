import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { parseCsv, guessDelimiter } from "../src/csv.js";

const CLI = fileURLToPath(new URL("../src/cli.js", import.meta.url));
const run = (...args: string[]) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });

test("csv parser handles quotes, doubled quotes, newlines in quotes and CRLF", () => {
  assert.deepEqual(parseCsv('a;b\r\n"x;1";"he said ""hi"""\n"two\nlines";3', ";"), [
    ["a", "b"], ["x;1", 'he said "hi"'], ["two\nlines", "3"],
  ]);
  assert.equal(guessDelimiter("a;b;c\n1,2;3;4"), ";");
  assert.equal(guessDelimiter("a\tb"), "\t");
});

test("--help and --version", () => {
  const help = run("--help");
  assert.equal(help.status, 0);
  assert.match(help.stdout, /norsk-id scan <file.csv> --column/);
  assert.match(run("--version").stdout, /^\d+\.\d+\.\d+/);
});

test("checks a value against every kind and exits 0 when one passes", () => {
  const r = run("123456785");
  assert.equal(r.status, 0);
  assert.match(r.stdout, /orgnr\s+valid/);
  assert.match(r.stdout, /person\s+invalid/);
});

test("exits 1 with a reason for an invalid value", () => {
  const r = run("--type", "kontonummer", "12344568455");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /control digit \(digit 11, 5\)/);
});

test("--rule current reproduces an old validator", () => {
  assert.equal(run("--type", "person", "30108299939").status, 0);
  const old = run("--type", "person", "--rule", "current", "30108299939");
  assert.equal(old.status, 1);
  assert.match(old.stdout, /fails today's rule/);
});

test("usage errors exit 2", () => {
  assert.equal(run().status, 2);
  assert.equal(run("--type", "passport", "1").status, 2);
  assert.equal(run("--nope").status, 2);
  assert.equal(run("scan", "x.csv").status, 2);
});

test("scan reports rows that only pass the 2032 rule, without printing the numbers", () => {
  const dir = mkdtempSync(join(tmpdir(), "norsk-id-"));
  const file = join(dir, "people.csv");
  // Skatteetaten's published 2032 examples plus a broken number and an empty cell.
  writeFileSync(file, "﻿name;fnr\nA;02013299997\nB;30108299939\nC;30108299938\nD;\n");
  const r = run("scan", file, "--column", "FNR");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /4 rows, 2 valid, 1 invalid, 1 empty/);
  assert.match(r.stdout, /1 rows pass only .*: rows 3/);
  assert.match(r.stdout, /row 4: /);
  assert.doesNotMatch(r.stdout, /30108299938/);
  assert.doesNotMatch(r.stdout, /\(digit 11, \d\)/); // no single digit of the number either

  const dates = join(dir, "dates.csv");
  writeFileSync(dates, "fnr\n32108299939\n");
  const d = run("scan", dates, "--column", "fnr");
  assert.match(d.stdout, /row 2: Digits 1-2 are not a day/);
  assert.doesNotMatch(d.stdout, /\(32\)/);

  const json = JSON.parse(run("scan", file, "--column", "2", "--json").stdout);
  assert.equal(json.onlyValidFrom2032, 1);
  assert.deepEqual(json.onlyValidFrom2032Rows, [3]);

  const strict = JSON.parse(run("scan", file, "--column", "2", "--rule", "current", "--json").stdout);
  assert.equal(strict.invalid, 2);

  assert.equal(run("scan", file, "--column", "missing").status, 2);
});
