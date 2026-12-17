// Customer AI: spawning, shopping decisions, queues, checkout, satisfaction, dirt and theft.
import { PRODUCTS, PRODUCT_BY_ID as P } from '../data/products.js';
import { EQUIP, CUSTOMER_TYPES, HOUR_CURVE } from '../data/catalog.js';
import { absDay, hour, isOpen, district, book, notify, addXP } from './state.js';
import { rng, clamp } from '../core/util.js';
import { findPath, nearestAccess, payCell, queueCell, inside, centerOf, occupancy } from './grid.js';
import { slotQty, takeFIFO, addLot, pstat, slotsWith, nearExpiry } from './inventory.js';
import { effectivePrice, refPrice, demandOf, stockedSet, marketShare, modMult, hasMod } from './market.js';

const SIZE_F = [0.45, 0.65, 0.85, 1.0, 1.25, 1.6, 1.9];
const SKINS = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#f5d0b0'];
const HAIR = ['#2c1b0e', '#4a2c17', '#000000', '#7b4b2a', '#b5895a', '#d9d9d9'];
let nextId = 1;

export function agents(S) { return S._agents || (S._agents = []); }
export function queues(S) { return S._q || (S._q = {}); }
export function maxAgents(S) { return S.settings.maxCustomers || 22; }

export function spawnRate(S) {
  const d = district(S);
  const h = hour(S);
  let r = d.traffic * HOUR_CURVE[h] * SIZE_F[S.store.level - 1] * marketShare(S) * 2.2;
  r *= modMult(S, 'traffic') * (S.trafficMult || 1);
  r *= 1 + Math.min(0.35, (S.loyalPool || 0) / 250);
  if (hasMod(S, 'custBoost')) r *= 1.3;
  if (d.car > 0.5 && !S.store.parking) r *= 1 - (d.car - 0.5) * 0.5;
  if (S.difficulty === 'easy') r *= 1.15; else if (S.difficulty === 'hard') r *= 0.88;
  return r; // customers per game hour
}

function pickType(S) {
  const mix = district(S).mix;
  const keys = Object.keys(mix);
  return rng.weighted(keys, (k) => mix[k] + (k === 'loyal' ? Math.min(4, (S.loyalPool || 0) / 40) : 0));
}

function shoppingList(S, type) {
  const T = CUSTOMER_TYPES[type];
  const n = rng.int(T.items[0], T.items[1]);
  const stocked = Object.keys(stockedSet(S));
  const list = [];
  const wf = (p) => demandOf(S, p) * (T.aff[p.cat] || 1);
  for (let i = 0; i < n; i++) {
    let p;
    if (stocked.length && rng.next() < 0.78) p = P[rng.weighted(stocked, (id) => wf(P[id]))];
    else p = rng.weighted(PRODUCTS, wf);
    if (p && list.indexOf(p.id) < 0) list.push(p.id);
  }
  return list;
}

export function spawnCustomer(S) {
  const type = pickType(S);
  const T = CUSTOMER_TYPES[type];
  const W = S.store.W;
  const left = rng.next() < 0.5;
  const sx = left ? -9 : W + 9;
  const a = {
    id: nextId++, kind: 'c', type, x: sx, z: -2.6, rot: 0, path: [{ x: 2, z: -2.6 }, { x: 2, z: -0.4 }, { x: 1.5, z: 0.5 }],
    state: 'in', t: 0, speed: 0.62 * T.speed * rng.range(0.9, 1.1), list: shoppingList(S, type), li: 0, cart: [],
    budget: rng.range(T.budget[0], T.budget[1]) * district(S).wealth, spent: 0, found: 0, nf: 0, ps: 0, pn: 0, tidy: 0, tn: 0,
    waited: 0, pat: T.pat * rng.range(0.8, 1.25), gender: rng.next() < 0.5 ? 'm' : 'f', skin: rng.pick(SKINS), hair: rng.pick(HAIR),
    color: T.color, thief: false, bubble: null, cell: -1, walk: 0, kid: type === 'family' && rng.next() < 0.5,
  };
  if (absDay(S) > 3 && !S._thiefHour) {
    const sec = securityLevel(S);
    if (rng.next() < 0.012 * (1 - Math.min(0.85, sec))) { a.thief = true; a.list = a.list.slice(0, 2); S._thiefHour = 1; }
  }
  S.ledger.today.customers++;
  S.stats.customers++;
  agents(S).push(a);
  return a;
}

