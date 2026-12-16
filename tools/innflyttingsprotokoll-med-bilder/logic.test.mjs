import test from "node:test";
import assert from "node:assert/strict";
import * as L from "./logic.js";

test("konstantene følger kildene", () => {
  assert.equal(L.DEPOSITUM_VARSELFRIST_DAGER, 35); // fem uker, husleieloven § 3-5
  assert.equal(L.REKLAMASJON_VEILEDENDE_DAGER, 14); // Husbanken: «vanligvis» innen 14 dager
});

test("erGyldigDato", () => {
  assert.equal(L.erGyldigDato("2026-12-16"), true);
  assert.equal(L.erGyldigDato("2028-02-29"), true); // skuddår
  assert.equal(L.erGyldigDato("2027-02-29"), false);
  assert.equal(L.erGyldigDato("2100-02-29"), false); // ikke skuddår
  assert.equal(L.erGyldigDato("2000-02-29"), true);
  assert.equal(L.erGyldigDato("2026-13-01"), false);
  assert.equal(L.erGyldigDato(""), false);
  assert.equal(L.erGyldigDato(null), false);
  assert.equal(L.erGyldigDato("16.12.2026"), false);
});

test("leggTilDager over måneds- og årsskifte, skuddår, null og negative", () => {
  assert.equal(L.leggTilDager("2026-12-16", 0), "2026-12-16");
  assert.equal(L.leggTilDager("2026-12-31", 1), "2027-01-01");
  assert.equal(L.leggTilDager("2027-01-01", -1), "2026-12-31");
  assert.equal(L.leggTilDager("2028-02-28", 1), "2028-02-29");
  assert.equal(L.leggTilDager("2027-02-28", 1), "2027-03-01");
  assert.equal(L.leggTilDager("2026-03-28", 2), "2026-03-30"); // over sommertid
  assert.equal(L.leggTilDager("", 3), null);
  assert.equal(L.leggTilDager("2026-12-16", 1.5), null);
});

test("depositumFrist er fem uker etter varselet", () => {
  assert.equal(L.depositumFrist("2026-12-16"), "2027-01-20");
  assert.equal(L.depositumFrist("2028-02-01"), "2028-03-07"); // skuddår: 29 dager i februar
  assert.equal(L.depositumFrist("2027-02-01"), "2027-03-08");
  assert.equal(L.depositumFrist("2026-02-30"), null);
  assert.equal(L.depositumFrist(undefined), null);
});

test("reklamasjonVeiledende er 14 dager", () => {
  assert.equal(L.reklamasjonVeiledende("2026-12-20"), "2027-01-03");
  assert.equal(L.reklamasjonVeiledende("x"), null);
});

test("formaterDato og formaterTid", () => {
  assert.equal(L.formaterDato("2026-01-05"), "05.01.2026");
  assert.equal(L.formaterDato(""), "");
  assert.equal(L.formaterTid("2026-06-30T22:30:00Z"), "01.07.2026 kl. 00:30"); // sommertid
  assert.equal(L.formaterTid("2026-12-31T23:15:00Z"), "01.01.2027 kl. 00:15"); // vintertid, årsskifte
  assert.equal(L.formaterTid("tull"), "");
  assert.equal(L.formaterTid(null), "");
});

test("nyProtokoll har standardrommene med tomme svar", () => {
  const p = L.nyProtokoll("inn", "2026-12-16");
  assert.equal(p.rom.length, L.STANDARD_ROM.length);
  assert.ok(p.rom.every((r) => r.punkter.every((pk) => pk.tilstand === "")));
  assert.equal(L.kontrollerFil(p), null);
  // endringer i en protokoll endrer ikke malen
  p.rom[0].punkter.push({ navn: "x", tilstand: "", notat: "" });
  assert.notEqual(L.nyProtokoll().rom[0].punkter.length, p.rom[0].punkter.length);
});

