// Writes the index README.md of tools/, apps/, papers/, stories/local/ and stories/short/ from each piece's front
// matter. Run after adding a piece: `node scripts/indexes.mjs`. With `--check` it changes nothing and fails if an
// index is out of date (CI runs this).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');

const SECTIONS = [
  { dir: 'tools', folders: true, title: 'Tools', intro: 'Free web tools. Everything runs in your browser; nothing you type is sent anywhere. Code under MIT.' },
  { dir: 'apps', folders: true, title: 'Apps', intro: 'Free software to install or run, each with its own install and test steps. Code under MIT.' },
  { dir: 'papers', folders: true, title: 'Papers', intro: 'Long, in-depth papers with every source linked. Free to republish under CC BY 4.0 with the credit "Kilde: BoligStats".' },
  { dir: 'stories/local', folders: false, title: 'Local stories', intro: 'Stories about one place in Oslo and Akershus, built on public data. Local papers may print them as they are under CC BY 4.0 with the credit "Kilde: BoligStats".' },
  { dir: 'stories/short', folders: false, title: 'Short stories', intro: 'Short reads and explainers. Free to republish under CC BY 4.0 with the credit "Kilde: BoligStats".' },
];

/** The simple `key: value` lines of a file's front matter. */
function frontMatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2].trim().replace(/^(["'])(.*)\1$/, '$2');
  }
  return fm;
}

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|');

function pieces(section) {
  const base = path.join(ROOT, section.dir);
  const names = fs.readdirSync(base).sort();
  const out = [];
  for (const name of names) {
    const full = path.join(base, name);
    const isDir = fs.statSync(full).isDirectory();
    if (section.folders !== isDir) continue;
    if (!isDir && (!name.endsWith('.md') || name === 'README.md')) continue;
    const file = isDir ? path.join(full, 'README.md') : full;
    const fm = fs.existsSync(file) ? frontMatter(fs.readFileSync(file, 'utf8')) : null;
    if (!fm || !fm.title) throw new Error(`${path.relative(ROOT, file)}: missing front matter with a title`);
    out.push({ link: isDir ? `${name}/` : name, ...fm });
  }
  return out;
}

function render(section) {
  const rows = pieces(section).map((p) => `| [${cell(p.title)}](${p.link}) | ${cell(p.description)} | ${cell(p.lang)} |`);
  return `# ${section.title}\n\n${section.intro}\n\n| Title | What you get | Language |\n|---|---|---|\n${rows.join('\n')}\n\n` +
    `This list is written by \`node scripts/indexes.mjs\` from each piece's front matter. How to add a piece: [CONTRIBUTING.md](${'../'.repeat(section.dir.split('/').length)}CONTRIBUTING.md).\n`;
}

let stale = 0;
for (const section of SECTIONS) {
  const file = path.join(ROOT, section.dir, 'README.md');
  const next = render(section);
  const now = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (now === next) continue;
  if (check) { console.error(`out of date: ${section.dir}/README.md`); stale++; }
  else { fs.writeFileSync(file, next); console.log(`wrote ${section.dir}/README.md`); }
}
if (stale) { console.error('Run: node scripts/indexes.mjs'); process.exit(1); }
