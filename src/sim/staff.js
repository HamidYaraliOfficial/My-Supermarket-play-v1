// Employees: hiring, shifts, wages, training and on-floor AI that really performs tasks.
import { STAFF_ROLES, FIRST_NAMES, LAST_NAMES, EQUIP } from '../data/catalog.js';
import { PRODUCT_BY_ID as P } from '../data/products.js';
import { book, notify, hour, absDay } from './state.js';
import { rng, clamp } from '../core/util.js';
import { findPath, opCell, nearestAccess, backDoor, randomFreeCell } from './grid.js';
import { slotQty, slotCap, stockSlot, whQty } from './inventory.js';
import { demandOf } from './market.js';
import { dockOrder } from './orders.js';

const SKINS = ['#f1c27d', '#e0ac69', '#c68642', '#ffdbac', '#d8a47f'];
export const expectedSalary = (role, skill) => Math.round(STAFF_ROLES[role].salary * (0.75 + 0.18 * skill));

export function makeCandidate(S, role) {
  const roles = Object.keys(STAFF_ROLES).filter((r) => STAFF_ROLES[r].lvl <= S.level && (r !== 'branch_manager' || S.branches.length));
  role = role || rng.pick(roles);
  const fn = rng.pick(FIRST_NAMES), ln = rng.pick(LAST_NAMES);
  const skill = clamp(Math.round(rng.range(0.6, 3.4) + (S.level > 8 ? 0.6 : 0)), 1, 5);
  return {
    id: 's' + (S.nextStaff++), role, fa: fn[0] + ' ' + ln[0], en: fn[1] + ' ' + ln[1], gender: fn[2], age: rng.int(19, 58),
    skill, speed: +rng.range(0.85, 1.25).toFixed(2), acc: +rng.range(0.7, 1).toFixed(2), resp: +rng.range(0.6, 1).toFixed(2),
    salary: Math.round(expectedSalary(role, skill) * rng.range(0.92, 1.12)), sat: 70, xp: 0, energy: 100, shift: 'full',
    exp: rng.int(0, 8), skin: rng.pick(SKINS), branch: null,
  };
}
export function refreshCandidates(S, n = 6, ad = false) {
  S.candidates = [];
  for (let i = 0; i < n; i++) {
    const c = makeCandidate(S);
    if (ad) { c.skill = Math.min(5, c.skill + 1); c.salary = Math.round(expectedSalary(c.role, c.skill) * rng.range(0.95, 1.1)); }
    S.candidates.push(c);
  }
  S.candDay = S.day;
}
export function postJobAd(S, role) {
  const cost = 80;
  if (S.money < cost) return false;
  book(S, 'marketing', cost);
  refreshCandidates(S, 4, true);
  if (role) for (let i = 0; i < 3; i++) { const c = makeCandidate(S, role); c.skill = Math.min(5, c.skill + 1); c.salary = expectedSalary(role, c.skill); S.candidates.unshift(c); }
  return true;
}
export function hire(S, candId, salary, shift) {
  const i = S.candidates.findIndex((c) => c.id === candId);
  if (i < 0) return null;
  const c = S.candidates.splice(i, 1)[0];
  if (salary) { c.salary = Math.round(salary); c.sat = clamp(70 + (c.salary / expectedSalary(c.role, c.skill) - 1) * 120, 20, 100); }
  c.shift = shift || 'full';
  c.hired = S.day;
  S.staff.push(c);
  S.stats.hires++;
  const b = backDoor(S);
  c._x = b.x + 0.5; c._z = b.z + 0.5; c._path = [];
  return c;
}
export function fire(S, id) {
  const i = S.staff.findIndex((s) => s.id === id);
  if (i < 0) return false;
  const s = S.staff[i];
  book(S, 'wages', s.salary); // severance: one day salary
  releasePost(S, s);
  S.staff.splice(i, 1);
  for (const b of S.branches) if (b.manager === id) b.manager = null;
  return true;
}
export function trainCost(s) { return 150 * s.skill; }
export function train(S, id) {
  const s = S.staff.find((x) => x.id === id);
  if (!s || s.skill >= 5 || S.money < trainCost(s)) return false;
  book(S, 'other', trainCost(s));
  s.skill++; s.sat = Math.min(100, s.sat + 10);
  return true;
}
export function promote(S, id) {
  const s = S.staff.find((x) => x.id === id);
  if (!s) return false;
  s.salary = Math.round(s.salary * 1.2); s.sat = Math.min(100, s.sat + 25); s.resp = Math.min(1, s.resp + 0.1);
  s.title = (s.title || 0) + 1;
  if (s.skill < 5 && s.xp > 100) s.skill++;
  return true;
}
export function setSalary(S, id, v) { const s = S.staff.find((x) => x.id === id); if (s) { s.salary = Math.max(20, Math.round(v)); } }

