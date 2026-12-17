// Store-clean build (mon=off): no ad / real-money UI at all. TEST build (mon=test): labelled TEST ad and purchase flows; reward only on completion.
import { launch, boot, sleep, root } from './lib.mjs';
import path from 'path'; import fs from 'fs'; import os from 'os'; import { execFileSync } from 'child_process';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'msmon-'));
for (const m of ['off', 'test']) execFileSync('node', [path.join(root, 'scripts/build-web.mjs'), '--mon=' + m, '--out=' + path.join(tmp, m)], { stdio: 'pipe' });
let bad = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? '  ' + JSON.stringify(x) : '')); if (!c) bad++; };
async function newGame(h) { await h.page.click('[data-m=new]'); await sleep(250); await h.page.click('[data-go]'); await sleep(1500); }

// ---------- OFF
{
  const h = await launch(path.join(tmp, 'off')); await boot(h, 'en'); await newGame(h);
  await h.page.evaluate(() => window.__ms.UI.openPanel('shop')); await sleep(300);
  const tabs = await h.page.evaluate(() => Array.from(document.querySelectorAll('.modal .tabs [data-tab], .modal .tabs button')).map((b) => b.innerText.trim()));
  ok('OFF: shop has only the in-game packs and the earn-gems info (no ads / real-money tabs)', tabs.length === 2, tabs);
  const txt = await h.page.evaluate(() => document.querySelector('.modal').innerText);
  ok('OFF: no "watch ad" or store-purchase buttons anywhere', !/📺|Watch|Buy with|Buy gems/i.test(txt));
  ok('OFF: no JS errors / no external requests', h.errors.length === 0 && h.external.length === 0, { e: h.errors, x: h.external });
  await h.close();
}
// ---------- TEST
{
  const h = await launch(path.join(tmp, 'test')); await boot(h, 'en'); await newGame(h);
  await h.page.evaluate(() => window.__ms.UI.openPanel('shop', 'rewards')); await sleep(300);
  ok('TEST: rewards tab shows the TEST warning', await h.page.evaluate(() => /TEST|test/i.test(document.querySelector('.modal').innerText)));
  const g0 = await h.page.evaluate(() => ({ money: window.__ms.G.S.money, gems: window.__ms.G.S.gems }));
  // skipping gives nothing
  await h.page.click('[data-act=ad][data-a=gems]'); await sleep(300);
  ok('TEST: the ad dialog is labelled TEST', await h.page.evaluate(() => /TEST REWARDED AD/.test(document.body.innerText)));
  ok('TEST: close/reward button is disabled until the countdown ends', await h.page.evaluate(() => document.querySelector('#adok').disabled));
  await h.page.click('#adskip'); await sleep(400);
  ok('TEST: skipping an ad grants NO reward', (await h.page.evaluate(() => window.__ms.G.S.gems)) === g0.gems);
  // cooldown after an ad (60 s) -> next ad is refused; wait it out by rewinding the provider clock
  await h.page.evaluate(() => { window.__ms.MON && (window.__ms.MON.lastAt = 0); });
  const cooling = await h.page.evaluate(() => document.querySelector('[data-act=ad]').disabled);
  if (cooling) { await h.page.evaluate(() => { const m = window.__ms; if (m.MON) m.MON.lastAt = 0; }); }
  ok('TEST: provider exposed to the test hook', await h.page.evaluate(() => !!window.__ms.MON));
  await h.page.evaluate(() => { window.__ms.MON.lastAt = 0; window.__ms.UI.openPanel('shop', 'rewards'); }); await sleep(300);
  await h.page.click('[data-act=ad][data-a=gems]'); await sleep(5600);
  await h.page.click('#adok'); await sleep(500);
  ok('TEST: completing the ad grants the reward (+2 gems)', (await h.page.evaluate(() => window.__ms.G.S.gems)) === g0.gems + 2);
  ok('TEST: no JS errors / no external requests', h.errors.length === 0 && h.external.length === 0, { e: h.errors, x: h.external });
  await h.close();
}
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(bad ? 1 : 0);
