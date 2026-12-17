// End-to-end checks run in headless Chromium against dist/web served as https://appassets.androidplatform.net/.
// Covers: boot, zero external requests, Android back contract, build mode, manual checkout, save/load, language switch, pagehide save.
// usage: node tests/e2e/e2e.mjs [outDir]
import { launch, boot, sleep, root } from './lib.mjs';
import path from 'path'; import fs from 'fs';
const dir = path.join(root, 'dist/web');
const out = process.argv[2] || path.join(root, 'tests/e2e/out'); fs.mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, cond, extra) => { results.push({ name, pass: !!cond }); console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); };

const h = await launch(dir, { viewport: { width: 851, height: 393 } });
const { page } = h;
const ev = (f, a) => page.evaluate(f, a);
await boot(h, 'fa');
ok('boots (window.__booted)', await ev(() => window.__booted === true));
ok('html lang/dir = fa/rtl', await ev(() => document.documentElement.lang === 'fa' && document.documentElement.dir === 'rtl'));

// ---- back button contract in the menu
ok('menu: back -> exit', (await ev(() => window.__ic.back())) === 'exit');
await page.click('[data-m=new]'); await sleep(250);
ok('menu dialog: back -> menu', (await ev(() => window.__ic.back())) === 'menu');
ok('menu dialog closed, back -> exit', (await ev(() => window.__ic.back())) === 'exit');

// ---- start a game through the UI
await page.click('[data-m=new]'); await sleep(250); await page.click('[data-go]'); await sleep(1800);
ok('game started', await ev(() => !!window.__ms.G.S && window.__ms.G.S.day === 1));
ok('in game: back -> game (pause menu opens)', (await ev(() => window.__ic.back())) === 'game');
ok('pause modal is open', await ev(() => !!document.querySelector('#modals .modal')));
ok('back closes pause -> menu', (await ev(() => window.__ic.back())) === 'menu');
await ev(() => window.__ms.UI.openPanel('orders')); await sleep(250);
ok('panel: back -> menu', (await ev(() => window.__ic.back())) === 'menu');
ok('no modal left', await ev(() => !document.querySelector('#modals .modal')));
// game time must be paused while a modal is open
await ev(() => window.__ms.UI.openPanel('finance')); await sleep(200);
const m0 = await ev(() => window.__ms.G.S.minute); await sleep(1500);
const m1 = await ev(() => window.__ms.G.S.minute);
ok('time paused while a panel is open', m0 === m1, { m0, m1 });
await ev(() => window.__ic.back()); await sleep(200);

// ---- build mode
const eq0 = await ev(() => window.__ms.G.S.store.eq.length); const money0 = await ev(() => window.__ms.G.S.money);
await ev(() => window.__ms.UI.startBuild('plant')); await sleep(300);
ok('build mode active + bar visible', await ev(() => window.__ms.BUILD.active && !!document.querySelector('#build-bar [data-b=ok]')));
ok('build: back -> game and leaves build mode', (await ev(() => window.__ic.back())) === 'game' && !(await ev(() => window.__ms.BUILD.active)));
await ev(() => window.__ms.UI.startBuild('plant')); await sleep(300);
await page.click('#build-bar [data-b=rot]'); await page.click('#build-bar [data-b=ok]'); await sleep(400);
const eq1 = await ev(() => window.__ms.G.S.store.eq.length); const money1 = await ev(() => window.__ms.G.S.money);
ok('placing equipment adds it and charges money', eq1 === eq0 + 1 && money1 < money0, { eq0, eq1, money0, money1 });
await ev(() => window.__ms.UI.closeAllPanels && window.__ms.UI.closeAllPanels());
await ev(() => { if (window.__ms.BUILD.active) window.__ic.back(); });
await page.screenshot({ path: path.join(out, 'e2e-build.png') });