test("oppsummer, også tom og null", () => {
  assert.deepEqual(L.oppsummer(null), { rom: 0, punkter: 0, sjekket: 0, ok: 0, merknad: 0, skade: 0, bilder: 0 });
  const p = L.nyProtokoll();
  p.rom[1].punkter[0].tilstand = "ok";
  p.rom[1].punkter[1].tilstand = "skade";
  p.rom[2].bilder.push({});
  const s = L.oppsummer(p);
  assert.equal(s.sjekket, 2);
  assert.equal(s.ok, 1);
  assert.equal(s.skade, 1);
  assert.equal(s.bilder, 1);
});

test("sha256Hex kjent testvektor (FIPS 180-4)", async () => {
  assert.equal(await L.sha256Hex("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(await L.sha256Hex(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
});

test("kanoniskJson sorterer nøkler og dropper undefined", () => {
  assert.equal(L.kanoniskJson({ b: 1, a: [2, { d: 3, c: undefined }] }), '{"a":[2,{"d":3}],"b":1}');
  assert.equal(L.kanoniskJson({ a: 1, b: 2 }), L.kanoniskJson({ b: 2, a: 1 }));
});

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
async function medBilde() {
  const p = L.nyProtokoll("inn", "2026-12-16");
  const sha256 = await L.sha256Hex(L.dataUrlTilBytes(PNG));
  p.rom[0].bilder.push({ dataUrl: PNG, sha256, lagtInn: "2026-12-16T10:00:00.000Z", filtid: null });
  return p;
}

test("fingeravtrykk: stabilt, endres ved endring, uavhengig av bildedata", async () => {
  const p = await medBilde();
  const a = await L.protokollFingeravtrykk(p);
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.equal(await L.protokollFingeravtrykk(structuredClone(p)), a);
  const uten = structuredClone(p);
  delete uten.rom[0].bilder[0].dataUrl;
  assert.equal(await L.protokollFingeravtrykk(uten), a);
  p.rom[2].punkter[0].notat = "Riss i maling";
  assert.notEqual(await L.protokollFingeravtrykk(p), a);
});

test("kontrollerBilder finner endrede bilder", async () => {
  const p = await medBilde();
  assert.deepEqual(await L.kontrollerBilder(p), []);
  p.rom[0].bilder[0].sha256 = "0".repeat(64);
  assert.equal((await L.kontrollerBilder(p)).length, 1);
  p.rom[0].bilder[0].dataUrl = "data:text/html;base64,PGI+";
  assert.equal((await L.kontrollerBilder(p))[0].rom, "Hele boligen");
});

test("dataUrlTilBytes godtar bare bilder", () => {
  assert.ok(L.dataUrlTilBytes(PNG) instanceof Uint8Array);
  assert.equal(L.dataUrlTilBytes("data:text/html;base64,PGI+"), null);
  assert.equal(L.dataUrlTilBytes(undefined), null);
});

test("utflyttingFra tar med rom, punkter og innflyttingen, men ikke svarene", () => {
  const inn = L.nyProtokoll("inn", "2026-01-01");
  inn.adresse = "Testveien 1";
  inn.rom[0].punkter[0].tilstand = "skade";
  inn.rom.push({ navn: "Bod", notat: "", bilder: [], punkter: [{ navn: "Dør", tilstand: "ok", notat: "" }] });
  const ut = L.utflyttingFra(inn, "2026-12-16");
  assert.equal(ut.type, "ut");
  assert.equal(ut.adresse, "Testveien 1");
  assert.equal(ut.rom.length, inn.rom.length);
  assert.equal(ut.rom[0].punkter[0].tilstand, "");
  assert.equal(ut.forrige.rom[0].punkter[0].tilstand, "skade");
  assert.equal(L.kontrollerFil(JSON.parse(JSON.stringify(ut))), null);
});

test("sammenlign: alle typer endring", () => {
  const inn = L.nyProtokoll("inn");
  inn.rom = [
    { navn: "Bad", notat: "", bilder: [], punkter: [
      { navn: "Gulv", tilstand: "ok", notat: "" },
      { navn: "Vegger", tilstand: "skade", notat: "hull" },
      { navn: "Tak", tilstand: "ok", notat: "" },
      { navn: "Speil", tilstand: "ok", notat: "" },
      { navn: "Dør", tilstand: "merknad", notat: "ripe" },
      { navn: "Sluk", tilstand: "", notat: "" },
      { navn: "Vifte", tilstand: "ok", notat: "" },
    ] },
    { navn: "Bod", notat: "", bilder: [], punkter: [{ navn: "Dør", tilstand: "ok", notat: "" }] },
  ];
  const ut = L.nyProtokoll("ut");
  ut.rom = [
    { navn: " bad ", notat: "", bilder: [], punkter: [
      { navn: "gulv", tilstand: "skade", notat: "flekk" },
      { navn: "Vegger", tilstand: "ok", notat: "" },
      { navn: "Tak", tilstand: "ok", notat: "" },
      { navn: "Speil", tilstand: "", notat: "" },
      { navn: "Dør", tilstand: "merknad", notat: "ny ripe" },
      { navn: "Sluk", tilstand: "ok", notat: "" },
      { navn: "Hylle", tilstand: "ok", notat: "" },
    ] },
  ];
  const e = Object.fromEntries(L.sammenlign(inn, ut).map((r) => [r.rom + "/" + r.punkt, r.endring]));
  assert.equal(e[" bad /gulv"], "verre");
  assert.equal(e[" bad /Vegger"], "bedre");
  assert.equal(e[" bad /Tak"], "lik");
  assert.equal(e[" bad /Speil"], "ikke-sjekket");
  assert.equal(e[" bad /Dør"], "nytt-notat");
  assert.equal(e[" bad /Sluk"], "bare-ut"); // ikke sjekket ved innflytting
  assert.equal(e[" bad /Hylle"], "bare-ut");
  assert.equal(e[" bad /Vifte"], "bare-inn");
  assert.equal(e["Bod/Dør"], "bare-inn");
  assert.deepEqual(L.sammenlign(null, null), []);
  assert.ok(Object.values(e).every((k) => k in L.ENDRING_TEKST));
});

test("kontrollerFil avviser ugyldige filer", async () => {
  const ok = await medBilde();
  assert.equal(L.kontrollerFil(ok), null);
  assert.match(L.kontrollerFil(null), /ikke en protokoll/);
  assert.match(L.kontrollerFil([]), /ikke en protokoll/);
  assert.match(L.kontrollerFil({ format: "annet" }), /ikke laget/);
  const f = (endre) => { const p = structuredClone(ok); endre(p); return L.kontrollerFil(p); };
  assert.match(f((p) => { p.versjon = 2; }), /versjon/);
  assert.match(f((p) => { p.type = "x"; }), /type/);
  assert.match(f((p) => { p.dato = "2027-02-29"; }), /Datoen/);
  assert.equal(f((p) => { p.dato = ""; }), null);
  assert.match(f((p) => { p.adresse = 5; }), /adresse/);
  assert.match(f((p) => { p.notat = "x".repeat(L.GRENSER.tekst + 1); }), /notat/);
  assert.match(f((p) => { p.rom = {}; }), /Romlisten/);
  assert.match(f((p) => { p.rom[0].punkter[0].tilstand = "kanskje"; }), /punkt/);
  assert.match(f((p) => { p.rom[0].bilder[0].sha256 = "ABC"; }), /bilde/);
  assert.match(f((p) => { p.rom[0].bilder[0].dataUrl = "javascript:alert(1)"; }), /ikke et bilde/);
  assert.match(f((p) => { p.rom[0].bilder[0].lagtInn = "tull"; }), /bilde/);
  assert.match(f((p) => { p.forrige = structuredClone(ok); }), /ugyldig innflytting/); // inn kan ikke ha forrige
  assert.match(f((p) => { p.type = "ut"; p.forrige = { ...structuredClone(ok), type: "ut" }; }), /ikke en innflyttingsprotokoll/);
});

test("protokollTekst har felt, rom, bilder, endringer og fingeravtrykk", async () => {
  const inn = await medBilde();
  inn.adresse = "Testveien 1";
  inn.rom[1].punkter[0].tilstand = "ok";
  const ut = L.utflyttingFra(inn, "2026-12-16");
  ut.rom[1].punkter[0].tilstand = "skade";
  ut.rom[1].punkter[0].notat = "hull i vegg";
  const t = L.protokollTekst(ut, "f".repeat(64));
  assert.match(t, /^UTFLYTTINGSPROTOKOLL/);
  assert.match(t, /Adresse: Testveien 1/);
  assert.match(t, /Dato: 16\.12\.2026/);
  assert.match(t, /Utleier: –/);
  assert.match(t, /- Vegger: Skade eller mangel \(hull i vegg\)/);
  assert.match(t, /Gang \/ Vegger: Dårligere enn ved innflytting \(inn: OK, ut: Skade eller mangel\)/);
  assert.match(t, /fingeravtrykk \(SHA-256\): f{64}/);
  assert.doesNotMatch(t, /Ikke sjekket ved utflytting/); // usjekkede punkter står allerede i listen over rom
  const ti = L.protokollTekst(inn);
  assert.match(ti, /^INNFLYTTINGSPROTOKOLL/);
  assert.match(ti, /Bilde 1: lagt inn 16\.12\.2026 kl\. 11:00, SHA-256 [0-9a-f]{64}/);
  assert.doesNotMatch(ti, /ENDRINGER/);
});

test("lagIcs: heldag, CRLF, escaping, bretting", () => {
  const ics = L.lagIcs({ dato: "2026-12-31", tittel: "Frist; depositum, sjekk", beskrivelse: "Linje 1\nLinje 2 " + "æ".repeat(80), uid: "a@b", stempel: "2026-12-16T10:11:12.345Z" });
  assert.ok(ics.endsWith("\r\n"));
  assert.ok(!/[^\r]\n/.test(ics));
  assert.match(ics, /DTSTART;VALUE=DATE:20261231\r\n/);
  assert.match(ics, /DTEND;VALUE=DATE:20270101\r\n/); // over årsskiftet
  assert.match(ics, /DTSTAMP:20261216T101112Z/);
  assert.match(ics, /SUMMARY:Frist\\; depositum\\, sjekk/);
  assert.match(ics, /Linje 1\\nLinje 2/);
  for (const linje of ics.split("\r\n")) assert.ok(new TextEncoder().encode(linje).length <= 75, linje);
  // brettingen kan settes sammen igjen uten å miste tegn
  assert.match(ics.replace(/\r\n /g, ""), new RegExp("æ{80}"));
  assert.equal(L.lagIcs({ dato: "2027-02-29", tittel: "x", uid: "u", stempel: "2026-12-16T00:00:00Z" }), null);
});

test("brettIcsLinje lar korte linjer være", () => {
  assert.equal(L.brettIcsLinje("KORT"), "KORT");
  assert.equal(L.brettIcsLinje(""), "");
});

test("leggTilDager og lagIcs etter år 9999 gir null, ikke en ødelagt dato", () => {
  assert.equal(L.leggTilDager("9999-12-31", 1), null);
  assert.equal(L.depositumFrist("9999-12-20"), null);
  assert.equal(L.lagIcs({ dato: "9999-12-31", tittel: "x", uid: "u", stempel: "2026-12-16T00:00:00Z" }), null);
  assert.equal(L.leggTilDager("9999-12-30", 1), "9999-12-31");
});

test("arvede nøkler som «constructor» er ikke en tilstand", () => {
  const p = L.nyProtokoll("inn", "2026-12-16");
  p.rom[0].punkter[0].tilstand = "constructor";
  assert.match(L.kontrollerFil(p), /ugyldig/);
  const s = L.oppsummer(p);
  assert.equal(s.sjekket, 0);
  assert.equal(Object.hasOwn(s, "constructor"), false);
  const ut = L.utflyttingFra(L.nyProtokoll("inn", "2026-12-16"), "2027-01-01");
  ut.rom[0].punkter[0].tilstand = "toString";
  assert.equal(L.sammenlign(ut.forrige, ut)[0].endring, "ikke-sjekket");
});
