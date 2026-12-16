import { readFileSync, writeFileSync } from "node:fs";

/** "kommune" (SSB Klass 131) or "fylke" (SSB Klass 104). */
export type Level = "kommune" | "fylke";

/** One level of the snapshot: every code change and every code with the dates it was valid. */
export interface LevelData {
  klassifikasjon: number;
  /** [date the change took effect, old code, new code]. Several rows with the same old code = the area was split. */
  endringer: [string, string, string][];
  /** [code, name, valid from, valid to (exclusive) or null if still valid]. A code can appear more than once. */
  koder: [string, string, string, string | null][];
}

export interface Snapshot {
  kilde: string;
  lisens: string;
  hentet: string;
  kommune: LevelData;
  fylke: LevelData;
}

export type Status = "uendret" | "endret" | "del-av" | "delvis" | "flertydig" | "ukjent" | "tom";

export interface Result {
  /** The code as read, padded with leading zeros. */
  input: string;
  /** The code in the target division, or null when it cannot be given one-to-one. */
  code: string | null;
  /** Name of `code` on the target date. */
  name: string | null;
  status: Status;
  /** Every code the area ended up in (or came from, going back). More than one = split or merge. */
  candidates: string[];
}

export const CLASSIFICATION: Record<Level, number> = { kommune: 131, fylke: 104 };
const WIDTH: Record<Level, number> = { kommune: 4, fylke: 2 };
const KLASS = "https://data.ssb.no/api/klass/v1/classifications";

export const DEFAULT_SNAPSHOT = new URL("../../data/klass.json", import.meta.url);

export function loadSnapshot(path: string | URL = DEFAULT_SNAPSHOT): Snapshot {
  return JSON.parse(readFileSync(path, "utf8")) as Snapshot;
}

/** "2019" -> "2019-01-01"; a full date is kept. A year means the division in force on 1 January that year. */
export function toDate(value: string | number): string {
  const s = String(value).trim();
  if (/^\d{4}$/.test(s)) return `${s}-01-01`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))) return s;
  throw new Error(`Ugyldig år eller dato: «${s}». Bruk et årstall (2019) eller en dato (2019-01-01).`);
}

/** Trims and pads a code; Excel often turns 0301 into 301. Returns null for anything that is not digits. */
export function normalizeCode(raw: string, level: Level): string | null {
  const s = raw.trim();
  if (!/^\d+$/.test(s) || s.length > WIDTH[level]) return null;
  return s.padStart(WIDTH[level], "0");
}

function nameAt(data: LevelData, code: string, date: string): string | null {
  const row = data.koder.find(([c, , from, to]) => c === code && from <= date && (to === null || date < to));
  return row ? row[1] : null;
}

/** Follows a code through every change between two dates. Returns every code it ends up in, and the one that kept its name. */
function trace(data: LevelData, code: string, fromDate: string, toDate: string): { candidates: string[]; main: string | null } {
  const forward = toDate >= fromDate;
  const [lo, hi] = forward ? [fromDate, toDate] : [toDate, fromDate];
  // Group the changes in range by date, as edges old -> new (or new -> old going back).
  const steps = new Map<string, Map<string, Set<string>>>();
  for (const [date, oldCode, newCode] of data.endringer) {
    if (date <= lo || date > hi) continue;
    const [a, b] = forward ? [oldCode, newCode] : [newCode, oldCode];
    const edges = steps.get(date) ?? new Map<string, Set<string>>();
    steps.set(date, edges);
    edges.set(a, (edges.get(a) ?? new Set()).add(b));
  }
  const dates = [...steps.keys()].sort();
  if (!forward) dates.reverse();

  let current = new Set([code]);
  // The code that still names the same municipality, as long as it survives each step.
  let main: string | null = code;
  for (const date of dates) {
    const edges = steps.get(date)!;
    const next = new Set<string>();
    for (const c of current) for (const n of edges.get(c) ?? [c]) next.add(n);
    if (main !== null) {
      const targets: Set<string> = edges.get(main) ?? new Set([main]);
      main = targets.size === 1 ? [...targets][0] : targets.has(main) ? main : null;
    }
    current = next;
  }
  return { candidates: [...current].sort(), main };
}

