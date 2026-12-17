// Random city & store events. Each event has an understandable economic effect and player choices.
import { EVENTS, EQUIP } from '../data/catalog.js';
import { CATEGORIES } from '../data/products.js';
import { absDay, absMin, book, notify } from './state.js';
import { rng } from '../core/util.js';
import { addMod, supplierByKey, spawnCompetitor, stockedSet } from './market.js';
import { SUPPLIERS } from '../data/catalog.js';
import { PRODUCT_BY_ID as P } from '../data/products.js';

function stockedCat(S) {
  const cats = {};
  for (const pid in stockedSet(S)) cats[P[pid].cat] = 1;
  const k = Object.keys(cats);
  return k.length ? rng.pick(k) : rng.pick(CATEGORIES).key;
}

export function maybeTriggerEvent(S) {
  if (S.pendingEvent || S.day < 2) return null;
  if ((S._eventsToday || 0) >= 2) return null;
  if (rng.next() > 0.07) return null;
  const now = absDay(S);
  const options = Object.keys(EVENTS).filter((k) => {
    const d = EVENTS[k];
    if (d.needsOrder && !S.orders.some((o) => o.status === 'transit')) return false;
    if (d.needsFridge && !S.store.eq.some((e) => EQUIP[e.type].cat === 'cold' && !S.store.broken[e.uid])) return false;
    if (k === 'competitor_open' && (S.day < 6 || S.competitors.length > 9)) return false;
    return true;
  });
  const key = rng.weighted(options, (k) => EVENTS[k].weight);
  const ev = { key, at: now, params: {} };
  switch (key) {
    case 'demand_spike': case 'wholesale_drop': case 'price_rise': case 'shortage': ev.params.cat = stockedCat(S); break;
    case 'truck_delay': ev.params.order = rng.pick(S.orders.filter((o) => o.status === 'transit')).id; break;
    case 'fridge_break': ev.params.eq = rng.pick(S.store.eq.filter((e) => EQUIP[e.type].cat === 'cold' && !S.store.broken[e.uid])).uid; break;
    case 'supplier_discount': ev.params.sup = rng.pick(SUPPLIERS.filter((s) => (s.lvl || 1) <= S.level)).key; break;
    case 'power_outage': ev.params.gen = S.store.eq.some((e) => e.type === 'generator'); break;
    default: break;
  }
  ev.choices = choicesFor(S, ev);
  S.pendingEvent = ev;
  S._eventsToday = (S._eventsToday || 0) + 1;
  return ev;
}

function choicesFor(S, ev) {
  switch (ev.key) {
    case 'truck_delay': return [{ k: 'c_express', cost: 150 }, { k: 'c_accept' }];
    case 'fridge_break': return [{ k: 'c_repair_now', cost: 350 }, { k: 'c_repair_later' }];
    case 'power_outage': return ev.params.gen ? [{ k: 'c_ok' }] : [{ k: 'c_rent_gen', cost: 300 }, { k: 'c_wait' }];
    case 'competitor_open': return [{ k: 'c_counter_ad', cost: 400 }, { k: 'c_ignore' }];
    case 'demand_spike': return [{ k: 'c_ok' }];
    case 'shortage': return [{ k: 'c_ok' }];
    default: return [{ k: 'c_ok' }];
  }
}

export function resolveEvent(S, idx) {
  const ev = S.pendingEvent;
  if (!ev) return;
  const ch = ev.choices[idx] || ev.choices[0];
  if (ch.cost) {
    if (S.money < ch.cost) { notify(S, 'e_money', {}, 'bad'); return false; }
    book(S, 'other', ch.cost);
  }
  const now = absDay(S);
  const p = ev.params;
  switch (ev.key) {
    case 'demand_spike': addMod(S, { type: 'demand', cat: p.cat, mult: 1.7, until: now + 1.5 }); break;
    case 'wholesale_drop': addMod(S, { type: 'cost', cat: p.cat, mult: 0.85, until: now + 2 }); break;
    case 'price_rise': addMod(S, { type: 'price', cat: p.cat, mult: 1.12, until: now + 5 }); break;
    case 'shortage': addMod(S, { type: 'shortage', cat: p.cat, mult: 0.3, until: now + 3 }); addMod(S, { type: 'cost', cat: p.cat, mult: 1.1, until: now + 3 }); break;
    case 'truck_delay': if (ch.k === 'c_accept') { const o = S.orders.find((x) => x.id === p.order); if (o) o.eta += 180; } break;
    case 'fridge_break': if (ch.k === 'c_repair_later') S.store.broken[p.eq] = Math.floor(now) + 1; break;
    case 'power_outage': if (!p.gen && ch.k === 'c_wait') addMod(S, { type: 'outage', mult: 1, until: now + 3 / 24 }); break;
    case 'rush': addMod(S, { type: 'traffic', mult: 2, until: now + 2 / 24 }); break;
    case 'holiday': addMod(S, { type: 'traffic', mult: 1.45, until: Math.floor(now) + 1 }); break;
    case 'festival': addMod(S, { type: 'traffic', mult: 1.3, until: now + 2 }); addMod(S, { type: 'demand', cat: 'SEA', mult: 2, until: now + 2 }); break;
    case 'competitor_open': { const c = spawnCompetitor(S); p.name = c.key; if (ch.k === 'c_counter_ad') S.marketing.active.push({ kind: 'ad', key: 'discount_banner', start: now, startDay: S.day, until: now + 3, boost: 0.12, cost: ch.cost, base: 0 }); break; }
    case 'supplier_discount': addMod(S, { type: 'supplierDisc', sup: p.sup, mult: 0.8, until: Math.floor(now) + 1 }); break;
    default: break;
  }
  S.pendingEvent = null;
  void absMin; void supplierByKey;
  return true;
}

// broken fridges get fixed at the start of a new day if scheduled
export function eventsDaily(S) {
  for (const uid in S.store.broken) if (S.store.broken[uid] <= S.day - 1 + 0.01) delete S.store.broken[uid];
  S._eventsToday = 0;
}
