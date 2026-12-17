// Advertising & sales campaigns with measurable results.
import { MARKETING, CAMPAIGNS } from '../data/catalog.js';
import { absDay, book, notify } from './state.js';

function baseline(S) {
  const d = S.ledger.days.slice(-3);
  return d.length ? d.reduce((a, x) => a + x.customers, 0) / d.length : 0;
}
export function canRun(S, kind, key) {
  const def = kind === 'campaign' ? CAMPAIGNS[key] : MARKETING[key];
  if (!def) return { ok: false, r: 'bad' };
  if ((def.lvl || 1) > S.level) return { ok: false, r: 'level' };
  if (S.money < def.cost) return { ok: false, r: 'money' };
  if (def.branch && !S.branches.length) return { ok: false, r: 'branch' };
  if (S.marketing.active.some((a) => a.key === key && a.until > absDay(S))) return { ok: false, r: 'active' };
  return { ok: true };
}
export function run(S, kind, key) {
  const c = canRun(S, kind, key);
  if (!c.ok) return c;
  const def = kind === 'campaign' ? CAMPAIGNS[key] : MARKETING[key];
  book(S, 'marketing', def.cost);
  const now = absDay(S);
  const item = { kind, key, start: now, startDay: S.day, until: Math.floor(now) + def.days, boost: def.boost, cost: def.cost, base: baseline(S), baseRev: avgRev(S) };
  S.marketing.active.push(item);
  if (def.rep) S.reputation = Math.min(100, S.reputation + def.rep);
  if (def.loyal) S.loyalPool = (S.loyalPool || 0) + def.loyal * 200;
  if (kind === 'campaign') S.stats.campaignsRun++; else S.stats.adsRun++;
  if (def.branch) for (const b of S.branches) b.boostUntil = item.until;
  return { ok: true, item };
}
function avgRev(S) { const d = S.ledger.days.slice(-3); return d.length ? d.reduce((a, x) => a + x.revenue, 0) / d.length : 0; }

// Close finished campaigns and store their measured effect
export function marketingDaily(S) {
  const now = absDay(S) + 0.01;
  const keep = [];
  for (const a of S.marketing.active) {
    if (a.until > now) { keep.push(a); continue; }
    const days = S.ledger.days.filter((d) => d.day >= a.startDay && d.day < a.startDay + Math.max(1, Math.round(a.until - a.start)));
    const cust = days.length ? days.reduce((s, d) => s + d.customers, 0) / days.length : 0;
    const rev = days.length ? days.reduce((s, d) => s + d.revenue, 0) / days.length : 0;
    S.marketing.history.unshift({ ...a, custDuring: Math.round(cust), revDuring: Math.round(rev), lift: a.base ? (cust - a.base) / a.base : 0, endDay: S.day });
    notify(S, 'n_campaign_end', { k: a.key }, 'info');
  }
  S.marketing.active = keep;
  if (S.marketing.history.length > 30) S.marketing.history.length = 30;
}
export function activeList(S) { const now = absDay(S); return S.marketing.active.filter((a) => a.until > now); }
