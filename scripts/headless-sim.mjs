// Headless simulation (no browser): plays a few days with a simple autopilot and prints stats.
import { startGame, advance, G } from '../src/sim/game.js';
import { placeOrder, quote } from '../src/sim/orders.js';
import { restockAll, whQty } from '../src/sim/inventory.js';
import { hire, refreshCandidates } from '../src/sim/staff.js';
import { PRODUCTS } from '../src/data/products.js';
import { rng } from '../src/core/util.js';
rng.seed(42);
const days = +process.argv[2] || 5;
const S = startGame({ mode: 'story' }, 1);
S.settings.autoCheckout = true;
console.log('start money', S.money, 'shelves', S.store.eq.filter((e) => e.slots).length);
let lastDay = S.day;
const t0 = Date.now();
for (let step = 0; step < days * 1440 * 2 && S.day < 1 + days; step++) {
  advance(S, 0.5);
  if (S.minute % 60 === 0 && Math.floor(S.minute / 60) === 7) { restockAll(S); }
  if (S.day !== lastDay) {
    const L = S.ledger.days[S.ledger.days.length - 1];
    console.log(`day ${L.day}: cust ${L.customers} served ${L.served} lost ${L.lost} items ${L.items} rev ${Math.round(L.revenue)} cogs ${Math.round(L.cogs)} wages ${L.wages} rent ${L.rent} pow ${L.power} net ${Math.round(L.net)} sat ${L.avgSat} money ${Math.round(S.money)}`);
    lastDay = S.day;
  }
}
console.log('elapsed ms', Date.now() - t0, 'money', Math.round(S.money), 'rep', Math.round(S.reputation));