export function securityLevel(S) {
  let s = 0;
  for (const st of S.staff) if (st.role === 'guard' && st._onShift) s += 0.4 + st.skill * 0.03;
  for (const e of S.store.eq) { const d = EQUIP[e.type]; if (d.security) s += d.security / 100; }
  return Math.min(0.92, s);
}

function setBubble(a, e, t = 3) { a.bubble = { e, t }; }

function moveAgent(S, a, dt) {
  let dist = a.speed * dt;
  const crowd = S._crowd;
  while (dist > 0 && a.path.length) {
    const tg = a.path[0];
    const dx = tg.x - a.x, dz = tg.z - a.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d < 1e-3) { a.path.shift(); continue; }
    let step = Math.min(d, dist);
    // narrow/crowded cells slow people down
    if (crowd && inside(S, Math.floor(a.x), Math.floor(a.z))) {
      const c = crowd[Math.floor(a.z) * S.store.W + Math.floor(a.x)] || 0;
      if (c > 2) step *= 0.6;
    }
    a.x += (dx / d) * step; a.z += (dz / d) * step;
    a.rot = Math.atan2(dx, dz);
    dist -= step;
    a.walk += step * 6;
    if (step >= d - 1e-6) a.path.shift();
  }
  // dirt + heatmap when entering a new cell
  if (inside(S, Math.floor(a.x), Math.floor(a.z))) {
    const ci = Math.floor(a.z) * S.store.W + Math.floor(a.x);
    if (ci !== a.cell) {
      a.cell = ci;
      if (S._heat) S._heat[ci] = (S._heat[ci] || 0) + 1;
      maybeDirt(S, Math.floor(a.x), Math.floor(a.z));
    }
  }
}

function maybeDirt(S, x, z) {
  const bins = S.store.eq.filter((e) => e.type === 'trash_bin').length;
  const p = 0.0045 * Math.max(0.35, 1 - bins * 0.09);
  if (rng.next() > p) return;
  const dirt = S.store.dirt;
  if (dirt.length >= 50 || dirt.some((d) => d.x === x && d.z === z)) return;
  dirt.push({ id: (S._dirtId = (S._dirtId || 0) + 1), x, z, a: 1, k: rng.int(0, 2) });
}

export function cleanliness(S) {
  const area = S.store.W * S.store.D;
  return clamp(1 - S.store.dirt.reduce((s, d) => s + d.a, 0) / (area * 0.06), 0, 1);
}
export function comfortIndex(S) {
  const area = S.store.W * S.store.D;
  let light = 0, decor = 0, comfort = 0;
  for (const e of S.store.eq) { const d = EQUIP[e.type]; light += d.light || 0; decor += d.decor || 0; comfort += d.comfort || 0; }
  const li = clamp(0.35 + (light / area) * 6, 0, 1);
  const de = clamp(0.4 + (decor / area) * 5, 0, 1);
  const co = clamp(0.5 + (comfort / area) * 6, 0, 1);
  const crowd = agents(S).length / Math.max(8, area / 4);
  return clamp(li * 0.4 + de * 0.3 + co * 0.3 - Math.max(0, crowd - 1) * 0.2, 0, 1);
}

