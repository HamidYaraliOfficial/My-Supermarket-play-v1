// Monetization layer — independent from game logic.
//   mode 'off'    : no ad network / billing connected. Ad & real-money buttons are hidden. Game is 100% playable.
//   mode 'test'   : development provider. Shows a clearly labelled TEST ad / TEST purchase (no network, no money).
//   mode 'native' : calls the Android bridge (window.MSAds / window.MSBilling) — see docs/MONETIZATION.md.
// Rewards are granted ONLY after the provider reports completion. Offline => no reward (never fake).
import { AD_REWARDS, GEM_PRODUCTS, PACKS, EQUIP, FLOORS, WALLS, WH_UNITS } from '../data/catalog.js';
import { PRODUCTS } from '../data/products.js';
import { absDay, notify } from './state.js';
import { rng } from '../core/util.js';
import { addLot, whCap, whUsage, whClass } from './inventory.js';
import { addMod } from './market.js';
import { dateKey } from './missions.js';
import { buyWhUnit } from './branches.js';
import { layoutChanged } from './grid.js';

export const MON = {
  mode: (typeof __MS_MONETIZATION__ !== 'undefined' ? __MS_MONETIZATION__ : 'off'),
  cooldownMs: 60000, dailyCap: 10,
  test: { adUnit: 'TEST-REWARDED-0000', billing: 'TEST-BILLING' },
  profile: { noAds: false }, // restored from global profile
  lastAt: 0,
  pending: null,
  ui: null, // set by UI: ui.showAd(info, done), ui.confirmPurchase(info, done)
};

export function adsAvailable() {
  if (MON.mode === 'off') return false;
  if (MON.mode === 'native') return !!(window.MSAds && window.MSAds.isReady && window.MSAds.isReady()) && navigator.onLine !== false;
  return true;
}
export function iapAvailable() {
  if (MON.mode === 'off') return false;
  if (MON.mode === 'native') return !!(window.MSBilling && window.MSBilling.purchase) && navigator.onLine !== false;
  return true;
}
export function adStatus(S) {
  const today = dateKey();
  if (S.adState.day !== today) { S.adState.day = today; S.adState.today = 0; }
  const wait = Math.max(0, MON.cooldownMs - (Date.now() - MON.lastAt));
  return { available: adsAvailable(), left: Math.max(0, MON.dailyCap - S.adState.today), wait, ok: adsAvailable() && S.adState.today < MON.dailyCap && wait === 0 };
}

// Ask the provider to show a rewarded ad; cb(ok, rewardInfo)
export function watchAd(S, rewardKey, cb) {
  const st = adStatus(S);
  if (!AD_REWARDS[rewardKey]) return cb && cb(false, 'bad');
  if (!st.available) return cb && cb(false, 'unavailable');
  if (st.left <= 0) return cb && cb(false, 'cap');
  if (st.wait > 0) return cb && cb(false, 'cooldown');
  if (MON.pending) return cb && cb(false, 'busy');
  const id = 'ad' + Date.now();
  MON.pending = id;
  const done = (completed) => {
    if (MON.pending !== id) return;
    MON.pending = null;
    MON.lastAt = Date.now();
    if (!completed) return cb && cb(false, 'skipped');
    S.adState.today++;
    const info = grantReward(S, rewardKey);
    cb && cb(true, info);
  };
  if (MON.mode === 'native') {
    window.__msAdResult = (adId, ok) => { if (adId === id) done(!!ok); };
    try { window.MSAds.show(id, rewardKey); } catch (e) { done(false); }
  } else if (MON.ui && MON.ui.showAd) MON.ui.showAd({ test: true, unit: MON.test.adUnit, reward: rewardKey }, done);
  else done(true);
}

