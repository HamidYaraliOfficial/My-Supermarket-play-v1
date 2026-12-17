// Procedural low-poly models (no external assets). Shared geometries & cached materials keep memory low.
import * as THREE from 'three';
import { EQUIP } from '../data/catalog.js';

const matCache = {};
export function mat(color, opts) {
  const key = color + (opts ? JSON.stringify(opts) : '');
  let m = matCache[key];
  if (!m) {
    m = new THREE.MeshLambertMaterial(Object.assign({ color: new THREE.Color(color) }, opts || {}));
    matCache[key] = m;
  }
  return m;
}
export function emissive(color, intensity = 1) {
  const key = 'E' + color + intensity;
  if (!matCache[key]) matCache[key] = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) });
  return matCache[key];
}
const geo = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
  cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
  cone: new THREE.ConeGeometry(0.5, 1, 8),
  pyr: new THREE.ConeGeometry(0.70711, 1, 4).rotateY(Math.PI / 4),
  sph: new THREE.SphereGeometry(0.5, 10, 8),
  plane: new THREE.PlaneGeometry(1, 1),
};
export { geo };

export function B(parent, w, h, d, x, y, z, m, shadow = false) {
  const o = new THREE.Mesh(geo.box, m);
  o.scale.set(w, h, d); o.position.set(x, y, z);
  if (shadow) { o.castShadow = true; o.receiveShadow = true; }
  parent.add(o);
  return o;
}
export function C(parent, r, h, x, y, z, m, g = geo.cyl) {
  const o = new THREE.Mesh(g, m);
  o.scale.set(r * 2, h, r * 2); o.position.set(x, y, z);
  parent.add(o);
  return o;
}
export function S_(parent, r, x, y, z, m) {
  const o = new THREE.Mesh(geo.sph, m);
  o.scale.set(r * 2, r * 2, r * 2); o.position.set(x, y, z);
  parent.add(o);
  return o;
}

// ---------- Slot layout (local frame: x across width, z depth, front faces -z) ----------
export function slotLayout(type) {
  const d = EQUIP[type];
  if (!d || !d.slots) return [];
  const n = d.slots, two = !!d.two, per = two ? n / 2 : n;
  const out = [];
  const surface = d.model === 'produce' || d.model === 'freezer';
  if (surface) {
    const cols = 2, rows = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      out.push({ x: ((c + 0.5) / cols - 0.5) * (d.w - 0.2), y: d.h, z: ((r + 0.5) / rows - 0.5) * (d.d - 0.3), w: (d.w - 0.2) / cols, dd: (d.d - 0.3) / rows, h: 0.28, side: 0, surface: true });
    }
    return out;
  }
  const tiers = per <= 4 ? 2 : per % 3 === 0 ? 3 : 2;
  const cols = Math.ceil(per / tiers);
  const usable = d.h - 0.2;
  const th = usable / tiers;
  for (let i = 0; i < n; i++) {
    const side = two ? (i < per ? 0 : 1) : 0;
    const k = i % per;
    const tier = Math.floor(k / cols), c = k % cols;
    const zOff = two ? (side === 0 ? -0.0 : 0.0) : 0;
    out.push({ x: ((c + 0.5) / cols - 0.5) * (d.w - 0.16) * (side === 1 ? -1 : 1), y: 0.12 + tier * th + 0.04, z: zOff, w: (d.w - 0.16) / cols, dd: two ? 0.5 : 0.62, h: th - 0.08, side, tier });
  }
  return out;
}

