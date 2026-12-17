// Game orchestrator: time, ticking all systems, end-of-day, autosave, events bus.
import { newGame, absMin, isOpen, hour, notify, MIN_PER_SEC, addXP } from './state.js';
import { updateCustomers, updateCheckouts, clearAgents, agents, rerouteAll } from './customers.js';
import { updateStaff, staffDaily } from './staff.js';
import { updateOrders, autoReorder } from './orders.js';
import { processExpiry, totalQty, lowStockList } from './inventory.js';
import { closeBooks } from './economy.js';
import { marketingDaily } from './marketing.js';
import { updateMarketDaily, pruneMods, hasMod } from './market.js';
import { maybeTriggerEvent, eventsDaily } from './events.js';
import { checkMissions, evaluateChallenge } from './missions.js';
import { branchDaily } from './branches.js';
import { saveSlot, loadSlot, setLastSlot } from './save.js';
import { layoutChanged } from './grid.js';
import { registerCustomProduct } from '../data/products.js';

const STEP = 0.5; // game minutes per sub-step

export const G = {
  S: null, slot: 0, handlers: {}, paused: false, autosaveEvery: 120000, _lastSave: 0, fastForwardNight: true,
  on(ev, fn) { (this.handlers[ev] = this.handlers[ev] || []).push(fn); return () => { this.handlers[ev] = this.handlers[ev].filter((f) => f !== fn); }; },
  emit(ev, a) { for (const f of this.handlers[ev] || []) { try { f(a); } catch (e) { if (typeof console !== 'undefined') console.error(e); } } },
};

export function startGame(opts, slot) {
  const S = newGame(opts);
  attach(S, slot);
  notify(S, 'n_welcome', {}, 'good');
  G.emit('new', S);
  return S;
}
export function attach(S, slot) {
  G.S = S; G.slot = slot || G.slot || 1;
  for (const p of S.custom || []) registerCustomProduct(p);
  S._tickN = 0; S._agents = []; S._q = {}; S._heat = {}; S._sfx = (k) => G.emit('sfx', k);
  S._onLevelUp = () => G.emit('sfx', 'levelup');
  layoutChanged(S);
  S.staff.forEach((s) => { s._x = null; });
  G.paused = false;
  G._lastSave = Date.now();
  return S;
}
export function loadGame(slot) {
  const r = loadSlot(slot);
  if (!r) return null;
  attach(r.S, slot);
  setLastSlot(slot);
  G.emit('loaded', { S: r.S, from: r.from });
  return r;
}
export function saveGame(manual) {
  if (!G.S) return false;
  const ok = saveSlot(G.slot || 1, G.S);
  if (ok) { setLastSlot(G.slot || 1); G._lastSave = Date.now(); }
  G.emit('saved', { ok, manual: !!manual });
  return ok;
}

export function isNight(S) { return !isOpen(S) && hour(S) !== S.openHour - 1; }
export function effectiveSpeed(S) {
  if (G.paused || S.speed === 0) return 0;
  // while the store is closed and nobody is inside, skip ahead (unless an event waits for a decision)
  if (G.fastForwardNight && S.settings.skipNight !== false && !isOpen(S) && !S.pendingEvent && !agents(S).length) return Math.max(S.speed, 8);
  return S.speed;
}

// Advance the simulation by `gm` game minutes (used by tests with large values too)
export function advance(S, gm) {
  let left = gm;
  while (left > 1e-6) {
    const dt = Math.min(STEP, left);
    left -= dt;
    S._tickN++;
    S.minute += dt;
    S.playMs += (dt / MIN_PER_SEC) * 1000;
    const prevHour = S._hourMark;
    const h = Math.floor(S.minute / 60);
    updateStaff(S, dt);
    updateOrders(S, dt);
    updateCustomers(S, dt);
    updateCheckouts(S, dt);
    if (S.minute >= 1440) { S.minute -= 1440; endOfDay(S); S._hourMark = 0; continue; }
    if (prevHour !== h) { S._hourMark = h; hourly(S, h); }
  }
}

function hourly(S, h) {
  S._thiefHour = 0;
  processExpiry(S, 1);
  S.mods = S.mods.filter((m) => m.until > S.day - 1 + S.minute / 1440);
  autoReorder(S, totalQty);
  if (h >= S.openHour && h < S.closeHour) {
    const ev = maybeTriggerEvent(S);
    if (ev) { notify(S, 'n_event', { k: ev.key }, 'warn'); G.emit('event', ev); S.speed = Math.min(S.speed, 1); }
  }
  const low = lowStockList(S);
  if (low.length && h % 3 === 0) notify(S, 'n_lowstock', { n: low.length }, 'warn');
  // power: fridges stay alive only with power
  checkMissions(S);
  G.emit('hour', h);
}

export function endOfDay(S) {
  staffDaily(S);
  branchDaily(S);
  const L = closeBooks(S);
  marketingDaily(S);
  updateMarketDaily(S);
  eventsDaily(S);
  pruneMods(S);
  checkMissions(S);
  evaluateChallenge(S);
  // debt handling
  if (S.money < 0) S.debtDays = (S.debtDays || 0) + 1; else S.debtDays = 0;
  S.day++;
  S.loyalPool = S.loyalPool || 0;
  if (S.debtDays >= 5 && !S.bankrupt) { S.bankrupt = true; G.emit('bankrupt', S); }
  notify(S, 'n_daydone', { net: Math.round(L.net) }, L.net >= 0 ? 'good' : 'bad');
  G.emit('day', L);
  if (G.S === S && G.slot) saveGame(false);
  return L;
}

export function bailout(S) {
  if (!S.bankrupt) return false;
  S.money = Math.max(S.money, 0) + 2500; S.reputation = Math.max(10, S.reputation - 12); S.bankrupt = false; S.debtDays = 0; S.bailouts = (S.bailouts || 0) + 1;
  return true;
}

// real-time update called by the renderer loop
export function update(realDt) {
  const S = G.S;
  if (!S) return;
  realDt = Math.min(realDt, 0.25);
  if (S.pendingEvent || S.bankrupt || (S.challenge && S.challenge.status !== 'active')) return;
  const sp = effectiveSpeed(S);
  if (sp > 0) advance(S, realDt * MIN_PER_SEC * sp);
  if (Date.now() - G._lastSave > G.autosaveEvery) saveGame(false);
}

export function setSpeed(S, v) { S.speed = v; }
export function visibilityPause(hidden) {
  if (!G.S) return;
  if (hidden) { saveGame(false); G.paused = true; } else { G.paused = false; G._lastSave = Date.now(); }
}

export { clearAgents, rerouteAll, hasMod, addXP, absMin };
