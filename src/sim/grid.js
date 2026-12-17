// Store grid, placement rules and A* pathfinding. Pure logic.
import { EQUIP } from '../data/catalog.js';

// rot: 0 = front faces -z (towards entrance wall), 1 = +x, 2 = +z, 3 = -x
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const ENTRANCE_X = [1, 2];

export function dims(S) { return { W: S.store.W, D: S.store.D }; }
export function backDoor(S) { return { x: S.store.W - 2, z: S.store.D - 1 }; }
export function entranceCell() { return { x: 1, z: 0 }; }

export function footprint(def, x, z, rot) {
  const sw = rot % 2 === 0 ? def.w : def.d;
  const sd = rot % 2 === 0 ? def.d : def.w;
  return { x0: x, z0: z, x1: x + sw - 1, z1: z + sd - 1, sw, sd };
}
export function cellsOf(eq) {
  const def = EQUIP[eq.type];
  const f = footprint(def, eq.x, eq.z, eq.rot);
  const out = [];
  for (let i = f.x0; i <= f.x1; i++) for (let k = f.z0; k <= f.z1; k++) out.push({ x: i, z: k });
  return out;
}
export function centerOf(eq) {
  const def = EQUIP[eq.type];
  const f = footprint(def, eq.x, eq.z, eq.rot);
  return { x: (f.x0 + f.x1 + 1) / 2, z: (f.z0 + f.z1 + 1) / 2 };
}
// Cells in front of the equipment (where customers stand). Two-sided units also return the back row.
export function accessCells(eq, both = true) {
  const def = EQUIP[eq.type];
  const f = footprint(def, eq.x, eq.z, eq.rot);
  const out = [];
  const add = (r) => {
    const [dx, dz] = DIRS[r];
    if (dx === 0) { const zz = dz < 0 ? f.z0 - 1 : f.z1 + 1; for (let i = f.x0; i <= f.x1; i++) out.push({ x: i, z: zz, side: r }); }
    else { const xx = dx < 0 ? f.x0 - 1 : f.x1 + 1; for (let k = f.z0; k <= f.z1; k++) out.push({ x: xx, z: k, side: r }); }
  };
  add(eq.rot);
  if (def.two && both) add((eq.rot + 2) % 4);
  return out;
}
// Checkout: customers pay at payCell, cashier stands at opCell (behind the counter).
export function payCell(eq) { return accessCells(eq, false)[0]; }
export function opCell(eq) {
  const def = EQUIP[eq.type];
  const f = footprint(def, eq.x, eq.z, eq.rot);
  const [dx, dz] = DIRS[(eq.rot + 2) % 4];
  if (dx === 0) return { x: f.x0, z: dz < 0 ? f.z0 - 1 : f.z1 + 1 };
  return { x: dx < 0 ? f.x0 - 1 : f.x1 + 1, z: f.z0 };
}
export function queueCell(S, eq, k) {
  const p = payCell(eq);
  const [dx, dz] = DIRS[eq.rot];
  const occ = occupancy(S);
  let last = p;
  for (let i = 1; i <= k; i++) {
    const c = { x: p.x + dx * i, z: p.z + dz * i };
    if (!inside(S, c.x, c.z) || occ[c.z * S.store.W + c.x] >= 0) break;
    last = c;
  }
  return last;
}
export function inside(S, x, z) { return x >= 0 && z >= 0 && x < S.store.W && z < S.store.D; }

// occupancy grid: -1 free, else index into S.store.eq. Cached by layout version.
export function occupancy(S) {
  const st = S.store;
  if (S._occ && S._occV === st.v && S._occ.length === st.W * st.D) return S._occ;
  const occ = new Int16Array(st.W * st.D).fill(-1);
  st.eq.forEach((eq, i) => {
    if (EQUIP[eq.type].ceil) return;
    for (const c of cellsOf(eq)) if (inside(S, c.x, c.z)) occ[c.z * st.W + c.x] = i;
  });
  S._occ = occ; S._occV = st.v;
  S._paths = {};
  return occ;
}
export function layoutChanged(S) { S.store.v = (S.store.v || 0) + 1; S._occ = null; }

function reservedCell(S, x, z) {
  if (z === 0 && (x === ENTRANCE_X[0] || x === ENTRANCE_X[1])) return true;
  if (z === 1 && (x === ENTRANCE_X[0] || x === ENTRANCE_X[1])) return true;
  const b = backDoor(S);
  return x === b.x && z === b.z;
}

