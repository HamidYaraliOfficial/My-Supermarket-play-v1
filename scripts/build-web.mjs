// Bundles the game into dist/web (index.html, boot.js, game.js, css, fonts, icons).
// Usage: node scripts/build-web.mjs [--mon=off|test|native] [--out=dist/web] [--sourcemap]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import * as esbuild from 'esbuild';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.split('=')[1] : d; };
const mon = arg('mon', 'off'); if (!['off', 'test', 'native'].includes(mon)) throw new Error('--mon must be off|test|native');
const out = path.resolve(root, arg('out', 'dist/web'));
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const res = await esbuild.build({
  entryPoints: [path.join(root, 'src/main.js')], bundle: true, format: 'iife', minify: true, target: ['chrome61', 'es2017'], legalComments: 'none',
  outfile: path.join(out, 'game.js'), define: { __MS_MONETIZATION__: JSON.stringify(mon) }, sourcemap: process.argv.includes('--sourcemap'), logLevel: 'warning', metafile: true,
});
const cp = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); };
const copyDir = (from, to) => { fs.mkdirSync(to, { recursive: true }); for (const e of fs.readdirSync(from, { withFileTypes: true })) { const a = path.join(from, e.name), b = path.join(to, e.name); if (e.isDirectory()) copyDir(a, b); else cp(a, b); } };
const sub = (s) => s.replace(/__VERSION__/g, pkg.version + (mon === 'test' ? '-test' : ''));
fs.writeFileSync(path.join(out, 'index.html'), sub(fs.readFileSync(path.join(root, 'web/index.html'), 'utf8')));
fs.writeFileSync(path.join(out, 'boot.js'), sub(fs.readFileSync(path.join(root, 'web/boot.js'), 'utf8')));
copyDir(path.join(root, 'web/css'), path.join(out, 'css'));
copyDir(path.join(root, 'web/fonts'), path.join(out, 'fonts'));
copyDir(path.join(root, 'web/icons'), path.join(out, 'icons'));
const size = fs.statSync(path.join(out, 'game.js')).size;
console.log(`web build OK: mon=${mon} version=${pkg.version} game.js=${(size / 1024).toFixed(0)} KB -> ${path.relative(root, out)}`);
