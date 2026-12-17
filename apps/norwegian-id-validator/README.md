---
title: "norsk-id: validate Norwegian identifiers, ready for the 2032 fødselsnummer change"
description: "A TypeScript library and CLI that checks fødselsnummer, d-nummer (with the 2032 rule), orgnr, MVA, kontonummer and KID, and says why one fails."
lang: en
type: app
date: 2026-12-16
updated: 2026-12-16
license: MIT
---

# norsk-id

A small library and command-line tool that checks Norwegian identifiers and tells you **why** a number fails, not
just `false`. It knows the new control rule for fødselsnummer and d-nummer that applies to numbers issued from
1 January 2032, and it can scan a CSV column to find the rows an older validator would wrongly reject.

It checks:

| Kind | What it is |
|---|---|
| `person` | **Fødselsnummer** (national identity number, 11 digits) and **d-nummer** (the same kind of number for people who are not resident). With options: **H-nummer** (*hjelpenummer*, a stand-in number used inside a health service) and **synthetic test numbers**. |
| `orgnr` | **Organisasjonsnummer**: the 9-digit number of a business or organisation in Enhetsregisteret. |
| `mva` | **MVA number**: the organisasjonsnummer followed by the letters MVA (*merverdiavgift*, VAT), as in `NO 123456785 MVA`. |
| `kontonummer` | **Kontonummer**: an 11-digit Norwegian bank account number, often written `1234.56.78903`. |
| `kid` | **KID** (*kundeidentifikasjon*): the payment reference on a Norwegian bill, 4 to 25 digits with a control digit. |

Everything runs on your machine. The tool makes **no network requests at all**: no lookups, no telemetry, no
account. No number you check leaves your computer.

**A valid number is not a real number.** These checks say a number is built correctly. They do not say that it
exists, that it is in use, or that it belongs to the person or business who gave it to you.

## Who it is for

Developers and testers who handle Norwegian identifiers in forms, imports and payment flows (banks, the public
sector, health, HR, accounting software), and anyone who maintains a form that asks for a fødselsnummer and needs
it ready for 2032.

## What changes in 2032

