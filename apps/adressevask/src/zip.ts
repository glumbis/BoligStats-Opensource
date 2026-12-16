import { createReadStream } from "node:fs";
import { open } from "node:fs/promises";
import type { Readable } from "node:stream";
import { createInflateRaw } from "node:zlib";

/**
 * Stream the first file in a zip archive whose name ends with `suffix`.
 * shortcut: reads plain zip only (no ZIP64, so files under 4 GB); Kartverket's national CSV is well under that.
 */
export async function openZipEntry(path: string, suffix: string): Promise<Readable> {
  const fh = await open(path, "r");
  try {
    const { size } = await fh.stat();
    const tailLen = Math.min(size, 65557);
    const tail = Buffer.alloc(tailLen);
    await fh.read(tail, 0, tailLen, size - tailLen);
    const eocd = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    if (eocd < 0) throw new Error(`${path} er ikke en zip-fil.`);
    const cdSize = tail.readUInt32LE(eocd + 12);
    const cdOffset = tail.readUInt32LE(eocd + 16);
    if (cdOffset === 0xffffffff) throw new Error("ZIP64-filer støttes ikke.");
    const cd = Buffer.alloc(cdSize);
    await fh.read(cd, 0, cdSize, cdOffset);
    for (let p = 0; p + 46 <= cd.length && cd.readUInt32LE(p) === 0x02014b50; ) {
      const method = cd.readUInt16LE(p + 10);
      const compSize = cd.readUInt32LE(p + 20);
      const nameLen = cd.readUInt16LE(p + 28);
      const skip = nameLen + cd.readUInt16LE(p + 30) + cd.readUInt16LE(p + 32);
      const local = cd.readUInt32LE(p + 42);
      const name = cd.toString("utf8", p + 46, p + 46 + nameLen);
      if (name.endsWith(suffix)) {
        const lh = Buffer.alloc(30);
        await fh.read(lh, 0, 30, local);
        const start = local + 30 + lh.readUInt16LE(26) + lh.readUInt16LE(28);
        const raw = createReadStream(path, { start, end: start + compSize - 1 });
        if (method === 0) return raw;
        if (method !== 8) throw new Error(`Ukjent komprimering (${method}) i ${name}.`);
        const inflate = createInflateRaw();
        raw.on("error", (e) => inflate.destroy(e));
        return raw.pipe(inflate);
      }
      p += 46 + skip;
    }
    throw new Error(`Fant ingen fil som slutter på ${suffix} i ${path}.`);
  } finally {
    await fh.close();
  }
}
