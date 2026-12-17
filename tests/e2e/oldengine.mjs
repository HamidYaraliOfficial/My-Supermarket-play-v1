// Old-engine simulation: removes JS APIs that Chrome/WebView 61-era engines lack, BEFORE boot.js runs,
// then boots the real build, starts a game, opens every panel and plays a little. Anything missing from boot.js's polyfills would throw here.
import { launch, boot, sleep, root } from './lib.mjs';
import path from 'path';
const h = await launch(path.join(root, 'dist/web'));
await h.ctx.addInitScript(() => {
  const del = (o, k) => { try { delete o[k]; } catch (e) { /* */ } try { if (o[k]) Object.defineProperty(o, k, { value: undefined, configurable: true }); } catch (e) { /* */ } };
  ['flat', 'flatMap', 'at', 'findLast', 'findLastIndex'].forEach((k) => del(Array.prototype, k));
  ['replaceAll', 'trimStart', 'trimEnd', 'at', 'matchAll'].forEach((k) => del(String.prototype, k));
  ['fromEntries'].forEach((k) => del(Object, k));
  ['allSettled', 'any'].forEach((k) => del(Promise, k));
  del(Promise.prototype, 'finally');
  ['structuredClone', 'queueMicrotask', 'ResizeObserver', 'requestIdleCallback', 'AbortController', 'BigInt'].forEach((k) => del(window, k));
  window.__removed = ['flat', 'flatMap', 'at', 'replaceAll', 'trimStart', 'fromEntries', 'finally', 'structuredClone'].filter((k) => !(Array.prototype[k] || String.prototype[k] || Object[k] || Promise.prototype[k] || window[k]));
});
await boot(h, 'en');
const rem = await h.page.evaluate(() => window.__removed);
console.log('APIs absent before boot.js:', rem.join(', '));
const ev = (f, a) => h.page.evaluate(f, a);
await h.page.click('[data-m=new]'); await sleep(250); await h.page.click('[data-go]'); await sleep(1500);
for (const p of ['orders', 'shelves', 'warehouse', 'products', 'build', 'staff', 'registers', 'marketing', 'finance', 'map', 'expand', 'decor', 'missions', 'shop', 'settings']) {
  await ev((n) => window.__ms.UI.openPanel(n), p); await sleep(150); await ev(() => window.__ic.back());
}
await ev(() => { window.__ms.G.S.speed = 4; }); await sleep(6000);
const st = await ev(() => ({ min: window.__ms.G.S.minute, day: window.__ms.G.S.day }));
console.log('played, state', st, 'errors', h.errors);
const okk = h.errors.length === 0 && rem.length >= 6 && !!st;
console.log(okk ? 'PASS old-engine simulation' : 'FAIL old-engine simulation');
await h.close(); process.exit(okk ? 0 : 1);