Skatteetaten (the Norwegian Tax Administration) runs Folkeregisteret, the national population register. It says
that from 1 January 2032 new fødselsnumre and d-numre get a new control calculation, because some birth dates would
otherwise run out of numbers from 2040
([Skatteetaten: Nye fødselsnummer og d-nummer fra 2032](https://www.skatteetaten.no/deling/opplysninger/folkeregisteropplysninger/pid/),
read 2026-12-16). What that means for software:

- **The first control digit (digit 10) gets more valid values.** Today the weighted sum must leave remainder 0 after
  division by 11. For new numbers, remainders 0, 1, 2 and 3 are allowed, so up to four different first control
  digits are valid for the same nine digits. The second control digit (digit 11) is calculated as before
  ([technical description, Skatteetaten](https://skatteetaten.github.io/folkeregisteret-api-dokumentasjon/nytt-fodselsnummer-fra-2032/),
  read 2026-12-16).
- **Systems must accept both rules in parallel.** Nobody changes number; existing numbers stay valid. The new rule
  applies to all new numbers from 2032, also for people born before 2032.
- **Gender can no longer be read from the number.** New numbers are gender-neutral; gender must come from its own
  field in Folkeregisteret.
- **The century of birth can no longer be read from the individual digits.** The birth date must also come from its
  own field.

This tool follows that: by default it accepts both rules, it never returns a gender, and it treats the birth year
from the old number series as a hint, not a fact.

Skatteetaten also offers its own [validation page for the new rule](https://www.skatteetaten.no/deling/folkeregisteret/pid/validering/).
This tool was written from the published formula, not from Skatteetaten's source code.

## Install

Node.js 22 or newer. The package is **not yet published to a package registry**, so install it from source:

```bash
git clone https://github.com/glumbis/BoligStats-Opensource.git
cd BoligStats-Opensource/apps/norwegian-id-validator
npm install          # also builds dist/
npm link             # optional: puts `norsk-id` on your PATH
```

Without `npm link`, run the CLI as `node dist/src/cli.js`.

## Use the command line

```bash
norsk-id 123456785
```

Without `--type`, a value is checked as every kind. An 11-digit number can pass as both a fødselsnummer and a
kontonummer, so say what you expect when you know it:

```bash
norsk-id --type kontonummer 1234.45.68454
norsk-id --type person 30108299939
norsk-id --type person --rule current 30108299939
```

`30108299939` is one of Skatteetaten's worked examples for 2032. It passes by default and fails with
`--rule current` (today's rule only), and the output says so:

```text
30108299939
  person       invalid
    - The first control digit (digit 10, 3) fails today's rule (remainder 1, must be 0) but passes the rule for numbers issued from 1 January 2032.
```

Synthetic test numbers and H-numbers are refused unless you ask for them, because a production form should not
accept them:

```bash
norsk-id --type person --synthetic 02813299952
norsk-id --type person --h-number <number>
```

A KID can use modulus 10 or modulus 11; the payee decides. `--kid-method mod10` or `mod11` checks one of them.

### Scan a CSV file

```bash
norsk-id scan customers.csv --column fnr
```

```text
customers.csv, column "fnr" (person): 4 rows, 2 valid, 1 invalid, 1 empty
1 rows pass only the control rule for numbers issued from 1 January 2032; a validator that knows only today's rule rejects them: rows 3
row 4: The second control digit (digit 11) does not match the first ten digits.
```

- `--column` takes the column name from the header row (any case) or its number, 1 for the first.
- The separator (comma, semicolon or tab) is guessed from the header row; set it with `--delimiter`.
- `--type orgnr` (or any other kind) scans other identifiers.
- Row numbers count the header as row 1. **The output never prints the numbers or any of their digits**, only row
  numbers and reasons, so you can share it. (Checking single values on the command line does quote the digits a
  reason is about.)
- `--json` gives the same report as JSON.

Exit code: 0 when every value is valid, 1 when something is invalid, 2 for a usage error (unknown option, missing
file or column).

All options: `norsk-id --help`.

## Use the library

```ts
import { validatePersonId, validateOrgNumber, validateKid, validate, identify } from "norwegian-id-validator";

const r = validatePersonId("30108299939");
r.valid;                  // true
r.validUnderCurrentRule;  // false
r.validUnder2032Rule;     // true
r.type;                   // "fodselsnummer" | "d-nummer" | "h-nummer"
r.errors;                 // [{ code, message }] when invalid
r.notes;                  // plain-English remarks

validatePersonId("30108299939", { rule: "current" }).errors[0].code;  // "k1"
validateOrgNumber("123 456 785").valid;                                // true
validateKid("123456701123458", "mod11").valid;                         // true
validate("kontonummer", "1234.45.68454").valid;                        // true
identify("123456785").map((x) => x.kind);                              // includes "orgnr"
```

Every function returns `{ valid, normalized, errors, notes }`. `validatePersonId` adds `type`, `synthetic`
(`"tenor"`, `"nhn"` or `null`), `validUnderCurrentRule`, `validUnder2032Rule`, `date` (`{ day, month, yy }` with
the d-nummer, H-nummer and test offsets removed) and `birthYearBefore2032Series`.

`validatePersonId` options:

| Option | Default | Meaning |
|---|---|---|
| `rule` | `"2032"` | `"2032"` accepts today's and the new rule; `"current"` only today's. |
| `synthetic` | `false` | Accept synthetic test numbers. |
| `hNumber` | `false` | Accept H-numbers. |

Error codes: `length`, `month`, `day`, `d-and-h`, `h-nummer-not-accepted`, `synthetic-not-accepted`, `k1`, `k2`
(person); `length`, `check-digit` (orgnr, kontonummer); `format`, `check-digit` (mva, kid).

## The rules and where they come from

All rules were read in the documents below on 2026-12-16. This package ships no data files and downloads none; the
rules are written into the code, with the source next to each one.

| Rule | Source |
|---|---|
| Fødselsnummer: 6 digits date (day, month, year), 3 individual digits, 2 control digits; d-nummer has 4 added to the first digit. | [Folkeregisterhåndboken § 2-2, Skatteetaten](https://www.skatteetaten.no/rettskilder/type/handboker/folkeregisterhandboken/gjeldende/kapittel2-registreringspliktige-personer-identifikasjonsnummer/ID-2-2.001/); the 3 + 2 split: [Nytt fødselsnummer fra 2032](https://skatteetaten.github.io/folkeregisteret-api-dokumentasjon/nytt-fodselsnummer-fra-2032/) |
| Control digits: k1 weights 3 7 6 1 8 9 4 5 2, k2 weights 5 4 3 2 7 6 5 4 3 2, modulus 11; from 2032, k1 remainder 0 to 3. | [Nytt fødselsnummer fra 2032, Skatteetaten](https://skatteetaten.github.io/folkeregisteret-api-dokumentasjon/nytt-fodselsnummer-fra-2032/) |
| Individual-number series by birth year (used only for the `birthYearBefore2032Series` hint). | [Forskrift til folkeregisterloven § 2-2-1, Lovdata](https://lovdata.no/dokument/SF/forskrift/2017-07-14-1201) |
| The date in a number can be the registration date when few numbers are left for a birth date. | Same regulation, § 3-3-1 |
| Synthetic test numbers: month + 80 (Skatteetaten's Test-Norge in [Tenor](https://www.skatteetaten.no/en/testdata/)) and month + 65 (Norsk helsenett's reserved test persons). | [Norsk helsenett, test environment](https://utviklerportal.nhn.no/en/information-services/persontjenesten/test-and-test-environment) |
| H-nummer: built like a fødselsnummer with 4 added to the third digit (month). | Direktoratet for e-helse, "Identifikatorer for personer" (HITR 1001), [archived copy of the page from January 2023](http://web.archive.org/web/20230129190438/https://www.ehelse.no/standardisering/standarder/identifikatorer-for-personer) |
| Organisasjonsnummer: 9 digits, modulus 11 with weights 3 2 7 6 5 4 3 2; a control digit of 10 is not valid. | [Brønnøysundregistrene: About the organisation number](https://www.brreg.no/en/about-us-2/our-registers/about-the-central-coordinating-register-for-legal-entities-ccr/about-the-organisation-number/) |
| MVA number: organisasjonsnummer followed by the letters MVA on sales documents. | [Bokføringsforskriften § 5-1-2, Lovdata](https://lovdata.no/dokument/SF/forskrift/2004-12-01-1558) |
| Kontonummer: 4 digits bank register number, 2 account series, 4 account number, 1 control digit; modulus 11 with weights 5 4 3 2 7 6 5 4 3 2; series 00 and 90-99 not used for customer accounts. | [Bits: Standard for account number in the Norwegian banking community, v1.0 (2024)](https://www.bits.no/document/standard-for-account-number-in-the-norwegian-banking-community-ver10/) ([archived copy](http://web.archive.org/web/20250929131129/https://www.bits.no/document/standard-for-account-number-in-the-norwegian-banking-community-ver10/)) |
| KID: 4 to 25 digits; control digit by modulus 10 (weights 2 1 from the right, digit sums) or modulus 11 (weights 2 3 4 5 6 7 from the right; remainder 1 gives a minus sign). | [Mastercard Payment Services: KID](https://www.mastercardpaymentservices.com/norway/utvikler/kid) |

The tests use the worked examples published in these sources, and synthetic numbers (month + 80) that
Folkeregisteret never gives to a real person. One test compares the validator with a second, literal reading of
Skatteetaten's 2032 formula on more than 100,000 numbers.

## Test and build

```bash
npm install
npm test         # compiles TypeScript, then runs node --test on dist/test/*.test.js
npm run build    # compiles to dist/
```

## Limits

- **Structure only.** A number can pass and still not exist, be inactive, or belong to someone else. To know who a
  number belongs to, you need Folkeregisteret, Enhetsregisteret or the bank, under their own access rules.
- **Check the 2032 rule again before it takes effect.** The rule here is Skatteetaten's description as read on
  2026-12-16. Skatteetaten has not decided in which order new numbers will be handed out
  ([technical description](https://skatteetaten.github.io/folkeregisteret-api-dokumentasjon/nytt-fodselsnummer-fra-2032/)),
  which does not change what is valid.
- **Before 2032 no real number needs the new rule.** Today, a number that passes only the 2032 rule is, in our reading,
  probably a typo that happens to pass. If you need to catch those until 2032, use `--rule current`, and switch before
  1 January 2032.
- **No gender, and the birth year is only a hint.** `birthYearBefore2032Series` follows the old individual-number
  series and is `null` for d-numre and test numbers. It is wrong for numbers issued from 2032. Read gender and
  birth date from Folkeregisteret.
- **H-numbers** follow the recommended algorithm from Direktoratet for e-helse; a health service may use other
  local formats. Combinations of d-nummer and H-nummer markers are refused because no source describes them.
- **KID**: each payee decides the length and method of its KIDs. A KID that passes here can still be refused by the
  payee's agreement.
- **Kontonummer**: only Norwegian 11-digit account numbers (BBAN), not IBAN.
- No Python version yet.

This tool checks the format of numbers. It is not legal advice; for the rules themselves, see the sources above.

## Related open-source projects

[navikt/fnrvalidator](https://github.com/navikt/fnrvalidator) (fødselsnummer, d-, H- and test numbers in
JavaScript) and [python-stdnum](https://arthurdejong.org/python-stdnum/doc/stdnum.no.fodselsnummer) (many Norwegian
numbers in Python). When this was written (2026-12-16), neither project's documentation mentioned the 2032 rule.

## Licence

Code: MIT, see [`../../LICENSE`](../../LICENSE).

---

A free tool from [BoligStats](https://boligstats.no) · [Source code (MIT)](https://github.com/glumbis/BoligStats-Opensource/tree/main/apps/norwegian-id-validator)
