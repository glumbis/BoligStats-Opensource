// Validators for Norwegian identifiers. Every rule below is implemented from the published description
// linked next to it (checked 2026-12-16); no third-party code was copied.

export interface Problem {
  code: string;
  message: string;
}

export interface Result {
  valid: boolean;
  /** The input with separators removed. */
  normalized: string;
  /** Why the value fails. Empty when it is valid. */
  errors: Problem[];
  /** Things worth knowing that do not make the value invalid. */
  notes: string[];
}

const digitsOf = (s: string) => [...s].map(Number);
const weightedSum = (digits: number[], weights: number[]) =>
  weights.reduce((sum, w, i) => sum + w * digits[i], 0);
const fail = (code: string, message: string): Problem => ({ code, message });

// ---------------------------------------------------------------------------------------------------------
// Fødselsnummer, d-nummer, H-nummer and synthetic test numbers (personidentifikator)
// ---------------------------------------------------------------------------------------------------------

export type PersonIdType = "fodselsnummer" | "d-nummer" | "h-nummer";

export interface PersonIdOptions {
  /** "2032" (default) accepts both today's and the new control rule, as Skatteetaten asks systems to do.
   *  "current" accepts only today's rule, to see what an old validator would say. */
  rule?: "2032" | "current";
  /** Accept H-numbers (hjelpenummer, month + 40), used inside health services. Default false. */
  hNumber?: boolean;
  /** Accept synthetic test numbers (month + 80 from Tenor/Test-Norge, month + 65 from NHN). Default false. */
  synthetic?: boolean;
}

export interface PersonIdResult extends Result {
  /** What the number looks like, decoded from its digits; null if it is not 11 digits. */
  type: PersonIdType | null;
  /** "tenor" for month + 80, "nhn" for month + 65, null for a real-world number. */
  synthetic: "tenor" | "nhn" | null;
  /** Passes today's control digits (remainder 0 for k1). */
  validUnderCurrentRule: boolean;
  /** Passes the control rule that applies to numbers issued from 1 January 2032 (k1 remainder 0, 1, 2 or 3). */
  validUnder2032Rule: boolean;
  /** Day, month and two-digit year in the number, with the D, H and test offsets removed. */
  date: { day: number; month: number; yy: number } | null;
  /** Birth year implied by the individual-number series in fregforskr. § 2-2-1, for fødselsnummer that pass
   *  today's rule. Not reliable for numbers issued from 2032; never use it instead of the registered date. */
  birthYearBefore2032Series: number | null;
}

// Weights from Skatteetaten, "Nytt fødselsnummer fra 2032":
// https://skatteetaten.github.io/folkeregisteret-api-dokumentasjon/nytt-fodselsnummer-fra-2032/
const K1_WEIGHTS = [3, 7, 6, 1, 8, 9, 4, 5, 2, 1]; // the trailing 1 is k1 itself
const K2_WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2, 1]; // the trailing 1 is k2 itself

/** Remainder of the k1 check. 0 under today's rule; 0, 1, 2 or 3 are allowed from 2032. */
export function k1Remainder(elevenDigits: string): number {
  return weightedSum(digitsOf(elevenDigits), K1_WEIGHTS) % 11;
}

/** The k2 check passes when this is 0, under both rules. */
export function k2Remainder(elevenDigits: string): number {
  return weightedSum(digitsOf(elevenDigits), K2_WEIGHTS) % 11;
}

