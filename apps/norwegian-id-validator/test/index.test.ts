import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  identify, validateAccountNumber, validateKid, validateMvaNumber, validateOrgNumber, validatePersonId,
} from "../src/index.js";

// Every number in this file is a published example from the source named next to it, or synthetic
// (month + 80, which Folkeregisteret never issues to a real person). No real person's number is used.

// A second, literal reading of Skatteetaten's text, written independently of src/ so the two check each
// other: k1 = {11,12,13,14} - (S mod 11); if k1 > 10 subtract 11; k1 = 10 is discarded. k2 as before.
// https://skatteetaten.github.io/folkeregisteret-api-dokumentasjon/nytt-fodselsnummer-fra-2032/
function literalNumbers(nineDigits: string, cs: number[]): string[] {
  const d = [...nineDigits].map(Number);
  const s1 = d[0] * 3 + d[1] * 7 + d[2] * 6 + d[3] * 1 + d[4] * 8 + d[5] * 9 + d[6] * 4 + d[7] * 5 + d[8] * 2;
  const out: string[] = [];
  for (const c of cs) {
    let k1 = c - (s1 % 11);
    if (k1 > 10) k1 -= 11;
    if (k1 === 10) continue;
    const s2 = d[0] * 5 + d[1] * 4 + d[2] * 3 + d[3] * 2 + d[4] * 7 + d[5] * 6 + d[6] * 5 + d[7] * 4 + d[8] * 3 + k1 * 2;
    let k2 = 11 - (s2 % 11);
    if (k2 === 11) k2 = 0;
    if (k2 === 10) continue;
    out.push(nineDigits + k1 + k2);
  }
  return [...new Set(out)];
}

test("Skatteetaten's worked examples for the 2032 rule", () => {
  // 02013299997 and 30108299920 use remainder 0, so they pass both rules.
  for (const n of ["02013299997", "30108299920"]) {
    const r = validatePersonId(n);
    assert.equal(r.valid, true, n);
    assert.equal(r.validUnderCurrentRule, true, n);
  }
  // 30108299939 uses remainder 1: valid only under the 2032 rule.
  const r = validatePersonId("30108299939");
  assert.equal(r.valid, true);
  assert.equal(r.validUnderCurrentRule, false);
  assert.equal(r.validUnder2032Rule, true);
  assert.match(r.notes.join(" "), /only under the control rule for numbers issued from 1 January 2032/);
  const old = validatePersonId("30108299939", { rule: "current" });
  assert.equal(old.valid, false);
  assert.equal(old.errors[0].code, "k1");
  assert.match(old.errors[0].message, /passes the rule for numbers issued from 1 January 2032/);
});

test("the validator agrees with the literal formula on every possible control-digit pair", () => {
  // Synthetic prefixes (month + 80) over many dates and individual numbers; every 100 control-digit
  // pairs are tried, so both false positives and false negatives would show.
  let checked = 0;
  for (let day = 1; day <= 28; day += 3) {
    for (const month of [81, 82, 86, 92]) {
      for (const yy of [0, 32, 82, 99]) {
        for (let ind = 0; ind <= 999; ind += 37) {
          const prefix = `${String(day).padStart(2, "0")}${month}${String(yy).padStart(2, "0")}${String(ind).padStart(3, "0")}`;
          const now = new Set(literalNumbers(prefix, [11]));
          const from2032 = new Set(literalNumbers(prefix, [11, 12, 13, 14]));
          for (let k = 0; k < 100; k++) {
            const n = prefix + String(k).padStart(2, "0");
            const r = validatePersonId(n, { synthetic: true });
            assert.equal(r.validUnderCurrentRule, now.has(n), `current ${n}`);
            assert.equal(r.validUnder2032Rule, from2032.has(n), `2032 ${n}`);
            assert.equal(r.valid, from2032.has(n), `valid ${n}`);
            checked++;
          }
        }
      }
    }
  }
  assert.ok(checked > 100_000);
});

test("synthetic test numbers are refused unless asked for", () => {
  const n = literalNumbers("028132999", [11])[0]; // 2 January (month 01 + 80), yy 32, individual 999
  const refused = validatePersonId(n);
  assert.equal(refused.valid, false);
  assert.equal(refused.synthetic, "tenor");
  assert.equal(refused.errors[0].code, "synthetic-not-accepted");
  const accepted = validatePersonId(n, { synthetic: true });
  assert.equal(accepted.valid, true);
  assert.deepEqual(accepted.date, { day: 2, month: 1, yy: 32 });
  assert.equal(accepted.birthYearBefore2032Series, null);
});

