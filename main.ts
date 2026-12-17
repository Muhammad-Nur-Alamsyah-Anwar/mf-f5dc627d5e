import fs from 'node:fs';
import path from 'node:path';

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const NEEDS_QUOTE = /[",\n\r]/;

function csv(s: string): string {
  if (!NEEDS_QUOTE.test(s)) return s;
  return '"' + s.replaceAll('"', '""') + '"';
}

function cellText(v: unknown): string {
  if (v === null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  return JSON.stringify(v);
}

function isNestedObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function flatten(obj: Record<string, unknown>, prefix: string, out: string[]): void {
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const name = prefix === '' ? k : prefix + '.' + k;
    const v = obj[k];
    if (isNestedObject(v)) {
      flatten(v, name, out);
    } else {
      out.push(name, cellText(v));
    }
  }
}

const files = fs.readdirSync(inputDir);
let inName: string | undefined;
for (let i = 0; i < files.length; i++) {
  if (files[i].endsWith('.in')) {
    inName = files[i];
    break;
  }
}
if (inName === undefined) throw new Error('no .in file in ' + inputDir);
const id = inName.slice(0, -3);
const rows = JSON.parse(fs.readFileSync(path.join(inputDir, inName), 'utf8')) as Record<string, unknown>[];

const columns: string[] = [];
const colIndex = new Map<string, number>();
const flatRows: string[][] = new Array(rows.length);

for (let r = 0; r < rows.length; r++) {
  const flat: string[] = [];
  flatten(rows[r], '', flat);
  flatRows[r] = flat;
  for (let i = 0; i < flat.length; i += 2) {
    const name = flat[i];
    if (!colIndex.has(name)) {
      colIndex.set(name, columns.length);
      columns.push(name);
    }
  }
}

columns.sort();
const colCount = columns.length;
for (let i = 0; i < colCount; i++) colIndex.set(columns[i], i);

const lines: string[] = new Array(rows.length + 1);
lines[0] = columns.map(csv).join(',');
for (let r = 0; r < rows.length; r++) {
  const flat = flatRows[r];
  const cells: string[] = new Array(colCount);
  for (let i = 0; i < flat.length; i += 2) {
    cells[colIndex.get(flat[i])!] = csv(flat[i + 1]);
  }
  lines[r + 1] = cells.join(',');
}

fs.writeFileSync(path.join(outputDir, id + '.out'), lines.join('\n') + '\n', 'utf8');