// Placement validation. Returns {ok, reason}
export function canPlace(S, type, x, z, rot, ignoreUid) {
  const def = EQUIP[type];
  if (!def) return { ok: false, reason: 'bad' };
  const f = footprint(def, x, z, rot);
  if (f.x0 < 0 || f.z0 < 0 || f.x1 >= S.store.W || f.z1 >= S.store.D) return { ok: false, reason: 'outside' };
  const st = S.store;
  // overlap
  for (const e of st.eq) {
    if (e.uid === ignoreUid) continue;
    const d2 = EQUIP[e.type];
    if (!!d2.ceil !== !!def.ceil) continue;
    const g = footprint(d2, e.x, e.z, e.rot);
    if (!(g.x1 < f.x0 || g.x0 > f.x1 || g.z1 < f.z0 || g.z0 > f.z1)) return { ok: false, reason: 'overlap' };
  }
  if (def.ceil) return { ok: true };
  for (let i = f.x0; i <= f.x1; i++) for (let k = f.z0; k <= f.z1; k++) if (reservedCell(S, i, k)) return { ok: false, reason: 'entrance' };
  if (def.wall) {
    // back of a wall shelf must touch the outer wall
    const [dx, dz] = DIRS[(rot + 2) % 4];
    const touches = dx === 0 ? (dz < 0 ? f.z0 === 0 : f.z1 === S.store.D - 1) : (dx < 0 ? f.x0 === 0 : f.x1 === S.store.W - 1);
    if (!touches) return { ok: false, reason: 'wall' };
  }
  // simulate the new layout and check that every access point stays reachable
  const tmp = { type, x, z, rot, uid: '__tmp' };
  const eqs = st.eq.filter((e) => e.uid !== ignoreUid).concat([tmp]);
  const occ = new Int16Array(st.W * st.D).fill(-1);
  eqs.forEach((e, idx) => { if (!EQUIP[e.type].ceil) for (const c of cellsOf(e)) occ[c.z * st.W + c.x] = idx; });
  const seen = flood(st.W, st.D, occ, ENTRANCE_X[0], 0);
  const need = [backDoor(S)];
  for (const e of eqs) {
    const d2 = EQUIP[e.type];
    if (d2.ceil) continue;
    if (d2.slots || d2.cat === 'checkout') {
      const acc = accessCells(e).filter((c) => inside(S, c.x, c.z));
      if (!acc.length) return { ok: false, reason: 'access' };
      if (!acc.some((c) => occ[c.z * st.W + c.x] < 0 && seen[c.z * st.W + c.x])) return { ok: false, reason: 'blocks' };
    }
    if (d2.cat === 'checkout' && !d2.self) {
      const o = opCell(e);
      if (!inside(S, o.x, o.z) || occ[o.z * st.W + o.x] >= 0 || !seen[o.z * st.W + o.x]) return { ok: false, reason: 'operator' };
    }
  }
  for (const c of need) if (!seen[c.z * st.W + c.x]) return { ok: false, reason: 'blocks' };
  return { ok: true };
}
function flood(W, D, occ, sx, sz) {
  const seen = new Uint8Array(W * D);
  const q = [sx + sz * W];
  seen[q[0]] = 1;
  while (q.length) {
    const i = q.pop();
    const x = i % W, z = (i / W) | 0;
    const nb = [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]];
    for (const [nx, nz] of nb) {
      if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
      const j = nz * W + nx;
      if (seen[j] || occ[j] >= 0) continue;
      seen[j] = 1; q.push(j);
    }
  }
  return seen;
}

// A* (8-neighbour, no corner cutting). Returns list of cell centres [{x,z}] excluding start.
export function findPath(S, sx, sz, tx, tz) {
  const W = S.store.W, D = S.store.D;
  sx = Math.max(0, Math.min(W - 1, Math.floor(sx))); sz = Math.max(0, Math.min(D - 1, Math.floor(sz)));
  tx = Math.max(0, Math.min(W - 1, Math.floor(tx))); tz = Math.max(0, Math.min(D - 1, Math.floor(tz)));
  const occ = occupancy(S);
  const key = sx + ',' + sz + '>' + tx + ',' + tz;
  if (S._paths && S._paths[key]) return S._paths[key].slice();
  const N = W * D;
  const g = new Float32Array(N).fill(1e9);
  const came = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const start = sz * W + sx, goal = tz * W + tx;
  const open = [start];
  g[start] = 0;
  const hf = (i) => { const x = i % W, z = (i / W) | 0; const dx = Math.abs(x - tx), dz = Math.abs(z - tz); return Math.max(dx, dz) + 0.41 * Math.min(dx, dz); };
  const fv = new Float32Array(N).fill(1e9);
  fv[start] = hf(start);
  let found = false, guard = 0;
  while (open.length && guard++ < 6000) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (fv[open[i]] < fv[open[bi]]) bi = i;
    const cur = open[bi];
    open[bi] = open[open.length - 1]; open.pop();
    if (cur === goal) { found = true; break; }
    closed[cur] = 1;
    const cx = cur % W, cz = (cur / W) | 0;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (!dx && !dz) continue;
      const nx = cx + dx, nz = cz + dz;
      if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
      const j = nz * W + nx;
      if (closed[j]) continue;
      if (occ[j] >= 0 && j !== goal) continue;
      if (dx && dz && (occ[cz * W + nx] >= 0 || occ[nz * W + cx] >= 0)) continue;
      const ng = g[cur] + (dx && dz ? 1.414 : 1);
      if (ng < g[j]) {
        g[j] = ng; came[j] = cur; fv[j] = ng + hf(j);
        if (open.indexOf(j) < 0) open.push(j);
      }
    }
  }
  let path;
  if (!found) path = [{ x: tx + 0.5, z: tz + 0.5 }];
  else {
    path = [];
    let c = goal;
    while (c !== start && c >= 0) { path.push({ x: (c % W) + 0.5, z: ((c / W) | 0) + 0.5 }); c = came[c]; }
    path.reverse();
  }
  if (!S._paths) S._paths = {};
  S._paths[key] = path;
  return path.slice();
}

// Nearest walkable access cell of an equipment from a point
export function nearestAccess(S, eq, fx, fz) {
  const occ = occupancy(S);
  let best = null, bd = 1e9;
  for (const c of accessCells(eq)) {
    if (!inside(S, c.x, c.z) || occ[c.z * S.store.W + c.x] >= 0) continue;
    const d = Math.abs(c.x + 0.5 - fx) + Math.abs(c.z + 0.5 - fz);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}
export function randomFreeCell(S, r) {
  const occ = occupancy(S);
  for (let i = 0; i < 40; i++) {
    const x = r.int(0, S.store.W - 1), z = r.int(1, S.store.D - 1);
    if (occ[z * S.store.W + x] < 0) return { x, z };
  }
  return { x: 1, z: 1 };
}
