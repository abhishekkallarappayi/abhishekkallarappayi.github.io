// Internal link and anchor checker for the built site. External links are listed, not fetched.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
const root = process.argv[2] || 'dist';
const base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/');
const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') && files.push(p); } })(root);
const ids = new Map();
for (const f of files) ids.set(f, new Set([...readFileSync(f, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
const bad = [], external = new Set();
for (const f of files) {
  const html = readFileSync(f, 'utf8');
  for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    let u = m[1].replace(/&amp;/g, '&');
    if (/^(mailto:|tel:|data:|javascript:)/.test(u)) continue;
    if (/^https?:/.test(u)) { external.add(u); continue; }
    if (u.startsWith('#')) { if (u.length > 1 && !ids.get(f).has(decodeURIComponent(u.slice(1)))) bad.push(`${relative(root, f)}: missing anchor ${u}`); continue; }
    if (!u.startsWith(base)) { bad.push(`${relative(root, f)}: link outside base ${u}`); continue; }
    const [path, hash] = u.slice(base.length).split('#');
    const clean = path.split('?')[0];
    let target = join(root, clean);
    if (clean === '' || clean.endsWith('/')) target = join(target, 'index.html');
    if (!existsSync(target)) { bad.push(`${relative(root, f)}: broken ${u}`); continue; }
    if (hash && target.endsWith('.html') && !ids.get(target)?.has(hash)) bad.push(`${relative(root, f)}: missing anchor ${u}`);
  }
}
console.log(`Checked ${files.length} pages. Broken internal links or anchors: ${bad.length}. External links (not fetched): ${external.size}.`);
bad.forEach((b) => console.log('  ' + b));
if (process.argv.includes('--list-external')) [...external].sort().forEach((u) => console.log('  ext ' + u));
process.exitCode = bad.length ? 1 : 0;
