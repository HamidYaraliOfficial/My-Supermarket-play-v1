// Branches, central warehouse, fleet, store expansion and warehouse upgrades.
import { BRANCH_SIZES, PRICE_MODES, DISTRICTS, STORE_LEVELS, VEHICLES, WH_UNITS, HOUR_CURVE } from '../data/catalog.js';
import { book, notify, addXP } from './state.js';
import { uid } from '../core/util.js';
import { competitorAttr } from './market.js';
import { layoutChanged } from './grid.js';
import { clamp, rng } from '../core/util.js';

export const CENTRAL_COST = 60000;
export const CRATE_COST = 88; // one crate = 100 coins of goods at wholesale

export function canOpenBranches(S) { return S.store.level >= 4; }
export function branchCost(S, dkey, size, own) {
  const d = DISTRICTS.find((x) => x.key === dkey);
  const sz = BRANCH_SIZES[size - 1];
  const freeLand = S.ownedLand.indexOf(dkey) >= 0 || (S.landCredits || 0) > 0;
  return Math.round(sz.setup + (own && !freeLand ? d.land * (0.5 + size * 0.25) : 0));
}
export function openBranch(S, dkey, size = 1, own = false) {
  if (!canOpenBranches(S)) return { ok: false, r: 'level' };
  if (S.branches.some((b) => b.district === dkey) || dkey === S.district) return { ok: false, r: 'exists' };
  const cost = branchCost(S, dkey, size, own);
  if (S.money < cost) return { ok: false, r: 'money' };
  book(S, 'capex', cost);
  let free = S.ownedLand.indexOf(dkey) >= 0;
  if (!free && own && (S.landCredits || 0) > 0) { S.landCredits--; free = true; S.ownedLand.push(dkey); }
  const b = { id: uid('b'), district: dkey, size, own: own || free, manager: null, priceMode: 'standard', rep: 45, opened: S.day, lastRev: 0, lastProfit: 0, stock: 0, hist: [] };
  S.branches.push(b);
  addXP(S, 300);
  return { ok: true, b };
}
export function upgradeBranch(S, id) {
  const b = S.branches.find((x) => x.id === id);
  if (!b || b.size >= 3) return false;
  const cost = BRANCH_SIZES[b.size].setup;
  if (S.money < cost) return false;
  book(S, 'capex', cost); b.size++;
  return true;
}
export function assignManager(S, bid, sid) {
  const b = S.branches.find((x) => x.id === bid);
  const s = S.staff.find((x) => x.id === sid);
  if (!b || !s || s.role !== 'branch_manager') return false;
  for (const x of S.branches) if (x.manager === sid) x.manager = null;
  b.manager = sid; s.branch = bid;
  return true;
}
export function buildCentral(S) {
  if (S.central.built || S.store.level < 6 || S.money < CENTRAL_COST) return false;
  book(S, 'capex', CENTRAL_COST); S.central.built = true;
  return true;
}
export function buyCrates(S, n) {
  const cost = n * CRATE_COST;
  if (!S.central.built || S.money < cost) return false;
  book(S, 'purchases', cost); S.central.crates += n;
  return true;
}
export function fleetCrateCap(S) { return S.fleet.reduce((a, v) => a + Math.round(VEHICLES[v.type].cap / 4), 0); }
export function transfer(S, bid, n) {
  const b = S.branches.find((x) => x.id === bid);
  if (!b || !S.central.built) return 0;
  n = Math.min(n, S.central.crates, Math.max(0, fleetCrateCap(S) - (S._transferredToday || 0)));
  if (n <= 0) return 0;
  S.central.crates -= n; b.stock += n; S._transferredToday = (S._transferredToday || 0) + n;
  return n;
}

