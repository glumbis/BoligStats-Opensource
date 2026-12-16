import { createWriteStream } from "node:fs";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { once } from "node:events";
import { pipeline } from "node:stream/promises";
import { addressToLine, CREDIT, META_FILE, officialRowToAddress, REGISTER_FILE, type RegisterMeta } from "./register.js";
import { openZipEntry } from "./zip.js";

/** Kartverket's dataset "Matrikkelen - Adresse" in Geonorge's download API. */
export const DATASET_UUID = "f7df7a18-b30f-4745-bd64-d0863812350c";
const API = "https://nedlasting.geonorge.no/api";

interface Area {
  code: string;
  type: string;
  name: string;
}

/**
 * Download the address register for the given areas ("0000" = all of Norway, or kommune or fylke numbers)
 * as CSV from Geonorge, and write a compact copy to dataDir.
 */
export async function downloadRegister(
  areaCodes: string[],
  dataDir: string,
  log: (msg: string) => void = () => {},
): Promise<RegisterMeta> {
  const known: Area[] = await getJson(`${API}/codelists/area/${DATASET_UUID}`);
  const areas = areaCodes.map((code) => {
    const a = known.find((k) => k.code === code);
    if (!a) throw new Error(`Ukjent område «${code}». Bruk 0000 for hele landet, et kommunenummer (0301) eller et fylkesnummer (03).`);
    return { code: a.code, type: a.type, name: a.name };
  });
  const order = await getJson(`${API}/order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "",
      orderLines: [{ metadataUuid: DATASET_UUID, areas, projections: [{ code: "4258" }], formats: [{ name: "CSV" }] }],
    }),
  });
  const files: { downloadUrl: string; name: string; status: string }[] = order.files ?? [];
  if (!files.length) throw new Error("Geonorge leverte ingen filer for bestillingen.");

  await mkdir(dataDir, { recursive: true });
  const tmp = join(dataDir, `${REGISTER_FILE}.tmp`);
  const out = createWriteStream(tmp, "utf8");
  let antall = 0;
  let datauttak = "";
  for (const f of files) {
    if (f.status !== "ReadyForDownload") throw new Error(`Filen ${f.name} er ikke klar hos Geonorge (${f.status}). Prøv igjen senere.`);
    const zip = join(dataDir, f.name);
    log(`Laster ned ${f.name} …`);
    const res = await fetch(f.downloadUrl);
    if (!res.ok || !res.body) throw new Error(`Nedlasting av ${f.name} feilet: HTTP ${res.status}.`);
    await pipeline(Readable.fromWeb(res.body as import("node:stream/web").ReadableStream), createWriteStream(zip));
    log(`Pakker ut og leser ${f.name} …`);
    const lines = createInterface({ input: await openZipEntry(zip, ".csv"), crlfDelay: Infinity });
    let header: string[] | undefined;
    for await (const line of lines) {
      if (!line) continue;
      // shortcut: Kartverket's CSV has no quoted fields (checked 2026-12-16); a plain split is enough.
      const cells = line.split(";");
      if (!header) {
        header = cells.map((h) => h.replace(/^﻿/, ""));
        if (!header.includes("adressenavn") || !header.includes("Nord")) throw new Error(`Ukjent filformat i ${f.name}.`);
        continue;
      }
      const row = Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ""]));
      datauttak ||= row.datauttaksdato ?? "";
      if (!out.write(addressToLine(officialRowToAddress(row)) + "\n")) await once(out, "drain");
      antall++;
    }
    await rm(zip);
  }
  out.end();
  await once(out, "finish");
  if (!antall) throw new Error("Filene fra Geonorge inneholdt ingen adresser.");
  await rename(tmp, join(dataDir, REGISTER_FILE));
  const meta: RegisterMeta = {
    kilde: CREDIT,
    hentet: new Date().toISOString().slice(0, 10),
    datauttak,
    omrader: areas.map((a) => `${a.code} ${a.name}`),
    antall,
  };
  await writeFile(join(dataDir, META_FILE), JSON.stringify(meta, null, 2) + "\n");
  return meta;
}

async function getJson(url: string, init?: RequestInit) {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`Geonorge svarte HTTP ${res.status} på ${url}.`);
  return res.json();
}
