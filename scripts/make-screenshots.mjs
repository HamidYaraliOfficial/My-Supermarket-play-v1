// Real screenshots (1600x900 = 800x450 CSS px @2x) of the running game, Persian + English, from a state played by the real simulation.
// usage: node scripts/make-screenshots.mjs <showcase-save.txt> <outDir>
import { launch, sleep, root, ORIGIN } from '../tests/e2e/lib.mjs';
import fs from 'fs'; import path from 'path';
const save = fs.readFileSync(process.argv[2], 'utf8'); const out = process.argv[3]; fs.mkdirSync(out, { recursive: true });
const dir = path.join(root, 'dist/web');
const slotMeta = JSON.stringify({ name: 'Hamid', mode: 'free', day: 8, money: 69241, level: 3, plvl: 12, gems: 40, t: Date.now(), district: 'residential', branches: 0 });
for (const lang of (process.argv[4] || 'fa,en').split(',')) {
  const h = await launch(dir, { viewport: { width: 800, height: 450 }, dpr: 2, locale: lang === 'fa' ? 'fa-IR' : 'en-US' });
  const { page } = h; const ev = (f, a) => page.evaluate(f, a);
  await h.ctx.addInitScript(([l, s, m]) => { try { localStorage.setItem('mysm_profile', JSON.stringify({ lang: l, quality: 'high', seenHelp: true, music: 0, sfx: 0 })); localStorage.setItem('mysm_slot1', s); localStorage.setItem('mysm_slot1_meta', m); localStorage.setItem('mysm_last', '1'); } catch (e) { /* */ } }, [lang, save, slotMeta]);
  await page.goto(ORIGIN + '/'); await page.waitForFunction(() => window.__booted === true, null, { timeout: 30000 });
  await sleep(3500);
  const shot = async (name) => { await sleep(500); await page.screenshot({ path: path.join(out, `${lang}-${name}.png`) }); console.log(lang, name); };
  const panel = async (name, arg) => { await ev(([n, a]) => window.__ms.UI.openPanel(n, a), [name, arg]); await sleep(500); };
  const closeAll = async () => { await ev(() => { document.querySelectorAll('#modals .mclose').forEach((c) => c.click()); }); await sleep(250); };
  await shot('01-menu');
  await ev(() => window.__ms.UI.loadSlot(1)); await sleep(3500);
  await shot('02-store');
  await ev(() => { document.getElementById('act-cam') && document.getElementById('act-cam').click(); }); await sleep(1500);
  await shot('03-store-overview');
  await ev(() => { document.getElementById('act-cam') && document.getElementById('act-cam').click(); });
  await panel('orders'); for (let n = 0; n < 12; n++) { await ev((k) => { const els = document.querySelectorAll('[data-act=oq][data-a$="|10"]'); if (els[k % Math.max(1, Math.min(els.length, 5))]) els[k % Math.max(1, Math.min(els.length, 5))].click(); }, n); await sleep(60); }
  await ev(() => { const b = document.querySelector('#modals .mbody'); if (b) b.scrollTop = 0; });
  await shot('04-orders'); await closeAll();
  await panel('shelves'); await shot('05-shelves'); await closeAll();
  await panel('warehouse'); await shot('06-warehouse'); await closeAll();
  await panel('products'); await shot('07-products'); await closeAll();
  await panel('staff'); await shot('08-staff'); await closeAll();
  await panel('finance'); await shot('09-finance'); await ev(() => { const b = document.querySelector('#modals .mbody'); if (b) b.scrollTop = 9999; }); await shot('09b-finance-detail'); await closeAll();
  await panel('marketing'); await shot('10-marketing'); await closeAll();
  await panel('map'); await shot('11-map'); await closeAll();
  await panel('decor'); await shot('12-decor'); await closeAll();
  await panel('missions'); await shot('13-missions'); await closeAll();
  await ev(() => window.__ms.UI.startBuild('large_shelf')); await sleep(700); await shot('14-build');
  await ev(() => window.__ic.back()); await sleep(300);
  // manual checkout: the player operates the first register
  await ev(() => { const S = window.__ms.G.S; S.settings.autoCheckout = false; S.store.eq.filter((e) => /^checkout/.test(e.type)).forEach((r, i) => { r.cashier = null; if (!i) window.__reg = r.uid; }); S.speed = 4; });
  let opened = false; const t0 = Date.now();
  while (Date.now() - t0 < 150000 && !opened) { await ev(() => { const S = window.__ms.G.S; S.speed = 4; S.store.eq.filter((e) => /^checkout/.test(e.type)).forEach((r) => { r.cashier = null; }); const dlg = document.querySelector('#modals .modal:not(.checkout)'); if (dlg) { const b = dlg.querySelector('.mclose') || dlg.querySelector('button'); if (b) b.click(); } let u = window.__reg; for (const k of Object.keys(S._q || {})) { const a = S._agents.find((x) => x.id === S._q[k][0]); if (a && a.state === 'queue') { u = k; break; } } window.__ms.UI.walkAndUse({ kind: 'register', uid: u }); }); await sleep(2500); opened = await ev(() => !!document.querySelector('#modals .checkout')); }
  if (!opened) console.log(lang, 'DEBUG', JSON.stringify(await ev(() => { const S = window.__ms.G.S; return { day: S.day, min: Math.round(S.minute), speed: S.speed, owner: S._owner && { eq: S._owner.eq, manual: S._owner.manual }, q: Object.keys(S._q || {}).map((k) => [k, S._q[k].length, (S._agents.find((x) => x.id === S._q[k][0]) || {}).state]), states: S._agents.reduce((m, a) => { m[a.state] = (m[a.state] || 0) + 1; return m; }, {}), regs: S.store.eq.filter((e) => /^checkout/.test(e.type)).map((e) => [e.uid, e.type, e.cashier]), modal: Array.from(document.querySelectorAll('#modals .modal')).map((m) => m.className), pl: window.__world && window.__world.player ? 1 : 0 }; })));
  if (opened) { await shot('15-checkout'); await page.click('.checkout [data-all]').catch(() => {}); await shot('16-checkout-pay'); }
  console.log(lang, 'errors', JSON.stringify(h.errors.slice(0, 3)), 'external', h.external.length, 'checkout opened', opened);
  await h.close();
}
