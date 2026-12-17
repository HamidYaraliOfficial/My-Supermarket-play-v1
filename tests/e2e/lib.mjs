// Shared helpers for browser tests: serves dist/web as https://appassets.androidplatform.net/ (like the Android shell) in headless Chromium.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const require = createRequire('/opt/npm-tools/node_modules/');
export const { chromium } = require('playwright');
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const ORIGIN = 'https://appassets.androidplatform.net';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain', '.svg': 'image/svg+xml' };
export const GL_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
export async function launch(dir, opts = {}) {
  const browser = await chromium.launch({ args: GL_ARGS });
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 851, height: 393 }, deviceScaleFactor: opts.dpr || 1, hasTouch: !!opts.touch, isMobile: !!opts.mobile, locale: opts.locale || 'fa-IR' });
  const external = [], errors = [], logs = [];
  await ctx.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== ORIGIN) { external.push(u.href); return route.fulfill({ status: 404, body: 'blocked' }); }
    let p = decodeURIComponent(u.pathname); if (p === '/') p = '/index.html';
    const f = path.join(dir, p);
    if (!f.startsWith(dir) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'nf' });
    route.fulfill({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f), headers: { 'cache-control': 'no-store' } });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); else logs.push(m.text()); });
  return { browser, ctx, page, external, errors, logs, close: () => browser.close() };
}
export async function boot(h, lang) {
  if (lang) await h.ctx.addInitScript((l) => { try { localStorage.setItem('mysm_profile', JSON.stringify({ lang: l, quality: 'low', seenHelp: true })); } catch (e) { /* ignore */ } }, lang);
  await h.page.goto(ORIGIN + '/');
  await h.page.waitForFunction(() => window.__booted === true, null, { timeout: 30000 });
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
