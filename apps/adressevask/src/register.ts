import { createReadStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { normalizeText, streetKey } from "./normalize.js";

/** One official address from Kartverket's register (Matrikkelen - Adresse). */
export interface Address {
  adresseId: string;
  adressetype: string; // "vegadresse" or "matrikkeladresse"
  adressetekst: string;
  adressetilleggsnavn: string;
  adressenavn: string;
  nummer: string;
  bokstav: string;
  postnummer: string;
  poststed: string;
  kommunenummer: string;
  kommunenavn: string;
  gardsnummer: string;
  bruksnummer: string;
  festenummer: string;
  undernummer: string;
  /** EUREF89 geographic (EPSG:4258), in practice the same as WGS84 at map scale. */
  lat: number;
  lon: number;
}

/** The fields we keep, in the order of the compact register file. */
export const FIELDS = [
  "adresseId", "adressetype", "adressetekst", "adressetilleggsnavn", "adressenavn", "nummer", "bokstav",
  "postnummer", "poststed", "kommunenummer", "kommunenavn", "gardsnummer", "bruksnummer", "festenummer",
  "undernummer", "lat", "lon",
] as const;

export interface RegisterMeta {
  /** Credit line the licence (CC BY 4.0) asks for. */
  kilde: string;
  /** When this tool downloaded the files (ISO date). */
  hentet: string;
  /** The extract date written in the files by Kartverket ("datauttaksdato"). */
  datauttak: string;
  omrader: string[];
  antall: number;
}

export const CREDIT = "© Kartverket, Matrikkelen - Adresse, CC BY 4.0";

const I = Object.fromEntries(FIELDS.map((f, i) => [f, i])) as Record<(typeof FIELDS)[number], number>;

/**
 * Addresses with the indexes the matcher needs. Each address is kept as one tab-separated line and parsed
 * only when its street is looked up: for all of Norway that takes about a third of the memory of objects.
 */
export class Register {
  /** Street key -> address lines. */
  readonly byKey = new Map<string, string[]>();
  readonly keysByPostnummer = new Map<string, Set<string>>();
  readonly keysByPlace = new Map<string, Set<string>>();
  /** "gnr/bnr" -> lines of matrikkel addresses (addresses without a street name). */
  readonly byMatrikkel = new Map<string, string[]>();
  size = 0;
  private readonly keyOf = new Map<string, string>();
  private readonly placeOf = new Map<string, string>();

  constructor(addresses: Iterable<Address> = [], readonly meta?: RegisterMeta) {
    for (const a of addresses) this.addLine(addressToLine(a));
  }

  addLine(line: string): void {
    const v = line.split("\t");
    this.size++;
    if (v[I.adressetype] === "matrikkeladresse") {
      push(this.byMatrikkel, `${v[I.gardsnummer]}/${v[I.bruksnummer]}`, line);
      return;
    }
    const key = cached(this.keyOf, v[I.adressenavn], streetKey);
    push(this.byKey, key, line);
    addToSet(this.keysByPostnummer, v[I.postnummer], key);
    addToSet(this.keysByPlace, cached(this.placeOf, v[I.poststed], normalizeText), key);
    addToSet(this.keysByPlace, cached(this.placeOf, v[I.kommunenavn], normalizeText), key);
  }

  street(key: string): Address[] {
    return (this.byKey.get(key) ?? []).map(lineToAddress);
  }

  matrikkel(gnr: string, bnr: string): Address[] {
    return (this.byMatrikkel.get(`${gnr}/${bnr}`) ?? []).map(lineToAddress);
  }
}

function cached(m: Map<string, string>, k: string, f: (s: string) => string): string {
  let v = m.get(k);
  if (v === undefined) m.set(k, (v = f(k)));
  return v;
}

function push<T>(m: Map<string, T[]>, k: string, v: T): void {
  const list = m.get(k);
  if (list) list.push(v);
  else m.set(k, [v]);
}

function addToSet(m: Map<string, Set<string>>, k: string, v: string): void {
  if (!k) return;
  const s = m.get(k);
  if (s) s.add(v);
  else m.set(k, new Set([v]));
}

export function addressToLine(a: Address): string {
  return FIELDS.map((f) => String(a[f])).join("\t");
}

export function lineToAddress(line: string): Address {
  const v = line.split("\t");
  const a = Object.fromEntries(FIELDS.map((f, i) => [f, v[i] ?? ""])) as unknown as Address;
  a.lat = Number(v[15]);
  a.lon = Number(v[16]);
  return a;
}

/** Read one row of Kartverket's CSV (semicolon separated, header names as in the file) into an Address. */
export function officialRowToAddress(row: Record<string, string>): Address {
  return {
    adresseId: row.adresseId || row.lokalid,
    adressetype: row.adressetype,
    adressetekst: row.adresseTekst,
    adressetilleggsnavn: row.adressetilleggsnavn,
    adressenavn: row.adressenavn,
    nummer: row.nummer,
    bokstav: row.bokstav,
    postnummer: row.postnummer,
    poststed: row.poststed,
    kommunenummer: row.kommunenummer,
    kommunenavn: row.kommunenavn,
    gardsnummer: row.gardsnummer,
    bruksnummer: row.bruksnummer,
    festenummer: row.festenummer,
    undernummer: row.undernummer,
    lat: Number(row.Nord),
    lon: Number(row["Øst"]),
  };
}

export const REGISTER_FILE = "adresser.tsv";
export const META_FILE = "kilde.json";

/** Load the register that `adressevask hent` wrote to dataDir. */
export async function loadRegister(dataDir: string): Promise<Register> {
  let meta: RegisterMeta;
  try {
    meta = JSON.parse(await readFile(join(dataDir, META_FILE), "utf8"));
  } catch {
    throw new Error(`Fant ikke adresseregisteret i ${dataDir}. Kjør «adressevask hent» først, eller bruk --nett.`);
  }
  const reg = new Register([], meta);
  const lines = createInterface({ input: createReadStream(join(dataDir, REGISTER_FILE), "utf8"), crlfDelay: Infinity });
  for await (const line of lines) if (line) reg.addLine(line);
  return reg;
}
