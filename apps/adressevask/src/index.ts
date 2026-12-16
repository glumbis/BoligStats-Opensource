import type { MatchResult } from "./match.js";

export { normalizeText, parseQuery, similarity, streetKey, type ParsedQuery } from "./normalize.js";
export { matchAddress, type MatchResult, type Status } from "./match.js";
export { CREDIT, loadRegister, Register, type Address, type RegisterMeta } from "./register.js";
export { downloadRegister, DATASET_UUID } from "./download.js";
export { matchOnline, ADDRESS_API, ONLINE_LIMIT } from "./online.js";
export { decodeText, detectDelimiter, parseCsv, toCsv } from "./csv.js";

/** Columns added to every row of the cleaned file. */
export const OUTPUT_COLUMNS = [
  "vask_status", "vask_score", "vask_merknad", "vask_adressetekst", "vask_adressenavn", "vask_nummer", "vask_bokstav",
  "vask_postnummer", "vask_poststed", "vask_kommunenummer", "vask_kommunenavn", "vask_gardsnummer", "vask_bruksnummer",
  "vask_festenummer", "vask_undernummer", "vask_lat", "vask_lon", "vask_adresseid", "vask_kilde",
];

/** Header names that hold (part of) an address, in the order they are joined. */
const ADDRESS_HEADERS = [
  ["adresse", "address", "gateadresse", "besoksadresse", "besøksadresse", "postadresse", "adresselinje", "gate"],
  ["postnummer", "postnr", "post nr", "zip", "postal code", "postcode"],
  ["poststed", "sted", "by", "city", "kommune", "kommunenavn"],
];

/** The columns that make up the address, found from the header row. Empty when none fit. */
export function guessAddressColumns(header: string[]): number[] {
  const h = header.map((x) => x.trim().toLowerCase());
  const street = ADDRESS_HEADERS[0].map((n) => h.indexOf(n)).find((i) => i >= 0);
  if (street === undefined) return [];
  const rest = ADDRESS_HEADERS.slice(1).map((names) => names.map((n) => h.indexOf(n)).find((i) => i >= 0));
  return [street, ...rest.filter((i): i is number => i !== undefined)];
}

export interface CleanSummary {
  sikker: number;
  usikker: number;
  "ikke funnet": number;
}

/**
 * Clean a table (header row first): match the text of `columns` in each row and append OUTPUT_COLUMNS.
 * The same address text is looked up only once.
 */
export async function cleanTable(
  rows: string[][],
  columns: number[],
  match: (raw: string) => MatchResult | Promise<MatchResult>,
  kilde: string,
  onRow: (done: number) => void = () => {},
): Promise<{ rows: string[][]; summary: CleanSummary }> {
  const [header, ...body] = rows;
  const summary: CleanSummary = { sikker: 0, usikker: 0, "ikke funnet": 0 };
  const cache = new Map<string, MatchResult>();
  const out = [[...header, ...OUTPUT_COLUMNS]];
  for (const [i, row] of body.entries()) {
    const raw = columns.map((c) => (row[c] ?? "").trim()).filter(Boolean).join(", ");
    let r = cache.get(raw);
    if (!r) cache.set(raw, (r = await match(raw)));
    summary[r.status]++;
    const a = r.address;
    out.push([
      ...row,
      ...Array(Math.max(0, header.length - row.length)).fill(""),
      r.status, String(r.score), r.merknad,
      ...(a
        ? [a.adressetekst, a.adressenavn, a.nummer, a.bokstav, a.postnummer, a.poststed, a.kommunenummer, a.kommunenavn,
          a.gardsnummer, a.bruksnummer, a.festenummer, a.undernummer, String(a.lat), String(a.lon), a.adresseId]
        : Array(15).fill("")),
      kilde,
    ]);
    onRow(i + 1);
  }
  return { rows: out, summary };
}
