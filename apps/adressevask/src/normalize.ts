/** Lower case, accents removed (é -> e) but æ, ø, å kept, the old spelling "aa" read as "å", punctuation as space. */
export function normalizeText(s: string): string {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/aa/g, "å")
    .replace(/å/g, "\u0001") // NFD would split å into a + ring; keep it whole
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\u0001/g, "å")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * A key for a street name that ignores the usual spelling variants:
 * Storgata / Storgaten / Storgate / Storgt. and Kirkeveien / Kirkevegen / Kirkevn. give the same key,
 * and "Kongens gate" equals "Kongensgate".
 */
export function streetKey(name: string): string {
  const expanded = name
    .toLowerCase()
    .replace(/(\p{L})(?:gt|g)\./gu, "$1gate ")
    .replace(/(\p{L})(?:vn|v)\./gu, "$1vei ");
  return normalizeText(expanded)
    .split(" ")
    .map((w) =>
      w === "g" ? "gate" : w === "v" ? "vei" : w.replace(/(gata|gaten|gate|gt)$/, "gate").replace(/(veien|vegen|vei|veg|vn)$/, "vei"),
    )
    .join("");
}

/** Levenshtein distance as a similarity from 0 (nothing alike) to 1 (equal). */
export function similarity(a: string, b: string): number {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return 1 - prev[b.length] / Math.max(a.length, b.length);
}

export interface ParsedQuery {
  raw: string;
  postBox: boolean;
  street?: string;
  nummer?: string;
  bokstav?: string;
  gnr?: string;
  bnr?: string;
  fnr?: string;
  postnummer?: string;
  /** Other words: poststed, kommune, address supplement name or district, normalized, one entry per part. */
  places: string[];
}

const STREET_NUMBER = /^((?:\d{1,2}\.\s?)?\D*?\p{L}\D*?)\s+(\d{1,4})\s?(\p{L})?(?![\p{L}\d])\s*(.*)$/u;
const MATRIKKEL = /(?:gnr\.?\s*)?(\d{1,5})\s*(?:\/|\s+bnr\.?)\s*(\d{1,5})(?:\s*\/\s*(\d{1,5}))?/i;
const POST_BOX = /\b(postboks|post boks|pb|boks|p\.?\s?o\.?\s?box)\b/i;
const UNIT_NUMBER = /\b[hulk]\d{4}\b/gi; // bruksenhetsnummer such as H0101

/** Split a free-text address ("Storgt. 1B, 2609 Lillehammer") into its parts. */
export function parseQuery(raw: string): ParsedQuery {
  const q: ParsedQuery = { raw, postBox: POST_BOX.test(raw), places: [] };
  const rest: string[] = [];
  const parts = raw.replace(UNIT_NUMBER, " ").split(/[,;\n]/).map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    const mat = q.street || q.gnr ? null : MATRIKKEL.exec(part);
    const m = q.street || q.gnr || mat ? null : STREET_NUMBER.exec(part);
    if (m) {
      q.street = m[1].trim();
      q.nummer = String(Number(m[2]));
      q.bokstav = m[3]?.toLowerCase();
      if (m[4]) rest.push(m[4]);
    } else if (mat) {
      [q.gnr, q.bnr, q.fnr] = [mat[1], mat[2], mat[3]].map((x) => (x ? String(Number(x)) : undefined));
      rest.push(part.slice(0, mat.index) + " " + part.slice(mat.index + mat[0].length));
    } else {
      rest.push(part);
    }
  }
  for (const r of rest) {
    // A postnummer that lost its leading zero in a spreadsheet (150 for 0150) is padded back.
    const pn = /(?:^|\s)(\d{3,4})(?=\s|$)/.exec(r);
    if (pn && !q.postnummer) q.postnummer = pn[1].padStart(4, "0");
    const words = normalizeText(r.replace(/\d+/g, " ")).replace(/(^| )(norge|norway|noreg)( |$)/g, " ").trim();
    if (words) q.places.push(words);
  }
  return q;
}
