# Architecture

```
┌───────────────────────── Android APK (WebView shell, no native libs, no permissions) ─────────────────────────┐
│ MainActivity ── WebView ── AssetClient (shouldInterceptRequest) ── assets/www/*                                │
│   https://appassets.androidplatform.net/index.html   (secure context, all other hosts answered with 404)        │
│   back button → window.__ic.back() → 'exit' | 'game' | 'menu' | 'busy'     onPause/onResume → __ic.pause/resume │
└────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
                                         │
        web/boot.js (ES5, polyfills, diagnostics screen)  →  game.js (esbuild IIFE, ES2017, minified)
                                         │
 src/main.js  ──  loop (requestAnimationFrame) ── sim.advance(dt) ── world.frame() ── HUD refresh
     │
     ├── src/sim/*     pure JS, deterministic (seedable rng), no DOM/three.js imports → unit-testable in Node
     ├── src/world/*   three.js scene: instanced products, people, truck, city, camera, picking, build ghost
     └── src/ui/*      DOM overlay: HUD, panel framework (tabs, delegated data-act/data-in), modal stack, i18n, build mode, checkout
```

## Simulation (src/sim)
- **Time:** 2 game minutes per real second at speed ×1 (×2, ×4, pause). When the shop is closed and empty the clock fast-forwards ×8 at night. The clock stops while a dialog is open (setting `pauseMenus`).
- **Grid:** 1 cell = 1 m. `canPlace` flood-fills from the entrance so the shop can never be walled in; A* path-finding for customers and staff.
- **Inventory:** lots with expiry and unit cost; FIFO consumption; warehouse capacity in *space units* per class (dry / cold / frozen) plus truck load capacity.
- **Ledger:** `book()` records every money movement. COGS, waste and theft are accrual-only lines (the cash left when goods were bought). `net = revenue − Σ expenses` is verified by a unit test.
- **Customers:** 12 types; each has a shopping list generated from base demand × season × weekday × hour × price elasticity × advertising; they walk to shelves, queue, pay (cash/card), may steal, and leave with a satisfaction score that feeds reputation.
- **Staff:** shift roster; `cashierAI`, `stockerAI`, `cleanerAI`, `patrolAI`, dock work for receivers / warehouse keepers. Back-office roles act as modifiers (see README).
- **Persistence:** `save.js` — JSON + FNV-1a checksum; write order `_tmp` → verify → rotate `_bak` → main; load order main → backup → tmp; runtime-only fields (names starting with `_`) are stripped.

## Platform glue
- `window.__ic = { back, pause, resume }` is the only contract between Java and JS.
- `boot.js` loads `game.js?v=<version>` with a 12 s timeout; on any load/parse/runtime error during boot it shows a diagnostics page (WebView version, WebGL support, error text, Retry) instead of a blank screen. Tested by `tests/e2e/bootfail.mjs`.
- CSS is hand-written for old WebViews (no flex `gap`, no logical properties, no `min()/max()/clamp()/inset`, `env(safe-area-*)` always preceded by a plain fallback). `scripts/check-compat.mjs` enforces this in CI. The CSP forbids inline scripts/handlers; `style-src 'unsafe-inline'` is required because the UI uses `style=` attributes.

## Test hooks
`window.__ms = { G, UI, BUILD, MON }` and `window.__world` are exposed for the Playwright tests (harmless in production: they give no capability the UI does not already have).
