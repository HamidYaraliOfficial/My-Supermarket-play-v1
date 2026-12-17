<div align="center">

<img src="branding/icon-512.png" width="160" alt="My Supermarket logo"/>

# My Supermarket · سوپرمارکت من

**3D supermarket simulator & retail business tycoon for Android — fully offline, Persian + English**
**شبیه‌ساز سه‌بعدی سوپرمارکت و اقتصاد فروشگاه برای اندروید — کاملاً آفلاین، فارسی و انگلیسی**

Developers · سازندگان: **Hamid Yarali (حمید یارعلی) & Hamed Yarali (حامد یارعلی)**

[English](#english) · [فارسی](#فارسی)

<img src="docs/screenshots/en-00-promo.jpg" width="820" alt="promo"/>

</div>

---

<a id="english"></a>
# English

## What is it?

*My Supermarket* is a 3D business simulation. You start with a small shop, order goods from wholesalers, receive trucks, stock the shelves, hire staff, set prices, serve customers at the register (or let cashiers do it), watch your profit and grow from a corner shop (store level 1) into a big store (level 7) with branches (unlocked at store level 4). Everything runs on the phone — **no internet, no account, no permissions**.

Tech: web game (three.js r162 + DOM UI) bundled with esbuild, packed in a tiny Android WebView shell (minSdk 24 / targetSdk 34). The whole simulation is pure JavaScript and deterministic, which is why it can be unit-tested headlessly.

## Screenshots

> Real frames of the running game, rendered in headless Chromium at 1600×900 (phone-landscape size ×2). They are **not photos of a physical phone**. The game state was prepared by `scripts/make-showcase-save.mjs` (a store played for 6 days by the real simulation and then given a fresh delivery) — see [docs/TESTING.md](docs/TESTING.md).

| | |
|---|---|
| ![store](docs/screenshots/en-02-store.jpg) | ![orders](docs/screenshots/en-04-orders.jpg) |
| ![shelves](docs/screenshots/en-05-shelves.jpg) | ![warehouse](docs/screenshots/en-06-warehouse.jpg) |
| ![staff](docs/screenshots/en-08-staff.jpg) | ![finance](docs/screenshots/en-09-finance.jpg) |
| ![map](docs/screenshots/en-10-map.jpg) | ![build](docs/screenshots/en-11-build.jpg) |
| ![checkout](docs/screenshots/en-12-checkout.jpg) | ![menu](docs/screenshots/en-01-menu.jpg) |

## Features (all implemented and reachable from the UI)

**Catalog & economy**
- **577 distinct products in 13 categories** (staples, dairy, fruit & veg, meat, bakery, drinks, snacks, personal care, cleaning, household, baby, pets, seasonal) with Persian + English names, wholesale cost, retail price, storage type (dry / chilled / frozen / fresh), shelf life, space and base demand. Export: [`docs/products/products.csv`](docs/products/products.csv) / `.json`. You can also add **custom products**.
- Dynamic market: seasons, weekdays, hourly foot-traffic curve, price elasticity, competitor stores (6), random market events (12 kinds), inflation challenge.
- Pricing: per-product price, price modes, price tags, discount campaigns, marketing (posters, flyers, billboards…), reputation and customer satisfaction.
- Finance: daily ledger (revenue, COGS, wages, rent, power, transport, waste, theft, marketing, maintenance, tax), 14-day trend chart, per-product profitability, market view. The ledger balances (checked by a unit test).

**Supply chain**
- 10 wholesalers with minimum orders, delivery time, quality, reliability and bulk discounts; order carts, delivery trucks (6 vehicle types), **you can unload the truck yourself** or hire receivers.
- Warehouse with capacity in space units, **FIFO lots, expiry dates and waste**, cold room and freezer, upgrade units, central warehouse and branch transfers.
- Shelf slots per product, restock-all, price tags, chilled/frozen display equipment.

**Store & people**
- 7 store levels (10×8 up to 36×20), 42 pieces of equipment, **build mode** (place, move, rotate, recolor, sell for 70 %), floors & walls, parking, expansion, 9 city districts (Shopville) each with rent, traffic, wealth and a rival.
- **12 customer types** with shopping lists, patience, queues, theft and satisfaction.
- **Checkout mini-game**: scan the items, then give exact cash change with banknotes or take a card payment; mistakes cost satisfaction; or let a cashier / auto-checkout do it.
- **12 staff roles.** Seven work visibly in 3D on the shop floor (cashier, shelf stocker, cleaner, goods receiver, warehouse keeper, security guard, store manager). Five are back-office roles with real effects (purchasing manager automates re-ordering, transport worker cheaper/faster deliveries, accountant lower costs and tax, marketer stronger campaigns, branch manager runs a branch). Shifts, wages, skill, training, promotion, firing.
- Branches, fleet, cleaning, theft/security, equipment breakdowns, power cuts, truck delays.

**Progress & modes**
- 4 modes: **Story, Free, Challenge (6 challenges), Tycoon**. 31 missions, 8 achievements (3 tiers), daily rewards, level-ups.
- 3 save slots, autosave, atomic write (`_tmp`/`_bak`) and FNV checksum — a corrupted save falls back to the backup (unit + e2e tested).
- Day/night cycle, calendar and seasons, speed ×0/1/2/4 and a night fast-forward.

**Platform**
- Persian (RTL) and English (LTR) complete UI (591 strings, checked by `check-i18n`), Persian digits, Vazirmatn font bundled.
- LOW / MEDIUM / HIGH graphics (auto-detected), adaptive resolution, procedural audio (no audio files).
- Android: immersive fullscreen, screen kept on, notch support, **back button handled by the game** (closes dialogs → opens the pause menu → exits only from the main menu), progress saved when the app goes to the background.
- **Monetization is OFF in the store build** (no ads, no purchases, no permissions). A clearly-labelled TEST build and a documented native bridge exist — see [docs/MONETIZATION.md](docs/MONETIZATION.md).

## Quick start (developers)

Requirements: Node ≥ 18 (tested with Node 22). No Android SDK is required for the offline APK path.

```bash
npm ci
npm run build:web        # -> dist/web (open via any static server)
npm test                 # build + compat check + i18n check + unit + e2e + old-engine + boot-fail + monetization
npm run export:products  # product database -> docs/products
```

### Build the APK

| Path | Needs | State |
|---|---|---|
| **Offline** (`npm run build:apk`) — apktool + apksigner + zipalign, pinned tools, v1+v2+v3 signature, self-verifying | Node, JDK 17+, the pinned tools (see [docs/BUILD.md](docs/BUILD.md)), your release keystore | **Used for the delivered APK** |
| **GitHub Actions** (`.github/workflows/android.yml`) | repository secrets for the keystore | written, **not executed** by the author |
| **Gradle / Android Studio** (`android/`) | Android SDK, Gradle 8.9, AGP 8.7.3 | written, **not executed** by the author |

All three give the same app; the Gradle project contains Java sources equivalent to the hand-written smali used by the offline path. **Never commit your keystore** (`*.jks` and `keystore.properties` are git-ignored).

## Project layout

```
src/sim/      deterministic simulation (state, inventory, orders, customers, staff, economy, market, events, missions, branches, save, monetization)
src/world/    three.js 3D world (models, city, camera/controls, player, view)
src/ui/       DOM UI (HUD, panels, menus, build mode, checkout, i18n)
src/data/     products (577) and catalog (equipment, suppliers, staff roles, districts, missions…)
web/          index.html, boot.js (ES5 loader + diagnostics screen), css, font, icons
android-shell/ apktool template (smali WebView shell)   android/ Gradle project (Java)
scripts/      build-web, build-apk, check-compat, check-i18n, make-branding, make-screenshots, …
tests/        unit (node:test) and e2e (Playwright)
docs/         architecture, build, testing, optimization, monetization, products, screenshots
```

## Honest status & limitations

- **Not tested on a physical phone or an Android emulator.** The web game was tested in Chromium (desktop, phone-sized viewports 851×393, 640×360, 393×851, software WebGL) and the APK's structure/signature was verified with Android build tools. The hand-written WebView shell (smali) has been code-reviewed but never executed on Android. Please install on a real device and check launch, back button, rotation and performance before publishing.
- Real ad/billing SDKs (Cafe Bazaar Poolakey, Adivery, Tapsell, Myket billing…) are **not integrated**: they could not be downloaded in the build environment. The store build therefore has monetization off. A TEST build simulates the dialogs only.
- The Gradle project and the GitHub Actions workflow were **written but never run**.
- The release key was **generated in a cloud sandbox**, not on the owner's computer — see `Keystore/KEYSTORE_INFO.txt` in the delivery folder.
- Performance numbers in [docs/OPTIMIZATION.md](docs/OPTIMIZATION.md) come from a software renderer and show relative cost only.

## Credits & licence

Created by **Hamid Yarali & Hamed Yarali**. Logo drawn for this project (SVG, `branding/`). Libraries: three.js (MIT), Vazirmatn (OFL), esbuild, Playwright — see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Game licence: [LICENSE](LICENSE).

---

<a id="فارسی"></a>
<div dir="rtl">

# فارسی

## این بازی چیست؟

«سوپرمارکت من» یک بازی شبیه‌ساز کسب‌وکار سه‌بعدی است. با یک مغازهٔ کوچک شروع می‌کنید، از عمده‌فروش‌ها جنس سفارش می‌دهید، کامیون را تخلیه می‌کنید، قفسه‌ها را می‌چینید، کارمند استخدام می‌کنید، قیمت می‌گذارید، پشت صندوق مشتری‌ها را راه می‌اندازید (یا به صندوق‌دار می‌سپارید) و فروشگاه را از یک بقالی (سطح ۱) به یک فروشگاه بزرگ (سطح ۷) با شعبه (از سطح ۴ باز می‌شود) می‌رسانید. همه‌چیز روی گوشی اجرا می‌شود؛ **بدون اینترنت، بدون حساب کاربری و بدون هیچ مجوزی**.

فناوری: بازی وب (three.js نسخهٔ r162 و رابط DOM) که با esbuild بسته‌بندی شده و داخل یک پوستهٔ کوچک WebView اندروید قرار دارد (حداقل اندروید ۷، هدف اندروید ۱۴). کل شبیه‌سازی جاوااسکریپت خالص و قطعی (deterministic) است، برای همین بدون مرورگر هم تست واحد دارد.

## تصاویر

> این‌ها فریم‌های واقعی بازی در حال اجرا هستند که در Chromium بدون صفحه‌نمایش با اندازهٔ ۱۶۰۰×۹۰۰ ساخته شده‌اند و **عکس از یک گوشی واقعی نیستند**. وضعیت بازی با `scripts/make-showcase-save.mjs` آماده شده است (فروشگاهی که ۶ روز با شبیه‌ساز واقعی بازی شده و بعد یک تحویل تازه گرفته). جزئیات در [docs/TESTING.md](docs/TESTING.md).

| | |
|---|---|
| ![فروشگاه](docs/screenshots/fa-02-store.jpg) | ![سفارش](docs/screenshots/fa-04-orders.jpg) |
| ![قفسه‌ها](docs/screenshots/fa-05-shelves.jpg) | ![انبار](docs/screenshots/fa-06-warehouse.jpg) |
| ![کارکنان](docs/screenshots/fa-08-staff.jpg) | ![مالی](docs/screenshots/fa-09-finance.jpg) |
| ![نقشه](docs/screenshots/fa-10-map.jpg) | ![ساخت](docs/screenshots/fa-11-build.jpg) |
| ![صندوق](docs/screenshots/fa-12-checkout.jpg) | ![منو](docs/screenshots/fa-01-menu.jpg) |

## امکانات (همه پیاده‌سازی شده و از داخل بازی در دسترس‌اند)

**کالا و اقتصاد**
- **۵۷۷ کالای متمایز در ۱۳ دسته** (مواد غذایی اصلی، لبنیات، میوه و سبزیجات، گوشت و پروتئین، نان و شیرینی، نوشیدنی، تنقلات، بهداشتی، شوینده، لوازم خانگی، کودک، حیوانات خانگی، فصلی و مناسبتی) با نام فارسی و انگلیسی، قیمت عمده و خرده، نوع نگهداری (خشک/سردخانه/فریزر/تازه)، ماندگاری، حجم و تقاضای پایه. خروجی: [`docs/products/products.csv`](docs/products/products.csv). امکان ساخت **کالای دلخواه** هم هست.
- بازار پویا: فصل‌ها، روزهای هفته، منحنی ساعتی تردد، کشش قیمتی، ۶ رقیب، ۱۲ نوع رویداد تصادفی، چالش تورم.
- قیمت‌گذاری، برچسب قیمت، کمپین تخفیف، بازاریابی (پوستر، تراکت، بیلبورد…)، اعتبار و رضایت مشتری.
- مالی: دفتر کل روزانه (درآمد، بهای کالا، حقوق، اجاره، برق، حمل، ضایعات، سرقت، بازاریابی، تعمیر، مالیات)، نمودار روند ۱۴ روزه، سودآوری هر کالا و وضعیت بازار. تعادل دفتر کل با تست واحد بررسی می‌شود.

**زنجیرهٔ تأمین**
- ۱۰ عمده‌فروش با حداقل سفارش، زمان تحویل، کیفیت، اعتبار و تخفیف تعداد؛ سبد سفارش، کامیون (۶ نوع وسیله)، **تخلیهٔ بار توسط خودتان** یا مسئول دریافت.
- انبار با ظرفیت بر حسب «واحد فضا»، **دسته‌های FIFO، تاریخ انقضا و ضایعات**، سردخانه و فریزر، ارتقای انبار، انبار مرکزی و انتقال بین شعبه‌ها.
- اسلات قفسه برای هر کالا، «چیدن همه از انبار»، تجهیزات سرد و فریزر.

**فروشگاه و آدم‌ها**
- ۷ سطح فروشگاه (از ۱۰×۸ تا ۳۶×۲۰)، ۴۲ تجهیز، **حالت ساخت** (قرار دادن، جابه‌جایی، چرخش، تغییر رنگ، فروش با ۷۰٪ بازگشت)، کف و دیوار، پارکینگ، توسعه، ۹ منطقهٔ شهر شاپ‌ویل هر کدام با اجاره، تردد، ثروت و رقیب.
- **۱۲ تیپ مشتری** با لیست خرید، صبر، صف، سرقت و رضایت.
- **مینی‌گیم صندوق:** کالاها را اسکن کنید، بعد باقی‌ماندهٔ پول نقد را با اسکناس‌ها بدهید یا کارت بکشید؛ اشتباه از رضایت می‌کاهد؛ یا به صندوق‌دار و پایان خودکار بسپارید.
- **۱۲ نقش کارمند:** هفت نقش واقعاً در محیط سه‌بعدی کار می‌کنند (صندوق‌دار، مسئول چیدن، نظافت‌چی، مسئول دریافت بار، انباردار، نگهبان، مدیر فروشگاه). پنج نقش اداری اثر واقعی دارند (مدیر سفارشات: سفارش خودکار، کارگر حمل: ارسال ارزان‌تر و سریع‌تر، حسابدار: هزینه و مالیات کمتر، بازاریاب: کمپین قوی‌تر، مدیر شعبه: اداره شعبه). شیفت، حقوق، مهارت، آموزش، ارتقا و اخراج.
- شعبه، ناوگان، نظافت، امنیت و سرقت، خرابی تجهیزات، قطع برق، تأخیر کامیون.

**پیشرفت و حالت‌ها**
- ۴ حالت: **داستانی، آزاد، چالش (۶ چالش)، تایکون**. ۳۱ ماموریت، ۸ دستاورد (۳ سطح)، جایزهٔ روزانه، ارتقای سطح.
- ۳ اسلات ذخیره، ذخیرهٔ خودکار، نوشتن امن (`_tmp`/`_bak`) و checksum؛ ذخیرهٔ خراب به نسخهٔ پشتیبان برمی‌گردد (با تست واحد و e2e آزموده شده).
- شب و روز، تقویم و فصل، سرعت ×۰/۱/۲/۴ و تندگذر شب.

**پلتفرم**
- رابط کامل فارسی (راست‌به‌چپ) و انگلیسی (چپ‌به‌راست)، ۵۹۱ متن (با `check-i18n` بررسی می‌شود)، ارقام فارسی، فونت وزیرمتن داخل برنامه.
- گرافیک کم/متوسط/بالا (تشخیص خودکار)، رزولوشن تطبیقی، صدای ساخته‌شده با کد (بدون فایل صوتی).
- اندروید: تمام‌صفحه، روشن ماندن صفحه، پشتیبانی ناچ، **دکمهٔ بک توسط بازی مدیریت می‌شود** (بستن پنجره‌ها ← منوی توقف ← خروج فقط از منوی اصلی)، ذخیرهٔ پیشرفت هنگام رفتن به پس‌زمینه.
- **در نسخهٔ فروشگاهی پولی‌سازی خاموش است** (بدون تبلیغ، بدون خرید درون‌برنامه‌ای، بدون مجوز). نسخهٔ TEST با برچسب مشخص و یک پل بومی مستند وجود دارد: [docs/MONETIZATION.md](docs/MONETIZATION.md).

## شروع سریع (برای توسعه‌دهندگان)

نیازمندی: Node نسخهٔ ۱۸ به بالا (با Node 22 آزموده شده). برای مسیر آفلاین ساخت APK به Android SDK نیازی نیست.

```bash
npm ci
npm run build:web        # خروجی: dist/web
npm test                 # بیلد + سازگاری + i18n + واحد + e2e + موتور قدیمی + خطای بوت + پولی‌سازی
npm run export:products  # خروجی پایگاه کالا در docs/products
```

### ساخت APK

| مسیر | نیاز | وضعیت |
|---|---|---|
| **آفلاین** (`npm run build:apk`) با apktool و apksigner و zipalign، ابزارهای پین‌شده، امضای v1+v2+v3 و بررسی خودکار | Node، JDK 17+، ابزارها ([docs/BUILD.md](docs/BUILD.md))، کلید release شما | **APK تحویلی با این مسیر ساخته شد** |
| **GitHub Actions** (`.github/workflows/android.yml`) | Secret های کلید | نوشته شده، **اجرا نشده** |
| **Gradle / Android Studio** (`android/`) | Android SDK، Gradle 8.9، AGP 8.7.3 | نوشته شده، **اجرا نشده** |

**هرگز کلید امضا را در گیت نگذارید** (`*.jks` و `keystore.properties` در `.gitignore` هستند).

## وضعیت صادقانه و محدودیت‌ها

- **روی گوشی واقعی یا شبیه‌ساز اندروید تست نشده است.** بازی در Chromium (دسکتاپ، با اندازهٔ گوشی ۸۵۱×۳۹۳ و ۶۴۰×۳۶۰ و ۳۹۳×۸۵۱ و WebGL نرم‌افزاری) آزموده شده و ساختار و امضای APK با ابزارهای ساخت اندروید بررسی شده است. پوستهٔ WebView (smali دست‌نویس) بازبینی شده ولی هرگز روی اندروید اجرا نشده. قبل از انتشار حتماً روی یک گوشی واقعی نصب کنید و اجرا، دکمهٔ بک، چرخش و روانی را ببینید.
- SDK واقعی تبلیغات/پرداخت (پولاکی بازار، ادیوری، تپسل، پرداخت مایکت…) **ادغام نشده**؛ در محیط ساخت قابل دانلود نبود. بنابراین نسخهٔ فروشگاهی پولی‌سازی ندارد و نسخهٔ TEST فقط پنجره‌ها را شبیه‌سازی می‌کند.
- پروژهٔ Gradle و گردش‌کار GitHub **نوشته شده ولی هرگز اجرا نشده**.
- کلید release در **محیط ابری** ساخته شد، نه روی کامپیوتر مالک؛ جزئیات در `Keystore/KEYSTORE_INFO.txt`.
- اعداد کارایی در [docs/OPTIMIZATION.md](docs/OPTIMIZATION.md) از رندر نرم‌افزاری آمده و فقط هزینهٔ نسبی را نشان می‌دهد.

## سازندگان و مجوز

ساخته‌شده توسط **حمید یارعلی و حامد یارعلی**. لوگو برای همین پروژه به‌صورت SVG طراحی شده (`branding/`). کتابخانه‌ها: three.js (MIT)، وزیرمتن (OFL)، esbuild، Playwright؛ جزئیات در [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). مجوز بازی: [LICENSE](LICENSE).

</div>
