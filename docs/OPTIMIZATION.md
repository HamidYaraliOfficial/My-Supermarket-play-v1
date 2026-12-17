# Optimization report

All numbers were measured with `scripts/measure-perf.mjs` in **headless Chromium with a software renderer (SwiftShader)** at 800×450 CSS px, device pixel ratio 2, on a level-3 store with 200+ customers/day. Frame rates from a software renderer say nothing absolute about phones; the *draw-call and triangle counts* are hardware-independent and the useful part.

| quality | draw calls | triangles | pixel ratio used | shadows | max customers | software-GL fps |
|---|---|---|---|---|---|---|
| LOW | 347 | 54 k | 1.0 | off | 10 | 38.5 |
| MEDIUM | 351 | 54 k | 0.75 (adaptive, see below) | off | 18 | 26.3 |
| HIGH | 343 | 54 k | 0.75 (adaptive) | on | 28 | 19.0 |

- **Cheap scene:** ~350 draw calls / ~54 k triangles; 12 geometries and 6–8 textures in total. Products and decor use `InstancedMesh` (up to 6000 instances); people are low-poly primitives; no external textures or models.
- **Adaptive resolution:** when the measured frame rate drops below 22 fps the renderer lowers its pixel ratio in 0.25 steps (down to 0.75) and raises it again above 55 fps (it did drop to 0.75 in the software-GL runs).
- **Auto quality:** the first start picks LOW (≤ 4 CPU cores or ≤ 2 GB RAM), HIGH (≥ 8 cores and ≥ 6 GB) or MEDIUM from `navigator.hardwareConcurrency` / `deviceMemory`; changeable in Settings.
- **Size:** `game.js` 878 KB (245 KB gzip), whole web payload 1.3 MB, APK 0.8 MB. No native libraries. Startup is a single script + one font file.
- **Memory:** simulation state is plain objects; a level-3 store after 8 game days serialises to about 71 KB of JSON.
- **Battery:** the game loop is paused when the page is hidden (`visibilitychange`/`onPause`), and audio is procedural (no decoding).
- **Not measured:** real-device FPS, thermal behaviour and battery drain — needs a physical phone.
