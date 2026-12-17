// Purchasing from suppliers, truck delivery, unloading into the warehouse.
import { PRODUCT_BY_ID as P } from '../data/products.js';
import { VEHICLES } from '../data/catalog.js';
import { absMin, absDay, book, notify, addXP } from './state.js';
import { supplierByKey, wholesale, modMult, hasMod } from './market.js';
import { whCap, whUsage, whClass, addLot, pstat } from './inventory.js';
import { rng } from '../core/util.js';

export function fleetCap(S) {
  let cap = 0, cold = 0;
  for (const v of S.fleet) { const d = VEHICLES[v.type]; cap += d.cap; if (d.cold) cold += d.cap; }
  return { cap, cold };
}

export function quote(S, supKey, items) {
  const sup = supplierByKey(supKey);
  const lines = [];
  let sub = 0, qtyAll = 0;
  const vol = { dry: 0, cold: 0, frozen: 0 };
  const errors = [];
  for (const it of items) {
    const p = P[it.pid];
    if (!p || it.qty <= 0) continue;
    let lim = sup.limit;
    if (modMult(S, 'shortage', p.cat) < 1) lim = Math.floor(lim * 0.3);
    if (it.qty > lim) errors.push({ k: 'e_limit', p: { n: lim, name: p.id } });
    const unit = wholesale(S, p, sup);
    lines.push({ pid: p.id, qty: it.qty, unit, line: +(unit * it.qty).toFixed(2) });
    sub += unit * it.qty; qtyAll += it.qty;
    vol[whClass(p)] += p.space * it.qty;
  }
  let bulk = 0;
  for (const [q, d] of sup.bulk) if (qtyAll >= q) bulk = d;
  const discount = sub * bulk;
  let ship = sup.ship + (vol.dry + vol.cold + vol.frozen) * sup.shipVol;
  const fc = fleetCap(S);
  const totalVol = vol.dry + vol.cold + vol.frozen;
  const ownFleet = fc.cap >= totalVol * 0.5 && fc.cap > 0;
  if (ownFleet) ship *= 0.5;
  if (S.staff.some((s) => s.role === 'transport')) ship *= 0.8;
  let rewardDisc = 0;
  if (hasMod(S, 'nextOrderDisc')) rewardDisc = (sub - discount) * 0.1;
  const total = sub - discount - rewardDisc + ship;
  // capacity checks
  const cap = whCap(S), use = whUsage(S);
  const incoming = incomingVolume(S);
  if (use.dry + incoming.dry + vol.dry > cap.dry + 0.01) errors.push({ k: 'e_wh_dry' });
  if (use.cold + incoming.cold + vol.cold > cap.cold * 1.15 + 0.01) errors.push({ k: 'e_wh_cold' });
  if (use.frozen + incoming.frozen + vol.frozen > cap.frozen * 1.15 + 0.01) errors.push({ k: 'e_wh_frozen' });
  const truck = cap.truck + fc.cap;
  if (totalVol > truck) errors.push({ k: 'e_truck', p: { n: Math.round(truck) } });
  if (sub - discount < sup.min && lines.length) errors.push({ k: 'e_min', p: { n: sup.min } });
  if (!lines.length) errors.push({ k: 'e_empty' });
  if (total > S.money) errors.push({ k: 'e_money' });
  return { sup: supKey, lines, sub: +sub.toFixed(2), bulk, discount: +discount.toFixed(2), rewardDisc: +rewardDisc.toFixed(2), ship: +ship.toFixed(2), total: +total.toFixed(2), vol, totalVol, truck, ownFleet, errors, ok: errors.length === 0 };
}

export function incomingVolume(S) {
  const v = { dry: 0, cold: 0, frozen: 0 };
  for (const o of S.orders) if (o.status !== 'done') for (const it of o.items) { const p = P[it.pid]; if (p) v[whClass(p)] += p.space * it.qty; }
  return v;
}

export function placeOrder(S, supKey, items, auto = false) {
  const q = quote(S, supKey, items);
  if (!q.ok) return { ok: false, q };
  const sup = supplierByKey(supKey);
  const now = absMin(S);
  let prep = sup.prep, travel = sup.travel;
  if (q.ownFleet) travel *= 0.7;
  if (S.staff.some((s) => s.role === 'transport')) travel *= 0.85;
  if (hasMod(S, 'fastDelivery')) { prep *= 0.4; travel *= 0.5; }
  const delayed = rng.next() > sup.rel;
  if (delayed) travel += 60 + rng.int(0, 120);
  const o = {
    id: S.nextOrder++, sup: supKey, items: q.lines.map((l) => ({ pid: l.pid, qty: l.qty, unit: l.unit })),
    goods: +(q.sub - q.discount - q.rewardDisc).toFixed(2), ship: q.ship, total: q.total,
    placed: now, readyAt: now + prep, eta: now + prep + travel, status: 'prep', unload: 0, auto, quality: sup.quality,
  };
  S.orders.push(o);
  book(S, 'purchases', o.goods);
  book(S, 'transport', o.ship);
  if (q.rewardDisc > 0) S.mods = S.mods.filter((m) => m.type !== 'nextOrderDisc');
  for (const l of q.lines) pstat(S, l.pid).bought += l.qty;
  return { ok: true, order: o, q };
}