// pick next shelf target for current list item
function nextTarget(S, a) {
  const T = CUSTOMER_TYPES[a.type];
  while (a.li < a.list.length) {
    const pid = a.list[a.li];
    let cands = slotsWith(S, pid);
    if (!cands.length && rng.next() < T.sub) {
      const p = P[pid];
      const alts = PRODUCTS.filter((q) => q.group === p.group && q.id !== pid).map((q) => q.id);
      for (const alt of alts) { cands = slotsWith(S, alt); if (cands.length) { a.list[a.li] = alt; break; } }
    }
    if (cands.length) {
      let best = null, bd = 1e9;
      for (const [e, si] of cands) {
        const c = nearestAccess(S, e, a.x, a.z);
        if (!c) continue;
        const d = Math.abs(c.x - a.x) + Math.abs(c.z - a.z);
        if (d < bd) { bd = d; best = { e, si, c }; }
      }
      if (best) {
        a.target = { uid: best.e.uid, si: best.si };
        a.path = findPath(S, a.x, a.z, best.c.x, best.c.z);
        a.state = 'toShelf';
        return;
      }
    }
    // not found
    a.nf++;
    pstat(S, pid).missed++;
    S.ledger.today.missed++;
    if (rng.next() < 0.5) setBubble(a, '❓', 2.5);
    a.li++;
  }
  goCheckoutOrExit(S, a);
}

function eqByUid(S, uid) { return S.store.eq.find((e) => e.uid === uid); }

function lookAndBuy(S, a) {
  const T = CUSTOMER_TYPES[a.type];
  const e = eqByUid(S, a.target.uid);
  const slot = e && e.slots[a.target.si];
  const pid = a.list[a.li];
  if (!slot || slot.pid !== pid || slotQty(slot) <= 0) { a.li += 0; nextTarget(S, a); return; }
  const p = P[pid];
  const ep = effectivePrice(S, pid, slot);
  const r = ep.price / refPrice(S, p);
  const sens = T.sens * district(S).sens;
  let prob = 0.96 * Math.exp(-1.9 * sens * Math.max(0, r - 1.03));
  if (r < 0.97) prob = Math.min(1, prob + T.deal * (0.97 - r) * 1.5);
  prob *= 0.86 + 0.14 * slot.tidy;
  const fresh = slot.lots.length && nearExpiry(p, slot.lots[0], absDay(S)) ? 0.6 : 1;
  if (T.sub < 0.3) prob *= fresh; // picky
  a.ps += clamp(1 - (r - 0.8) * 1.4, 0, 1); a.pn++;
  a.tidy += slot.tidy; a.tn++;
  let qty = 1;
  if (T.qty > 1) qty = Math.max(1, Math.round(rng.range(1, T.qty)));
  qty = Math.min(qty, slotQty(slot));
  if (a.spent + ep.price * qty > a.budget) qty = Math.floor((a.budget - a.spent) / ep.price);
  if (qty > 0 && rng.next() < prob) {
    const lots = takeFIFO(slot.lots, qty);
    a.cart.push({ pid, q: qty, price: ep.price, disc: ep.disc, lots, fresh });
    a.spent += ep.price * qty;
    a.found++;
    slot.tidy = Math.max(0.2, slot.tidy - 0.025 * qty);
    // impulse buy from a neighbouring slot (better near the entrance)
    const cen = centerOf(e);
    const hot = cen.x + cen.z < 9 ? 0.16 : 0.08;
    if (rng.next() < hot) {
      const opts = e.slots.map((s, i) => [s, i]).filter(([s, i]) => i !== a.target.si && s.pid && slotQty(s) > 0);
      if (opts.length) {
        const [s2] = rng.pick(opts);
        const ep2 = effectivePrice(S, s2.pid, s2);
        if (a.spent + ep2.price <= a.budget && ep2.price / refPrice(S, P[s2.pid]) < 1.15) {
          a.cart.push({ pid: s2.pid, q: 1, price: ep2.price, disc: ep2.disc, lots: takeFIFO(s2.lots, 1), fresh: 1 });
          a.spent += ep2.price;
        }
      }
    }
  } else {
    if (r > 1.12) setBubble(a, '💸', 2.5);
    a.nf += 0.5;
  }
  a.li++;
  nextTarget(S, a);
}

