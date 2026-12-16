import { normalizeText, parseQuery, similarity, streetKey, type ParsedQuery } from "./normalize.js";
import type { Address, Register } from "./register.js";

export type Status = "sikker" | "usikker" | "ikke funnet";

export interface MatchResult {
  status: Status;
  /** 0 to 100: how well the row fits the address found. */
  score: number;
  /** Why the row is uncertain or not found, in plain bokmål. Empty for a clean match. */
  merknad: string;
  /** Only for "sikker" and "usikker". An "ikke funnet" row never gets an address. */
  address?: Address;
}

const SURE = 90;
const MAYBE = 50;
const MIN_STREET_SIMILARITY = 0.75;

const notFound = (merknad: string): MatchResult => ({ status: "ikke funnet", score: 0, merknad });

/** Find the official address for one free-text address in the register. */
export function matchAddress(raw: string, reg: Register): MatchResult {
  const q = parseQuery(raw);
  if (q.postBox) return notFound("Postboksadresser finnes ikke i adresseregisteret.");
  const notes: string[] = [];
  let sim = 1;
  let pool: Address[];
  if (q.gnr && q.bnr) {
    pool = reg.matrikkel(q.gnr, q.bnr).filter((a) => !q.fnr || a.festenummer === q.fnr);
    if (!pool.length) return notFound("Fant ingen matrikkeladresse med dette gårds- og bruksnummeret.");
  } else if (q.street && q.nummer) {
    const found = findStreet(q, reg);
    if (!found) return notFound("Fant ikke gatenavnet.");
    sim = found.sim;
    pool = found.keys.flatMap((k) => reg.street(k));
    if (sim < 1) notes.push(`Gatenavnet «${q.street}» er tolket som «${pool[0].adressenavn}».`);
  } else {
    return notFound("Fant ikke gatenavn og husnummer.");
  }

  const given = (q.postnummer ? 1 : 0) + (q.places.length ? 1 : 0);
  const fit = (a: Address) =>
    (q.postnummer && a.postnummer === q.postnummer ? 1 : 0) + (q.places.length && placeFits(q.places, a) ? 1 : 0);
  let cands = q.gnr ? pool : pool.filter((a) => a.nummer === q.nummer);
  if (!cands.length) return notFound("Gata finnes, men ikke med dette husnummeret.");
  // Of the addresses with this number, keep those that fit the postnummer and place best.
  const bestFit = Math.max(...cands.map(fit));
  if (given && bestFit === 0 && pool.some((a) => fit(a) > 0)) {
    return notFound("Gata finnes på stedet, men ikke med dette husnummeret.");
  }
  cands = cands.filter((a) => fit(a) === bestFit);
  let penalty = 0;
  if (q.bokstav) {
    cands = cands.filter((a) => a.bokstav.toLowerCase() === q.bokstav);
    if (!cands.length) return notFound(`Husnummeret finnes, men ikke med bokstaven ${q.bokstav.toUpperCase()}.`);
  } else if (!q.gnr) {
    const plain = cands.filter((a) => !a.bokstav);
    if (plain.length) cands = plain;
    else {
      notes.push("Husnummeret har bokstav i registeret, men raden har ingen bokstav.");
      penalty += 20;
    }
  }

  if (given && bestFit === 0) {
    notes.push("Postnummer og sted stemmer ikke med registeret.");
    penalty += 30;
  } else if (q.postnummer && cands[0].postnummer !== q.postnummer) {
    notes.push(`Postnummeret ${q.postnummer} er rettet til ${cands[0].postnummer}.`);
    penalty += 5;
  }

  const unique = [...new Map(cands.map((a) => [a.adresseId, a])).values()];
  if (unique.length > 1) {
    const places = [...new Set(unique.map((a) => `${a.postnummer} ${a.poststed}`))];
    // Same place and only lettered numbers left: the letter is what is missing, not the place.
    const lettersOnly = places.length === 1 && !q.bokstav && !q.gnr && unique.every((a) => a.bokstav);
    const hint = lettersOnly ? "Legg til bokstaven på husnummeret." : "Legg til postnummer eller sted.";
    notes.push(`${unique.length} mulige adresser (${places.slice(0, 5).join("; ")}). ${hint}`);
    penalty += 30;
  }
  const score = Math.max(0, Math.round(100 * sim) - penalty);
  if (score < MAYBE) return { ...notFound(notes.join(" ")), score };
  return { status: score >= SURE ? "sikker" : "usikker", score, merknad: notes.join(" "), address: unique[0] };
}

/** True when one of the place words names the address' poststed, kommune or address supplement name. */
function placeFits(places: string[], a: Address): boolean {
  const names = [a.poststed, a.kommunenavn, a.adressetilleggsnavn].map(normalizeText).filter(Boolean);
  return places.some((p) => names.some((n) => p === n || ` ${p} `.includes(` ${n} `) || similarity(p, n) >= 0.85));
}

/** The street keys that best fit the street name, first among streets at the given place, then anywhere. */
function findStreet(q: ParsedQuery, reg: Register): { keys: string[]; sim: number } | undefined {
  const key = streetKey(q.street!);
  if (reg.byKey.has(key)) return { keys: [key], sim: 1 };
  const local = new Set<string>([
    ...(q.postnummer ? reg.keysByPostnummer.get(q.postnummer) ?? [] : []),
    ...q.places.flatMap((p) => [...(reg.keysByPlace.get(p) ?? [])]),
  ]);
  return (local.size ? closest(key, local) : undefined) ?? closest(key, reg.byKey.keys());
}

function closest(key: string, keys: Iterable<string>): { keys: string[]; sim: number } | undefined {
  let best = 0;
  let found: string[] = [];
  const maxDiff = Math.ceil(key.length * (1 - MIN_STREET_SIMILARITY));
  for (const k of keys) {
    if (Math.abs(k.length - key.length) > maxDiff) continue;
    const s = similarity(key, k);
    if (s > best + 1e-9) [best, found] = [s, [k]];
    else if (Math.abs(s - best) <= 1e-9) found.push(k);
  }
  return best >= MIN_STREET_SIMILARITY ? { keys: found, sim: best } : undefined;
}