export function onShift(S, s) {
  if (s.branch) return false;
  const h = hour(S);
  const open = S.openHour, close = S.closeHour, mid = Math.round((open + close) / 2);
  if (h < open - 1 || h >= close) return false;
  if (s.shift === 'morning') return h < mid;
  if (s.shift === 'evening') return h >= mid - 1;
  return true;
}
export function staffOnShift(S, role) { return S.staff.filter((s) => s.role === role && s._onShift); }

function releasePost(S, s) {
  for (const e of S.store.eq) if (e.cashier === s.id) e.cashier = null;
  s._atPost = false;
}

function goTo(S, s, x, z) { s._path = findPath(S, s._x, s._z, x, z); }
function step(s, dt, sp = 0.7) {
  let d = sp * s.speed * dt * (s.energy < 20 ? 0.55 : 1);
  while (d > 0 && s._path && s._path.length) {
    const t = s._path[0];
    const dx = t.x - s._x, dz = t.z - s._z;
    const L = Math.sqrt(dx * dx + dz * dz);
    if (L < 1e-3) { s._path.shift(); continue; }
    const m = Math.min(L, d);
    s._x += (dx / L) * m; s._z += (dz / L) * m; s._rot = Math.atan2(dx, dz); s._walk = (s._walk || 0) + m * 6;
    d -= m;
    if (m >= L - 1e-6) s._path.shift();
  }
  return !s._path || !s._path.length;
}

export function updateStaff(S, dt) {
  const b = backDoor(S);
  for (const s of S.staff) {
    if (s._x == null) { s._x = b.x + 0.5; s._z = b.z + 0.5; s._path = []; }
    const was = s._onShift;
    s._onShift = onShift(S, s);
    if (!s._onShift) {
      if (was) { releasePost(S, s); goTo(S, s, b.x, b.z); s._task = 'leave'; }
      if (s._task === 'leave') { if (step(s, dt)) { s._hidden = true; s._task = null; } }
      else s._hidden = true;
      s.energy = Math.min(100, s.energy + (dt / 60) * 12);
      continue;
    }
    if (s._hidden) { s._hidden = false; s._x = b.x + 0.5; s._z = b.z + 0.5; s._path = []; s._task = null; }
    // energy
    s.energy = Math.max(0, s.energy - (dt / 60) * (7 - s.skill * 0.5) / s.resp);
    const role = s.role;
    if (s.energy < 18 && s._task !== 'rest' && role !== 'cashier') {
      const room = S.store.eq.find((e) => e.type === 'staff_room');
      if (room) { s._task = 'rest'; const c = nearestAccess(S, room, s._x, s._z) || b; goTo(S, s, c.x, c.z); s._t = 25; }
    }
    if (s._task === 'rest') {
      if (step(s, dt)) { s._t -= dt; s.energy = Math.min(100, s.energy + dt * 2.5); if (s._t <= 0 || s.energy >= 95) s._task = null; }
      continue;
    }
    if (role === 'cashier') cashierAI(S, s, dt);
    else if (role === 'stocker') stockerAI(S, s, dt);
    else if (role === 'cleaner') cleanerAI(S, s, dt);
    else if (role === 'guard' || role === 'manager') patrolAI(S, s, dt);
    else backroomAI(S, s, dt);
    s.xp += dt / 60;
  }
}