function goCheckoutOrExit(S, a) {
  if (!a.cart.length) { leave(S, a, false); return; }
  if (a.thief) { a.state = 'toExit'; a.path = exitPath(S, a); return; }
  const Q = queues(S);
  const outs = S.store.eq.filter((e) => EQUIP[e.type].cat === 'checkout');
  if (!outs.length) { leave(S, a, true); return; }
  const items = a.cart.reduce((s, c) => s + c.q, 0);
  let best = null, bs = 1e9;
  for (const e of outs) {
    const d = EQUIP[e.type];
    if (d.self && items > 12) continue;
    const q = (Q[e.uid] || []).length;
    const operated = d.self || hasCashier(S, e) || (S._owner && S._owner.eq === e.uid);
    const score = q + (operated ? 0 : 2.5) + (d.self ? 0.5 : 0);
    if (score < bs) { bs = score; best = e; }
  }
  if (!best) best = outs[0];
  (Q[best.uid] = Q[best.uid] || []).push(a.id);
  a.co = best.uid;
  a.state = 'toQueue';
  const pos = Q[best.uid].length - 1;
  const c = pos === 0 ? payCell(best) : queueCell(S, best, pos);
  a.qpos = pos;
  a.path = findPath(S, a.x, a.z, c.x, c.z);
}
export function hasCashier(S, e) { return !!(e.cashier && S.staff.some((s) => s.id === e.cashier && s._atPost)); }

function exitPath(S, a) {
  const p = findPath(S, a.x, a.z, 1, 0);
  const W = S.store.W;
  const side = rng.next() < 0.5 ? -9 : W + 9;
  return p.concat([{ x: 2, z: -0.4 }, { x: 2, z: -2.6 }, { x: side, z: -2.6 }]);
}

function returnCart(S, a) {
  for (const c of a.cart) for (const l of c.lots) addLot(S, c.pid, l.q, l.c, l.exp);
  a.cart = [];
}

function leave(S, a, angry) {
  if (angry) { returnCart(S, a); setBubble(a, '😠', 3); }
  else if (!a.cart.length) setBubble(a, a.nf > 0 ? '😕' : '🙂', 2.5);
  if (!a.cart.length) {
    S.ledger.today.lost++;
    finishSatisfaction(S, a, angry ? 0.15 : null);
  }
  a.state = 'toExit';
  a.path = exitPath(S, a);
  removeFromQueue(S, a);
}

function removeFromQueue(S, a) {
  if (!a.co) return;
  const q = queues(S)[a.co];
  if (q) { const i = q.indexOf(a.id); if (i >= 0) q.splice(i, 1); }
  a.co = null;
}

// satisfaction indices 0..1
export function satisfactionIndices(S, a, extra = {}) {
  const found = a.found + a.nf > 0 ? a.found / (a.found + a.nf) : 0.5;
  const pr = a.pn ? a.ps / a.pn : 0.7;
  const fr = a.cart.length ? a.cart.reduce((s, c) => s + c.fresh, 0) / a.cart.length : 1;
  const quality = clamp(0.45 * (S.qualityIdx || 0.82) + 0.55 * fr, 0, 1);
  const clean = cleanliness(S);
  const cashiers = S.staff.filter((s) => s.role === 'cashier' && s._atPost).length;
  const mgr = S.staff.some((s) => s.role === 'manager' && s._onShift) ? 0.15 : 0;
  const staff = clamp(extra.staff != null ? extra.staff : 0.55 + Math.min(0.2, cashiers * 0.08) + mgr + (S.store.eq.some((e) => EQUIP[e.type].office) ? 0.05 : 0), 0, 1);
  const speed = clamp(1 - a.waited / Math.max(1, a.pat * 1.3), 0, 1);
  const order = a.tn ? clamp(a.tidy / a.tn, 0, 1) : 0.8;
  const comfort = comfortIndex(S);
  const d = district(S);
  const parking = S.store.parking ? 1 : clamp(1 - d.car * 0.8, 0, 1);
  return { price: pr, quality, variety: found, clean, staff, speed, order, comfort, parking };
}
const SAT_W = { price: 0.2, quality: 0.1, variety: 0.18, clean: 0.12, staff: 0.08, speed: 0.12, order: 0.08, comfort: 0.07, parking: 0.05 };