// ---------- Equipment ----------
export function buildEquip(type, color) {
  const d = EQUIP[type];
  const g = new THREE.Group();
  const W = d.w, D = d.d;
  const body = mat(color || d.color);
  const dark = mat('#34495e');
  const white = mat('#f4f6f7');
  const metal = mat('#aab4bd');
  switch (d.model) {
    case 'shelf': case 'gondola': case 'bakery': case 'vitrine': {
      const wood = d.model === 'bakery' ? mat('#a0703f') : body;
      const h = d.h;
      const depth = d.two ? 0.9 : 0.72;
      const zc = d.two ? 0 : (D / 2) - depth / 2 - 0.1;
      B(g, W - 0.04, 0.1, depth + 0.06, 0, 0.05, zc, dark, true);
      if (!d.two) { B(g, W - 0.04, 0.42, 0.05, 0, 0.3, zc + depth / 2 - 0.03, wood, true); }
      else B(g, 0.06, 0.42, depth, 0, 0.3, zc, wood, true);
      B(g, 0.05, h, depth, -(W - 0.04) / 2 + 0.025, h / 2, zc, wood, true);
      B(g, 0.05, h, depth, (W - 0.04) / 2 - 0.025, h / 2, zc, wood, true);
      const tiers = (d.slots / (d.two ? 2 : 1)) <= 4 ? 2 : (d.slots / (d.two ? 2 : 1)) % 3 === 0 ? 3 : 2;
      const th = (h - 0.2) / tiers;
      for (let t = 0; t <= tiers; t++) B(g, W - 0.04, 0.04, depth, 0, 0.12 + t * th, zc, metal);
      if (d.model === 'vitrine') { const gl = new THREE.Mesh(geo.box, new THREE.MeshLambertMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.25 })); gl.scale.set(W - 0.1, h - 0.1, 0.03); gl.position.set(0, h / 2, -D / 2 + 0.1); g.add(gl); }
      // header sign
      if (d.model === 'gondola') B(g, W - 0.3, 0.22, 0.06, 0, h + 0.14, 0, mat('#e74c3c'));
      break;
    }
    case 'produce': {
      B(g, W - 0.1, d.h - 0.2, D - 0.1, 0, (d.h - 0.2) / 2 + 0.05, 0, mat('#b5835a'), true);
      B(g, W - 0.22, 0.12, D - 0.22, 0, d.h - 0.1, 0, mat('#6b4a2f'));
      B(g, 0.06, 0.55, 0.06, -W / 2 + 0.1, d.h + 0.25, -D / 2 + 0.1, metal); B(g, 0.06, 0.55, 0.06, W / 2 - 0.1, d.h + 0.25, -D / 2 + 0.1, metal);
      B(g, W - 0.1, 0.2, 0.04, 0, d.h + 0.5, -D / 2 + 0.1, mat('#27ae60'));
      break;
    }
    case 'fridge': case 'chiller': {
      const h = d.h;
      const col = d.model === 'chiller' ? mat('#2d3e50') : white;
      B(g, W - 0.04, h, 0.7, 0, h / 2, D / 2 - 0.4, col, true);
      const tiers = d.slots / (d.model === 'chiller' ? 4 : 2) >= 3 ? 3 : 2;
      for (let t = 0; t <= tiers; t++) B(g, W - 0.12, 0.03, 0.52, 0, 0.14 + t * ((h - 0.3) / tiers), D / 2 - 0.45, metal);
      const gl = new THREE.Mesh(geo.box, new THREE.MeshLambertMaterial({ color: 0xa9d8ff, transparent: true, opacity: 0.28 }));
      gl.scale.set(W - 0.1, h - 0.15, 0.03); gl.position.set(0, h / 2, -0.27); g.add(gl);
      B(g, W - 0.04, 0.16, 0.74, 0, h + 0.02, D / 2 - 0.4, color ? mat(color) : mat('#3498db'));
      B(g, W - 0.14, 0.06, 0.04, 0, h - 0.1, -0.28, emissive('#aee4ff', 1));
      break;
    }
    case 'freezer': {
      B(g, W - 0.04, d.h - 0.1, D - 0.04, 0, (d.h - 0.1) / 2, 0, white, true);
      B(g, W - 0.14, 0.05, D - 0.14, 0, d.h - 0.06, 0, mat('#cfe8ff'));
      break;
    }
    case 'checkout': {
      const belt = !!d.belt;
      B(g, W - 0.06, 0.82, 0.62, 0, 0.41, 0, body, true);                 // counter
      B(g, W - 0.06, 0.05, 0.7, 0, 0.84, 0, mat('#2c3e50'));
      if (belt) B(g, W - 0.5, 0.03, 0.34, -0.1, 0.87, 0, mat('#1c2833'));
      B(g, 0.46, 0.34, 0.36, W / 2 - 0.4, 1.05, 0.08, mat('#212f3d'), true);  // register
      B(g, 0.38, 0.2, 0.02, W / 2 - 0.4, 1.12, -0.12, emissive('#58d68d', 0.9));
      B(g, 0.2, 0.14, 0.18, W / 2 - 0.4, 0.92, -0.12, mat('#7f8c8d'));
      B(g, 0.04, 1.2, 0.04, -W / 2 + 0.1, 1.45, 0.25, metal);
      B(g, 0.42, 0.26, 0.05, -W / 2 + 0.1, 2.0, 0.25, mat(d.speed > 3 ? '#27ae60' : '#e67e22'));
      break;
    }
    case 'selfcheck': {
      B(g, 0.8, 0.9, 0.55, 0, 0.45, 0.05, body, true);
      B(g, 0.6, 0.36, 0.05, 0, 1.15, -0.15, emissive('#5dade2', 0.9));
      B(g, 0.7, 0.04, 0.4, 0, 0.92, -0.18, mat('#1c2833'));
      break;
    }
    case 'basket': {
      B(g, 0.7, 0.05, 0.7, 0, 0.03, 0, mat('#7f8c8d'));
      for (let i = 0; i < 3; i++) B(g, 0.5, 0.22, 0.4, 0, 0.18 + i * 0.1, 0, mat('#e74c3c'));
      break;
    }
    case 'cart': {
      for (let i = 0; i < 3; i++) { B(g, 0.6, 0.5, 0.7, -0.45 + i * 0.45 - 0.1, 0.45, 0, mat('#bdc3c7')); B(g, 0.6, 0.05, 0.7, -0.45 + i * 0.45 - 0.1, 0.72, 0, mat('#e74c3c')); }
      break;
    }
    case 'board': {
      B(g, 0.06, 1.3, 0.06, 0, 0.65, 0, metal); B(g, 0.8, 0.55, 0.06, 0, 1.35, 0, mat('#2c3e50')); B(g, 0.7, 0.45, 0.07, 0, 1.35, -0.005, emissive('#f1c40f', 0.8));
      break;
    }
    case 'bin': { C(g, 0.22, 0.6, 0, 0.3, 0, mat('#27ae60'), geo.cyl6); C(g, 0.24, 0.05, 0, 0.62, 0, mat('#1e8449'), geo.cyl6); break; }
    case 'light': { B(g, 0.7, 0.05, 0.7, 0, 2.7, 0, emissive('#fffbe6', 1.0)); B(g, 0.8, 0.04, 0.8, 0, 2.74, 0, mat('#ecf0f1')); break; }
    case 'chandelier': { C(g, 0.35, 0.05, 0, 2.7, 0, emissive('#ffe9a8', 1.0)); C(g, 0.06, 0.3, 0, 2.85, 0, mat('#d4ac0d')); for (let i = 0; i < 6; i++) S_(g, 0.07, Math.cos(i * 1.047) * 0.3, 2.62, Math.sin(i * 1.047) * 0.3, emissive('#fff3c2', 1.0)); break; }
    case 'camera': { B(g, 0.14, 0.14, 0.3, 0, 2.6, 0, mat('#2c3e50')); S_(g, 0.05, 0, 2.55, -0.17, emissive('#e74c3c', 1)); break; }
    case 'ac': { B(g, 0.9, 0.22, 0.5, 0, 2.6, 0, mat('#ecf0f1')); B(g, 0.8, 0.04, 0.3, 0, 2.5, 0, mat('#95a5a6')); break; }
    case 'alarm': { C(g, 0.12, 0.06, 0, 2.7, 0, mat('#e74c3c')); break; }
    case 'generator': { B(g, 0.8, 0.6, 0.6, 0, 0.3, 0, mat('#f39c12'), true); B(g, 0.2, 0.3, 0.2, 0.2, 0.75, 0, mat('#566573')); break; }
    case 'safe': { B(g, 0.7, 0.7, 0.6, 0, 0.35, 0, mat('#566573'), true); C(g, 0.1, 0.04, 0, 0.4, -0.31, mat('#f1c40f')); break; }
    case 'gate': { B(g, 0.08, 1.6, 0.4, -0.4, 0.8, 0, mat('#bdc3c7')); B(g, 0.08, 1.6, 0.4, 0.4, 0.8, 0, mat('#bdc3c7')); B(g, 0.9, 0.1, 0.4, 0, 1.65, 0, mat('#e74c3c')); break; }
    case 'plant': { C(g, 0.2, 0.3, 0, 0.15, 0, mat('#a0522d')); S_(g, 0.32, 0, 0.62, 0, mat('#27ae60')); S_(g, 0.22, 0.12, 0.85, 0.05, mat('#2ecc71')); break; }
    case 'tree': { C(g, 0.25, 0.4, 0, 0.2, 0, mat('#8e5b3a')); C(g, 0.06, 1.0, 0, 0.9, 0, mat('#6e4a2c')); S_(g, 0.5, 0, 1.6, 0, mat('#1e8449')); S_(g, 0.35, 0.25, 1.95, 0.1, mat('#27ae60')); break; }
    case 'bench': { B(g, W - 0.1, 0.08, 0.4, 0, 0.45, 0, mat('#a0703f')); B(g, W - 0.1, 0.35, 0.06, 0, 0.7, 0.18, mat('#a0703f')); B(g, 0.06, 0.45, 0.36, -W / 2 + 0.1, 0.22, 0, dark); B(g, 0.06, 0.45, 0.36, W / 2 - 0.1, 0.22, 0, dark); break; }
    case 'sign': { B(g, 0.06, 1.8, 0.06, 0, 0.9, 0, metal); B(g, 0.9, 0.5, 0.08, 0, 1.9, 0, mat('#e67e22')); B(g, 0.8, 0.4, 0.09, 0, 1.9, -0.005, emissive('#fff1c9', 0.9)); break; }
    case 'seasonal': { C(g, 0.3, 0.1, 0, 0.05, 0, mat('#8e44ad')); const colors = ['#e74c3c', '#f1c40f', '#27ae60', '#3498db']; for (let i = 0; i < 6; i++) S_(g, 0.12, Math.cos(i) * 0.25, 0.25 + (i % 2) * 0.25, Math.sin(i) * 0.25, mat(colors[i % 4])); break; }
    case 'fountain': { C(g, 0.85, 0.25, 0, 0.12, 0, mat('#bdc3c7')); C(g, 0.72, 0.05, 0, 0.27, 0, mat('#5dade2', { transparent: true, opacity: 0.85 })); C(g, 0.12, 0.9, 0, 0.7, 0, mat('#d5d8dc')); C(g, 0.4, 0.06, 0, 1.15, 0, mat('#d5d8dc')); C(g, 0.03, 0.4, 0, 1.4, 0, mat('#aed6f1')); break; }
    case 'statue': { B(g, 0.5, 0.4, 0.5, 0, 0.2, 0, mat('#95a5a6')); C(g, 0.15, 0.7, 0, 0.75, 0, mat('#d5d8dc')); S_(g, 0.14, 0, 1.28, 0, mat('#d5d8dc')); break; }
    case 'desk': { B(g, W - 0.1, 0.08, 0.7, 0, 0.74, 0, mat('#6e2c00'), true); B(g, 0.08, 0.72, 0.64, -W / 2 + 0.15, 0.36, 0, mat('#4e2200')); B(g, 0.08, 0.72, 0.64, W / 2 - 0.15, 0.36, 0, mat('#4e2200')); B(g, 0.5, 0.35, 0.04, 0, 1.0, 0.1, mat('#212f3d')); break; }
    case 'arch': { B(g, 0.2, 2.6, 0.3, -W / 2 + 0.1, 1.3, 0, mat('#d4ac0d')); B(g, 0.2, 2.6, 0.3, W / 2 - 0.1, 1.3, 0, mat('#d4ac0d')); B(g, W, 0.3, 0.35, 0, 2.65, 0, mat('#d4ac0d')); B(g, W - 0.5, 0.18, 0.1, 0, 2.65, -0.2, emissive('#fff5c0', 0.9)); break; }
    case 'room': {
      const wall = mat(color || d.color);
      B(g, W, 0.08, D, 0, 0.04, 0, mat('#e5e8e8'));
      B(g, W, 1.8, 0.08, 0, 0.9, D / 2 - 0.04, wall); B(g, 0.08, 1.8, D, -W / 2 + 0.04, 0.9, 0, wall); B(g, 0.08, 1.8, D * 0.45, W / 2 - 0.04, 0.9, -D * 0.27, wall);
      B(g, W * 0.45, 1.8, 0.08, -W * 0.27, 0.9, -D / 2 + 0.04, wall);
      B(g, 0.6, 0.45, 0.6, 0.0, 0.25, 0.1, mat('#bdc3c7')); B(g, 0.9, 0.05, 0.5, -0.2, 0.75, 0.55, mat('#8e6e53'));
      break;
    }
    default: B(g, W - 0.1, 0.8, D - 0.1, 0, 0.4, 0, body, true);
  }
  return g;
}

