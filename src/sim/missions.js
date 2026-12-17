// Missions, achievements, daily rewards and challenge-mode goals.
import { MISSIONS, ACHIEVEMENTS, ACH_REWARDS, DAILY_REWARDS, EQUIP, CHALLENGES } from '../data/catalog.js';
import { PRODUCT_BY_ID as P } from '../data/products.js';
import { notify, addXP } from './state.js';
import { slotQty, slotCap } from './inventory.js';
import { cityRanking } from './market.js';

export function metric(S, type) {
  const st = S.stats;
  const eq = S.store.eq;
  switch (type) {
    case 'fullShelves': {
      let all = 0, full = 0;
      for (const e of eq) if (e.slots) e.slots.forEach((s) => { all++; if (s.pid && slotQty(s) >= slotCap(e, s) * 0.8) full++; });
      return all && full === all ? 1 : 0;
    }
    case 'coldUnits': return eq.filter((e) => EQUIP[e.type].cat === 'cold').length;
    case 'staff': return S.staff.length;
    case 'dairySlots': { let n = 0; for (const e of eq) if (e.slots) for (const s of e.slots) if (s.pid && P[s.pid] && P[s.pid].cat === 'DAI' && slotQty(s) > 0) n++; return n; }
    case 'checkouts': return eq.filter((e) => EQUIP[e.type].cat === 'checkout').length;
    case 'storeLevel': return S.store.level;
    case 'whUnits': { let n = 0; for (const k in S.store.wh) n += S.store.wh[k] || 0; return n; }
    case 'coldRoom': return S.store.wh.cold_room || 0;
    case 'vehicles': return S.fleet.length;
    case 'branches': return S.branches.length;
    default: return st[type] || 0;
  }
}

export function activeMissions(S, n = 3) {
  const out = [];
  for (const m of MISSIONS) {
    if (S.missions.claimed[m.key]) continue;
    out.push(m);
    if (out.length >= n) break;
  }
  return out;
}
export function missionProgress(S, m) { return Math.min(m.target, metric(S, m.type)); }
export function isDone(S, m) { return !!S.missions.done[m.key] || metric(S, m.type) >= m.target; }

export function checkMissions(S) {
  for (const m of activeMissions(S)) {
    if (!S.missions.done[m.key] && metric(S, m.type) >= m.target) {
      S.missions.done[m.key] = S.day;
      notify(S, 'n_mission', { k: m.key }, 'good');
      if (S._sfx) S._sfx('mission');
    }
  }
  // achievements
  for (const a of ACHIEVEMENTS) {
    const cur = S.achievements[a.key] || 0;
    if (cur >= a.tiers.length) continue;
    const v = metric(S, a.metric);
    if (v >= a.tiers[cur]) {
      S.achievements[a.key] = cur + 1;
      const r = ACH_REWARDS[cur];
      S.gems += r.gems; addXP(S, r.xp);
      notify(S, 'n_achievement', { k: a.key, tier: cur + 1 }, 'good');
    }
  }
  // rank 1 check (best store in city)
  if (!S.stats.rank1 && S.ledger.days.length >= 3) {
    const r = cityRanking(S);
    if (r[0] && r[0].me) S.stats.rank1 = 1;
  }
}

export function claimMission(S, key) {
  const m = MISSIONS.find((x) => x.key === key);
  if (!m || S.missions.claimed[key] || !isDone(S, m)) return false;
  S.missions.done[key] = S.missions.done[key] || S.day;
  S.missions.claimed[key] = S.day;
  S.money += m.r.coins || 0;
  S.gems += m.r.gems || 0;
  addXP(S, m.r.xp || 0);
  return true;
}

// ---- Daily rewards (device date) ----
export function dateKey(d = new Date()) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
export function dailyStatus(S, today = dateKey()) {
  const claimedToday = S.daily.last === today;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const cont = S.daily.last === dateKey(y);
  const streak = claimedToday ? S.daily.streak : cont ? S.daily.streak : 0;
  return { claimedToday, index: claimedToday ? (streak - 1) % 7 : streak % 7, streak };
}
export function claimDaily(S, today = dateKey()) {
  const st = dailyStatus(S, today);
  if (st.claimedToday) return null;
  const r = DAILY_REWARDS[st.index];
  S.money += r.coins || 0; S.gems += r.gems || 0;
  S.daily.last = today; S.daily.streak = st.streak + 1;
  return r;
}

// ---- Challenge mode ----
export function challengeDef(S) { return S.challenge ? CHALLENGES.find((c) => c.key === S.challenge.key) : null; }
export function challengeProgress(S) {
  const ch = challengeDef(S);
  if (!ch) return null;
  const days = S.ledger.days.filter((d) => d.day >= S.challenge.startDay);
  const served = days.reduce((a, d) => a + d.served, 0) + S.ledger.today.served;
  const net = days.reduce((a, d) => a + d.net, 0);
  const spoiled = days.reduce((a, d) => a + d.spoiledQty, 0) + S.ledger.today.spoiledQty;
  const sat = days.length ? days.reduce((a, d) => a + d.avgSat, 0) / days.length : 0;
  const g = ch.goal;
  const parts = [];
  if (g.netProfit != null) parts.push({ k: 'netProfit', v: net, t: g.netProfit, ok: net >= g.netProfit });
  if (g.served != null) parts.push({ k: 'served', v: served, t: g.served, ok: served >= g.served });
  if (g.maxSpoiled != null) parts.push({ k: 'maxSpoiled', v: spoiled, t: g.maxSpoiled, ok: spoiled <= g.maxSpoiled, max: true });
  if (g.money != null) parts.push({ k: 'money', v: S.money, t: g.money, ok: S.money >= g.money });
  if (g.avgSat != null) parts.push({ k: 'avgSat', v: Math.round(sat), t: g.avgSat, ok: days.length > 0 && sat >= g.avgSat });
  return { ch, parts, daysLeft: S.challenge.endDay - S.day + 1 };
}
export function evaluateChallenge(S) {
  const pr = challengeProgress(S);
  if (!pr || S.challenge.status !== 'active') return null;
  const allOk = pr.parts.every((p) => p.ok);
  const spoilFail = pr.parts.some((p) => p.max && !p.ok);
  if (spoilFail) S.challenge.status = 'lost';
  else if (allOk && !pr.parts.some((p) => p.max)) S.challenge.status = 'won';
  else if (S.day >= S.challenge.endDay) S.challenge.status = allOk ? 'won' : 'lost';
  if (S.challenge.status === 'won') { S.gems += pr.ch.reward; notify(S, 'n_challenge_won', {}, 'good'); }
  if (S.challenge.status === 'lost') notify(S, 'n_challenge_lost', {}, 'bad');
  return S.challenge.status;
}
