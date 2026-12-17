// Starts a game through the real UI, opens every panel, and reports JS errors and suspicious text (undefined/NaN/[object]).
import { launch, boot, sleep, root } from './lib.mjs';
import path from 'path'; import fs from 'fs';
const dir = path.join(root, 'dist/web');
const out = process.argv[2] || path.join(root, 'tests/e2e/out'); fs.mkdirSync(out, { recursive: true });
const lang = process.argv[3] || 'fa';
const vp = (process.argv[4] || '851x393').split('x').map(Number);
const h = await launch(dir, { viewport: { width: vp[0], height: vp[1] } });
const { page } = h;
await boot(h, lang);
const bad = [];
const scan = async (tag) => {
  const t = await page.evaluate(() => { const m = document.querySelectorAll('#modals .mbody,#hud,#menu'); return Array.from(m).map((e) => e.innerText).join('\n'); });
  for (const w of ['undefined', 'NaN', '[object', 'null']) if (t.indexOf(w) >= 0) bad.push(tag + ': contains "' + w + '" -> ' + t.split('\n').filter((l) => l.indexOf(w) >= 0).slice(0, 2).join(' | '));
};
await page.click('[data-m=new]'); await sleep(300);
await page.screenshot({ path: path.join(out, '01-newgame.png') });
await page.click('[data-go]'); await sleep(2500);
await page.screenshot({ path: path.join(out, '02-hud.png') });
await scan('hud');
const panels = ['orders', 'shelves', 'warehouse', 'products', 'build', 'staff', 'registers', 'marketing', 'finance', 'map', 'expand', 'decor', 'missions', 'shop'];
let i = 3;
for (const p of panels) {
  await page.evaluate((n) => window.__ms.UI.openPanel(n), p); await sleep(350);
  await scan(p);
  await page.screenshot({ path: path.join(out, String(i++).padStart(2, '0') + '-' + p + '.png') });
  await page.evaluate(() => { const c = document.querySelector('.mclose'); if (c) c.click(); }); await sleep(120);
}
console.log('errors:', JSON.stringify(h.errors.slice(0, 8), null, 1));
console.log('suspicious:', JSON.stringify(bad, null, 1));
console.log('external requests:', h.external.length);
await h.close();