function finishSatisfaction(S, a, override, extra) {
  const idx = satisfactionIndices(S, a, extra);
  let sat = 0;
  for (const k in SAT_W) sat += SAT_W[k] * idx[k];
  if (override != null) sat = override;
  sat = clamp(sat, 0, 1);
  a.sat = sat;
  const L = S.ledger.today;
  L.satSum += sat; L.satN++;
  for (const k in idx) L.idx[k] = (L.idx[k] || 0) + idx[k];
  S.reputation = clamp(S.reputation + (sat * 100 - S.reputation) * 0.012, 1, 100);
  S.satAvg = S.satAvg + (sat * 100 - S.satAvg) * 0.05;
  if (sat > 0.72) S.loyalPool = Math.min(300, (S.loyalPool || 0) + (a.type === 'loyal' ? 0.8 : 0.3));
  else if (sat < 0.4) S.loyalPool = Math.max(0, (S.loyalPool || 0) - 0.5);
  return sat;
}

// Complete a purchase at a register
export function completeSale(S, a, e, opt = {}) {
  let total = 0, cogs = 0, items = 0, discItems = 0;
  for (const c of a.cart) {
    total += c.price * c.q;
    let cc = 0; for (const l of c.lots) cc += l.q * l.c;
    cogs += cc; items += c.q;
    if (c.disc > 0) discItems += c.q;
    const ps = pstat(S, c.pid);
    ps.sold += c.q; ps.rev += c.price * c.q; ps.cogs += cc;
  }
  total = +total.toFixed(2);
  book(S, 'revenue', total);
  book(S, 'cogs', cogs);
  if (hasMod(S, 'income')) book(S, 'bonus', +Math.max(0, (total - cogs) * 0.25).toFixed(2));
  const L = S.ledger.today;
  L.served++; L.items += items;
  S.stats.served++; S.stats.sold += items; S.stats.discountSold += discItems;
  if (opt.manual) S.stats.manualServed++;
  addXP(S, Math.max(1, Math.round((total - cogs) / 12)));
  const extra = {};
  if (opt.manual) extra.staff = opt.correct ? 0.95 : 0.6;
  const sat = finishSatisfaction(S, a, null, extra);
  setBubble(a, sat > 0.78 ? '😊' : sat > 0.55 ? '🙂' : '😐', 3);
  a.receipt = { total, items, card: opt.card };
  S._lastReceipt = { total, items, lines: a.cart.map((c) => ({ pid: c.pid, q: c.q, price: c.price })), card: !!opt.card, t: Date.now() };
  a.cart = [];
  removeFromQueue(S, a);
  a.state = 'toExit';
  a.path = exitPath(S, a);
  if (S._sfx) S._sfx('cash');
  return total;
}

// Abstract (off-screen) shopper used when too many agents are active
function abstractShopper(S) {
  const a = spawnCustomer(S);
  agents(S).pop();
  a.x = 2; a.z = 2;
  const T = CUSTOMER_TYPES[a.type];
  for (a.li = 0; a.li < a.list.length; a.li++) {
    const pid = a.list[a.li];
    const c = slotsWith(S, pid);
    if (!c.length) { a.nf++; pstat(S, pid).missed++; continue; }
    const [e, si] = c[0];
    const slot = e.slots[si];
    const ep = effectivePrice(S, pid, slot);
    const r = ep.price / refPrice(S, P[pid]);
    a.ps += clamp(1 - (r - 0.8) * 1.4, 0, 1); a.pn++; a.tidy += slot.tidy; a.tn++;
    if (rng.next() < 0.96 * Math.exp(-1.9 * T.sens * Math.max(0, r - 1.03)) && a.spent + ep.price <= a.budget) {
      a.cart.push({ pid, q: 1, price: ep.price, disc: ep.disc, lots: takeFIFO(slot.lots, 1), fresh: 1 });
      a.spent += ep.price; a.found++;
      slot.tidy = Math.max(0.2, slot.tidy - 0.025);
    }
  }
  const outs = S.store.eq.filter((e) => EQUIP[e.type].cat === 'checkout');
  if (a.cart.length && outs.length && outs.some((e) => EQUIP[e.type].self || hasCashier(S, e))) { a.waited = a.pat * 0.3; completeSale(S, a, outs[0]); }
  else { returnCart(S, a); S.ledger.today.lost++; finishSatisfaction(S, a); }
}