function daysInMonth(month: number, yy: number): number {
  // yy % 4 === 0 is a leap year in every century that can occur (2000 was one, 1900 was not, but a
  // number with yy 00 may belong to either), so 29 February is accepted then.
  return [31, yy % 4 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}

// Individual-number series by birth year, fregforskr. § 2-2-1: https://lovdata.no/forskrift/2017-07-14-1201/§2-2-1
function birthYearFromSeries(individual: number, yy: number): number | null {
  if (individual <= 499) return 1900 + yy;
  if (individual >= 900 && yy >= 40) return 1900 + yy;
  if (individual >= 500 && yy <= 39) return 2000 + yy;
  if (individual <= 749 && yy >= 54) return 1800 + yy;
  return null;
}

export function validatePersonId(input: string, options: PersonIdOptions = {}): PersonIdResult {
  const rule = options.rule ?? "2032";
  const normalized = input.replace(/[\s.-]/g, "");
  const result: PersonIdResult = {
    valid: false, normalized, errors: [], notes: [], type: null, synthetic: null,
    validUnderCurrentRule: false, validUnder2032Rule: false, date: null, birthYearBefore2032Series: null,
  };
  if (!/^\d{11}$/.test(normalized)) {
    result.errors.push(fail("length", `A fødselsnummer or d-nummer has exactly 11 digits; this has ${normalized.length} characters${/\D/.test(normalized) ? ", not all digits" : ""}.`));
    return result;
  }

  const d = digitsOf(normalized);
  let day = d[0] * 10 + d[1];
  let month = d[2] * 10 + d[3];
  const yy = d[4] * 10 + d[5];

  // D-nummer: 4 added to the first digit (Folkeregisterhåndboken § 2-2).
  const isD = day >= 41 && day <= 71;
  if (isD) day -= 40;
  // H-nummer: 4 added to the third digit (Direktoratet for e-helse, HITR 1001). Test numbers: month + 80
  // (Skatteetaten's Tenor) or + 65 (Norsk helsenett's reserved test persons).
  let isH = false;
  if (month >= 81 && month <= 92) { month -= 80; result.synthetic = "tenor"; }
  else if (month >= 66 && month <= 77) { month -= 65; result.synthetic = "nhn"; }
  else if (month >= 41 && month <= 52) { month -= 40; isH = true; }
  result.type = isD ? "d-nummer" : isH ? "h-nummer" : "fodselsnummer";

  if (isD && isH) {
    result.errors.push(fail("d-and-h", "Both the d-nummer marker (day + 40) and the H-nummer marker (month + 40) are set; that is not a documented format."));
  }
  if (month < 1 || month > 12) {
    result.errors.push(fail("month", `Digits 3-4 (${normalized.slice(2, 4)}) are not a month: they must be 01-12, or 41-52 for an H-nummer, 81-92 or 66-77 for a synthetic test number.`));
  } else if (day < 1 || day > daysInMonth(month, yy)) {
    result.errors.push(fail("day", `Digits 1-2 (${normalized.slice(0, 2)}) are not a day in month ${month}: they must be a real day, or that day + 40 for a d-nummer.`));
  } else {
    result.date = { day, month, yy };
  }
  if (isH && !options.hNumber) {
    result.errors.push(fail("h-nummer-not-accepted", "This is an H-nummer (hjelpenummer: month + 40), an internal number in a health service, not a number from Folkeregisteret. Accept it with the hNumber option (--h-number)."));
  }
  if (result.synthetic && !options.synthetic) {
    result.errors.push(fail("synthetic-not-accepted", `This is a synthetic test number (month + ${result.synthetic === "tenor" ? 80 : 65}), which never belongs to a real person. Accept it with the synthetic option (--synthetic).`));
  }

  const r1 = k1Remainder(normalized);
  const r2 = k2Remainder(normalized);
  result.validUnderCurrentRule = r1 === 0 && r2 === 0;
  result.validUnder2032Rule = r1 <= 3 && r2 === 0;

  if (rule === "current" && r1 !== 0) {
    result.errors.push(fail("k1", r1 <= 3
      ? `The first control digit (digit 10, ${d[9]}) fails today's rule (remainder ${r1}, must be 0) but passes the rule for numbers issued from 1 January 2032.`
      : `The first control digit (digit 10, ${d[9]}) does not match digits 1-9 (remainder ${r1}; must be 0, or 0-3 from 2032).`));
  } else if (rule === "2032" && r1 > 3) {
    result.errors.push(fail("k1", `The first control digit (digit 10, ${d[9]}) does not match digits 1-9 (remainder ${r1}; must be 0 today, or 0-3 for numbers issued from 1 January 2032).`));
  }

  if (r2 !== 0) {
    result.errors.push(fail("k2", `The second control digit (digit 11, ${d[10]}) does not match the first ten digits.`));
  }
  if (result.validUnder2032Rule && !result.validUnderCurrentRule) {
    result.notes.push("Valid only under the control rule for numbers issued from 1 January 2032. A validator that knows only today's rule rejects it.");
  }
  if (result.type === "fodselsnummer" && !result.synthetic && result.validUnderCurrentRule && result.date) {
    result.birthYearBefore2032Series = birthYearFromSeries(d[6] * 100 + d[7] * 10 + d[8], yy);
  }
  result.valid = result.errors.length === 0;
  if (result.valid) {
    result.notes.push("A valid structure does not mean the number exists or belongs to the person who typed it. Gender and birth date must come from Folkeregisteret, not from the number.");
  }
  return result;
}

// ---------------------------------------------------------------------------------------------------------
// Organisasjonsnummer and MVA number
// ---------------------------------------------------------------------------------------------------------

/** Modulus 11 with check digit 11 - remainder; remainder 0 gives 0 and a check digit of 10 is never valid. */
function mod11Ok(digits: number[], weights: number[]): boolean {
  const r = weightedSum(digits, weights) % 11;
  const check = r === 0 ? 0 : 11 - r;
  return check !== 10 && check === digits[weights.length];
}

// Brønnøysundregistrene, "About the organisation number": weights 3 2 7 6 5 4 3 2.
const ORGNR_WEIGHTS = [3, 2, 7, 6, 5, 4, 3, 2];

export function validateOrgNumber(input: string): Result {
  const normalized = input.replace(/[\s.-]/g, "");
  const errors: Problem[] = [];
  if (!/^\d{9}$/.test(normalized)) {
    errors.push(fail("length", `An organisasjonsnummer has exactly 9 digits; this has ${normalized.length} characters${/\D/.test(normalized) ? ", not all digits" : ""}.`));
  } else if (!mod11Ok(digitsOf(normalized), ORGNR_WEIGHTS)) {
    errors.push(fail("check-digit", `The control digit (digit 9, ${normalized[8]}) does not match digits 1-8 (modulus 11).`));
  }
  const notes = errors.length ? [] : ["A valid control digit does not mean the organisation exists; look it up in Enhetsregisteret."];
  return { valid: errors.length === 0, normalized, errors, notes };
}

/** "NO 123 456 785 MVA": the organisasjonsnummer followed by the letters MVA (bokføringsforskriften § 5-1-2). */
export function validateMvaNumber(input: string): Result {
  const compact = input.replace(/[\s.-]/g, "").toUpperCase();
  const match = /^(?:NO)?(\d+)MVA$/.exec(compact);
  if (!match) {
    return { valid: false, normalized: compact, errors: [fail("format", "An MVA number is the 9-digit organisasjonsnummer followed by the letters MVA, optionally with NO in front: NO 123456785 MVA.")], notes: [] };
  }
  const org = validateOrgNumber(match[1]);
  const notes = org.valid ? ["A valid format does not mean the business is registered in Merverdiavgiftsregisteret; look it up in Enhetsregisteret."] : [];
  return { valid: org.valid, normalized: `NO${match[1]}MVA`, errors: org.errors, notes };
}

// ---------------------------------------------------------------------------------------------------------
// Kontonummer (bank account number) and KID
// ---------------------------------------------------------------------------------------------------------

// Bits, "Standard for account number in the Norwegian banking community" v1.0 (2024): weights 5432765432.
const KONTO_WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

export function validateAccountNumber(input: string): Result {
  const normalized = input.replace(/[\s.-]/g, "");
  const errors: Problem[] = [];
  const notes: string[] = [];
  if (!/^\d{11}$/.test(normalized)) {
    errors.push(fail("length", `A Norwegian kontonummer has exactly 11 digits (0000.00.00000); this has ${normalized.length} characters${/\D/.test(normalized) ? ", not all digits" : ""}.`));
  } else if (!mod11Ok(digitsOf(normalized), KONTO_WEIGHTS)) {
    errors.push(fail("check-digit", `The control digit (digit 11, ${normalized[10]}) does not match digits 1-10 (modulus 11).`));
  } else {
    const series = normalized.slice(4, 6);
    if (series === "00") notes.push("Account series 00 (digits 5-6) is reserved for settlement accounts between banks, not customer accounts.");
    if (series >= "90") notes.push("Account series 90-99 (digits 5-6) is reserved for banks' internal use, not customer accounts.");
    notes.push("A valid control digit does not mean the account exists or who owns it.");
  }
  return { valid: errors.length === 0, normalized, errors, notes };
}

export interface KidResult extends Result {
  /** Which control-digit method(s) the KID passes. */
  methods: ("mod10" | "mod11")[];
}

// Mastercard Payment Services, KID: 4-25 digits; the last is a control digit by modulus 10 or 11.
// https://www.mastercardpaymentservices.com/norway/utvikler/kid
function kidMod10Ok(body: number[], check: string): boolean {
  let sum = 0;
  body.slice().reverse().forEach((n, i) => {
    const p = n * (i % 2 === 0 ? 2 : 1);
    sum += p > 9 ? p - 9 : p; // sum of the digits of the product
  });
  return String((10 - (sum % 10)) % 10) === check;
}

function kidMod11Ok(body: number[], check: string): boolean {
  let sum = 0;
  body.slice().reverse().forEach((n, i) => { sum += n * (2 + (i % 6)); }); // 2 3 4 5 6 7 2 3 ... from the right
  const r = sum % 11;
  const expected = r === 0 ? "0" : r === 1 ? "-" : String(11 - r);
  return expected === check;
}

export function validateKid(input: string, method: "mod10" | "mod11" | "any" = "any"): KidResult {
  const normalized = input.replace(/\s/g, "");
  const result: KidResult = { valid: false, normalized, errors: [], notes: [], methods: [] };
  if (!/^\d{3,24}[\d-]$/.test(normalized)) {
    result.errors.push(fail("format", `A KID has 4-25 characters: digits, where the last may be a minus sign (modulus 11). This has ${normalized.length} characters.`));
    return result;
  }
  const body = digitsOf(normalized.slice(0, -1));
  const check = normalized.slice(-1);
  if (kidMod10Ok(body, check)) result.methods.push("mod10");
  if (kidMod11Ok(body, check)) result.methods.push("mod11");
  const ok = method === "any" ? result.methods.length > 0 : result.methods.includes(method);
  if (!ok) {
    result.errors.push(fail("check-digit", `The control digit (${check}) does not match the other digits by ${method === "any" ? "modulus 10 or modulus 11" : method === "mod10" ? "modulus 10" : "modulus 11"}.`));
  } else {
    result.notes.push("Each payee chooses its KID length and method; ask the payee if a KID that passes here is still refused.");
  }
  result.valid = result.errors.length === 0;
  return result;
}

// ---------------------------------------------------------------------------------------------------------
// One entry point
// ---------------------------------------------------------------------------------------------------------

export type IdKind = "person" | "orgnr" | "mva" | "kontonummer" | "kid";
export const ID_KINDS: IdKind[] = ["person", "orgnr", "mva", "kontonummer", "kid"];

export function validate(kind: IdKind, input: string, options: PersonIdOptions & { kidMethod?: "mod10" | "mod11" | "any" } = {}): Result {
  switch (kind) {
    case "person": return validatePersonId(input, options);
    case "orgnr": return validateOrgNumber(input);
    case "mva": return validateMvaNumber(input);
    case "kontonummer": return validateAccountNumber(input);
    case "kid": return validateKid(input, options.kidMethod);
  }
}

/** Every kind the input is valid as. An 11-digit number can pass as both a person id and a kontonummer. */
export function identify(input: string, options: PersonIdOptions = {}): { kind: IdKind; result: Result }[] {
  return ID_KINDS.map((kind) => ({ kind, result: validate(kind, input, options) })).filter((x) => x.result.valid);
}
