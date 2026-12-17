// Camera controller (isometric "management" view + close-up view) and touch / mouse / keyboard input.
import * as THREE from 'three';

export class CamCtl {
  constructor(camera) {
    this.cam = camera;
    this.mode = 'iso';
    this.t = { x: 5, z: 4 }; this.g = { x: 5, z: 4 };
    this.yaw = 0.5; this.gyaw = 0.5;
    this.pitch = 0.92; this.gpitch = 0.92;
    this.dist = 22; this.gdist = 22;
    this.bounds = { x0: -6, x1: 20, z0: -4, z1: 18 };
    this.iso = { yaw: 0.5, pitch: 0.92, dist: 22 };
    this.closeP = { pitch: 0.5, dist: 6.5 };
    this.shake = 0;
  }
  fit(W, D) {
    this.bounds = { x0: -8, x1: W + 8, z0: -8, z1: D + 14 };
    const d = (Math.max(W * 0.95, D * 1.5) + 8) * 1.3;
    this.iso.dist = d; this.maxDist = d * 2.2; this.minDist = 5;
    if (this.mode === 'iso') { this.gdist = d; this.g.x = W / 2; this.g.z = D / 2 + 1.5; }
  }
  setMode(m, W, D) {
    this.mode = m;
    if (m === 'iso') { this.gpitch = this.iso.pitch; this.gdist = this.iso.dist; this.gyaw = this.iso.yaw; if (W) { this.g.x = W / 2; this.g.z = D / 2 + 1.5; } }
    else { this.gpitch = this.closeP.pitch; this.gdist = this.closeP.dist; }
  }
  setView(yaw, pitch, dist, x, z, snap) {
    this.gyaw = yaw; this.gpitch = pitch; this.gdist = dist; this.g.x = x; this.g.z = z;
    if (snap) { this.yaw = yaw; this.pitch = pitch; this.dist = dist; this.t.x = x; this.t.z = z; }
  }
  pan(dx, dy) {
    const k = this.gdist * 0.0019;
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    this.g.x -= (rx * dx - fx * dy / Math.max(0.5, Math.sin(this.pitch))) * k;
    this.g.z -= (rz * dx - fz * dy / Math.max(0.5, Math.sin(this.pitch))) * k;
    this.clamp();
  }
  rotate(dyaw, dpitch) {
    this.gyaw += dyaw;
    if (dpitch) this.gpitch = Math.max(0.25, Math.min(1.35, this.gpitch + dpitch));
    if (this.mode === 'iso') { this.iso.yaw = this.gyaw; this.iso.pitch = this.gpitch; }
  }
  zoom(f) {
    this.gdist = Math.max(this.mode === 'close' ? 3.2 : this.minDist || 5, Math.min(this.mode === 'close' ? 12 : this.maxDist || 60, this.gdist * f));
    if (this.mode === 'iso') this.iso.dist = this.gdist; else this.closeP.dist = this.gdist;
  }
  clamp() {
    const b = this.bounds;
    this.g.x = Math.max(b.x0, Math.min(b.x1, this.g.x)); this.g.z = Math.max(b.z0, Math.min(b.z1, this.g.z));
  }
  update(dt, follow) {
    if (this.mode === 'close' && follow) { this.g.x = follow.x; this.g.z = follow.z; }
    const k = 1 - Math.exp(-dt * (this.mode === 'close' ? 9 : 7));
    this.t.x += (this.g.x - this.t.x) * k; this.t.z += (this.g.z - this.t.z) * k;
    // shortest-angle yaw interpolation
    let dy = this.gyaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    this.yaw += dy * k;
    this.pitch += (this.gpitch - this.pitch) * k;
    this.dist += (this.gdist - this.dist) * k;
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const ty = this.mode === 'close' ? 0.8 : 0.2;
    this.cam.position.set(this.t.x + this.dist * Math.sin(this.yaw) * cp, ty + this.dist * sp, this.t.z + this.dist * Math.cos(this.yaw) * cp);
    this.cam.lookAt(this.t.x, ty, this.t.z);
  }
}

const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hit = new THREE.Vector3();

export function groundPoint(camera, canvas, cx, cy) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z } : null;
}
export function rayFrom(camera, canvas, cx, cy) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray;
}

// hooks: { onTap(x,y), onDragStart(x,y)->bool, onDragMove(x,y), onDragEnd(x,y), onGesture() }
export function attachInput(canvas, ctl, hooks) {
  const ptrs = new Map();
  let start = null, moved = false, dragging = false, last = null, pinch = null;
  const keys = {};
  const api = { joy: { x: 0, y: 0 }, keys, enabled: true };
  const down = (e) => {
    if (!api.enabled) return;
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) {
      start = { x: e.clientX, y: e.clientY, t: Date.now(), btn: e.button }; moved = false; last = { x: e.clientX, y: e.clientY };
      dragging = !!(hooks.onDragStart && hooks.onDragStart(e.clientX, e.clientY));
    } else if (ptrs.size === 2) {
      dragging = false; moved = true;
      const [a, b] = [...ptrs.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
    }
  };
  const move = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    const p = ptrs.get(e.pointerId);
    const ox = p.x, oy = p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 1) {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 9) moved = true;
      if (dragging) { hooks.onDragMove && hooks.onDragMove(e.clientX, e.clientY); return; }
      if (!moved) return;
      const dx = e.clientX - last.x, dy = e.clientY - last.y;
      last = { x: e.clientX, y: e.clientY };
      if (ctl.mode === 'close' || start.btn === 2) ctl.rotate(-dx * 0.006, start.btn === 2 ? dy * 0.004 : 0);
      else ctl.pan(dx, dy);
      hooks.onGesture && hooks.onGesture();
    } else if (ptrs.size === 2 && pinch) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
      if (pinch.d > 5 && d > 5) ctl.zoom(pinch.d / d);
      let da = ang - pinch.a; da = Math.atan2(Math.sin(da), Math.cos(da));
      ctl.rotate(-da, 0);
      const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      if (ctl.mode === 'iso') ctl.pan(cx - pinch.cx, cy - pinch.cy);
      pinch = { d, a: ang, cx, cy };
      hooks.onGesture && hooks.onGesture();
    }
    void ox; void oy;
  };
  const up = (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size === 0 && start) {
      if (dragging) { hooks.onDragEnd && hooks.onDragEnd(e.clientX, e.clientY); }
      else if (!moved && Date.now() - start.t < 500 && start.btn !== 2) hooks.onTap && hooks.onTap(e.clientX, e.clientY);
      start = null; dragging = false; pinch = null;
    } else if (ptrs.size === 1) { pinch = null; const p = [...ptrs.values()][0]; last = { x: p.x, y: p.y }; }
  };
  const wheel = (e) => { if (!api.enabled) return; e.preventDefault(); ctl.zoom(e.deltaY > 0 ? 1.1 : 0.91); };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', wheel, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  const kd = (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
    keys[e.key.toLowerCase()] = true;
    if (hooks.onKey) hooks.onKey(e.key.toLowerCase(), e);
  };
  const ku = (e) => { keys[e.key.toLowerCase()] = false; };
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  // keyboard -> joystick vector (when the on-screen stick is idle)
  api.vector = () => {
    if (Math.abs(api.joy.x) > 0.01 || Math.abs(api.joy.y) > 0.01) return api.joy;
    const x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
    const y = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
    return { x, y };
  };
  api.dispose = () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  return api;
}
