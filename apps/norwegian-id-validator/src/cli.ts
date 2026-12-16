#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { parseArgs } from "node:util";
import { guessDelimiter, parseCsv } from "./csv.js";
import { ID_KINDS, validate, validatePersonId, type IdKind, type PersonIdResult, type Result } from "./index.js";

const HELP = `norsk-id: validate Norwegian identifiers and explain why one fails.
Runs on your machine only; no number is sent anywhere.

Usage:
  norsk-id [options] <value...>                 check values (all kinds unless --type)
  norsk-id scan <file.csv> --column <col> [options]
                                                check one column of a CSV file

Kinds (--type):
  person        fødselsnummer, d-nummer (and with options H-nummer, synthetic test numbers)
  orgnr         organisasjonsnummer (9 digits)
  mva           MVA number: NO 123456785 MVA
  kontonummer   bank account number (11 digits)
  kid           KID payment reference (modulus 10 or 11)

Options:
  -t, --type <kind>        one kind instead of all (scan: default person)
  -c, --column <col>       scan: column name from the header row, or its number (1 = first)
      --rule <2032|current>  person: "2032" (default) accepts today's and the new control rule from
                           1 January 2032; "current" accepts only today's rule
      --synthetic          person: accept synthetic test numbers (month + 80 or + 65)
      --h-number           person: accept H-numbers (hjelpenummer, month + 40)
      --kid-method <m>     kid: mod10, mod11 or any (default any)
      --delimiter <char>   scan: field separator (default: guessed from the header row)
      --json               print JSON instead of text
  -h, --help               show this help
  -v, --version            show the version

Exit code: 0 when everything is valid, 1 when something is invalid, 2 on a usage error.

Examples:
  norsk-id 123456785
  norsk-id --type kontonummer 1234.45.68454
  norsk-id --type person --synthetic 02813299952
  norsk-id scan customers.csv --column fnr
`;

class UsageError extends Error {}

function main(argv: string[]): number {
  const { values: opts, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      type: { type: "string", short: "t" },
      column: { type: "string", short: "c" },
      rule: { type: "string" },
      synthetic: { type: "boolean" },
      "h-number": { type: "boolean" },
      "kid-method": { type: "string" },
      delimiter: { type: "string" },
      json: { type: "boolean" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
  });
  if (opts.help) { process.stdout.write(HELP); return 0; }
  if (opts.version) {
    process.stdout.write(createRequire(import.meta.url)("../../package.json").version + "\n");
    return 0;
  }
  if (opts.type !== undefined && !ID_KINDS.includes(opts.type as IdKind)) {
    throw new UsageError(`Unknown --type "${opts.type}". Use one of: ${ID_KINDS.join(", ")}.`);
  }
  if (opts.rule !== undefined && opts.rule !== "2032" && opts.rule !== "current") {
    throw new UsageError(`--rule must be 2032 or current, not "${opts.rule}".`);
  }
  if (opts["kid-method"] !== undefined && !["mod10", "mod11", "any"].includes(opts["kid-method"])) {
    throw new UsageError(`--kid-method must be mod10, mod11 or any, not "${opts["kid-method"]}".`);
  }
  const options = {
    rule: opts.rule as "2032" | "current" | undefined,
    synthetic: opts.synthetic,
    hNumber: opts["h-number"],
    kidMethod: opts["kid-method"] as "mod10" | "mod11" | "any" | undefined,
  };

  if (positionals[0] === "scan") {
    if (positionals.length !== 2) throw new UsageError("scan takes one CSV file: norsk-id scan <file.csv> --column <col>");
    if (!opts.column) throw new UsageError("scan needs --column: the column name from the header row, or its number.");
    return scan(positionals[1], opts.column, (opts.type as IdKind) ?? "person", options, opts.delimiter, !!opts.json);
  }
  if (positionals.length === 0) throw new UsageError("Give at least one value to check, or run norsk-id --help.");

  const kinds = opts.type ? [opts.type as IdKind] : ID_KINDS;
  const report = positionals.map((input) => ({ input, results: kinds.map((kind) => ({ kind, ...validate(kind, input, options) })) }));
  if (opts.json) process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  else for (const { input, results } of report) process.stdout.write(describe(input, results));
  return report.every((r) => r.results.some((x) => x.valid)) ? 0 : 1;
}

