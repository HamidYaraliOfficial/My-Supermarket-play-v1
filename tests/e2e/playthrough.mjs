// Plays the real game through the UI: order goods, wait for the truck, unload, stock shelves, serve customers, build something.
import { launch, boot, sleep, root } from './lib.mjs';
import path from 'path'; import fs from 'fs';
const dir = path.join(root, 'dist/web');
const out = process.argv[2] || path.join(root, 'tests/e2e/out'); fs.mkdirSync(out, { recursive: true });
const h = await launch(dir);
const { page } = h;
await boot(h, 'en');
const ev = (f, a) => page.evaluate(f, a);
const log = (...a) => console.log(...a);
await page.click('[data-m=new]'); await page.click('[data-go]'); await sleep(1500);
const snap = () => ev(() => { const S = window.__ms.G.S; return { day: S.day, min: Math.round(S.minute), money: Math.round(S.money), served: S.stats.served, cust: S.stats.customers, orders: S.orders.map((o) => o.status).join(','), lvl: S.level, rev: Math.round(S.ledger.today.revenue), rep: Math.round(S.reputation) }; });
log('start', await snap());
// order through the UI
await ev(() => window.__ms.UI.openPanel('orders')); await sleep(400);
for (let i = 0; i < 5; i++) { await page.click('#olist .qty button[data-a$="|10"] >> nth=' + i); }
await page.screenshot({ path: path.join(out, 'pt-1-cart.png') });
await page.click('[data-act=place]'); await sleep(400);
log('after order', await snap(), h.errors.slice(0, 3));
await ev(() => document.querySelector('.mclose').click());
await ev(() => { window.__ms.G.S.speed = 4; });
let t0 = Date.now();
while (Date.now() - t0 < 90000) { const s = await snap(); if (/arrived|unloading/.test(s.orders)) break; await sleep(1000); }
log('truck', await snap());
await ev(() => window.__ms.UI.walkAndUse({ kind: 'dock' }));
t0 = Date.now();
while (Date.now() - t0 < 60000) { const s = await snap(); if (/done/.test(s.orders)) break; await sleep(1000); }
log('unloaded', await snap());
await page.screenshot({ path: path.join(out, 'pt-2-unloaded.png') });
await ev(() => window.__ms.UI.openPanel('shelves')); await sleep(300);
await page.click('[data-act=all]'); await sleep(300);
await page.screenshot({ path: path.join(out, 'pt-3-shelves.png') });
await ev(() => document.querySelector('.mclose').click());
await sleep(25000);
log('after 25s', await snap());
await page.screenshot({ path: path.join(out, 'pt-4-running.png') });
log('errors', h.errors);
await h.close();
