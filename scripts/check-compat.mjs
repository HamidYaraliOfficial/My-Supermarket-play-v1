// Compatibility gate for old Android WebView (Chrome 61+ era): JS syntax level via es-check + CSS feature scan.
// usage: node scripts/check-compat.mjs [dist/web]
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.resolve(root, process.argv[2] || 'dist/web');
let bad = 0;
const fail = (m) => { bad++; console.log('FAIL ' + m); };
const pass = (m) => console.log('PASS ' + m);
const esc = (lvl, f) => { try { execFileSync('npx', ['es-check', lvl, f], { cwd: root, stdio: 'pipe' }); pass(`es-check ${lvl}: ${path.relative(root, f)}`); } catch (e) { fail(`es-check ${lvl}: ${path.relative(root, f)}\n` + String(e.stdout || e.message).split('\n').slice(0, 6).join('\n')); } };
esc('es2017', path.join(dist, 'game.js'));
esc('es5', path.join(dist, 'boot.js'));
// CSS features that older WebViews ignore or that break layouts when unsupported.
const css = fs.readFileSync(path.join(dist, 'css/app.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [
  ['flex/grid "gap" (Chrome<84 for flex)', /(^|[;{\s])(row-)?gap\s*:/g, (m, i) => !/display\s*:\s*grid/.test(css.slice(Math.max(0, css.lastIndexOf('{', i) - 200), i))],
  ['logical properties (margin-inline/padding-block/inset-*)', /(margin|padding|border)-(inline|block)(-start|-end)?\s*:|(^|[;{\s])inset(-inline|-block)?\s*:/g],
  ['min()/max()/clamp()', /\b(min|max|clamp)\(/g],
  ['aspect-ratio', /aspect-ratio\s*:/g],
  [':is()/:where()/:has()', /:(is|where|has)\(/g],
  ['CSS nesting / @layer / @container', /@(layer|container)\b/g],
];
for (const [name, re, filter] of rules) {
  const hits = []; let m; while ((m = re.exec(css))) { if (!filter || filter(m, m.index)) hits.push(css.slice(Math.max(0, m.index - 30), m.index + 40).replace(/\s+/g, ' ')); }
  if (hits.length) fail(`CSS uses ${name}: ${hits.slice(0, 3).join(' || ')}`); else pass(`CSS free of ${name}`);
}
// every env(safe-area-*) must have a plain fallback declaration right before it
const envBad = []; css.split(/;|\{|\}/).forEach((d, i, a) => { if (/env\(safe-area/.test(d)) { const prop = d.split(':')[0].trim(); const prev = a.slice(Math.max(0, i - 3), i).join(';'); if (prop && prev.indexOf(prop) < 0) envBad.push(d.trim().slice(0, 60)); } });
if (envBad.length) fail('env(safe-area-*) without a preceding fallback: ' + envBad.slice(0, 3).join(' | ')); else pass('env(safe-area-*) always has a plain fallback first');
// no inline scripts/handlers (CSP) in index.html
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
if (/\son[a-z]+\s*=/.test(html) || /<script(?![^>]*\bsrc=)[^>]*>[^<]/.test(html)) fail('index.html has inline script or handler'); else pass('index.html has no inline script/handlers');
console.log(bad ? `\n${bad} problem(s)` : '\nall compatibility checks passed');
process.exit(bad ? 1 : 0);