export function branchDaily(S) {
  let total = 0;
  for (const b of S.branches) {
    const d = DISTRICTS.find((x) => x.key === b.district);
    const sz = BRANCH_SIZES[b.size - 1];
    const pm = PRICE_MODES[b.priceMode];
    const mgr = b.manager && S.staff.find((s) => s.id === b.manager);
    const eff = mgr ? 0.75 + mgr.skill * 0.06 : 0.4;
    const curve = HOUR_CURVE.slice(S.openHour, S.closeHour).reduce((a, x) => a + x, 0);
    let comp = 0;
    for (const c of S.competitors) if (c.active && c.district === b.district) comp += competitorAttr(c);
    const mine = Math.pow(b.rep / 50, 1.2) * pm.attract * Math.pow(b.size, 0.35) * (b.boostUntil && b.boostUntil > S.day ? 1.3 : 1);
    const share = mine / (mine + comp * 0.75 + 0.3);
    const customers = Math.round(d.traffic * curve * sz.mult * share * 0.9 * eff * (0.9 + rng.next() * 0.2));
    const rev = customers * 68 * d.wealth * (1 + pm.margin - 0.26);
    let cogs = rev * (1 - pm.margin);
    // supply from central warehouse crates (cheaper) or local purchases
    const crates = Math.ceil(cogs / 100);
    if (S.central.built) transfer(S, b.id, crates - b.stock);
    const used = Math.min(b.stock, crates);
    b.stock -= used;
    const localCogs = Math.max(0, cogs - used * 100) * 1.08;
    const crateCogs = used * CRATE_COST;
    book(S, 'revenue', rev);
    book(S, 'cogs', crateCogs + localCogs);
    book(S, 'purchases', localCogs);
    const staffCost = sz.staff;
    book(S, 'wages', staffCost);
    const rent = b.own ? 0 : Math.round(d.rent * b.size * 120 * 0.5);
    book(S, 'rent', rent);
    const profit = rev - crateCogs - localCogs - staffCost - rent;
    b.lastRev = Math.round(rev); b.lastProfit = Math.round(profit); b.lastCust = customers;
    b.hist.push({ day: S.day, rev: b.lastRev, profit: b.lastProfit, cust: customers });
    if (b.hist.length > 30) b.hist.shift();
    b.rep = clamp(b.rep + (eff - 0.6) * 3 + pm.rep * 2 + (rng.next() - 0.5), 10, 98);
    total += profit;
  }
  S._transferredToday = 0;
  return total;
}

// ---- main store expansion ----
export function nextLevel(S) { return STORE_LEVELS[S.store.level] || null; }
export function canExpand(S) {
  const n = nextLevel(S);
  if (!n) return { ok: false, r: 'max' };
  if (S.level < n.plvl) return { ok: false, r: 'plvl', n };
  if (S.reputation < n.rep) return { ok: false, r: 'rep', n };
  if (n.branches && S.branches.length < n.branches && S.mode !== 'free') return { ok: false, r: 'branches', n };
  if (S.money < n.cost) return { ok: false, r: 'money', n };
  return { ok: true, n };
}
export function expand(S, force = false) {
  const c = canExpand(S);
  if (!c.ok && !force) return c;
  const n = nextLevel(S);
  if (!force) book(S, 'capex', n.cost);
  S.store.level = n.lvl; S.store.W = n.W; S.store.D = n.D;
  if (n.parking) S.store.parking = true;
  layoutChanged(S);
  addXP(S, 200 * n.lvl);
  notify(S, 'n_expanded', { n: n.lvl }, 'good');
  return { ok: true, n };
}
export function buyParking(S) {
  const cost = 6000;
  if (S.store.parking || S.money < cost || S.store.level < 3) return false;
  book(S, 'capex', cost); S.store.parking = true; return true;
}

// ---- warehouse & fleet ----
export function buyWhUnit(S, key, free = false) {
  const u = WH_UNITS[key];
  if (!u) return false;
  if (!free) { if (u.lvl > S.store.level + 1 || S.money < u.cost) return false; book(S, 'capex', u.cost); }
  S.store.wh[key] = (S.store.wh[key] || 0) + 1;
  return true;
}
export function buyVehicle(S, type) {
  const v = VEHICLES[type];
  if (!v || v.lvl > S.level || S.money < v.cost) return false;
  book(S, 'capex', v.cost);
  S.fleet.push({ id: uid('v'), type });
  return true;
}
export function sellVehicle(S, id) {
  const i = S.fleet.findIndex((v) => v.id === id);
  if (i < 0) return false;
  S.money += Math.round(VEHICLES[S.fleet[i].type].cost * 0.5);
  S.fleet.splice(i, 1);
  return true;
}
export { notify };