test("month + 65 (Norsk helsenett's reserved test persons) is recognised as synthetic", () => {
  // https://utviklerportal.nhn.no/en/information-services/persontjenesten/test-and-test-environment
  const n = literalNumbers("016621354", [11])[0]; // 1 January (month 01 + 65), yy 21
  const r = validatePersonId(n, { synthetic: true });
  assert.equal(r.valid, true);
  assert.equal(r.synthetic, "nhn");
  assert.deepEqual(r.date, { day: 1, month: 1, yy: 21 });
});

test("d-nummer and H-nummer are decoded from the date digits", () => {
  const d = literalNumbers("418132999", [11])[0]; // day 01 + 40, synthetic month
  const rd = validatePersonId(d, { synthetic: true });
  assert.equal(rd.type, "d-nummer");
  assert.equal(rd.valid, true);
  assert.deepEqual(rd.date, { day: 1, month: 1, yy: 32 });

  const h = literalNumbers("014182999", [11])[0]; // month 01 + 40
  assert.equal(validatePersonId(h).errors[0].code, "h-nummer-not-accepted");
  const rh = validatePersonId(h, { hNumber: true });
  assert.equal(rh.type, "h-nummer");
  assert.equal(rh.valid, true);
});

test("impossible dates and wrong lengths are explained", () => {
  const feb30 = literalNumbers("308232999", [11])[0];
  assert.equal(validatePersonId(feb30, { synthetic: true }).errors[0].code, "day");
  const leap = literalNumbers("298232999", [11])[0]; // 29 Feb, yy 32
  assert.equal(validatePersonId(leap, { synthetic: true }).valid, true);
  const noLeap = literalNumbers("298233999", [11])[0]; // 29 Feb, yy 33
  assert.equal(validatePersonId(noLeap, { synthetic: true }).errors[0].code, "day");
  assert.equal(validatePersonId("0201329999").errors[0].code, "length");
  assert.equal(validatePersonId("0201329999x").errors[0].code, "length");
  assert.equal(validatePersonId("02133299997").errors[0].code, "month");
});

test("a broken second control digit is named", () => {
  const r = validatePersonId("02013299998");
  assert.equal(r.valid, false);
  assert.ok(r.errors.some((e) => e.code === "k2"));
});

test("birth year from the pre-2032 individual-number series", () => {
  assert.equal(validatePersonId("02013299997").birthYearBefore2032Series, 2032); // 999 with yy 32
  assert.equal(validatePersonId("30108299920").birthYearBefore2032Series, 1982); // 999 with yy 82
});

test("organisasjonsnummer: Brønnøysundregistrene's example", () => {
  // https://www.brreg.no/en/about-us-2/our-registers/about-the-central-coordinating-register-for-legal-entities-ccr/about-the-organisation-number/
  assert.equal(validateOrgNumber("123456785").valid, true);
  assert.equal(validateOrgNumber("123 456 785").valid, true);
  assert.equal(validateOrgNumber("123456784").errors[0].code, "check-digit");
  assert.equal(validateOrgNumber("12345678").errors[0].code, "length");
});

test("MVA number", () => {
  assert.equal(validateMvaNumber("NO 123 456 785 MVA").valid, true);
  assert.equal(validateMvaNumber("123456785MVA").normalized, "NO123456785MVA");
  assert.equal(validateMvaNumber("123456785").errors[0].code, "format");
  assert.equal(validateMvaNumber("NO123456784MVA").errors[0].code, "check-digit");
});

test("kontonummer: Bits' example", () => {
  assert.equal(validateAccountNumber("1234.45.68454").valid, true);
  assert.equal(validateAccountNumber("12344568455").errors[0].code, "check-digit");
  assert.equal(validateAccountNumber("1234456845").errors[0].code, "length");
});

test("KID: Mastercard Payment Services' examples", () => {
  // https://www.mastercardpaymentservices.com/norway/utvikler/kid
  const m10 = validateKid("123456701123453");
  assert.equal(m10.valid, true);
  assert.ok(m10.methods.includes("mod10"));
  const m11 = validateKid("123456701123458", "mod11");
  assert.equal(m11.valid, true);
  assert.equal(validateKid("123456701123458", "mod10").valid, false);
  assert.equal(validateKid("123").errors[0].code, "format");
  assert.equal(validateKid("12a4").errors[0].code, "format");
});

test("KID: a minus sign is the modulus 11 control for remainder 1", () => {
  // Find a body whose modulus 11 remainder is 1 by trying a few; the check digit must then be "-".
  for (let n = 1000; n < 1100; n++) {
    const body = String(n);
    const ok = validateKid(body + "-", "mod11").valid;
    const sum = [...body].reverse().reduce((s, c, i) => s + Number(c) * (2 + (i % 6)), 0);
    assert.equal(ok, sum % 11 === 1, body);
  }
});

test("identify lists every kind a value passes as", () => {
  const kinds = identify("123456785").map((x) => x.kind);
  assert.ok(kinds.includes("orgnr"));
  assert.ok(!kinds.includes("person"));
});