// ---------- Characters ----------
const capsGeo = new THREE.CylinderGeometry(0.17, 0.2, 0.58, 8);
const headGeo = new THREE.SphereGeometry(0.15, 10, 8);
const limbGeo = new THREE.BoxGeometry(0.09, 0.34, 0.09);
const hairGeo = new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
export function buildPerson(o) {
  const g = new THREE.Group();
  const shirt = mat(o.color || '#3498db'), skin = mat(o.skin || '#e0ac69'), hair = mat(o.hair || '#2c1b0e'), pants = mat(o.pants || '#2c3e50');
  const torso = new THREE.Mesh(capsGeo, shirt); torso.position.y = 0.66; torso.castShadow = true; g.add(torso);
  const head = new THREE.Mesh(headGeo, skin); head.position.y = 1.15; g.add(head);
  const hr = new THREE.Mesh(hairGeo, hair); hr.position.set(0, 1.18, 0.005); g.add(hr);
  if (o.gender === 'f') { const lock = new THREE.Mesh(geo.box, hair); lock.scale.set(0.2, 0.22, 0.1); lock.position.set(0, 1.06, 0.1); g.add(lock); }
  if (o.cap) { const cp = new THREE.Mesh(geo.box, mat(o.cap)); cp.scale.set(0.3, 0.06, 0.34); cp.position.set(0, 1.3, -0.02); g.add(cp); }
  const mk = (x, y, m) => { const p = new THREE.Group(); p.position.set(x, y, 0); const l = new THREE.Mesh(limbGeo, m); l.position.y = -0.17; p.add(l); g.add(p); return p; };
  g.userData.armL = mk(-0.25, 0.9, shirt); g.userData.armR = mk(0.25, 0.9, shirt);
  g.userData.legL = mk(-0.1, 0.4, pants); g.userData.legR = mk(0.1, 0.4, pants);
  if (o.apron) { const ap = new THREE.Mesh(geo.box, mat(o.apron)); ap.scale.set(0.34, 0.4, 0.04); ap.position.set(0, 0.62, -0.19); g.add(ap); }
  if (o.tie) { const t = new THREE.Mesh(geo.box, mat(o.tie)); t.scale.set(0.06, 0.28, 0.03); t.position.set(0, 0.78, -0.19); g.add(t); }
  g.userData.torso = torso;
  if (o.kid) g.scale.setScalar(0.72);
  return g;
}
export function animatePerson(g, walk, moving, carry, work) {
  const ud = g.userData;
  const s = moving ? Math.sin(walk) * 0.7 : 0;
  ud.legL.rotation.x = s; ud.legR.rotation.x = -s;
  if (carry) { ud.armL.rotation.x = -1.2; ud.armR.rotation.x = -1.2; }
  else if (work) { ud.armL.rotation.x = -0.7 + Math.sin(walk * 3) * 0.5; ud.armR.rotation.x = -0.7 - Math.sin(walk * 3) * 0.5; }
  else { ud.armL.rotation.x = -s * 0.8; ud.armR.rotation.x = s * 0.8; }
  ud.torso.position.y = 0.66 + (moving ? Math.abs(Math.sin(walk)) * 0.025 : 0);
}

