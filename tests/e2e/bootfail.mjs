// Deliberately breaks game.js (syntax error, runtime throw, missing file) and checks that boot.js shows the diagnostics page instead of a blank screen.
import { launch, sleep, root, ORIGIN } from './lib.mjs';
import path from 'path'; import fs from 'fs'; import os from 'os';
const src = path.join(root, 'dist/web');
let bad = 0;
for (const [name, body] of [['syntax error', 'var x = {;;; )))'], ['runtime throw', 'throw new Error("boom from game.js");'], ['missing file', null]]) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'msbf-')); fs.cpSync(src, tmp, { recursive: true });
  if (body === null) fs.rmSync(path.join(tmp, 'game.js')); else fs.writeFileSync(path.join(tmp, 'game.js'), body);
  const h = await launch(tmp);
  await h.page.goto(ORIGIN + '/');
  let shown = false; try { await h.page.waitForSelector('#diag', { timeout: 20000 }); shown = true; } catch (e) { /* */ }
  const txt = shown ? await h.page.evaluate(() => document.getElementById('diag').innerText) : '';
  const good = shown && /could not start/i.test(txt) && /WebGL/.test(txt) && /Retry/.test(txt);
  if (name === 'syntax error') await h.page.screenshot({ path: process.argv[2] ? path.join(process.argv[2], 'bootfail.png') : path.join(tmp, 'bootfail.png') });
  console.log((good ? 'PASS ' : 'FAIL ') + 'broken game.js (' + name + ') -> diagnostics page' + (good ? '' : ' :: ' + txt.slice(0, 120)));
  if (!good) bad++;
  await h.close(); fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(bad ? 1 : 0);
