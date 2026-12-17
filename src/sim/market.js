// Dynamic economy: reference prices, wholesale costs, seasons, competitors and market share.
import { PRODUCT_BY_ID as P, CATEGORIES } from '../data/products.js';
import { SUPPLIERS, DISTRICTS, CAMPAIGNS, NEW_COMPETITOR_NAMES, CHALLENGES } from '../data/catalog.js';
import { absDay, season, isWeekend, district, notify } from './state.js';
import { rng, clamp } from '../core/util.js';
import { slotQty } from './inventory.js';

export function modMult(S, type, cat, sup) {
  const now = absDay(S);
  let m = 1;
  for (const x of S.mods) {
    if (x.type !== type || x.until <= now) continue;
    if (x.cat && x.cat !== cat) continue;
    if (x.sup && x.sup !== sup) continue;
    m *= x.mult;
  }
  return m;
}
export function hasMod(S, type) { const now = absDay(S); return S.mods.some((m) => m.type === type && m.until > now); }
export function addMod(S, mod) { S.mods.push(mod); }
export function pruneMods(S) { const now = absDay(S); S.mods = S.mods.filter((m) => m.until > now); }

export function seasonDemand(S, p) {
  if (!p.season) return 1;
  const on = p.season === season(S);
  if (p.cat === 'SEA') return on ? 3 : 0.15;
  return on ? 1.7 : 0.65;
}
export function demandOf(S, p) {
  return p.demand * seasonDemand(S, p) * modMult(S, 'demand', p.cat);
}
export function refPrice(S, p) {
  const drift = 1 + (S.market.drift[p.cat] || 0);
  return p.price * S.market.inflation * drift * modMult(S, 'price', p.cat);
}
export function supplierByKey(k) { return SUPPLIERS.find((s) => s.key === k); }
export function suppliersFor(S, p) { return SUPPLIERS.filter((s) => s.cats.indexOf(p.cat) >= 0 && (s.lvl || 1) <= S.level); }
export function wholesale(S, p, sup) {
  const drift = 1 + (S.market.drift[p.cat] || 0) * 0.8;
  let c = p.cost * sup.mult * S.market.inflation * drift * modMult(S, 'cost', p.cat) * modMult(S, 'price', p.cat) * modMult(S, 'supplierDisc', null, sup.key);
  if (S.staff.some((s) => s.role === 'orders')) c *= 0.96;
  return +c.toFixed(2);
}
export function sellPrice(S, pid) {
  const p = P[pid];
  if (S.prices[pid] != null) return S.prices[pid];
  return Math.max(1, Math.round(refPrice(S, p)));
}
export function campaignDisc(S, p) {
  const now = absDay(S);
  let d = 0;
  for (const a of S.marketing.active) {
    if (a.kind !== 'campaign' || a.until <= now) continue;
    const c = CAMPAIGNS[a.key];
    if (c.cats && c.cats.indexOf(p.cat) < 0) continue;
    if (c.weekend && !isWeekend(S)) continue;
    if (c.season && c.season !== season(S)) continue;
    d = Math.max(d, c.disc);
  }
  return d;
}
export function effectivePrice(S, pid, slot) {
  const p = P[pid];
  const base = sellPrice(S, pid);
  const d = Math.max(slot ? slot.disc || 0 : 0, campaignDisc(S, p));
  return { price: +(base * (1 - d)).toFixed(2), disc: d, base };
}

// stocked product ids (on shelves with quantity)
export function stockedSet(S) {
  if (S._stocked && S._stockedT === S._tickN) return S._stocked;
  const set = {};
  for (const e of S.store.eq) if (e.slots) for (const s of e.slots) if (s.pid && slotQty(s) > 0) set[s.pid] = 1;
  S._stocked = set; S._stockedT = S._tickN;
  return set;
}
export function priceIndex(S) {
  const set = stockedSet(S);
  let sum = 0, n = 0;
  for (const pid in set) { const p = P[pid]; sum += sellPrice(S, pid) / refPrice(S, p); n++; }
  return n ? sum / n : 1;
}
export function variety(S) { return Object.keys(stockedSet(S)).length; }