// ---- stock shelves, then serve a customer manually
await ev(() => { window.__ms.G.S.settings.autoCheckout = false; });
await ev(() => window.__ms.UI.openPanel('shelves')); await sleep(300);
await page.click('[data-act=all]'); await sleep(300);
await ev(() => window.__ic.back()); await sleep(200);
await ev(() => { window.__ms.G.S.speed = 4; });
const regUid = await ev(() => { const e = window.__ms.G.S.store.eq.find((x) => x.type === 'checkout_manual'); return e && e.uid; });
ok('a manual register exists', !!regUid, regUid);
let opened = false; const t0 = Date.now();
while (Date.now() - t0 < 120000 && !opened) {
  await ev((u) => window.__ms.UI.walkAndUse({ kind: 'register', uid: u }), regUid);
  await sleep(2500);
  opened = await ev(() => !!document.querySelector('#modals .checkout'));
}
ok('manual checkout opens when a customer waits', opened, { after_ms: Date.now() - t0 });
if (opened) {
  await page.screenshot({ path: path.join(out, 'e2e-checkout-scan.png') });
  const rev0 = await ev(() => window.__ms.G.S.ledger.today.revenue + 0);
  await page.click('.checkout [data-all]'); await sleep(200);
  await page.screenshot({ path: path.join(out, 'e2e-checkout-pay.png') });
  if (await page.$('.checkout [data-card]')) await page.click('.checkout [data-card]');
  else {
    // pay exact change by greedy denominations
    const due = await ev(() => { const kvs = Array.from(document.querySelectorAll('.checkout .co-pay .kv b')); return kvs[1].innerText; });
    void due;
    const dueNum = await ev(() => { const s = Array.from(document.querySelectorAll('.checkout .co-pay .kv b'))[1].innerText; return +s.replace(/[^\d۰-۹٠-٩]/g, '').replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); });
    let rest = dueNum;
    for (const d of [500, 200, 100, 50, 20, 10, 5, 1]) { while (rest >= d) { await page.click('.checkout [data-den="' + d + '"]'); rest -= d; } }
    await page.click('.checkout [data-give]');
  }
  await sleep(500);
  const rev1 = await ev(() => window.__ms.G.S.ledger.today.revenue + 0);
  ok('checkout completed and revenue booked', rev1 > rev0 && !(await ev(() => !!document.querySelector('#modals .checkout'))), { rev0, rev1 });
}

// ---- save / load / pagehide
await ev(() => window.__ms.G.S.speed = 1);
const snap = await ev(() => { const S = window.__ms.G.S; return { money: Math.round(S.money), day: S.day, eq: S.store.eq.length }; });
await ev(() => { window.dispatchEvent(new Event('pagehide')); });
const saved = await ev(() => Object.keys(localStorage).filter((k) => /^mysm_/.test(k)));
ok('pagehide writes a save to localStorage', saved.some((k) => /slot/.test(k) || /save/.test(k)), saved);
await ev(() => window.__ms.UI.toMenu()); await sleep(500);
ok('back to menu: in menu, no game state', await ev(() => !window.__ms.G.S));
ok('menu again: back -> exit', (await ev(() => window.__ic.back())) === 'exit');
await page.click('[data-m=load]'); await sleep(300);
await page.screenshot({ path: path.join(out, 'e2e-load.png') });
await ev(() => window.__ms.UI.loadSlot(1)); await sleep(800);
const snap2 = await ev(() => { const S = window.__ms.G.S; return S ? { money: Math.round(S.money), day: S.day, eq: S.store.eq.length } : null; });
ok('save/load round-trip restores state', snap2 && snap2.eq === snap.eq && snap2.day === snap.day && Math.abs(snap2.money - snap.money) < 400, { snap, snap2 });

// corrupt the main save: the backup must still load
await ev(() => window.__ms.UI.toMenu());
const keys = await ev(() => Object.keys(localStorage).filter((k) => /^mysm_/.test(k)));
await ev(() => { const k = Object.keys(localStorage).find((x) => /^mysm_.*1$/.test(x) && !/_bak|_tmp/.test(x)); if (k) localStorage.setItem(k, '{broken json'); });
await ev(() => window.__ms.UI.loadSlot(1)); await sleep(600);
ok('corrupted main save is recovered from the backup slot', await ev(() => !!window.__ms.G.S && window.__ms.G.S.store.eq.length > 0), keys);

// ---- language switch (through the real menu button)
await ev(() => window.__ms.UI.toMenu()); await sleep(300);
await page.click('[data-m=lang]'); await sleep(400);
ok('English: html lang/dir = en/ltr', await ev(() => document.documentElement.lang === 'en' && document.documentElement.dir === 'ltr'));
ok('English main menu text', await ev(() => /New game/i.test(document.querySelector('#menu').innerText)));
ok('language persisted in profile', await ev(() => JSON.parse(localStorage.getItem('mysm_profile')).lang === 'en'));
await page.screenshot({ path: path.join(out, 'e2e-menu-en.png') });
await page.click('[data-m=lang]'); await sleep(300);
ok('switching back to Persian works', await ev(() => document.documentElement.dir === 'rtl'));

ok('no JS errors', h.errors.length === 0, h.errors.slice(0, 5));
ok('no external network requests', h.external.length === 0, h.external.slice(0, 5));
const fail = results.filter((r) => !r.pass);
console.log('\n' + (results.length - fail.length) + '/' + results.length + ' checks passed');
await h.close();
process.exit(fail.length ? 1 : 0);
