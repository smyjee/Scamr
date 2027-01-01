// Reports gzipped sizes of the built JS and enforces the 60 KB budget for the
// initial JS: the scripts referenced by index.html. The analysis engine chunk
// (src/app.ts, with the bundled Public Suffix List and scam rules) is loaded
// when the browser is idle or the message box is focused, and is reported separately.
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const BUDGET = 60 * 1024;
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const assets = readdirSync(`${dist}assets`);
const html = readFileSync(`${dist}index.html`, 'utf8');

let initial = 0;
const rows = [];
for (const file of assets.filter((f) => /\.(js|css)$/.test(f))) {
  const buf = readFileSync(`${dist}assets/${file}`);
  const gz = gzipSync(buf, { level: 9 }).length;
  const deferred = file.endsWith('.js') && !html.includes(file);
  if (file.endsWith('.js') && !deferred) initial += gz;
  rows.push({ file, raw: buf.length, gzip: gz, loading: deferred ? 'deferred' : 'initial' });
}
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
for (const r of rows) console.log(`${r.loading.padEnd(8)} ${r.file.padEnd(32)} ${kb(r.raw).padStart(9)} raw  ${kb(r.gzip).padStart(8)} gzip`);
const deferred = rows.filter((r) => r.loading === 'deferred').reduce((a, r) => a + r.gzip, 0);
console.log(`\nInitial JS (gzip): ${kb(initial)} / budget ${kb(BUDGET)}`);
console.log(`Initial + deferred engine (gzip): ${kb(initial + deferred)}`);
if (initial > BUDGET) {
  console.error('Initial JS is over budget.');
  process.exit(1);
}