export function updateOwner(S) {
  if (!S._owner) S._owner = { eq: null, manual: null };
  const o = S._owner;
  const outs = S.store.eq.filter((e) => { const d = EQUIP[e.type]; return d.cat === 'checkout' && !d.self; });
  const cur = outs.find((e) => e.uid === o.eq);
  const Q = queues(S);
  if (cur && !hasCashier(S, cur) && ((Q[cur.uid] || []).length || o.manual === cur.uid)) return;
  const free = outs.filter((e) => !hasCashier(S, e));
  const busy = free.filter((e) => (Q[e.uid] || []).length).sort((x, y) => (Q[y.uid] || []).length - (Q[x.uid] || []).length);
  const pick = busy[0] || (cur && !hasCashier(S, cur) ? cur : free[0]);
  o.eq = pick ? pick.uid : null;
  if (o.manual && o.manual !== o.eq) o.manual = null;
}

export function updateCheckouts(S, dt) {
  const Q = queues(S);
  const A = agents(S);
  updateOwner(S);
  for (const e of S.store.eq) {
    const d = EQUIP[e.type];
    if (d.cat !== 'checkout') continue;
    const q = Q[e.uid] || [];
    // keep queue positions updated
    q.forEach((id, i) => {
      const a = A.find((x) => x.id === id);
      if (!a) return;
      if (a.qpos !== i && (a.state === 'queue' || a.state === 'toQueue')) {
        a.qpos = i;
        const c = i === 0 ? payCell(e) : queueCell(S, e, i);
        a.path = findPath(S, a.x, a.z, c.x, c.z);
        a.state = 'toQueue';
      }
    });
    const head = q.length ? A.find((x) => x.id === q[0]) : null;
    e._serving = null;
    if (!head || head.state !== 'queue') { e._prog = 0; continue; }
    let speed = 0;
    if (d.self) speed = d.speed;
    else if (hasCashier(S, e)) {
      const st = S.staff.find((s) => s.id === e.cashier);
      speed = d.speed * (0.7 + 0.12 * st.skill) * (st.energy < 25 ? 0.6 : 1);
    } else if (S._owner && S._owner.eq === e.uid) {
      if (S._owner.manual === e.uid) speed = 0; // player is doing it by hand
      else if (S.settings.autoCheckout !== false) speed = d.speed * 0.6;
    }
    e._serving = head.id;
    if (speed <= 0) continue;
    const need = head.cart.reduce((s, c) => s + c.q, 0) + 1.5;
    e._prog = (e._prog || 0) + speed * dt;
    head.paying = e._prog / need;
    if (e._prog >= need) {
      e._prog = 0;
      if (S._sfx) S._sfx('beep');
      completeSale(S, head, e, { card: rng.next() < 0.55 });
    }
  }
}

// Manual checkout (mini-game) API used by the UI
export function manualHead(S, uid) {
  const q = queues(S)[uid] || [];
  const a = agents(S).find((x) => x.id === q[0]);
  if (!a || a.state !== 'queue') return null;
  return a;
}
export function beginManual(S, uid) { if (!S._owner) S._owner = {}; S._owner.eq = uid; S._owner.manual = uid; return manualHead(S, uid); }
export function finishManual(S, uid, correct, card) {
  const a = manualHead(S, uid);
  const e = S.store.eq.find((x) => x.uid === uid);
  if (S._owner) S._owner.manual = null;
  if (!a || !e) return 0;
  return completeSale(S, a, e, { manual: true, correct, card });
}
export function cancelManual(S) { if (S._owner) S._owner.manual = null; }

