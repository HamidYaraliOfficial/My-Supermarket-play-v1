// Generates all logo/icon PNGs from one original SVG design (no third-party artwork).
// usage: node scripts/make-branding.mjs   -> branding/*.png, web/icons/*, android-shell/res/mipmap-*
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const require = createRequire('/opt/npm-tools/node_modules/');
const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const font = fs.readFileSync(path.join(root, 'web/fonts/Vazirmatn-Variable.woff2')).toString('base64');

// the shop motif, drawn in a 512x512 space (awning, shop front, cart badge)
const motif = `
  <g id="m">
    <ellipse cx="256" cy="452" rx="168" ry="14" fill="#000" opacity=".18"/>
    <rect x="104" y="196" width="272" height="236" rx="14" fill="#fff6e3"/>
    <rect x="104" y="410" width="272" height="22" rx="8" fill="#e7d6b4"/>
    <rect x="126" y="246" width="104" height="86" rx="8" fill="#b9e4ff" stroke="#fff" stroke-width="8"/>
    <path d="M136 322 L196 256 M170 322 L222 266" stroke="#fff" stroke-width="7" opacity=".7" stroke-linecap="round"/>
    <rect x="262" y="252" width="78" height="158" rx="8" fill="#14704a"/>
    <rect x="272" y="264" width="58" height="62" rx="5" fill="#8fd3b2"/>
    <circle cx="276" cy="372" r="6" fill="#ffd36b"/>
    <!-- awning -->
    <path d="M88 126 H392 L412 196 H68 Z" fill="#fff"/>
    <g fill="#ff7a1a">
      <path d="M88 126 H139 L132 196 H68 Z"/><path d="M190 126 H241 L246 196 H184 Z"/><path d="M292 126 H343 L360 196 H298 Z"/>
    </g>
    <g fill="#fff"><path d="M68 196 H412 a24 24 0 0 1 -48 0 a24 24 0 0 1 -48 0 a24 24 0 0 1 -48 0 a24 24 0 0 1 -48 0 a24 24 0 0 1 -48 0 a24 24 0 0 1 -48 0 a24 24 0 0 1 -48 0 z" opacity="0"/></g>
    <path d="M68 196 H412 V206 Q388 232 364 206 Q340 232 316 206 Q292 232 268 206 Q244 232 220 206 Q196 232 172 206 Q148 232 124 206 Q100 232 76 206 Z" fill="#ff7a1a"/>
    <rect x="96" y="104" width="288" height="26" rx="13" fill="#ffffff"/>
    <rect x="96" y="104" width="288" height="26" rx="13" fill="none" stroke="#e9eef2" stroke-width="3"/>
    <!-- cart badge -->
    <circle cx="372" cy="386" r="82" fill="#ff7a1a" stroke="#fff" stroke-width="12"/>
    <path d="M326 346 H348 L362 404 H418 L432 364 H352" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="368" cy="428" r="11" fill="#fff"/><circle cx="410" cy="428" r="11" fill="#fff"/>
  </g>`;
const defs = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#36c97a"/><stop offset="1" stop-color="#0c7048"/></linearGradient>
  <radialGradient id="r" cx=".3" cy=".25" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;
const iconSvg = (round) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}
  <rect width="512" height="512" rx="${round ? 256 : 112}" fill="url(#g)"/><rect width="512" height="512" rx="${round ? 256 : 112}" fill="url(#r)"/>
  <g transform="translate(256 256) scale(${round ? 0.82 : 1}) translate(-256 -256)">${motif}</g></svg>`;
// adaptive foreground: 108dp canvas, content kept inside the 66dp safe zone
const fgSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><g transform="translate(54 54) scale(0.145) translate(-261 -286)">${motif}</g></svg>`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ deviceScaleFactor: 1 });
const page = await ctx.newPage();
async function render(svg, w, h, file, transparent = true) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${w}" height="${h}" style="display:block" `)}</body></html>`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file, omitBackground: transparent });
}
const out = path.join(root, 'branding');
await render(iconSvg(false), 1024, 1024, path.join(out, 'logo-1024.png'));
await render(iconSvg(false), 512, 512, path.join(out, 'icon-512.png'));
await render(iconSvg(false), 512, 512, path.join(root, 'web/icons/logo.png'));
await render(iconSvg(false), 192, 192, path.join(root, 'web/icons/icon-192.png'));
fs.writeFileSync(path.join(out, 'logo.svg'), iconSvg(false));
// Android launcher resources
const res = path.join(root, 'android-shell/res');
const legacy = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 }, fg = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };
for (const d of Object.keys(legacy)) {
  await render(iconSvg(false), legacy[d], legacy[d], path.join(res, `mipmap-${d}/ic_launcher.png`));
  await render(iconSvg(true), legacy[d], legacy[d], path.join(res, `mipmap-${d}/ic_launcher_round.png`));
  await render(fgSvg, fg[d], fg[d], path.join(res, `mipmap-${d}/ic_launcher_foreground.png`));
}
// wide logos with the name (Persian + English) for README / store banners
const wide = (bg) => `<html><head><style>@font-face{font-family:V;src:url(data:font/woff2;base64,${font});font-weight:100 900}
 body{margin:0;width:1600px;height:500px;background:${bg};display:flex;align-items:center;justify-content:center;font-family:V,sans-serif;color:#fff}
 .w{display:flex;align-items:center}.w>*{margin:0 36px}.ic{width:300px;height:300px}
 h1{margin:0;font-size:104px;font-weight:800;letter-spacing:2px;line-height:1.15}h2{margin:0;font-size:84px;font-weight:700;line-height:1.3;color:#ffd9b0}p{margin:10px 0 0;font-size:34px;opacity:.9}</style></head>
 <body><div class="w"><div class="ic">${iconSvg(false).replace('<svg ', '<svg width="300" height="300" ')}</div><div><h1>MY SUPERMARKET</h1><h2 dir="rtl">سوپرمارکت من</h2><p>Hamid &amp; Hamed Yarali · حمید و حامد یارعلی</p></div></div></body></html>`;
await page.setViewportSize({ width: 1600, height: 500 });
await page.setContent(wide('linear-gradient(120deg,#0e6b45,#1fa463 55%,#0e6b45)'));
await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
await page.screenshot({ path: path.join(out, 'logo-wide-1600x500.png') });
await browser.close();
console.log('branding generated');
