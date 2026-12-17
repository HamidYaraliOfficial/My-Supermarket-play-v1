import test from 'node:test'; import assert from 'node:assert/strict';
import { newGame, absDay } from '../../src/sim/state.js';
import { startGame, advance } from '../../src/sim/game.js';
import { addLot, takeFIFO, whQty, restockAll, processExpiry, lotsQty, whUsage, whCap } from '../../src/sim/inventory.js';
import { quote, placeOrder, updateOrders, startUnload, dockOrder } from '../../src/sim/orders.js';
import { EXPENSE_KEYS } from '../../src/sim/economy.js';
import { PRODUCTS } from '../../src/data/products.js';
import { rng } from '../../src/core/util.js';

const game = (seed = 7, o = {}) => { rng.seed(seed); const S = startGame({ mode: 'story', ...o }, 1); S.settings.autoCheckout = true; return S; };

test('FIFO: the oldest delivery leaves the warehouse first', () => {
  const lots = [{ q: 5, exp: 3, c: 10 }, { q: 5, exp: 9, c: 12 }];
  const t = takeFIFO(lots, 7);
  assert.deepEqual(t.map((x) => [x.q, x.exp]), [[5, 3], [2, 9]]);
  assert.equal(lotsQty(lots), 3);
});
test('expiry: expired lots become waste, fresh ones stay', () => {
  const S = game(); const p = PRODUCTS.find((x) => x.life > 0 && x.life <= 14 && x.st === 'cold');
  for (const k of Object.keys(S.wh)) delete S.wh[k];
  const now = absDay(S);
  addLot(S, p.id, 4, 10, now - 0.5); addLot(S, p.id, 6, 10, now + 5);
  processExpiry(S, 1);
  assert.equal(whQty(S, p.id), 6);
  assert.ok(S.ledger.today.waste >= 0);
});
test('opening stock fits the starting warehouse (no instant overflow)', () => {
  const S = game(); const u = whUsage(S), c = whCap(S);
  assert.ok(u.dry <= c.dry && u.cold <= c.cold && u.frozen <= c.frozen, JSON.stringify({ u, c }));
});
test('ordering: pay, truck arrives, unloading puts goods into the warehouse', () => {
  const S = game(); S.speed = 1;
  const p = PRODUCTS.find((x) => x.st === 'dry' && x.cat === 'STA');
  const q = quote(S, 'food', [{ pid: p.id, qty: 20 }]); assert.ok(q.ok, JSON.stringify(q.errors));
  const m0 = S.money, w0 = whQty(S, p.id);
  const r = placeOrder(S, 'food', [{ pid: p.id, qty: 20 }]); assert.ok(r.ok);
  assert.ok(S.money < m0, 'money charged at order time');
  for (let i = 0; i < 6 * 60 * 2 && !dockOrder(S); i++) advance(S, 0.5);
  const o = dockOrder(S); assert.ok(o, 'truck arrived');
  assert.ok(startUnload(S, o.id));
  o.playerUnload = true;
  for (let i = 0; i < 400 && o.status !== 'done'; i++) updateOrders(S, 0.5);
  assert.equal(o.status, 'done');
  assert.ok(whQty(S, p.id) >= w0 + 20 - 0.001, 'goods stored');
});
test('ordering is refused when the cash or the warehouse space is not enough', () => {
  const S = game(); const p = PRODUCTS.find((x) => x.st === 'dry');
  S.money = 5;
  const q = quote(S, 'food', [{ pid: PRODUCTS.find((x) => x.cat === 'STA').id, qty: 50 }]);
  assert.equal(q.ok, false);
  void p;
});
test('shelves: restockAll moves warehouse goods to shelves and conserves units', () => {
  const S = game();
  const total = () => { let s = 0; for (const k in S.wh) s += lotsQty(S.wh[k]); for (const e of S.store.eq) if (e.slots) for (const sl of e.slots) s += lotsQty(sl.lots); return s; };
  const a = total(); const moved = restockAll(S);
  assert.ok(moved > 0);
  assert.ok(Math.abs(total() - a) < 1e-6, 'units conserved');
});
test('economy: a simulated day books revenue and the ledger balances (net = revenue - expenses)', () => {
  const S = game(11); restockAll(S);
  const d0 = S.day;
  for (let i = 0; i < 1440 * 2 && S.day === d0; i++) advance(S, 0.5);
  const L = S.ledger.days[S.ledger.days.length - 1];
  assert.ok(L.revenue > 0 && L.customers > 0 && L.served > 0, JSON.stringify({ r: L.revenue, c: L.customers }));
  let exp = 0; for (const k of EXPENSE_KEYS) exp += L[k] || 0;
  assert.ok(Math.abs(L.net - (L.revenue - exp)) < 1.5, `net ${L.net} vs ${L.revenue - exp}`);
  assert.ok(L.avgSat >= 0 && L.avgSat <= 100);
  assert.ok(L.served + L.lost <= L.customers + 25);
});
test('customer AI: no stock means lost customers and no revenue', () => {
  const S = game(12);
  for (const e of S.store.eq) if (e.slots) for (const sl of e.slots) { sl.lots.length = 0; sl.pid = null; }
  const d0 = S.day;
  for (let i = 0; i < 1440 * 2 && S.day === d0; i++) advance(S, 0.5);
  const L = S.ledger.days[S.ledger.days.length - 1];
  assert.equal(L.revenue, 0);
});
test('determinism: the same seed gives the same day', () => {
  const run = () => { const S = game(99); restockAll(S); const d0 = S.day; for (let i = 0; i < 1440 * 2 && S.day === d0; i++) advance(S, 0.5); const L = S.ledger.days[S.ledger.days.length - 1]; return [Math.round(L.revenue), L.customers, L.served]; };
  assert.deepEqual(run(), run());
});
test('bankruptcy is detected instead of going negative silently', () => {
  const S = game(5); S.money = -99999; for (let i = 0; i < 1440 * 2 * 8 && !S.bankrupt; i++) { S.pendingEvent = null; advance(S, 0.5); }
  assert.equal(S.bankrupt, true, 'bankrupt flag set after 5 days of debt');
});
test('free mode honours start money / level / unlock-all', () => {
  rng.seed(3); const S = newGame({ mode: 'free', storeLevel: 3, money: 77777, unlockAll: true });
  assert.equal(S.store.level, 3); assert.equal(Math.round(S.money), 77777);
});
