// End-of-day accounting, reports and product profitability analysis.
import { EQUIP, VEHICLES, WH_UNITS } from '../data/catalog.js';
import { PRODUCT_BY_ID as P } from '../data/products.js';
import { book, district, emptyLedger, notify } from './state.js';
import { pstat } from './inventory.js';
import { clamp } from '../core/util.js';

export const KWH_PRICE = 2.2;

export function dailyRent(S) {
  if (S.ownStore) return 0;
  return Math.round(district(S).rent * S.store.W * S.store.D * 0.5);
}
export function dailyPower(S) {
  const open = S.closeHour - S.openHour;
  let kwh = S.store.W * S.store.D * 0.012 * open;
  for (const e of S.store.eq) {
    const d = EQUIP[e.type];
    if (!d.power) continue;
    kwh += d.light ? d.power * open : d.power * 24;
  }
  for (const k in S.store.wh) { const u = WH_UNITS[k]; if (u && u.power) kwh += u.power * 24 * (S.store.wh[k] || 0); }
  let cost = kwh * KWH_PRICE;
  if (S.staff.some((s) => s.role === 'accountant')) cost *= 0.95;
  return Math.round(cost);
}
export function dailyMaint(S) {
  let m = S.store.eq.length * 1.5 + S.store.level * 10;
  for (const v of S.fleet) m += VEHICLES[v.type].upkeep;
  if (S.staff.some((s) => s.role === 'accountant')) m *= 0.95;
  return Math.round(m);
}

// Fixed daily costs + tax. Called by game.endOfDay after staff wages and branches were booked.
export function closeBooks(S) {
  const L = S.ledger.today;
  book(S, 'rent', dailyRent(S));
  book(S, 'power', dailyPower(S));
  book(S, 'maint', dailyMaint(S));
  const opProfit = L.revenue + L.bonus - L.cogs - L.wages - L.rent - L.power - L.transport - L.waste - L.theft - L.marketing - L.maint - L.other;
  let tax = opProfit > 0 ? opProfit * 0.09 : 0;
  if (S.staff.some((s) => s.role === 'accountant')) tax *= 0.7;
  book(S, 'tax', +tax.toFixed(2));
  L.net = +(opProfit - tax).toFixed(2);
  L.avgSat = L.satN ? Math.round((L.satSum / L.satN) * 100) : 0;
  L.money = Math.round(S.money);
  L.rep = Math.round(S.reputation);
  const st = S.stats;
  st.totalProfit += L.net;
  if (L.satN >= 10) st.bestDaySat = Math.max(st.bestDaySat, L.avgSat);
  st.bestDayProfit = Math.max(st.bestDayProfit, Math.round(L.net));
  if (L.satN >= 10 && L.avgSat >= 85) st.happyDays++;
  // cleanliness at closing affects reputation a little
  const dirt = S.store.dirt.length;
  if (dirt > 15) { S.reputation = clamp(S.reputation - 1, 1, 100); notify(S, 'n_dirty', {}, 'warn'); }
  S.loyalPool = (S.loyalPool || 0) * 0.95;
  const done = L;
  S.ledger.days.push(done);
  if (S.ledger.days.length > 120) S.ledger.days.shift();
  S.ledger.today = emptyLedger(S.day + 1);
  return done;
}

export const EXPENSE_KEYS = ['cogs', 'wages', 'rent', 'power', 'transport', 'waste', 'theft', 'marketing', 'maint', 'tax', 'other'];

export function aggregate(days) {
  const out = emptyLedger(0);
  out.n = days.length;
  for (const d of days) for (const k in out) if (typeof d[k] === 'number' && k !== 'day') out[k] += d[k];
  out.avgSat = out.satN ? Math.round((out.satSum / out.satN) * 100) : 0;
  return out;
}
export function report(S, period) {
  const days = S.ledger.days;
  if (period === 'today') return aggregate([S.ledger.today]);
  const n = period === 'week' ? 7 : period === 'month' ? 30 : 1;
  return aggregate(days.slice(-n));
}

export function productAnalysis(S, sortKey = 'profit') {
  const rows = [];
  for (const pid in S.pstats) {
    const s = S.pstats[pid];
    const p = P[pid];
    if (!p || (!s.sold && !s.spoiled && !s.bought)) continue;
    const gross = s.rev - s.cogs;
    const wasteCost = s.spoiled * p.cost;
    rows.push({ pid, sold: s.sold, rev: s.rev, cogs: s.cogs, gross, margin: s.rev ? gross / s.rev : 0, spoiled: s.spoiled, missed: s.missed, profit: gross - wasteCost });
  }
  rows.sort((a, b) => b[sortKey] - a[sortKey]);
  return rows;
}
export function missedDemand(S, n = 8) {
  const rows = [];
  for (const pid in S.pstats) if (S.pstats[pid].missed > 0) rows.push({ pid, missed: S.pstats[pid].missed });
  rows.sort((a, b) => b.missed - a.missed);
  return rows.slice(0, n);
}
export { pstat };