export function grantReward(S, key) {
  const now = absDay(S);
  const stat = { key };
  switch (key) {
    case 'income_boost': { const u = now + 4 / 24; const ex = S.mods.find((m) => m.type === 'income'); if (ex) ex.until = Math.max(ex.until, u); else addMod(S, { type: 'income', mult: 1, until: u }); stat.hours = 4; break; }
    case 'capital': {
      const d = S.ledger.days.slice(-3); const avg = d.length ? d.reduce((a, x) => a + x.revenue, 0) / d.length : 500;
      const n = Math.round(Math.max(300, Math.min(6000, avg * 0.35)) / 10) * 10; S.money += n; stat.coins = n; break;
    }
    case 'supplier_discount': addMod(S, { type: 'nextOrderDisc', mult: 1, until: now + 3 }); break;
    case 'free_goods': {
      const picks = []; const pool = PRODUCTS.filter((p) => p.st === 'dry' && p.cat !== 'SEA' && p.demand > 0.5);
      const cap = whCap(S), use = whUsage(S);
      for (let i = 0; i < 6; i++) picks.push(rng.pick(pool));
      let v = 0;
      for (const p of picks) {
        const q = rng.int(4, 10);
        if (use.dry + p.space * q > cap.dry) continue;
        use.dry += p.space * q; v += p.cost * q;
        addLot(S, p.id, q, 0, p.life ? now + p.life * 0.9 : null);
      }
      stat.value = Math.round(v); break;
    }
    case 'fast_delivery': addMod(S, { type: 'fastDelivery', mult: 1, until: now + 6 / 24 }); break;
    case 'customer_boost': addMod(S, { type: 'custBoost', mult: 1, until: now + 3 / 24 }); break;
    case 'gems': S.gems += 2; break;
    default: break;
  }
  notify(S, 'n_adreward', { k: key }, 'good');
  return stat;
}

// ---------- In-app purchases ----------
export function productList() { return GEM_PRODUCTS; }
export function purchase(S, sku, cb) {
  const prod = GEM_PRODUCTS.find((p) => p.sku === sku) || PACKS.find((p) => p.sku === sku);
  if (!prod) return cb && cb(false, 'bad');
  if (!iapAvailable()) return cb && cb(false, 'unavailable');
  const fin = (ok, token) => {
    if (!ok) return cb && cb(false, 'cancelled');
    if (sku === 'remove_ads') { MON.profile.noAds = true; if (MON.onProfile) MON.onProfile(MON.profile); }
    else if (prod.gems && GEM_PRODUCTS.indexOf(prod) >= 0) S.gems += prod.gems;
    else if (PACKS.indexOf(prod) >= 0) applyPack(S, prod);
    cb && cb(true, token);
  };
  if (MON.mode === 'native') {
    window.__msBillingResult = (s, ok, token) => { if (s === sku) fin(!!ok, token); };
    try { window.MSBilling.purchase(sku); } catch (e) { fin(false); }
  } else if (MON.ui && MON.ui.confirmPurchase) MON.ui.confirmPurchase({ test: true, sku, prod }, fin);
  else fin(true, 'TEST');
}

// ---------- Packs (content bundles) ----------
export function packOwned(S, key) { return !!S.owned.packs[key]; }
export function applyPack(S, pack) {
  if (S.owned.packs[pack.key]) return false;
  for (const it of pack.items) {
    const n = it.n || 1;
    if (it.t === 'equip') S.owned.items[it.k] = (S.owned.items[it.k] || 0) + n;
    else if (it.t === 'floor') S.owned.floors[it.k] = 1;
    else if (it.t === 'wall') S.owned.walls[it.k] = 1;
    else if (it.t === 'coins') S.money += n;
    else if (it.t === 'wh') for (let i = 0; i < n; i++) buyWhUnit(S, it.k, true);
    else if (it.t === 'land') S.landCredits = (S.landCredits || 0) + n;
  }
  S.owned.packs[pack.key] = S.day;
  layoutChanged(S);
  return true;
}
// Buy a pack with in-game gems (the always-available, offline path)
export function buyPackWithGems(S, key) {
  const pack = PACKS.find((p) => p.key === key);
  if (!pack || S.owned.packs[key] || S.gems < pack.gems) return false;
  S.gems -= pack.gems;
  return applyPack(S, pack);
}
export function packDetails(pack) {
  return pack.items.map((it) => {
    if (it.t === 'equip') return { fa: EQUIP[it.k].fa, en: EQUIP[it.k].en, n: it.n || 1 };
    if (it.t === 'floor') { const f = FLOORS.find((x) => x.key === it.k); return { fa: f.fa, en: f.en, n: 1 }; }
    if (it.t === 'wall') { const f = WALLS.find((x) => x.key === it.k); return { fa: f.fa, en: f.en, n: 1 }; }
    if (it.t === 'wh') return { fa: WH_UNITS[it.k].fa, en: WH_UNITS[it.k].en, n: it.n || 1 };
    if (it.t === 'coins') return { fa: 'سکه', en: 'Coins', n: it.n };
    return { fa: 'زمین منطقه جدید', en: 'New district land', n: it.n || 1 };
  });
}
void whClass;
