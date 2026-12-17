// Owner avatar: joystick / keyboard movement with grid collision, tap-to-walk, and nearby interactables.
import { EQUIP } from '../data/catalog.js';
import { occupancy, findPath, inside, footprint, opCell, nearestAccess, backDoor, accessCells } from '../sim/grid.js';

export const player = { x: 5.5, z: 3.5, rot: 0, walk: 0, moving: false, path: [], onArrive: null, speed: 3.1, carry: false, sprint: 1 };
const R = 0.2;

export function blocked(S, x, z) {
  const occ = occupancy(S);
  const W = S.store.W, D = S.store.D;
  for (const [dx, dz] of [[-R, -R], [R, -R], [-R, R], [R, R]]) {
    const cx = Math.floor(x + dx), cz = Math.floor(z + dz);
    if (cx < 0 || cz < 0 || cx >= W || cz >= D) return true;
    if (occ[cz * W + cx] >= 0) return true;
  }
  return false;
}
export function initPlayer(S) {
  const c = S.store.eq.find((e) => EQUIP[e.type].cat === 'checkout' && !EQUIP[e.type].self);
  if (c) { const o = opCell(c); player.x = o.x + 0.5; player.z = o.z + 0.5; } else { player.x = 3.5; player.z = 3.5; }
  player.path = []; player.onArrive = null; player.rot = 0;
  fixPlayer(S);
}
// push the avatar to the nearest free cell if the layout changed under it
export function fixPlayer(S) {
  if (!blocked(S, player.x, player.z)) return;
  const W = S.store.W, D = S.store.D;
  let best = null, bd = 1e9;
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    if (blocked(S, x + 0.5, z + 0.5)) continue;
    const d = Math.abs(x + 0.5 - player.x) + Math.abs(z + 0.5 - player.z);
    if (d < bd) { bd = d; best = [x + 0.5, z + 0.5]; }
  }
  if (best) { player.x = best[0]; player.z = best[1]; }
  player.path = [];
}
export function walkTo(S, cx, cz, onArrive) {
  const p = findPath(S, player.x, player.z, cx, cz);
  player.path = p; player.onArrive = onArrive || null;
  if (!p.length && onArrive) { const f = onArrive; player.onArrive = null; f(); }
}
export function cancelWalk() { player.path = []; player.onArrive = null; }

// joy: {x, y} in -1..1 screen space (y up). yaw: camera yaw so "up" moves away from the camera.
export function updatePlayer(S, dt, joy, yaw) {
  let vx = 0, vz = 0;
  const mag = joy ? Math.min(1, Math.hypot(joy.x, joy.y)) : 0;
  if (mag > 0.12) {
    cancelWalk();
    // camera looks along (-sin(yaw), -cos(yaw)) on the ground plane; joystick up = forward
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    vx = (fx * joy.y + rx * joy.x) / Math.max(mag, 1e-6) * mag; vz = (fz * joy.y + rz * joy.x) / Math.max(mag, 1e-6) * mag;
    const sp = player.speed * player.sprint * mag * dt;
    const nx = player.x + vx * sp, nz = player.z + vz * sp;
    if (!blocked(S, nx, player.z)) player.x = nx;
    if (!blocked(S, player.x, nz)) player.z = nz;
    player.rot = Math.atan2(vx, vz);
    player.moving = true;
    player.walk += sp * 6 / Math.max(0.001, mag);
    return;
  }
  if (player.path.length) {
    let d = player.speed * dt;
    while (d > 0 && player.path.length) {
      const t = player.path[0];
      const dx = t.x - player.x, dz = t.z - player.z;
      const L = Math.hypot(dx, dz);
      if (L < 1e-3) { player.path.shift(); continue; }
      const m = Math.min(L, d);
      player.x += (dx / L) * m; player.z += (dz / L) * m; player.rot = Math.atan2(dx, dz); player.walk += m * 6;
      d -= m;
      if (m >= L - 1e-6) player.path.shift();
    }
    player.moving = true;
    if (!player.path.length && player.onArrive) { const f = player.onArrive; player.onArrive = null; f(); }
    return;
  }
  player.moving = false;
}

function distToRect(px, pz, f) {
  const dx = Math.max(f.x0 - px, 0, px - (f.x1 + 1));
  const dz = Math.max(f.z0 - pz, 0, pz - (f.z1 + 1));
  return Math.hypot(dx, dz);
}
// Best interactable near the avatar. kind: shelf | register | dirt | dock
export function nearby(S) {
  let best = null, bd = 1.25;
  for (const e of S.store.eq) {
    const d = EQUIP[e.type];
    if (d.ceil) continue;
    const kind = d.slots ? 'shelf' : d.cat === 'checkout' ? 'register' : null;
    if (!kind) continue;
    const dist = distToRect(player.x, player.z, footprint(d, e.x, e.z, e.rot));
    if (dist < bd) { bd = dist; best = { kind, uid: e.uid, dist }; }
  }
  for (const dr of S.store.dirt) {
    const dist = Math.hypot(dr.x + 0.5 - player.x, dr.z + 0.5 - player.z);
    if (dist < bd + 0.1) { bd = dist; best = { kind: 'dirt', id: dr.id, dist }; }
  }
  const b = backDoor(S);
  const dd = Math.hypot(b.x + 0.5 - player.x, b.z + 0.5 - player.z);
  if (dd < 1.7 && dd < bd + 0.5) best = { kind: 'dock', dist: dd };
  return best;
}
// Where the avatar should walk to in order to use an object
export function targetCellFor(S, obj) {
  if (obj.kind === 'dock') { const b = backDoor(S); return { x: b.x, z: b.z - 0 }; }
  if (obj.kind === 'dirt') { const d = S.store.dirt.find((x) => x.id === obj.id); return d ? { x: d.x, z: d.z } : null; }
  const e = S.store.eq.find((x) => x.uid === obj.uid);
  if (!e) return null;
  if (EQUIP[e.type].cat === 'checkout' && !EQUIP[e.type].self) return opCell(e);
  return nearestAccess(S, e, player.x, player.z) || accessCells(e)[0];
}
void inside;
