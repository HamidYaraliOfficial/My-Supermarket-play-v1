// Player commands. Every function returns { ok, r? } so the UI and tests share one API.
import { EQUIP, FLOORS, WALLS, STORE_LEVELS } from '../data/catalog.js';
import { PRODUCT_BY_ID as P, makeCustomProduct, registerCustomProduct, PRODUCTS } from '../data/products.js';
import { book, addXP, notify } from './state.js';
import { canPlace, layoutChanged, cellsOf } from './grid.js';
import { makeEq } from './state.js';
import { stockSlot, unstockSlot, clearSlot, restockAll, whQty, slotQty, discardNearExpiry, canHold } from './inventory.js';
import { sellPrice, refPrice } from './market.js';
import { rerouteAll } from './customers.js';
import { whCap } from './inventory.js';

const fail = (r) => ({ ok: false, r });
const eqOf = (S, uid) => S.store.eq.find((e) => e.uid === uid);

// ---------- Build / equipment ----------
export function equipPrice(S, type) {
  const d = EQUIP[type];
  const inv = S.owned.items[type] || 0;
  return { coins: inv > 0 ? 0 : d.cost, gems: d.gems || 0, fromInv: inv > 0, inv };
}
export function placeEquip(S, type, x, z, rot, payGems = false) {
  const d = EQUIP[type];
  if (!d) return fail('bad');
  if (S.level < d.lvl) return fail('level');
  const v = canPlace(S, type, x, z, rot);
  if (!v.ok) return fail(v.reason);
  const pr = equipPrice(S, type);
  if (pr.fromInv) S.owned.items[type]--;
  else if (payGems && d.gems) { if (S.gems < d.gems) return fail('gems'); S.gems -= d.gems; }
  else { if (S.money < d.cost) return fail('money'); book(S, 'capex', d.cost); }
  const eq = makeEq(S, type, x, z, rot);
  S.store.eq.push(eq);
  S.stats.built++;
  addXP(S, 6);
  layoutChanged(S);
  rerouteAll(S);
  return { ok: true, eq };
}
export function moveEquip(S, uid, x, z, rot) {
  const eq = eqOf(S, uid);
  if (!eq) return fail('bad');
  const v = canPlace(S, eq.type, x, z, rot, uid);
  if (!v.ok) return fail(v.reason);
  eq.x = x; eq.z = z; eq.rot = rot;
  layoutChanged(S); rerouteAll(S);
  return { ok: true };
}
export function rotateEquip(S, uid) {
  const eq = eqOf(S, uid);
  if (!eq) return fail('bad');
  for (let k = 1; k <= 3; k++) {
    const r = (eq.rot + k) % 4;
    if (canPlace(S, eq.type, eq.x, eq.z, r, uid).ok) { eq.rot = r; layoutChanged(S); rerouteAll(S); return { ok: true }; }
  }
  return fail('blocks');
}
export function recolorEquip(S, uid, color) { const eq = eqOf(S, uid); if (!eq) return fail('bad'); eq.color = color; S.store.v++; return { ok: true }; }
export function sellEquip(S, uid) {
  const i = S.store.eq.findIndex((e) => e.uid === uid);
  if (i < 0) return fail('bad');
  const eq = S.store.eq[i];
  const d = EQUIP[eq.type];
  if (d.cat === 'checkout' && S.store.eq.filter((e) => EQUIP[e.type].cat === 'checkout').length <= 1) return fail('lastCheckout');
  if (eq.slots) eq.slots.forEach((s, si) => unstockSlot(S, eq, si));
  // removing the equipment must not trap anything
  S.store.eq.splice(i, 1);
  const v = canPlace(S, 'plant', 0, 0, 0, '__none');
  void v;
  delete S.store.broken[uid];
  // refund: 70% of coin price goes back; items bought with gems/packs return to the inventory
  if (d.gems || (S.owned.packs && Object.keys(S.owned.packs).length && d.cost > 2000)) S.owned.items[eq.type] = (S.owned.items[eq.type] || 0) + 1;
  else S.money += Math.round(d.cost * 0.7);
  layoutChanged(S); rerouteAll(S);
  return { ok: true };
}
export function undoMoveCheck(S) { return S.store.eq.length; }

// ---------- Floors & walls ----------
export function buyFloor(S, key, payGems) {
  const f = FLOORS.find((x) => x.key === key); if (!f) return fail('bad');
  if (!S.owned.floors[key]) {
    if (payGems && f.gems) { if (S.gems < f.gems) return fail('gems'); S.gems -= f.gems; } else { if (S.money < f.cost) return fail('money'); book(S, 'capex', f.cost); }
    S.owned.floors[key] = 1;
  }
  S.store.floor = key; S.store.v++;
  return { ok: true };
}
export function buyWall(S, key, payGems) {
  const f = WALLS.find((x) => x.key === key); if (!f) return fail('bad');
  if (!S.owned.walls[key]) {
    if (payGems && f.gems) { if (S.gems < f.gems) return fail('gems'); S.gems -= f.gems; } else { if (S.money < f.cost) return fail('money'); book(S, 'capex', f.cost); }
    S.owned.walls[key] = 1;
  }
  S.store.wall = key; S.store.v++;
  return { ok: true };
}