/** Converts one code from the division on `from` to the division on `to` (either direction). */
export function convert(raw: string, level: Level, from: string | number, to: string | number, snapshot: Snapshot): Result {
  const data = snapshot[level];
  const fromDate = toDate(from);
  const toDateStr = toDate(to);
  const input = raw.trim();
  if (input === "") return { input, code: null, name: null, status: "tom", candidates: [] };
  const code = normalizeCode(input, level);
  if (code === null || nameAt(data, code, fromDate) === null) {
    return { input: code ?? input, code: null, name: null, status: "ukjent", candidates: [] };
  }

  const { candidates, main } = trace(data, code, fromDate, toDateStr);
  let status: Status;
  let result: string | null;
  if (candidates.length === 1) {
    result = candidates[0];
    // Tracing back tells whether other codes also went into the result (a merger: sum the rows).
    const others = trace(data, result, toDateStr, fromDate).candidates.length > 1;
    status = others ? "del-av" : result === code ? "uendret" : "endret";
  } else if (main !== null) {
    result = main;
    status = "delvis";
  } else {
    result = null;
    status = "flertydig";
  }
  return { input: code, code: result, name: result ? nameAt(data, result, toDateStr) : null, status, candidates };
}

async function getJson(url: string): Promise<any> {
  const res = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`SSB svarte ${res.status} på ${url}`);
  return res.json();
}

const OPEN_END = "2100-01-01";

/** Downloads a fresh snapshot from SSB's open Klass API (CC BY 4.0). */
export async function fetchSnapshot(today = new Date().toISOString().slice(0, 10)): Promise<Snapshot> {
  const level = async (id: number): Promise<LevelData> => {
    const range = `from=1838-01-01&to=${OPEN_END}`;
    const changes = await getJson(`${KLASS}/${id}/changes?${range}`);
    const codes = await getJson(`${KLASS}/${id}/codes?${range}`);
    const endringer: LevelData["endringer"] = changes.codeChanges.map((c: any) => [c.changeOccurred, c.oldCode, c.newCode]);
    const koder: LevelData["koder"] = codes.codes.map((c: any) => [
      c.code,
      c.name,
      c.validFromInRequestedRange,
      c.validToInRequestedRange === OPEN_END ? null : c.validToInRequestedRange,
    ]);
    if (endringer.length === 0 || koder.length === 0) throw new Error(`Tomt svar fra SSB for klassifikasjon ${id}.`);
    return { klassifikasjon: id, endringer, koder };
  };
  return {
    kilde: "Statistisk sentralbyrå (SSB), Klass: Standard for kommuneinndeling (131, https://www.ssb.no/klass/klassifikasjoner/131) og Standard for fylkesinndeling (104, https://www.ssb.no/klass/klassifikasjoner/104), hentet fra https://data.ssb.no/api/klass/v1",
    lisens: "CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. Bearbeidet: kun kode, navn og datoer er tatt med.",
    hentet: today,
    kommune: await level(CLASSIFICATION.kommune),
    fylke: await level(CLASSIFICATION.fylke),
  };
}

export function saveSnapshot(snapshot: Snapshot, path: string | URL): void {
  // One change or code per line keeps git diffs readable when the snapshot is refreshed.
  const rows = (xs: unknown[]) => "[\n" + xs.map((x) => "    " + JSON.stringify(x)).join(",\n") + "\n  ]";
  const lvl = (d: LevelData) =>
    `{\n  "klassifikasjon": ${d.klassifikasjon},\n  "endringer": ${rows(d.endringer)},\n  "koder": ${rows(d.koder)}\n}`;
  const head = { kilde: snapshot.kilde, lisens: snapshot.lisens, hentet: snapshot.hentet };
  const text = JSON.stringify(head, null, 2).slice(0, -2) + `,\n"kommune": ${lvl(snapshot.kommune)},\n"fylke": ${lvl(snapshot.fylke)}\n}\n`;
  JSON.parse(text); // guard: never write a file we cannot read back
  writeFileSync(path, text);
}
