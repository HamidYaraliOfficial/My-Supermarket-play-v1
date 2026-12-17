// Inventory: warehouse lots (FIFO), shelf slots, capacity, expiry & spoilage.
import { EQUIP, WH_UNITS, WH_BASE } from '../data/catalog.js';
import { PRODUCT_BY_ID as P } from '../data/products.js';
import { absDay, book, notify } from './state.js';

export const lotsQty = (lots) => { let s = 0; for (const l of lots) s += l.q; return s; };
export function whQty(S, pid) { const l = S.wh[pid]; return l ? lotsQty(l) : 0; }
export function slotQty(slot) { return lotsQty(slot.lots); }
export function slotCap(eq, slot, pid) {
  const p = P[pid || slot.pid];
  if (!p) return 0;
  return Math.max(1, Math.floor(EQUIP[eq.type].vol / p.space));
}
export function shelfQty(S, pid) {
  let s = 0;
  for (const e of S.store.eq) if (e.slots) for (const sl of e.slots) if (sl.pid === pid) s += slotQty(sl);
  return s;
}
export function totalQty(S, pid) { return whQty(S, pid) + shelfQty(S, pid); }

// storage class used for warehouse capacity
export function whClass(p) { return p.st === 'frozen' ? 'frozen' : p.st === 'cold' || p.st === 'fresh' ? 'cold' : 'dry'; }

export function whCap(S) {
  const cap = { dry: WH_BASE.dry, cold: WH_BASE.cold, frozen: WH_BASE.frozen, truck: WH_BASE.truck, unload: 1 };
  const u = S.store.wh;
  for (const k in u) {
    const d = WH_UNITS[k]; const n = u[k] || 0;
    if (!d || !n) continue;
    if (d.dry) cap.dry += d.dry * n;
    if (d.cold) cap.cold += d.cold * n;
    if (d.frozen) cap.frozen += d.frozen * n;
    if (d.truck) cap.truck += d.truck * n;
    if (d.unload) cap.unload += d.unload * n;
  }
  const keepers = S.staff.filter((s) => s.role === 'warehouse').length;
  if (keepers) { cap.dry = Math.round(cap.dry * 1.1); cap.cold = Math.round(cap.cold * 1.1); cap.frozen = Math.round(cap.frozen * 1.1); }
  return cap;
}
export function whUsage(S) {
  const u = { dry: 0, cold: 0, frozen: 0 };
  for (const pid in S.wh) {
    const p = P[pid]; if (!p) continue;
    u[whClass(p)] += whQty(S, pid) * p.space;
  }
  return u;
}

export function addLot(S, pid, q, c, exp) {
  if (q <= 0) return;
  if (!S.wh[pid]) S.wh[pid] = [];
  S.wh[pid].push({ q, exp, c });
}
// take q units (FIFO = first received first out). Returns taken lots.
export function takeFIFO(lots, q) {
  const out = [];
  while (q > 0 && lots.length) {
    const l = lots[0];
    const t = Math.min(q, l.q);
    out.push({ q: t, exp: l.exp, c: l.c });
    l.q -= t; q -= t;
    if (l.q <= 0) lots.shift();
  }
  return out;
}
export function cleanWh(S, pid) { if (S.wh[pid] && !S.wh[pid].length) delete S.wh[pid]; }

// Can a slot of storage type `st` hold product p?
export function canHold(st, p) {
  if (p.st === 'frozen') return st === 'frozen';
  if (p.st === 'cold') return st === 'cold';
  if (p.st === 'fresh') return st === 'fresh' || st === 'cold';
  return st === 'dry' || st === 'cold'; // dry goods (e.g. drinks) may also go in a fridge
}