// ---------- Vehicles ----------
export function buildTruck(color = '#e67e22') {
  const g = new THREE.Group();
  B(g, 3.4, 1.9, 1.7, -0.6, 1.35, 0, mat('#ecf0f1'), true);
  B(g, 1.2, 1.4, 1.65, 1.7, 1.1, 0, mat(color), true);
  B(g, 0.05, 0.6, 1.3, 2.32, 1.45, 0, mat('#85c1e9'));
  B(g, 5.0, 0.25, 1.6, 0.2, 0.4, 0, mat('#2c3e50'));
  for (const x of [-1.5, 0.5, 2.0]) for (const z of [-0.85, 0.85]) { const w = C(g, 0.38, 0.25, x, 0.38, z, mat('#1b2631')); w.rotation.x = Math.PI / 2; }
  B(g, 3.0, 0.5, 0.04, -0.6, 1.5, 0.87, mat(color));
  B(g, 3.0, 0.5, 0.04, -0.6, 1.5, -0.87, mat(color));
  return g;
}
export function buildCar(color) {
  const g = new THREE.Group();
  B(g, 2.2, 0.5, 1.0, 0, 0.45, 0, mat(color), true);
  B(g, 1.2, 0.4, 0.9, -0.1, 0.9, 0, mat(color));
  B(g, 1.0, 0.3, 0.92, -0.1, 0.9, 0, mat('#aed6f1'));
  for (const x of [-0.7, 0.7]) for (const z of [-0.5, 0.5]) { const w = C(g, 0.2, 0.18, x, 0.2, z, mat('#1b2631')); w.rotation.x = Math.PI / 2; }
  return g;
}

// ---------- Text sprites (emoji bubbles, labels) ----------
const spriteCache = {};
export function textSprite(text, opt = {}) {
  const key = text + '|' + (opt.bg || '') + (opt.font || '');
  let tex = spriteCache[key];
  if (!tex) {
    const c = document.createElement('canvas');
    const w = opt.w || 96, h = opt.h || 96;
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    if (opt.bg) { x.fillStyle = opt.bg; x.beginPath(); const r = 18; x.moveTo(r, 4); x.lineTo(w - r, 4); x.quadraticCurveTo(w - 4, 4, w - 4, r); x.lineTo(w - 4, h - r); x.quadraticCurveTo(w - 4, h - 4, w - r, h - 4); x.lineTo(r, h - 4); x.quadraticCurveTo(4, h - 4, 4, h - r); x.lineTo(4, r); x.quadraticCurveTo(4, 4, r, 4); x.fill(); }
    x.font = opt.font || '54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = opt.fg || '#222';
    x.fillText(text, w / 2, h / 2 + 3);
    tex = new THREE.CanvasTexture(c);
    spriteCache[key] = tex;
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(opt.sx || 0.5, opt.sy || 0.5, 1);
  sp.renderOrder = 10;
  return sp;
}
