// Shared helpers (pure, no DOM). My Supermarket — Hamid & Hamed Yarali

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const round = (v, d = 0) => { const m = Math.pow(10, d); return Math.round(v * m) / m; };

// Seedable PRNG (mulberry32). The simulation uses `rng` so tests are deterministic.
export class RNG {
  constructor(seed = 1) { this.s = seed >>> 0 || 1; }
  seed(s) { this.s = s >>> 0 || 1; }
  next() {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(a + (b - a + 1) * this.next()); }
  chance(p) { return this.next() < p; }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  weighted(items, wf) {
    let tot = 0;
    for (let i = 0; i < items.length; i++) tot += Math.max(0, wf(items[i]));
    if (tot <= 0) return items[Math.floor(this.next() * items.length)];
    let r = this.next() * tot;
    for (let i = 0; i < items.length; i++) { r -= Math.max(0, wf(items[i])); if (r <= 0) return items[i]; }
    return items[items.length - 1];
  }
}
export const rng = new RNG(Date.now() & 0xffffffff);

let _uid = 1;
export const uid = (p = 'u') => p + (Date.now() % 1e7).toString(36) + (_uid++).toString(36);

// FNV-1a 32-bit hash -> hex (save-file checksum)
export function hashStr(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export const deepClone = (o) => JSON.parse(JSON.stringify(o));

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
export function toFaDigits(s) {
  return String(s).replace(/[0-9]/g, (d) => FA_DIGITS[+d]);
}
// Locale-independent grouping (old WebViews may lack full ICU data)
export function groupNum(n, decimals = 0) {
  const neg = n < 0;
  n = Math.abs(n);
  let fixed = decimals > 0 ? n.toFixed(decimals) : String(Math.round(n));
  let [int, frac] = fixed.split('.');
  int = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + int + (frac ? '.' + frac : '');
}

export function sum(arr, f) { let s = 0; for (let i = 0; i < arr.length; i++) s += f ? f(arr[i]) : arr[i]; return s; }
export function byKey(arr, k = 'key') { const m = {}; for (const a of arr) m[a[k]] = a; return m; }
export function shuffle(arr, r = rng) {
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
  return arr;
}
