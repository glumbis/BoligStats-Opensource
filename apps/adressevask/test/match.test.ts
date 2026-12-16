import assert from "node:assert/strict";
import { test } from "node:test";
import { matchAddress } from "../src/match.js";
import { parseQuery, similarity, streetKey } from "../src/normalize.js";
import { register } from "./fixture.js";

const reg = register();
const m = (raw: string) => matchAddress(raw, reg);

test("streetKey treats spelling variants as one street", () => {
  const key = streetKey("Storgata");
  for (const v of ["Storgaten", "Storgate", "Storgt.", "storgt", "STORGATA"]) assert.equal(streetKey(v), key, v);
  assert.equal(streetKey("Kirkeveien"), streetKey("Kirkevegen"));
  assert.equal(streetKey("Kirkevn."), streetKey("Kirkevegen"));
  assert.equal(streetKey("Kongens gate"), streetKey("Kongensgata"));
  assert.equal(streetKey("Kongens gt."), streetKey("Kongens gate"));
  assert.equal(streetKey("Haakon VIIs gate"), streetKey("Håkon VIIs gate"));
  assert.equal(streetKey("Bygdøy allé"), streetKey("Bygdøy alle"));
  assert.notEqual(streetKey("Storgata"), streetKey("Lillegata"));
});

test("parseQuery splits street, number, letter, postnummer and place", () => {
  assert.deepEqual(parseQuery("Storgata 1B, 2609 Lillehammer"), {
    raw: "Storgata 1B, 2609 Lillehammer", postBox: false, street: "Storgata", nummer: "1", bokstav: "b",
    postnummer: "2609", places: ["lillehammer"],
  });
  const q = parseQuery("Storgata 12 H0101 0150 Oslo");
  assert.equal(q.nummer, "12");
  assert.equal(q.bokstav, undefined);
  assert.equal(q.postnummer, "0150");
  assert.equal(parseQuery("Storgata 1 b").bokstav, "b");
  assert.equal(parseQuery("Storgata 1 Bergen").bokstav, undefined);
  assert.equal(parseQuery("Thorvald Meyers gate 10, 555 Oslo").postnummer, "0555");
  assert.deepEqual(parseQuery("gnr 182 bnr 4, Lillehammer").gnr, "182");
  assert.equal(parseQuery("182/4 Lillehammer").bnr, "4");
  assert.equal(parseQuery("Postboks 123, 2601 Lillehammer").postBox, true);
  const ordinal = parseQuery("7. juni-plassen 1, 0251 Oslo");
  assert.equal(ordinal.street, "7. juni-plassen");
  assert.equal(ordinal.nummer, "1");
  assert.deepEqual(parseQuery("Storgata 1, Oslo, Norge").places, ["oslo"]);
});

test("similarity", () => {
  assert.equal(similarity("abc", "abc"), 1);
  assert.equal(similarity("abcd", "abce"), 0.75);
  assert.equal(similarity("", "a"), 0);
});

test("a clean address is sikker", () => {
  const r = m("Storgata 1, 2609 Lillehammer");
  assert.equal(r.status, "sikker");
  assert.equal(r.score, 100);
  assert.equal(r.address?.kommunenummer, "3405");
  assert.equal(r.merknad, "");
});

test("abbreviations and place without postnummer", () => {
  const r = m("Storgt. 1, Lillehammer");
  assert.equal(r.status, "sikker");
  assert.equal(r.address?.kommunenummer, "3405");
  assert.equal(m("Storgata 1, Oslo").address?.kommunenummer, "0301");
});

test("the same street in two municipalities and no place is usikker", () => {
  const r = m("Storgata 1");
  assert.equal(r.status, "usikker");
  assert.match(r.merknad, /2 mulige adresser/);
  assert.match(r.merknad, /Legg til postnummer eller sted/);
});

test("letter suffixes", () => {
  assert.equal(m("Storgata 3 B, Lillehammer").address?.bokstav, "B");
  assert.equal(m("Storgata 3b, Lillehammer").status, "sikker");
  const noLetter = m("Storgata 3, Lillehammer");
  assert.equal(noLetter.status, "usikker");
  assert.match(noLetter.merknad, /Legg til bokstaven/);
  const wrongLetter = m("Storgata 3C, Lillehammer");
  assert.equal(wrongLetter.status, "ikke funnet");
  assert.equal(wrongLetter.address, undefined);
});

test("a number that does not exist is ikke funnet, never the nearest number", () => {
  const r = m("Storgata 99, Lillehammer");
  assert.equal(r.status, "ikke funnet");
  assert.equal(r.address, undefined);
});

test("PO boxes are not in the register", () => {
  const r = m("Postboks 123, 2601 Lillehammer");
  assert.equal(r.status, "ikke funnet");
  assert.match(r.merknad, /Postboks/);
});

test("duplicate street names inside one municipality need the postnummer", () => {
  assert.equal(m("Kirkevegen 10, Lillehammer").status, "usikker");
  const r = m("Kirkeveien 10, 2625");
  assert.equal(r.status, "sikker");
  assert.equal(r.address?.poststed, "FÅBERG");
});

test("address supplement names (adressetilleggsnavn)", () => {
  const r = m("Dompenhytta, Mesnaelva 120");
  assert.equal(r.status, "sikker");
  assert.equal(r.address?.adressetekst, "Dompenhytta, Mesnaelva 120");
});

test("matrikkel addresses by gnr/bnr", () => {
  assert.equal(m("182/4, Lillehammer").address?.adressetekst, "182/4");
  assert.equal(m("gnr 182 bnr 4 Lillehammer").status, "sikker");
  assert.equal(m("999/1, Lillehammer").status, "ikke funnet");
});

test("a postnummer that lost its leading zero", () => {
  assert.equal(m("Thorvald Meyers gt 10, 555 Oslo").status, "sikker");
});

test("a typo in a long street name is corrected and explained", () => {
  const r = m("Torvald Meyers gate 10, 0555 Oslo");
  assert.equal(r.address?.adressenavn, "Thorvald Meyers gate");
  assert.match(r.merknad, /tolket som «Thorvald Meyers gate»/);
});

test("a bigger typo in a short name is only usikker", () => {
  const r = m("Strogata 5, Lillehammer");
  assert.equal(r.status, "usikker");
  assert.equal(r.address?.nummer, "5");
});

test("old spelling aa for å", () => {
  assert.equal(m("Håkon VIIs gate 1, Oslo").status, "sikker");
});

test("a wrong postnummer with the right place is corrected", () => {
  const r = m("Storgata 5, 2600 Lillehammer");
  assert.equal(r.status, "sikker");
  assert.match(r.merknad, /2600 er rettet til 2609/);
});

test("a postnummer used elsewhere on the same street does not hide the number", () => {
  const r = m("Storgata 5, 2615 Lillehammer");
  assert.equal(r.status, "sikker");
  assert.equal(r.address?.postnummer, "2609");
});

test("a number that only exists on the same street name in another place is ikke funnet", () => {
  const r = m("Storgata 7, Lillehammer");
  assert.equal(r.status, "ikke funnet");
  assert.match(r.merknad, /på stedet/);
});

test("nothing fits the place: not a guess", () => {
  const r = m("Storgata 1, 9008 Tromsø");
  assert.equal(r.status, "ikke funnet");
  assert.equal(r.address, undefined);
});

test("text without street and number", () => {
  assert.equal(m("Lillehammer").status, "ikke funnet");
  assert.equal(m("").status, "ikke funnet");
  assert.equal(m("Finnesikkeveien 1, Lillehammer").status, "ikke funnet");
});