// Move products warehouse -> slot. Returns moved count.
export function stockSlot(S, eq, si, pid, want) {
  const slot = eq.slots[si];
  const p = P[pid];
  if (!p || !canHold(EQUIP[eq.type].st, p)) return 0;
  if (slot.pid && slot.pid !== pid) {
    if (slotQty(slot) > 0) unstockSlot(S, eq, si);
  }
  slot.pid = pid;
  const cap = slotCap(eq, slot, pid);
  const room = cap - slotQty(slot);
  const n = Math.min(room, want == null ? room : want, whQty(S, pid));
  if (n <= 0) return 0;
  const lots = takeFIFO(S.wh[pid], n);
  // keep FIFO on the shelf too: older lots in front
  slot.lots = slot.lots.concat(lots);
  slot.tidy = 1;
  cleanWh(S, pid);
  return n;
}
export function unstockSlot(S, eq, si) {
  const slot = eq.slots[si];
  if (!slot.pid) return 0;
  const n = slotQty(slot);
  for (const l of slot.lots) addLot(S, slot.pid, l.q, l.c, l.exp);
  // returned goods go to the front of FIFO order (they are older)
  if (S.wh[slot.pid]) S.wh[slot.pid].sort((a, b) => (a.exp == null ? 1e9 : a.exp) - (b.exp == null ? 1e9 : b.exp));
  slot.lots = [];
  return n;
}
export function clearSlot(S, eq, si) { unstockSlot(S, eq, si); eq.slots[si].pid = null; eq.slots[si].disc = 0; }

// Refill every assigned slot from the warehouse. Returns number of items moved.
export function restockAll(S, filterEq) {
  let n = 0;
  for (const e of S.store.eq) {
    if (!e.slots || (filterEq && e !== filterEq)) continue;
    e.slots.forEach((s, i) => { if (s.pid) n += stockSlot(S, e, i, s.pid); else s.tidy = 1; });
  }
  return n;
}

// All (eq, slotIndex) holding pid with stock
export function slotsWith(S, pid) {
  const out = [];
  for (const e of S.store.eq) if (e.slots) e.slots.forEach((s, i) => { if (s.pid === pid && s.lots.length) out.push([e, i]); });
  return out;
}

export function nearExpiry(p, lot, now) {
  if (lot.exp == null || !p.life) return false;
  return lot.exp - now <= Math.max(1, p.life * 0.2);
}

// Hourly ageing: expired lots become waste. Improper storage / broken fridges speed up decay.
export function processExpiry(S, hours = 1) {
  const now = absDay(S);
  const cap = whCap(S), use = whUsage(S);
  const over = {
    cold: use.cold > cap.cold ? (use.cold - cap.cold) / Math.max(1, use.cold) : 0,
    frozen: use.frozen > cap.frozen ? (use.frozen - cap.frozen) / Math.max(1, use.frozen) : 0,
  };
  const outage = S.mods.some((m) => m.type === 'outage' && m.until > now) && !S.store.eq.some((e) => e.type === 'generator');
  const keeper = S.staff.some((s) => s.role === 'warehouse');
  let spoiledQty = 0, spoiledCost = 0;
  const age = (lots, p, accel) => {
    for (let i = lots.length - 1; i >= 0; i--) {
      const l = lots[i];
      if (l.exp == null) continue;
      if (accel > 1) l.exp -= ((accel - 1) * hours) / 24;
      if (l.exp <= now) {
        spoiledQty += l.q; spoiledCost += l.q * l.c;
        const ps = pstat(S, p.id); ps.spoiled += l.q;
        lots.splice(i, 1);
      }
    }
  };
  for (const pid in S.wh) {
    const p = P[pid]; if (!p) continue;
    const cls = whClass(p);
    let acc = 1;
    if (cls !== 'dry') { acc += (cls === 'frozen' ? 12 : 4) * (over[cls] || 0); if (outage) acc += cls === 'frozen' ? 6 : 3; }
    if (keeper && acc > 1) acc = 1 + (acc - 1) * 0.7;
    age(S.wh[pid], p, acc);
    cleanWh(S, pid);
  }
  for (const e of S.store.eq) {
    if (!e.slots) continue;
    const st = EQUIP[e.type].st;
    const broken = S.store.broken[e.uid] && st !== 'dry' && st !== 'fresh';
    for (const s of e.slots) {
      if (!s.pid) continue;
      const p = P[s.pid];
      let acc = 1;
      if (p.st !== 'dry' && (broken || (outage && st !== 'dry'))) acc = p.st === 'frozen' ? 10 : 4;
      if (p.st === 'fresh' && st === 'cold') acc = 0.7; // chilled produce lasts longer
      if (acc < 1) { for (const l of s.lots) if (l.exp != null) l.exp += ((1 - acc) * hours) / 24; acc = 1; }
      age(s.lots, p, acc);
    }
  }
  if (spoiledQty > 0) {
    book(S, 'waste', spoiledCost);
    S.ledger.today.spoiledQty += spoiledQty;
    S.stats.spoiled += spoiledQty;
    notify(S, 'n_spoiled', { n: spoiledQty }, 'bad');
  }
  // auto-discount products close to expiry
  if (S.settings.autoDiscount !== false) {
    for (const e of S.store.eq) if (e.slots) for (const s of e.slots) {
      if (!s.pid || !s.lots.length) continue;
      const p = P[s.pid];
      const near = nearExpiry(p, s.lots[0], now);
      if (near && s.disc < 0.3) { s.disc = 0.3; s.autoDisc = true; }
      else if (!near && s.autoDisc) { s.disc = 0; s.autoDisc = false; }
    }
  }
  return spoiledQty;
}

