// Plays a store with the real simulation (no browser): level-3 store, staff, daily orders, shelves, marketing, 6 days.
// Output: a serialized save string used by scripts/make-screenshots.mjs, so the screenshots show real game state (not mock-ups).
// usage: node scripts/make-showcase-save.mjs <out.txt> [seed]
import fs from 'fs';
import { startGame, advance, G } from '../src/sim/game.js';
import { placeOrder, quote } from '../src/sim/orders.js';
import { restockAll, whQty, addLot } from '../src/sim/inventory.js';
import { refreshCandidates, hire } from '../src/sim/staff.js';
import { assignSlot, setPrice } from '../src/sim/actions.js';
import { buyWhUnit } from '../src/sim/branches.js';
import { claimMission, checkMissions } from '../src/sim/missions.js';
import { MISSIONS } from '../src/data/catalog.js';
import { run as runMkt } from '../src/sim/marketing.js';
import { serialize } from '../src/sim/save.js';
import { PRODUCTS } from '../src/data/products.js';
import { SUPPLIERS, EQUIP, WH_UNITS } from '../src/data/catalog.js';
import { canHold } from '../src/sim/inventory.js';
import { rng } from '../src/core/util.js';
const out = process.argv[2] || 'showcase.txt'; rng.seed(+process.argv[3] || 2026);
const S = startGame({ mode: 'free', storeLevel: 3, money: 60000, name: 'Hamid', unlockAll: true, district: 'residential' }, 1);
S.settings.autoCheckout = true; S.gems = 40;
for (const k of ['rack', 'food_storage', 'hygiene_storage', 'cold_room', 'ind_freezer', 'receiving']) buyWhUnit(S, k, true);
const hireRole = (role, n = 1, shift) => { for (let i = 0; i < n; i++) { let c; for (let t = 0; t < 40 && !c; t++) { refreshCandidates(S, 8); c = S.candidates.find((x) => x.role === role && x.skill >= 2); } if (!c) { refreshCandidates(S, 8); c = S.candidates[0]; } if (c) { c.role = role; hire(S, c.id, c.salary, shift || 'full'); } } };
hireRole('cashier', 2); hireRole('stocker', 2); hireRole('cleaner', 1); hireRole('receiver', 1); hireRole('warehouse', 1); hireRole('guard', 1);
const pop = (cats, st) => PRODUCTS.filter((p) => cats.includes(p.cat) && (!st || st.includes(p.st))).sort((a, b) => b.demand - a.demand);
const orderDay = () => {
  for (const sup of SUPPLIERS) {
    if ((sup.lvl || 1) > S.level) continue;
    const list = pop(sup.cats).slice(0, sup.cats.length > 2 ? 26 : 14);
    const items = list.map((p) => ({ pid: p.id, qty: whQty(S, p.id) < 22 ? 30 : 0 })).filter((x) => x.qty > 0);
    if (!items.length || S.money < 3000) continue;
    let r = placeOrder(S, sup.key, items); let k = items.length;
    while (!r.ok && k > 3) { k = Math.floor(k * 0.7); r = placeOrder(S, sup.key, items.slice(0, k)); }
  }
};
const fillSlots = () => {
  for (const e of S.store.eq) {
    if (!e.slots) continue; const st = EQUIP[e.type].st;
    e.slots.forEach((sl, i) => {
      if (sl.pid) return;
      const stock = Object.keys(S.wh).map((id) => PRODUCTS.find((p) => p.id === id)).filter((p) => p && canHold(st, p) && p.cat !== 'SEA');
      const used = new Set(S.store.eq.flatMap((x) => (x.slots || []).map((s) => s.pid)));
      const cand = stock.filter((p) => !used.has(p.id)).sort((a, b) => b.demand - a.demand)[0];
      if (cand) assignSlot(S, e.uid, i, cand.id, 8);
    });
  }
};
let lastDay = S.day, steps = 0;
orderDay();
while (!(S.day === 8 && S.minute >= 11 * 60 + 40) && steps++ < 1440 * 2 * 9) {
  advance(S, 0.5); S.pendingEvent = null;
  if (S.minute % 60 === 0) { fillSlots(); restockAll(S); }
  if (S.minute === 7 * 60 + 40 || S.minute === 14 * 60) orderDay();
  if (S.day !== lastDay) {
    lastDay = S.day;
    if (S.day === 3) { runMkt(S, 'ad', 'poster'); runMkt(S, 'ad', 'billboard'); }
    if (S.day === 5) runMkt(S, 'campaign', 'weekend_discount');
    if (S.day === 4) { const top = pop(['BEV', 'SNK']).slice(0, 4); for (const p of top) setPrice(S, p.id, Math.round(p.price * 1.05)); }
  }
}
// final "fresh delivery" so the snapshot shows a fully stocked store: every shelf/fridge slot gets a product and stock
{
  const now = S.day - 1 + S.minute / 1440; const used = new Set();
  for (const e of S.store.eq) for (const sl of e.slots || []) if (sl.pid) used.add(sl.pid);
  for (const e of S.store.eq) {
    if (!e.slots) continue; const st = EQUIP[e.type].st;
    e.slots.forEach((sl, i) => {
      let pid = sl.pid;
      if (!pid) { const c = PRODUCTS.filter((p) => canHold(st, p) && !used.has(p.id) && p.cat !== 'SEA').sort((a, b) => b.demand - a.demand)[0]; if (!c) return; pid = c.id; used.add(pid); }
      const p = PRODUCTS.find((x) => x.id === pid);
      addLot(S, pid, 24, p.cost, p.life ? now + p.life * 0.85 : null);
      assignSlot(S, e.uid, i, pid, 12);
    });
  }
  for (let i = 0; i < 2; i++) restockAll(S);
}
checkMissions(S); for (const m of MISSIONS) { try { claimMission(S, m.key); } catch (e) { /* not claimable */ } }
S.speed = 1; S.name = 'Hamid';
const days = S.ledger.days;
console.log('days simulated:', days.length, ' day now', S.day, 'min', S.minute, ' money', Math.round(S.money), ' rep', Math.round(S.reputation));
for (const d of days) console.log(` day ${d.day}: customers ${d.customers} served ${d.served} lost ${d.lost} rev ${Math.round(d.revenue)} net ${Math.round(d.net)}`);
fs.writeFileSync(out, serialize(S)); console.log('wrote', out, (fs.statSync(out).size / 1024).toFixed(0), 'KB');
void G; void quote; void WH_UNITS;
