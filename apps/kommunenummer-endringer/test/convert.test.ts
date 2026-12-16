import { test } from "node:test";
import assert from "node:assert/strict";
import { convert, loadSnapshot, normalizeCode, toDate, type Snapshot } from "../src/index.js";

// A made-up division, so the rules are tested apart from SSB's data:
// 2020: A+B -> C (merger), D -> E (new code), F -> F and G (part moved), H -> I and J (split).
const fake: Snapshot = {
  kilde: "test",
  lisens: "test",
  hentet: "2026-01-01",
  kommune: {
    klassifikasjon: 0,
    endringer: [
      ["2020-01-01", "0001", "0003"],
      ["2020-01-01", "0002", "0003"],
      ["2020-01-01", "0004", "0005"],
      ["2020-01-01", "0006", "0006"],
      ["2020-01-01", "0006", "0007"],
      ["2020-01-01", "0008", "0009"],
      ["2020-01-01", "0008", "0010"],
    ],
    koder: [
      ["0001", "A", "1990-01-01", "2020-01-01"],
      ["0002", "B", "1990-01-01", "2020-01-01"],
      ["0003", "C", "2020-01-01", null],
      ["0004", "D", "1990-01-01", "2020-01-01"],
      ["0005", "E", "2020-01-01", null],
      ["0006", "F", "1990-01-01", null],
      ["0007", "G", "1990-01-01", null],
      ["0008", "H", "1990-01-01", "2020-01-01"],
      ["0009", "I", "2020-01-01", null],
      ["0010", "J", "2020-01-01", null],
      ["0011", "K", "1990-01-01", null],
    ],
  },
  fylke: { klassifikasjon: 0, endringer: [], koder: [] },
};
const fwd = (code: string) => convert(code, "kommune", 2019, 2020, fake);
const back = (code: string) => convert(code, "kommune", 2020, 2019, fake);

test("rules on a made-up division, forward", () => {
  assert.deepEqual(fwd("0001"), { input: "0001", code: "0003", name: "C", status: "del-av", candidates: ["0003"] });
  assert.equal(fwd("0004").status, "endret");
  assert.equal(fwd("0004").code, "0005");
  assert.equal(fwd("0006").status, "delvis");
  assert.equal(fwd("0006").code, "0006");
  assert.deepEqual(fwd("0006").candidates, ["0006", "0007"]);
  assert.equal(fwd("0008").status, "flertydig");
  assert.equal(fwd("0008").code, null);
  assert.deepEqual(fwd("0008").candidates, ["0009", "0010"]);
  assert.equal(fwd("0011").status, "uendret");
  assert.equal(fwd("0005").status, "ukjent"); // E did not exist in 2019
  assert.equal(fwd(" ").status, "tom");
});

test("rules on a made-up division, backward", () => {
  assert.equal(back("0003").status, "flertydig");
  assert.deepEqual(back("0003").candidates, ["0001", "0002"]);
  assert.equal(back("0005").code, "0004");
  assert.equal(back("0005").status, "endret");
  assert.equal(back("0007").status, "del-av"); // G took a part of F
  assert.equal(back("0009").status, "del-av");
  assert.equal(back("0009").code, "0008");
});

test("a change on the from date is already in force", () => {
  assert.equal(convert("0003", "kommune", 2020, 2026, fake).status, "uendret");
});

test("codes and dates are read with care", () => {
  assert.equal(normalizeCode("301", "kommune"), "0301");
  assert.equal(normalizeCode(" 3 ", "fylke"), "03");
  assert.equal(normalizeCode("03x", "fylke"), null);
  assert.equal(normalizeCode("12345", "kommune"), null);
  assert.equal(toDate(2019), "2019-01-01");
  assert.equal(toDate("2019-06-30"), "2019-06-30");
  assert.throws(() => toDate("19"));
});

// The known cases below follow SSB's real tables (shipped snapshot). If SSB corrects its data, check them again.
const ssb = loadSnapshot();

test("2020 and 2024 reforms, municipalities", () => {
  const k = (code: string, from: number, to: number) => convert(code, "kommune", from, to, ssb);
  assert.equal(k("0101", 2019, 2024).code, "3101"); // Halden: 0101 -> 3001 -> 3101
  assert.equal(k("0101", 2019, 2024).status, "endret");
  assert.equal(k("101", 2019, 2024).code, "3101");
  assert.equal(k("3101", 2024, 2019).code, "0101");
  assert.equal(k("1141", 2019, 2020).code, "1103"); // Finnøy -> Stavanger
  assert.equal(k("1141", 2019, 2020).status, "del-av");
  assert.equal(k("5012", 2019, 2020).status, "flertydig"); // Snillfjord split in three
  assert.deepEqual(k("5012", 2019, 2020).candidates, ["5055", "5056", "5059"]);
  assert.equal(k("1507", 2020, 2024).status, "flertydig"); // Ålesund split into Ålesund and Haram
  assert.deepEqual(k("1507", 2020, 2024).candidates, ["1508", "1580"]);
  assert.equal(k("1507", 2019, 2024).status, "ukjent");
  assert.equal(k("0301", 2019, 2024).status, "uendret");
});

test("2020 and 2024 reforms, counties", () => {
  const f = (code: string, from: number, to: number) => convert(code, "fylke", from, to, ssb);
  assert.equal(f("01", 2019, 2020).code, "30"); // Østfold -> Viken
  assert.equal(f("01", 2019, 2020).status, "del-av");
  assert.equal(f("30", 2020, 2024).status, "flertydig"); // Viken -> Østfold, Akershus, Buskerud
  assert.deepEqual(f("30", 2020, 2024).candidates, ["31", "32", "33"]);
  assert.equal(f("03", 2019, 2024).status, "uendret");
});
