/** Small RFC 4180 CSV reader and writer: quotes, "" escapes, line breaks inside quotes, BOM. */

export interface Table {
  rows: string[][];
  delimiter: string;
  bom: boolean;
}

/** Picks ; , or tab by what occurs most in the first line (outside quotes). Norwegian files often use ;. */
export function detectDelimiter(text: string): string {
  const counts: Record<string, number> = { ";": 0, ",": 0, "\t": 0 };
  let quoted = false;
  for (const ch of text) {
    if (ch === '"') quoted = !quoted;
    else if (!quoted && (ch === "\n" || ch === "\r")) break;
    else if (!quoted && ch in counts) counts[ch]++;
  }
  const [best, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return n > 0 ? best : ",";
}

export function parseCsv(input: string, delimiter?: string): Table {
  const bom = input.startsWith("\uFEFF");
  const text = bom ? input.slice(1) : input;
  const d = delimiter ?? detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field === "") quoted = true;
    else if (ch === d) { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += ch;
  }
  if (quoted) throw new Error("CSV-filen har et anførselstegn som aldri lukkes.");
  if (field !== "" || row.length > 0) { row.push(field); rows.push(row); }
  // Blank lines (often at the end of a file) are not rows.
  return { rows: rows.filter((r) => r.length > 1 || r[0] !== ""), delimiter: d, bom };
}

export function stringifyCsv(table: Table): string {
  const cell = (v: string) => (/["\r\n]/.test(v) || v.includes(table.delimiter) ? `"${v.replaceAll('"', '""')}"` : v);
  return (table.bom ? "\uFEFF" : "") + table.rows.map((r) => r.map(cell).join(table.delimiter)).join("\r\n") + "\r\n";
}
