// Builds the 1600x900 promo posters (FA + EN) from real screenshots + the original logo. usage: node scripts/make-promo.mjs <shotsDir> <outDir>
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const require = createRequire('/opt/npm-tools/node_modules/'); const { chromium } = require('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shots = process.argv[2], out = process.argv[3]; fs.mkdirSync(out, { recursive: true });
const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const font = 'data:font/woff2;base64,' + fs.readFileSync(path.join(root, 'web/fonts/Vazirmatn-Variable.woff2')).toString('base64');
const logo = b64(path.join(root, 'branding/icon-512.png'));
const T = {
  fa: { dir: 'rtl', title: 'سوپرمارکت من', sub: 'شبیه‌ساز سه‌بعدی سوپرمارکت و اقتصاد فروشگاه', chips: ['۵۷۷ کالا در ۱۳ دسته', 'شهر شاپ‌ویل با ۹ منطقه', '۱۲ نقش کارمند', 'کاملاً آفلاین', 'فارسی و انگلیسی', 'ذخیرهٔ ۳ اسلات'], by: 'ساخته‌شده توسط حمید و حامد یارعلی' },
  en: { dir: 'ltr', title: 'My Supermarket', sub: '3D supermarket simulator & retail business tycoon', chips: ['577 products in 13 categories', 'Shopville city, 9 districts', '12 staff roles', '100% offline', 'Persian & English', '3 save slots'], by: 'Created by Hamid & Hamed Yarali' },
};
const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
for (const lang of ['fa', 'en']) {
  const t = T[lang]; const pick = (n) => b64(path.join(shots, `${lang}-${n}.png`));
  const fa = lang === 'fa'; const tx = fa ? 880 : 70, x0 = fa ? 50 : 760;
  const html = `<html><head><meta charset="utf-8"><style>@font-face{font-family:V;src:url(${font});font-weight:100 900}
  *{box-sizing:border-box}body{margin:0;width:1600px;height:900px;overflow:hidden;font-family:V,sans-serif;background:linear-gradient(135deg,#0d6b45 0%,#1fa463 55%,#14805a 100%);color:#fff;position:relative}
  .bgc{position:absolute;border-radius:50%;background:rgba(255,255,255,.07)}
  .txt{position:absolute;left:${tx}px;top:70px;width:650px;direction:${t.dir};text-align:${fa ? 'right' : 'left'}}
  .txt img{width:150px;height:150px;border-radius:34px;box-shadow:0 14px 40px rgba(0,0,0,.35);display:block;${fa ? 'margin-left:auto' : ''}}
  h1{margin:26px 0 0;font-size:${fa ? 96 : 78}px;font-weight:800;line-height:1.15}p.sub{margin:12px 0 0;font-size:32px;opacity:.93;font-weight:500;line-height:1.5}
  .shot{position:absolute;border-radius:22px;box-shadow:0 22px 60px rgba(0,0,0,.45);border:6px solid #fff;background:#fff;overflow:hidden}.shot img{display:block;width:100%}
  .chips{position:absolute;left:${tx}px;top:470px;width:650px;display:flex;flex-wrap:wrap;direction:${t.dir}}.chips span{background:rgba(255,255,255,.17);border:2px solid rgba(255,255,255,.45);padding:9px 22px;border-radius:40px;font-size:26px;margin:0 12px 14px;font-weight:600;white-space:nowrap}
  .by{position:absolute;left:${tx}px;top:820px;width:650px;direction:${t.dir};text-align:${fa ? 'right' : 'left'};font-size:26px;opacity:.88}</style></head><body>
  <div class="bgc" style="width:700px;height:700px;left:-200px;bottom:-300px"></div><div class="bgc" style="width:500px;height:500px;right:-120px;top:-180px"></div>
  <div class="txt"><img src="${logo}"><h1>${t.title}</h1><p class="sub">${t.sub}</p></div>
  <div class="shot" style="width:720px;left:${x0}px;top:110px;transform:rotate(${fa ? '-2' : '2'}deg)"><img src="${pick('02-store')}"></div>
  <div class="shot" style="width:540px;left:${x0 + 260}px;top:470px;transform:rotate(${fa ? '2' : '-2'}deg)"><img src="${pick('04-orders')}"></div>
  <div class="chips">${t.chips.map((c) => `<span>${c}</span>`).join('')}</div><div class="by">${t.by}</div></body></html>`;
  await page.setContent(html); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(out, `promo-${lang}-1600x900.png`) });
}
await browser.close(); console.log('promo posters done');