function cashierAI(S, s, dt) {
  let e = S.store.eq.find((x) => x.cashier === s.id);
  if (!e) {
    e = S.store.eq.find((x) => EQUIP[x.type].cat === 'checkout' && !EQUIP[x.type].self && !x.cashier);
    if (e) { e.cashier = s.id; s._atPost = false; const o = opCell(e); goTo(S, s, o.x, o.z); }
    else { idleWander(S, s, dt); return; }
  }
  if (!s._atPost) {
    if (!s._path || !s._path.length) { const o = opCell(e); const dx = Math.abs(o.x + 0.5 - s._x) + Math.abs(o.z + 0.5 - s._z); if (dx > 0.3) goTo(S, s, o.x, o.z); }
    if (step(s, dt)) {
      s._atPost = true;
      const c = { x: e.x + 0.5, z: e.z + 0.5 };
      s._rot = Math.atan2(c.x - s._x, c.z - s._z);
    }
  }
}

function findStockTask(S) {
  let best = null, bs = 0;
  for (const e of S.store.eq) {
    if (!e.slots) continue;
    e.slots.forEach((sl, i) => {
      if (!sl.pid) return;
      if (S._claimed && S._claimed[e.uid + ':' + i]) return;
      const cap = slotCap(e, sl);
      const q = slotQty(sl);
      const need = (cap - q) / cap;
      let score = 0;
      if (need > 0.45 && whQty(S, sl.pid) > 0) score = need * (0.5 + demandOf(S, P[sl.pid]));
      else if (sl.tidy < 0.65) score = (1 - sl.tidy) * 0.6;
      if (score > bs) { bs = score; best = { e, i }; }
    });
  }
  return best;
}
function stockerAI(S, s, dt) {
  if (!S._claimed) S._claimed = {};
  const b = backDoor(S);
  if (!s._task) {
    const t = findStockTask(S);
    if (!t) { idleWander(S, s, dt); return; }
    s._task = 'fetch'; s._tgt = { uid: t.e.uid, si: t.i }; S._claimed[t.e.uid + ':' + t.i] = 1;
    goTo(S, s, b.x, b.z);
  }
  const e = S.store.eq.find((x) => x.uid === (s._tgt && s._tgt.uid));
  if (!e) { s._task = null; return; }
  if (s._task === 'fetch') {
    if (step(s, dt)) { s._task = 'carry'; s._carry = true; const c = nearestAccess(S, e, s._x, s._z) || b; goTo(S, s, c.x, c.z); }
  } else if (s._task === 'carry') {
    if (step(s, dt)) { s._task = 'work'; s._t = 3.5 / (0.6 + s.skill * 0.15); }
  } else if (s._task === 'work') {
    s._t -= dt;
    if (s._t <= 0) {
      const sl = e.slots[s._tgt.si];
      if (sl && sl.pid) { stockSlot(S, e, s._tgt.si, sl.pid); sl.tidy = 1; }
      // tidy the whole unit while there
      e.slots.forEach((x) => { x.tidy = Math.min(1, x.tidy + 0.4 * s.acc); });
      delete S._claimed[s._tgt.uid + ':' + s._tgt.si];
      s._task = null; s._carry = false;
    }
  }
}
function cleanerAI(S, s, dt) {
  const D = S.store.dirt;
  if (!s._task) {
    if (!D.length) { idleWander(S, s, dt); return; }
    let best = null, bd = 1e9;
    for (const d of D) { if (d._c) continue; const dd = Math.abs(d.x - s._x) + Math.abs(d.z - s._z); if (dd < bd) { bd = dd; best = d; } }
    if (!best) { idleWander(S, s, dt); return; }
    best._c = s.id; s._task = 'go'; s._tgt = best.id; goTo(S, s, best.x, best.z);
  }
  const d = D.find((x) => x.id === s._tgt);
  if (!d) { s._task = null; return; }
  if (s._task === 'go' && step(s, dt)) s._task = 'clean';
  if (s._task === 'clean') {
    s._mop = true;
    d.a -= dt * (0.25 + s.skill * 0.06) * s.acc;
    if (d.a <= 0) { S.store.dirt.splice(S.store.dirt.indexOf(d), 1); S.stats.cleaned++; s._task = null; s._mop = false; }
  }
}
function patrolAI(S, s, dt) {
  if (!s._path || !s._path.length) {
    s._t = (s._t || 0) - dt;
    if (s._t <= 0) { const c = randomFreeCell(S, rng); goTo(S, s, c.x, c.z); s._t = rng.range(4, 10); }
  }
  step(s, dt, 0.5);
}
function idleWander(S, s, dt) {
  if (!s._path || !s._path.length) {
    s._t = (s._t || 0) - dt;
    if (s._t <= 0) { const c = randomFreeCell(S, rng); goTo(S, s, c.x, c.z); s._t = rng.range(8, 20); }
  }
  step(s, dt, 0.4);
}
// Back-office staff work in the warehouse / office area behind the store
function backroomAI(S, s, dt) {
  const W = S.store.W, D = S.store.D;
  const dock = dockOrder(S);
  if (!s._bx || (s._t = (s._t || 0) - dt) <= 0) {
    s._t = rng.range(6, 14);
    const atDock = (s.role === 'receiver' || s.role === 'warehouse') && dock;
    s._bx = atDock ? rng.range(W - 5, W - 1) : rng.range(1, W - 1);
    s._bz = atDock ? D + 4.2 : D + rng.range(0.8, 3.2);
  }
  const dx = s._bx - s._x, dz = s._bz - s._z;
  const L = Math.sqrt(dx * dx + dz * dz);
  if (s._z < D && L > 0.1) { // walk through the back door first
    const bd = backDoor(S);
    if (!s._path || !s._path.length) goTo(S, s, bd.x, bd.z);
    if (step(s, dt)) { s._x = bd.x + 0.5; s._z = D + 0.3; }
    return;
  }
  if (L > 0.05) { const m = Math.min(L, 0.6 * dt); s._x += (dx / L) * m; s._z += (dz / L) * m; s._rot = Math.atan2(dx, dz); s._walk = (s._walk || 0) + m * 6; }
  s._carry = !!dock && (s.role === 'receiver' || s.role === 'warehouse');
}