function handleExit(S, a) {
  if (a.thief && a.cart.length) {
    const caught = rng.next() < securityLevel(S);
    if (caught) {
      returnCart(S, a); S.stats.theftCaught++; setBubble(a, '🚨', 3);
      notify(S, 'n_thief_caught', {}, 'good');
      S.reputation = Math.min(100, S.reputation + 0.3);
    } else {
      let v = 0;
      for (const c of a.cart) for (const l of c.lots) v += l.q * l.c;
      book(S, 'theft', v);
      notify(S, 'n_theft', { v: Math.round(v) }, 'bad');
      a.cart = [];
    }
    a.thief = false;
  }
}

export function updateCustomers(S, dt) {
  const A = agents(S);
  // crowd map
  const W = S.store.W;
  const crowd = new Uint8Array(W * S.store.D);
  for (const a of A) if (inside(S, Math.floor(a.x), Math.floor(a.z))) crowd[Math.floor(a.z) * W + Math.floor(a.x)]++;
  S._crowd = crowd;
  // spawning
  if (isOpen(S)) {
    S._spawnAcc = (S._spawnAcc || 0) + (spawnRate(S) / 60) * dt;
    while (S._spawnAcc >= 1) {
      S._spawnAcc -= 1;
      if (A.length < maxAgents(S)) spawnCustomer(S);
      else abstractShopper(S);
    }
  }
  for (let i = A.length - 1; i >= 0; i--) {
    const a = A[i];
    if (a.bubble) { a.bubble.t -= dt / 2; if (a.bubble.t <= 0) a.bubble = null; }
    if (a.state === 'queue') {
      a.waited += dt;
      if (a.waited > a.pat * 1.6 && !(S._owner && S._owner.manual === a.co && queues(S)[a.co] && queues(S)[a.co][0] === a.id)) {
        notify(S, 'n_left_queue', {}, 'warn');
        leave(S, a, true);
      } else if (a.waited > a.pat * 0.8 && !a.bubble && rng.next() < 0.02) setBubble(a, '⏳', 2);
      continue;
    }
    if (a.state === 'look') {
      a.t -= dt;
      if (a.t <= 0) lookAndBuy(S, a);
      continue;
    }
    moveAgent(S, a, dt);
    if (a.path.length) continue;
    switch (a.state) {
      case 'in': a.state = 'browse'; nextTarget(S, a); break;
      case 'toShelf': a.state = 'look'; a.t = rng.range(1.5, 3.5) / Math.max(0.5, CUSTOMER_TYPES[a.type].speed); {
        const e = eqByUid(S, a.target.uid);
        if (e) { const c = centerOf(e); a.rot = Math.atan2(c.x - a.x, c.z - a.z); }
      } break;
      case 'toQueue': a.state = 'queue'; break;
      case 'toExit': handleExit(S, a); a.state = 'gone'; break;
      case 'browse': nextTarget(S, a); break;
      default: break;
    }
    if (a.state === 'gone') A.splice(i, 1);
  }
}

// When the layout changes, re-route everyone
export function rerouteAll(S) {
  occupancy(S);
  for (const a of agents(S)) {
    if (a.state === 'toShelf' || a.state === 'look') { a.state = 'browse'; nextTarget(S, a); }
    else if (a.state === 'toQueue' || a.state === 'queue') {
      const e = eqByUid(S, a.co);
      if (!e) { removeFromQueue(S, a); goCheckoutOrExit(S, a); }
      else { const c = a.qpos === 0 ? payCell(e) : queueCell(S, e, a.qpos); a.path = findPath(S, a.x, a.z, c.x, c.z); a.state = 'toQueue'; }
    }
  }
}

export function clearAgents(S) {
  for (const a of agents(S)) if (a.cart && a.cart.length) returnCart(S, a);
  S._agents = []; S._q = {};
}