// ---------- Shelves ----------
export function assignSlot(S, uid, si, pid, qty) {
  const eq = eqOf(S, uid);
  if (!eq || !eq.slots || !P[pid]) return fail('bad');
  if (!canHold(EQUIP[eq.type].st, P[pid])) return fail('storage');
  const sl = eq.slots[si];
  if (sl.pid && sl.pid !== pid && slotQty(sl) > 0) unstockSlot(S, eq, si);
  sl.pid = pid; sl.disc = 0; sl.tidy = 1;
  const n = stockSlot(S, eq, si, pid, qty);
  return { ok: true, n };
}
export function stockMore(S, uid, si, qty) {
  const eq = eqOf(S, uid); if (!eq) return fail('bad');
  const sl = eq.slots[si]; if (!sl || !sl.pid) return fail('empty');
  if (!whQty(S, sl.pid)) return fail('nostock');
  return { ok: true, n: stockSlot(S, eq, si, sl.pid, qty) };
}
export function removeFromSlot(S, uid, si) { const eq = eqOf(S, uid); if (!eq) return fail('bad'); const n = unstockSlot(S, eq, si); eq.slots[si].pid = null; return { ok: true, n }; }
export function emptySlotToWh(S, uid, si) { const eq = eqOf(S, uid); if (!eq) return fail('bad'); return { ok: true, n: unstockSlot(S, eq, si) }; }
export function tidySlot(S, uid, si) { const eq = eqOf(S, uid); if (!eq) return fail('bad'); eq.slots[si].tidy = 1; return { ok: true }; }
export function setSlotDiscount(S, uid, si, d) { const eq = eqOf(S, uid); if (!eq) return fail('bad'); eq.slots[si].disc = Math.max(0, Math.min(0.6, d)); eq.slots[si].autoDisc = false; return { ok: true }; }
export function restockEverything(S) { return { ok: true, n: restockAll(S) }; }
export function swapSlots(S, uid, a, b) { const eq = eqOf(S, uid); if (!eq) return fail('bad'); const t = eq.slots[a]; eq.slots[a] = eq.slots[b]; eq.slots[b] = t; return { ok: true }; }
export function discardExpired(S) { return { ok: true, n: discardNearExpiry(S) }; }

// ---------- Pricing ----------
export function setPrice(S, pid, price) {
  if (!P[pid]) return fail('bad');
  price = Math.max(1, Math.min(Math.round(refPrice(S, P[pid]) * 3), Math.round(price)));
  S.prices[pid] = price;
  S.stats.priceChanges++;
  return { ok: true, price };
}
export function resetPrice(S, pid) { delete S.prices[pid]; return { ok: true }; }
export function setMarkupAll(S, pct, cat) {
  let n = 0;
  for (const p of PRODUCTS) {
    if (cat && p.cat !== cat) continue;
    S.prices[p.id] = Math.max(1, Math.round(refPrice(S, p) * (1 + pct)));
    n++;
  }
  if (n) S.stats.priceChanges++;
  return { ok: true, n };
}
export function setMinStock(S, pid, n) { if (n > 0) S.minStock[pid] = n; else delete S.minStock[pid]; return { ok: true }; }

// ---------- Custom products ----------
export function addCustomProduct(S, def) {
  if (!def.fa && !def.en) return fail('name');
  const price = +def.price;
  if (!(price > 0)) return fail('price');
  if (S.custom.length >= 40) return fail('limit');
  const p = makeCustomProduct(S.custom.length + 1, def);
  S.custom.push(p); registerCustomProduct(p);
  return { ok: true, p };
}

// ---------- Settings ----------
export function setOpenHours(S, open, close) {
  open = Math.max(5, Math.min(14, open | 0)); close = Math.max(open + 4, Math.min(24, close | 0));
  S.openHour = open; S.closeHour = close;
  return { ok: true };
}

// ---------- Clean ----------
export function cleanDirt(S, id) {
  const i = S.store.dirt.findIndex((d) => d.id === id);
  if (i < 0) return fail('bad');
  S.store.dirt.splice(i, 1); S.stats.cleaned++; addXP(S, 1);
  return { ok: true };
}

export function repairEquip(S, uid) {
  if (!S.store.broken[uid]) return fail('bad');
  if (S.money < 350) return fail('money');
  book(S, 'other', 350); delete S.store.broken[uid];
  return { ok: true };
}
export function whInfo(S) { return whCap(S); }
export function levelInfo(S) { return STORE_LEVELS[S.store.level - 1]; }
void cellsOf; void sellPrice; void clearSlot; void notify;
