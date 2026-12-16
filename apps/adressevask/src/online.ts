import { matchAddress, type MatchResult } from "./match.js";
import { parseQuery } from "./normalize.js";
import { Register, type Address } from "./register.js";

/** Kartverket's open address API: no key, but not meant for whole datasets. */
export const ADDRESS_API = "https://ws.geonorge.no/adresser/v1/sok";

/** Most rows --nett will look up, so big files go through the downloaded register instead. */
export const ONLINE_LIMIT = 1000;

interface ApiAddress {
  adresseid: string;
  objtype: string;
  adressetekst: string;
  adressetilleggsnavn: string | null;
  adressenavn: string;
  nummer: number | null;
  bokstav: string;
  postnummer: string;
  poststed: string;
  kommunenummer: string;
  kommunenavn: string;
  gardsnummer: number;
  bruksnummer: number;
  festenummer: number;
  undernummer: number | null;
  representasjonspunkt: { lat: number; lon: number };
}

const str = (v: unknown) => (v === null || v === undefined || v === 0 ? "" : String(v));

function fromApi(a: ApiAddress): Address {
  return {
    adresseId: a.adresseid,
    adressetype: a.objtype === "Matrikkeladresse" ? "matrikkeladresse" : "vegadresse",
    adressetekst: a.adressetekst,
    adressetilleggsnavn: a.adressetilleggsnavn ?? "",
    adressenavn: a.adressenavn ?? "",
    nummer: str(a.nummer),
    bokstav: a.bokstav ?? "",
    postnummer: a.postnummer,
    poststed: a.poststed,
    kommunenummer: a.kommunenummer,
    kommunenavn: a.kommunenavn,
    gardsnummer: str(a.gardsnummer),
    bruksnummer: str(a.bruksnummer),
    festenummer: str(a.festenummer),
    undernummer: str(a.undernummer),
    lat: a.representasjonspunkt.lat,
    lon: a.representasjonspunkt.lon,
  };
}

async function search(params: Record<string, string>): Promise<Address[]> {
  const url = `${ADDRESS_API}?${new URLSearchParams({ ...params, treffPerSide: "100", utkoordsys: "4258" })}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Kartverkets adresse-API svarte HTTP ${res.status}.`);
  const body = (await res.json()) as { adresser: ApiAddress[] };
  return body.adresser.map(fromApi);
}

/**
 * Online mode: ask Kartverket's address API for candidates, then score them with the same rules as offline.
 * Only the address text of the row is sent.
 */
export async function matchOnline(raw: string): Promise<MatchResult> {
  const q = parseQuery(raw);
  if (q.postBox || (!q.street && !q.gnr)) return matchAddress(raw, new Register());
  const params: Record<string, string> = q.gnr
    ? { gardsnummer: q.gnr, bruksnummer: q.bnr!, objtype: "Matrikkeladresse" }
    : { sok: `${q.street} ${q.nummer}${q.bokstav ?? ""}`, fuzzy: "true" };
  let cands = await search(q.places.length && !q.gnr ? { ...params, sok: `${params.sok} ${q.places[0]}` } : params);
  if (!cands.length && q.places.length && !q.gnr) cands = await search(params);
  return matchAddress(raw, new Register(cands));
}