// Discard everything expired or near expiry manually
export function discardNearExpiry(S) {
  const now = absDay(S);
  let n = 0, cost = 0;
  const run = (lots, p) => { for (let i = lots.length - 1; i >= 0; i--) if (lots[i].exp != null && lots[i].exp - now <= 0.5) { n += lots[i].q; cost += lots[i].q * lots[i].c; pstat(S, p.id).spoiled += lots[i].q; lots.splice(i, 1); } };
  for (const pid in S.wh) { run(S.wh[pid], P[pid]); cleanWh(S, pid); }
  for (const e of S.store.eq) if (e.slots) for (const s of e.slots) if (s.pid) run(s.lots, P[s.pid]);
  if (n) { book(S, 'waste', cost); S.stats.spoiled += n; S.ledger.today.spoiledQty += n; }
  return n;
}

export function pstat(S, pid) {
  let s = S.pstats[pid];
  if (!s) s = S.pstats[pid] = { sold: 0, rev: 0, cogs: 0, spoiled: 0, missed: 0, bought: 0 };
  return s;
}

// Inventory summary for one product (for the warehouse screen)
export function productInventory(S, pid) {
  const now = absDay(S);
  const p = P[pid];
  let near = 0, wh = 0, shelf = 0, reserved = 0;
  for (const l of S.wh[pid] || []) { wh += l.q; if (nearExpiry(p, l, now)) near += l.q; }
  for (const e of S.store.eq) if (e.slots) for (const s of e.slots) if (s.pid === pid) for (const l of s.lots) { shelf += l.q; if (nearExpiry(p, l, now)) near += l.q; }
  for (const a of S._agents || []) if (a.cart) for (const c of a.cart) if (c.pid === pid) reserved += c.q;
  for (const o of S.orders) if (o.status !== 'done') for (const it of o.items) if (it.pid === pid) reserved += 0;
  const st = pstat(S, pid);
  const incoming = S.orders.filter((o) => o.status !== 'done').reduce((a, o) => a + o.items.filter((i) => i.pid === pid).reduce((b, i) => b + i.qty, 0), 0);
  return { wh, shelf, total: wh + shelf, reserved, near, sold: st.sold, spoiled: st.spoiled, incoming, min: S.minStock[pid] || 0 };
}

export function lowStockList(S) {
  const out = [];
  for (const pid in S.minStock) {
    const m = S.minStock[pid];
    if (!m) continue;
    const t = totalQty(S, pid);
    if (t < m) out.push({ pid, qty: t, min: m });
  }
  return out;
}