const attract = (rep, varietyN, price, size, boost) =>
  Math.pow(Math.max(5, rep) / 50, 1.2) * Math.min(2.2, 0.35 + varietyN / 45) * Math.exp(-1.6 * (price - 1)) * Math.pow(size, 0.35) * (1 + boost);

export function playerAttr(S, boostOverride) {
  const b = boostOverride != null ? boostOverride : marketingBoost(S);
  return attract(S.reputation, variety(S), priceIndex(S), S.store.level, b);
}
export function competitorAttr(c) { return attract(c.rep, c.variety, c.price, c.size, c.ad || 0); }

export function marketShare(S) {
  const pa = playerAttr(S);
  let others = 0;
  for (const c of S.competitors) {
    if (!c.active) continue;
    others += competitorAttr(c) * (c.district === S.district ? 0.75 : 0.06);
  }
  return pa / (pa + others + 0.25);
}

export function marketingBoost(S) {
  const now = absDay(S);
  let b = 0;
  const marketers = S.staff.filter((s) => s.role === 'marketer');
  const mk = marketers.reduce((a, s) => a + 0.04 + s.skill * 0.015, 0);
  for (const a of S.marketing.active) {
    if (a.until <= now) continue;
    if (a.kind === 'campaign') {
      const c = CAMPAIGNS[a.key];
      if (c.weekend && !isWeekend(S)) continue;
      b += c.boost;
    } else b += a.boost;
  }
  return b * (1 + (marketers.length ? 0.2 : 0)) + mk;
}

// Called once per day
export function updateMarketDaily(S) {
  let inf = 0.0008 + (rng.next() - 0.4) * 0.001;
  if (S.challenge) { const ch = CHALLENGES.find((c) => c.key === S.challenge.key); if (ch && ch.inflation) inf = ch.inflation; }
  S.market.inflation = +(S.market.inflation * (1 + inf)).toFixed(5);
  for (const c of CATEGORIES) {
    const d = (S.market.drift[c.key] || 0) + (rng.next() - 0.5) * 0.03;
    S.market.drift[c.key] = +clamp(d * 0.95, -0.12, 0.12).toFixed(4);
  }
  // competitors react
  const myIdx = priceIndex(S);
  for (const c of S.competitors) {
    if (!c.active) continue;
    c.ad = Math.max(0, (c.ad || 0) - 0.05);
    const r = rng.next();
    if (r < 0.12) { c.price = clamp(c.price - 0.03, 0.8, 1.4); if (c.district === S.district) notify(S, 'n_comp_price', { name: c.key }, 'warn'); }
    else if (r < 0.2) { c.ad = 0.18; }
    else if (r < 0.24 && c.cash > 50000) { c.size = Math.min(6, c.size + 1); c.variety += 20; c.cash -= 40000; }
    else if (r < 0.34) { c.price = clamp(c.price + (myIdx - c.price) * 0.2, 0.8, 1.4); }
    c.cash += 2000 * c.size;
    c.rep = clamp(c.rep + (rng.next() - 0.5) * 1.5, 20, 95);
  }
}

export function spawnCompetitor(S) {
  const name = NEW_COMPETITOR_NAMES[S.competitors.length % NEW_COMPETITOR_NAMES.length];
  const c = { key: 'new_' + S.competitors.length, fa: name[0], en: name[1], district: S.district, price: 0.93, variety: 120, service: 55, rep: 48, size: 2, cash: 30000, color: '#e74c3c', active: true, ad: 0.25 };
  S.competitors.push(c);
  return c;
}

// City ranking by estimated daily revenue
export function cityRanking(S) {
  const days = S.ledger.days.slice(-3);
  const my = days.length ? days.reduce((a, d) => a + d.revenue, 0) / days.length : 0;
  const branchRev = S.branches.reduce((a, b) => a + (b.lastRev || 0), 0);
  const list = [{ key: 'me', me: true, rev: my + branchRev, rep: S.reputation }];
  for (const c of S.competitors) if (c.active) list.push({ key: c.key, fa: c.fa, en: c.en, rev: Math.round(competitorAttr(c) * 2600 * c.size), rep: c.rep, color: c.color });
  list.sort((a, b) => b.rev - a.rev);
  return list;
}
export function districtByKey(k) { return DISTRICTS.find((d) => d.key === k); }
export { district };
