// Render-load measurement per quality level using the real game (headless SwiftShader: numbers are RELATIVE, not phone FPS).
// usage: node scripts/measure-perf.mjs <showcase-save.txt>
import { launch, sleep, root, ORIGIN } from '../tests/e2e/lib.mjs'; import fs from 'fs'; import path from 'path';
const save = fs.readFileSync(process.argv[2], 'utf8');
const rows = [];
for (const q of ['low', 'medium', 'high']) {
  const h = await launch(path.join(root, 'dist/web'), { viewport: { width: 800, height: 450 }, dpr: 2 });
  await h.ctx.addInitScript(([qq, s]) => { localStorage.setItem('mysm_profile', JSON.stringify({ lang: 'en', quality: qq, seenHelp: true })); localStorage.setItem('mysm_slot1', s); }, [q, save]);
  await h.page.goto(ORIGIN + '/'); await h.page.waitForFunction(() => window.__booted === true, null, { timeout: 30000 });
  await sleep(1500); await h.page.evaluate(() => window.__ms.UI.loadSlot(1)); await sleep(4000);
  const r = await h.page.evaluate(async () => {
    const w = window.__world, info = w.renderer.info;
    const t0 = performance.now(); let n = 0; await new Promise((res) => { const f = () => { n++; if (performance.now() - t0 > 4000) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
    return { calls: info.render.calls, tris: info.render.triangles, geos: info.memory.geometries, tex: info.memory.textures, fps: +(n / 4).toFixed(1), dpr: w.dpr, shadow: w.renderer.shadowMap.enabled, agents: window.__ms.G.S.settings.maxCustomers };
  });
  rows.push({ quality: q, ...r, errors: h.errors.length }); console.log(JSON.stringify(rows[rows.length - 1]));
  await h.close();
}
fs.writeFileSync(process.argv[3] || '/dev/null', JSON.stringify(rows, null, 1));