// Daily: wages, satisfaction, experience, quitting
export function staffDaily(S) {
  let wages = 0;
  const rest = S.store.eq.some((e) => e.type === 'staff_room');
  const mgr = S.staff.some((s) => s.role === 'manager');
  const quit = [];
  for (const s of S.staff) {
    wages += s.salary;
    const ratio = s.salary / expectedSalary(s.role, s.skill);
    s.sat = clamp(s.sat + (ratio - 1) * 15 + (rest ? 2 : -1) + (mgr ? 1.5 : 0) + (s.energy < 30 ? -4 : 1), 0, 100);
    s.exp = (s.exp || 0) + 1 / 30;
    if (s.xp > 150 * s.skill && s.skill < 5) { s.skill++; s.xp = 0; notify(S, 'n_staff_skill', { name: s.id }, 'good'); }
    if (s.sat < 15 && rng.next() < 0.4) quit.push(s.id);
  }
  book(S, 'wages', wages);
  for (const id of quit) {
    const s = S.staff.find((x) => x.id === id);
    notify(S, 'n_staff_quit', { fa: s.fa, en: s.en }, 'bad');
    releasePost(S, s);
    S.staff.splice(S.staff.indexOf(s), 1);
  }
  if (S.day - S.candDay >= 1 || !S.candidates.length) refreshCandidates(S);
  void absDay;
  return wages;
}