function describe(input: string, results: (Result & { kind: IdKind })[]): string {
  const lines = [`${input}`];
  for (const r of results) {
    const p = r as Partial<PersonIdResult>;
    const extra = r.kind === "person" && r.valid ? ` (${p.type}${p.synthetic ? ", synthetic" : ""})` : "";
    lines.push(`  ${r.kind.padEnd(12)} ${r.valid ? "valid" : "invalid"}${extra}`);
    for (const e of r.errors) lines.push(`    - ${e.message}`);
    for (const n of r.notes) lines.push(`    note: ${n}`);
  }
  return lines.join("\n") + "\n\n";
}

// Reasons quote the digits they are about ("Digits 1-2 (32)", "(digit 11, 8)"); a scan report drops them, so it
// holds no part of a number (the day and month digits of a fødselsnummer are part of a birth date).
const withoutDigits = (message: string) =>
  message.replace(/ \([\d-]{1,2}\)/g, "").replace(/(\(digit \d+), [\d-]\)/g, "$1)");

function scan(file: string, column: string, kind: IdKind, options: object, delimiter: string | undefined, json: boolean): number {
  let text: string;
  try { text = readFileSync(file, "utf8").replace(/^﻿/, ""); }
  catch (e) { throw new UsageError(`Cannot read ${file}: ${(e as Error).message}`); }
  const rows = parseCsv(text, delimiter ?? guessDelimiter(text));
  const header = rows[0] ?? [];
  let col = header.findIndex((h) => h.trim().toLowerCase() === column.trim().toLowerCase());
  if (col < 0 && /^\d+$/.test(column)) col = Number(column) - 1;
  if (col < 0 || col >= header.length) {
    throw new UsageError(`No column "${column}" in ${file}. The header row has: ${header.join(", ")}`);
  }

  const summary = { file, column: header[col], kind, rows: 0, empty: 0, valid: 0, invalid: 0, onlyValidFrom2032: 0 };
  const problems: { row: number; errors: string[] }[] = [];
  const only2032Rows: number[] = [];
  rows.slice(1).forEach((fields, i) => {
    const row = i + 2; // the header is row 1
    if (fields.length === 1 && fields[0] === "") return; // blank line
    summary.rows++;
    const value = (fields[col] ?? "").trim();
    if (!value) { summary.empty++; return; }
    const r = kind === "person" ? validatePersonId(value, { ...options, rule: "2032" }) : validate(kind, value, options);
    if (kind === "person" && r.valid && !(r as PersonIdResult).validUnderCurrentRule) {
      summary.onlyValidFrom2032++;
      only2032Rows.push(row);
    }
    const strict = kind === "person" && (options as { rule?: string }).rule === "current" ? validatePersonId(value, options) : r;
    if (strict.valid) summary.valid++;
    else { summary.invalid++; problems.push({ row, errors: strict.errors.map((e) => withoutDigits(e.message)) }); }
  });

  if (json) {
    process.stdout.write(JSON.stringify({ ...summary, onlyValidFrom2032Rows: only2032Rows, problems }, null, 2) + "\n");
  } else {
    // Values are not printed, only row numbers, so the output can be shared without the numbers in it.
    const out = [
      `${file}, column "${header[col]}" (${kind}): ${summary.rows} rows, ${summary.valid} valid, ${summary.invalid} invalid, ${summary.empty} empty`,
    ];
    if (kind === "person") {
      out.push(`${summary.onlyValidFrom2032} rows pass only the control rule for numbers issued from 1 January 2032; a validator that knows only today's rule rejects them${only2032Rows.length ? `: rows ${only2032Rows.join(", ")}` : "."}`);
    }
    for (const p of problems) out.push(`row ${p.row}: ${p.errors.join(" ")}`);
    process.stdout.write(out.join("\n") + "\n");
  }
  return summary.invalid ? 1 : 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (e) {
  if (e instanceof UsageError || (e as { code?: string }).code?.startsWith("ERR_PARSE_ARGS")) {
    process.stderr.write(`norsk-id: ${(e as Error).message}\n`);
    process.exitCode = 2;
  } else throw e;
}