// status flow: prep -> transit -> arrived (waiting at dock) -> unloading -> done
export function updateOrders(S, dtMin) {
  const now = absMin(S);
  const cap = whCap(S);
  const receivers = S.staff.filter((s) => (s.role === 'receiver' || s.role === 'warehouse') && s._onShift);
  let dockBusy = S.orders.some((o) => o.status === 'arrived' || o.status === 'unloading');
  for (const o of S.orders) {
    if (o.status === 'prep' && now >= o.readyAt) o.status = 'transit';
    if (o.status === 'transit' && now >= o.eta && !dockBusy) {
      o.status = 'arrived'; o.arrivedAt = now; dockBusy = true;
      notify(S, 'n_truck', { id: o.id }, 'info');
      if (S._sfx) S._sfx('truck');
    }
    if (o.status === 'arrived' && receivers.length) o.status = 'unloading';
    if (o.status === 'unloading') {
      // units per game minute
      let rate = (o.playerUnload ? 6 : 0) + receivers.reduce((a, s) => a + 3 + s.skill * 1.2, 0);
      rate *= cap.unload;
      const total = o.items.reduce((a, i) => a + i.qty, 0);
      o.unload += (rate * dtMin) / Math.max(1, total);
      if (o.unload >= 1) finishUnload(S, o);
    }
  }
  if (S.orders.length > 40) S.orders = S.orders.filter((o) => o.status !== 'done').concat(S.orders.filter((o) => o.status === 'done').slice(-15));
}

export function startUnload(S, id) {
  const o = S.orders.find((x) => x.id === id);
  if (!o || (o.status !== 'arrived' && o.status !== 'unloading')) return false;
  o.status = 'unloading'; o.playerUnload = true;
  return true;
}

export function finishUnload(S, o) {
  const day = absDay(S);
  for (const it of o.items) {
    const p = P[it.pid];
    if (!p) continue;
    let exp = null;
    if (p.life) {
      const age = rng.range(0, 0.12) * p.life; // production date before delivery
      exp = day + p.life * (0.85 + 0.15 * o.quality) - age;
    }
    addLot(S, p.id, it.qty, +(it.unit + o.ship / Math.max(1, o.items.reduce((a, i) => a + i.qty, 0))).toFixed(2), exp);
  }
  o.status = 'done'; o.doneAt = absMin(S);
  S.qualityIdx = +((S.qualityIdx || 0.82) * 0.7 + o.quality * 0.3).toFixed(3);
  S.stats.ordersReceived++;
  addXP(S, 10);
  notify(S, 'n_unloaded', { id: o.id }, 'good');
}

export function dockOrder(S) { return S.orders.find((o) => o.status === 'arrived' || o.status === 'unloading'); }
export function activeOrders(S) { return S.orders.filter((o) => o.status !== 'done'); }
export function inTransit(S) { return S.orders.filter((o) => o.status === 'transit'); }

// Auto re-order (purchasing manager / store manager): items under minimum stock
export function autoReorder(S, totalQtyFn) {
  if (!S.staff.some((s) => s.role === 'orders' || s.role === 'manager')) return 0;
  const bySup = {};
  for (const pid in S.minStock) {
    const m = S.minStock[pid];
    if (!m) continue;
    const pending = S.orders.some((o) => o.status !== 'done' && o.items.some((i) => i.pid === pid));
    if (pending) continue;
    const have = totalQtyFn(S, pid);
    if (have >= m) continue;
    const p = P[pid];
    const sups = require_sups(S, p);
    if (!sups.length) continue;
    const sup = sups[0];
    (bySup[sup.key] = bySup[sup.key] || []).push({ pid, qty: Math.max(m * 2 - have, 6) });
  }
  let n = 0;
  for (const k in bySup) {
    if (S.money < 1500) break;
    const r = placeOrder(S, k, bySup[k], true);
    if (r.ok) { n++; notify(S, 'n_autoorder', { id: r.order.id }, 'info'); }
  }
  return n;
}
import { suppliersFor } from './market.js';
function require_sups(S, p) { return suppliersFor(S, p).sort((a, b) => wholesale(S, p, a) - wholesale(S, p, b)); }
