// The 3D world: store interior, products, people, truck, build-mode ghost, picking and rendering.
import * as THREE from 'three';
import { EQUIP, FLOORS, WALLS, STORE_LEVELS } from '../data/catalog.js';
import { PRODUCT_BY_ID as P } from '../data/products.js';
import { mat, emissive, B, C, geo, buildEquip, buildPerson, animatePerson, buildTruck, textSprite, slotLayout } from './models.js';
import { City, lightFor } from './city.js';
import { CamCtl, groundPoint, rayFrom } from './controls.js';
import { player, updatePlayer, initPlayer, fixPlayer } from './player.js';
import { centerOf, backDoor, footprint, cellsOf } from '../sim/grid.js';
import { slotQty, slotCap, whUsage, whCap } from '../sim/inventory.js';
import { absMin, hour } from '../sim/state.js';
import { hasMod } from '../sim/market.js';
import { staffOnShift } from '../sim/staff.js';
import { effectivePrice } from '../sim/market.js';

export const QUALITY = {
  low: { dpr: 1, shadow: false, agents: 10, aa: false, far: 90 },
  medium: { dpr: 1.5, shadow: false, agents: 18, aa: true, far: 140 },
  high: { dpr: 2, shadow: true, agents: 28, aa: true, far: 200 },
};
const MAXI = 6000;
const WALL_H = 2.8;

export class World {
  constructor(canvas, quality = 'medium') {
    this.canvas = canvas;
    this.q = quality;
    const Q = QUALITY[quality] || QUALITY.medium;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.aa, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__MS_PRESERVE }); } catch (e) { throw new Error('WebGL: ' + e.message); }
    this.renderer = renderer;
    renderer.setClearColor(0x9fd2f2);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.5, Q.far);
    this.ctl = new CamCtl(this.camera);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.9); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 0.9); this.sun.position.set(-14, 26, 18); this.scene.add(this.sun); this.scene.add(this.sun.target);
    this.scene.fog = new THREE.Fog(0x9fd2f2, 60, Q.far);
    this.city = new City(this.scene);
    this.store = new THREE.Group(); this.scene.add(this.store);
    this.equipG = new THREE.Group(); this.store.add(this.equipG);
    this.shellG = new THREE.Group(); this.store.add(this.shellG);
    this.annexG = new THREE.Group(); this.store.add(this.annexG);
    this.peopleG = new THREE.Group(); this.scene.add(this.peopleG);
    this.dirtG = new THREE.Group(); this.store.add(this.dirtG);
    this.tagG = new THREE.Group(); this.store.add(this.tagG);
    this.rigs = new Map(); this.eqMap = new Map(); this.dirtMap = new Map();
    this.fx = { ring: null, ghost: null, grid: null, heat: null };
    this.visit = null; this.S = null; this._ver = -1; this._sig = ''; this._t = 0; this.tags = false;
    this.door = 0; this.truck = null; this.fps = 60; this._fpsAcc = 0; this._fpsN = 0;
    this.setQuality(quality);
    this.makeInstanced();
    this.makeFx();
  }

  setQuality(q) {
    this.q = q; const Q = QUALITY[q] || QUALITY.medium;
    const dpr = Math.min(window.devicePixelRatio || 1, Q.dpr);
    this.dpr = dpr; this.dprBase = dpr;
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = Q.shadow;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.sun.castShadow = Q.shadow;
    if (Q.shadow) { this.sun.shadow.mapSize.set(1024, 1024); const c = this.sun.shadow.camera; c.left = -24; c.right = 24; c.top = 24; c.bottom = -24; c.near = 1; c.far = 80; this.sun.shadow.bias = -0.0006; }
    this.camera.far = Q.far; this.camera.updateProjectionMatrix();
    if (this.scene.fog) this.scene.fog.far = Q.far;
    if (this.S) this.S.settings.maxCustomers = Q.agents;
    this.resize();
    this._ver = -1; // rebuild materials/shadows
  }
  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    // keep the store in frame on narrow (portrait) screens
    this.camera.fov = this.camera.aspect < 1.2 ? 46 : 34;
    this.camera.updateProjectionMatrix();
  }

  makeInstanced() {
    const mk = (g) => { const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff }), MAXI); m.count = 0; m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXI * 3), 3); this.store.add(m); return m; };
    this.inst = { box: mk(geo.box), cyl: mk(geo.cyl), sph: mk(geo.sph) };
    this.crates = new THREE.InstancedMesh(geo.box, new THREE.MeshLambertMaterial({ color: 0xffffff }), 400);
    this.crates.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(400 * 3), 3); this.crates.count = 0; this.crates.frustumCulled = false;
    this.annexG.add(this.crates);
  }
  makeFx() {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 28), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.9, depthTest: false }));
    ring.rotation.x = -Math.PI / 2; ring.visible = false; ring.renderOrder = 9; this.scene.add(ring); this.fx.ring = ring;
    const blot = document.createElement('canvas'); blot.width = blot.height = 64;
    const x = blot.getContext('2d'); const g = x.createRadialGradient(32, 32, 4, 32, 32, 30); g.addColorStop(0, 'rgba(90,60,30,0.85)'); g.addColorStop(1, 'rgba(90,60,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    this.blotTex = new THREE.CanvasTexture(blot);
    this.scene.add(this.sun.target);
  }

  // ---------- state ----------
  load(S) {
    this.S = S; this._ver = -1; this._sig = ''; this.visit = null;
    S.settings.maxCustomers = (QUALITY[this.q] || QUALITY.medium).agents;
    for (const r of this.rigs.values()) this.peopleG.remove(r.g);
    this.rigs.clear();
    this.buildCity();
    initPlayer(S);
    this.ctl.fit(S.store.W, S.store.D);
    this.ctl.setView(0.5, 0.92, this.ctl.iso.dist, S.store.W / 2, S.store.D / 2 + 1.5, true);
    this.ctl.mode = 'iso';
    this.sync(true);
  }
  buildCity() {
    const S = this.S;
    this.city.build(S.district, S.store.W, S.store.D, { parking: S.store.parking });
    this._cityKey = S.district + S.store.W + 'x' + S.store.D + S.store.parking;
  }
  visitDistrict(key, branch) {
    const S = this.S;
    this.visit = key;
    this.store.visible = false; this.peopleG.visible = false;
    this.city.build(key, S.store.W, S.store.D, { branchBuilding: branch ? { x: 6, z: -17, color: '#f8c471' } : null });
    this.ctl.mode = 'iso'; this.ctl.bounds = { x0: -40, x1: 60, z0: -40, z1: 30 };
    this.ctl.setView(0.35, 0.55, 30, 6, -14, false);
  }
  leaveVisit() {
    if (!this.visit) return;
    this.visit = null; this.store.visible = true; this.peopleG.visible = true;
    this.buildCity(); this.ctl.fit(this.S.store.W, this.S.store.D); this.ctl.setView(0.5, 0.92, this.ctl.iso.dist, this.S.store.W / 2, this.S.store.D / 2 + 1.5, false);
  }

  // ---------- static shell ----------
  floorTexture(f, W, D) {
    const px = 24, c = document.createElement('canvas'); c.width = W * px; c.height = D * px;
    const x = c.getContext('2d');
    for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) { x.fillStyle = (i + j) % 2 ? f.alt : f.color; x.fillRect(i * px, j * px, px, px); }
    x.strokeStyle = 'rgba(0,0,0,0.07)'; x.lineWidth = 1;
    for (let i = 0; i <= W; i++) { x.beginPath(); x.moveTo(i * px, 0); x.lineTo(i * px, D * px); x.stroke(); }
    for (let j = 0; j <= D; j++) { x.beginPath(); x.moveTo(0, j * px); x.lineTo(W * px, j * px); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 2; return t;
  }
  signTexture(text) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const x = c.getContext('2d'); x.fillStyle = '#0f6e56'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#f1c40f'; x.fillRect(0, 0, 512, 8); x.fillRect(0, 88, 512, 8);
    x.fillStyle = '#fff'; x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🛒 ' + text, 256, 52);
    return new THREE.CanvasTexture(c);
  }
  buildShell() {
    const S = this.S, st = S.store, W = st.W, D = st.D;
    const g = this.shellG;
    while (g.children.length) { const o = g.children[0]; g.remove(o); }
    const f = FLOORS.find((x) => x.key === st.floor) || FLOORS[0];
    const w = WALLS.find((x) => x.key === st.wall) || WALLS[0];
    const floor = new THREE.Mesh(geo.plane, new THREE.MeshLambertMaterial({ map: this.floorTexture(f, W, D) }));
    floor.rotation.x = -Math.PI / 2; floor.scale.set(W, D, 1); floor.position.set(W / 2, 0.005, D / 2); floor.receiveShadow = true; g.add(floor);
    this.floorMesh = floor;
    const wallM = new THREE.MeshLambertMaterial({ color: new THREE.Color(w.color), side: THREE.FrontSide });
    const plane = (len, x, z, ry) => { const m = new THREE.Mesh(geo.plane, wallM); m.scale.set(len, WALL_H, 1); m.position.set(x, WALL_H / 2, z); m.rotation.y = ry; g.add(m); return m; };
    plane(W, W / 2, D, Math.PI);          // back wall (faces -z)
    plane(D, 0, D / 2, Math.PI / 2);      // left wall (faces +x)
    plane(D, W, D / 2, -Math.PI / 2);     // right wall (faces -x)
    const trimM = mat('#6b7a86');
    B(g, W + 0.2, 0.1, 0.12, W / 2, WALL_H, D, trimM); B(g, 0.12, 0.1, D, 0, WALL_H, D / 2, trimM); B(g, 0.12, 0.1, D, W, WALL_H, D / 2, trimM);
    // wainscot strip on inner walls
    const wm = mat('#000000', { transparent: true, opacity: 0.12 });
    B(g, W - 0.02, 0.9, 0.02, W / 2, 0.45, D - 0.015, wm); B(g, 0.02, 0.9, D - 0.02, 0.015, 0.45, D / 2, wm); B(g, 0.02, 0.9, D - 0.02, W - 0.015, 0.45, D / 2, wm);
    // front wall: sill + glass, with a 2-cell door
    const glass = new THREE.MeshLambertMaterial({ color: 0xb8e2ff, transparent: true, opacity: 0.22 });
    const solid = mat(w.color);
    const seg = (x0, x1) => {
      if (x1 - x0 <= 0) return;
      B(g, x1 - x0, 0.9, 0.16, (x0 + x1) / 2, 0.45, 0, solid, true);
      const gl = new THREE.Mesh(geo.box, glass); gl.scale.set(x1 - x0, 1.5, 0.05); gl.position.set((x0 + x1) / 2, 1.65, 0); g.add(gl);
      B(g, x1 - x0, 0.4, 0.16, (x0 + x1) / 2, WALL_H - 0.2, 0, solid);
    };
    seg(0, 1); seg(3, W);
    B(g, 2, 0.4, 0.16, 2, WALL_H - 0.2, 0, solid);
    B(g, 0.14, WALL_H, 0.2, 0, WALL_H / 2, 0, trimM); B(g, 0.14, WALL_H, 0.2, W, WALL_H / 2, 0, trimM);
    B(g, 0.1, WALL_H - 0.4, 0.2, 1, (WALL_H - 0.4) / 2, 0, trimM); B(g, 0.1, WALL_H - 0.4, 0.2, 3, (WALL_H - 0.4) / 2, 0, trimM);
    // sliding doors
    this.doorL = new THREE.Mesh(geo.box, glass); this.doorL.scale.set(0.95, 2.3, 0.05); this.doorL.position.set(1.5, 1.15, 0); g.add(this.doorL);
    this.doorR = new THREE.Mesh(geo.box, glass); this.doorR.scale.set(0.95, 2.3, 0.05); this.doorR.position.set(2.5, 1.15, 0); g.add(this.doorR);
    // welcome mat + awning + sign
    B(g, 2, 0.02, 1.4, 2, 0.02, 0.9, mat('#b03a2e'));
    for (let i = 0; i < 6; i++) B(g, W / 6, 0.08, 1.2, W / 12 + i * (W / 6), 3.05, -0.55, mat(i % 2 ? '#ffffff' : '#e74c3c'));
    const stex = this.signTexture(S.name || 'MY SUPERMARKET'); const sw = Math.min(7, W * 0.6);
    const sign = new THREE.Mesh(geo.plane, new THREE.MeshBasicMaterial({ map: stex })); sign.scale.set(sw, sw * 0.19, 1); sign.position.set(W / 2, WALL_H + 0.55, 0.03); g.add(sign);
    const sign2 = new THREE.Mesh(geo.plane, new THREE.MeshBasicMaterial({ map: stex })); sign2.scale.set(sw, sw * 0.19, 1); sign2.position.set(W / 2, WALL_H + 0.55, -0.03); sign2.rotation.y = Math.PI; g.add(sign2);
    // parking markers (level 5+)
    if (st.parking) for (let i = 0; i < Math.floor(W / 3); i++) B(g, 0.1, 0.02, 2.6, 1.5 + i * 3, 0.03, -3.0, mat('#f4f6f7'));
    // annex (storeroom) floor + low walls
    const a = this.annexG; for (let i = a.children.length - 1; i >= 0; i--) if (a.children[i] !== this.crates) a.remove(a.children[i]);
    const af = new THREE.Mesh(geo.plane, mat('#cfd4d8')); af.rotation.x = -Math.PI / 2; af.scale.set(W, 6, 1); af.position.set(W / 2, 0.005, D + 3); a.add(af);
    const am = new THREE.MeshLambertMaterial({ color: 0xaeb6bf });
    const ap = (len, x, z, ry) => { const m = new THREE.Mesh(geo.plane, am); m.scale.set(len, 2.8, 1); m.position.set(x, 1.4, z); m.rotation.y = ry; a.add(m); };
    ap(W, W / 2, D + 6, Math.PI); ap(6, 0, D + 3, Math.PI / 2); ap(6, W, D + 3, -Math.PI / 2);
    B(a, W, 0.12, 0.1, W / 2, 2.8, D + 6, mat('#7b7d7d')); B(a, 0.1, 0.12, 6, 0, 2.8, D + 3, mat('#7b7d7d')); B(a, 0.1, 0.12, 6, W, 2.8, D + 3, mat('#7b7d7d'));
    B(a, 2.4, 2.2, 0.15, W - 2.6, 1.1, D + 5.95, mat('#e67e22'));       // dock roller door
    this.buildAnex(a, W, D);
  }
  buildAnex(a, W, D) {
    const S = this.S; const wh = S.store.wh;
    const racks = 2 + (wh.rack || 0) + (wh.food_storage || 0);
    for (let i = 0; i < Math.min(racks, Math.floor((W - 2) / 1.6)); i++) {
      const x = 1 + i * 1.5;
      B(a, 1.3, 0.05, 0.6, x, 0.4, D + 5.4, mat('#566573')); B(a, 1.3, 0.05, 0.6, x, 1.0, D + 5.4, mat('#566573')); B(a, 1.3, 0.05, 0.6, x, 1.6, D + 5.4, mat('#566573'));
      B(a, 0.05, 1.7, 0.6, x - 0.65, 0.85, D + 5.4, mat('#e67e22')); B(a, 0.05, 1.7, 0.6, x + 0.65, 0.85, D + 5.4, mat('#e67e22'));
    }
    const cold = 1 + (wh.cold_room || 0), fz = 1 + (wh.ind_freezer || 0);
    B(a, 2.0, 2.0, 1.6, 1.2, 1.0, D + 0.9, mat('#ecf0f1'), true); B(a, 0.9, 1.7, 0.05, 1.2, 0.9, D + 0.07, mat('#5dade2'));
    for (let i = 0; i < cold - 1 && i < 3; i++) B(a, 0.5, 1.0, 0.05, 1.2 + (i - 1) * 0.5, 2.15, D + 0.07, emissive('#aed6f1', 0.9));
    B(a, 1.6, 1.0, 1.2, 3.6, 0.5, D + 0.8, mat('#d6eaf8'), true); for (let i = 0; i < fz - 1 && i < 3; i++) B(a, 0.3, 0.06, 0.3, 3.1 + i * 0.4, 1.05, D + 0.8, emissive('#85c1e9', 0.9));
    if (wh.loading_bay) B(a, 3, 0.2, 2, W - 2.6, 0.1, D + 6.9, mat('#566573'));
  }

  // ---------- equipment ----------
  buildEquipment() {
    const S = this.S;
    while (this.equipG.children.length) this.equipG.remove(this.equipG.children[0]);
    this.eqMap.clear();
    const shadow = !!(QUALITY[this.q] || {}).shadow;
    for (const e of S.store.eq) {
      const d = EQUIP[e.type];
      const m = buildEquip(e.type, e.color);
      const c = centerOf(e);
      m.position.set(c.x, d.ceil ? 0 : 0, c.z);
      m.rotation.y = -e.rot * Math.PI / 2;
      m.userData.uid = e.uid;
      if (shadow) m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      if (d.ceil) m.position.set(c.x, 0, c.z);
      this.equipG.add(m);
      this.eqMap.set(e.uid, m);
    }
  }

  // ---------- products ----------
  syncProducts(force) {
    const S = this.S;
    let sig = 17;
    for (const e of S.store.eq) if (e.slots) for (const sl of e.slots) {
      if (!sl.pid) continue;
      const q = slotQty(sl);
      sig = (sig * 31 + sl.pid.charCodeAt(0) * 7 + sl.pid.charCodeAt(sl.pid.length - 1) + Math.ceil((q / Math.max(1, slotCap(e, sl))) * 6) * 13 + (this.tags ? Math.round(effectivePrice(S, sl.pid, sl).price) : 0)) | 0;
    }
    const use = whUsage(S); sig = (sig * 31 + Math.ceil((use.dry + use.cold + use.frozen) / 6)) | 0;
    if (!force && sig === this._sig) return;
    this._sig = sig;
    const idx = { box: 0, cyl: 0, sph: 0 };
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), col = new THREE.Color();
    const yAxis = new THREE.Vector3(0, 1, 0);
    while (this.tagG.children.length) this.tagG.remove(this.tagG.children[0]);
    for (const e of S.store.eq) {
      if (!e.slots) continue;
      const d = EQUIP[e.type];
      const lay = slotLayout(e.type);
      const cen = centerOf(e);
      const th = -e.rot * Math.PI / 2;
      const cs = Math.cos(th), sn = Math.sin(th);
      const zback = d.two ? 0 : d.d / 2 - 0.12;
      e.slots.forEach((sl, i) => {
        const L = lay[i];
        if (!L || !sl.pid) return;
        const p = P[sl.pid]; if (!p) return;
        const q = slotQty(sl);
        if (q <= 0) return;
        const cap = slotCap(e, sl);
        const sh = p.shape;
        const sp = Math.sqrt(p.space);
        let pw = 0.13 + 0.045 * sp, ph = 0.17 + 0.05 * sp, pd = pw;
        let kind = 'box';
        if (sh === 'bottle') { pw = 0.1 + 0.015 * sp; ph = 0.24 + 0.06 * sp; pd = pw; kind = 'cyl'; }
        else if (sh === 'can' || sh === 'jar') { pw = 0.1 + 0.015 * sp; ph = 0.14 + 0.03 * sp; pd = pw; kind = 'cyl'; }
        else if (sh === 'round') { pw = 0.14 + 0.035 * sp; ph = pw; pd = pw; kind = 'sph'; }
        else if (sh === 'tray') { pw = 0.28; ph = 0.07; pd = 0.2; }
        else if (sh === 'tub') { pw = 0.14 + 0.03 * sp; ph = 0.11; pd = pw; kind = 'cyl'; }
        ph = Math.min(ph, L.h - 0.03);
        const cols = Math.max(1, Math.floor((L.w - 0.05) / (pw + 0.012)));
        const rowsD = Math.max(1, Math.min(3, Math.floor((L.dd - 0.04) / (pd + 0.012))));
        const layers = L.surface ? 2 : Math.max(1, Math.min(2, Math.floor((L.h - 0.03) / ph)));
        const maxShown = cols * rowsD * layers;
        const shown = Math.max(1, Math.min(maxShown, Math.ceil((maxShown * q) / cap)));
        col.set(p.color);
        for (let k = 0; k < shown; k++) {
          const c = k % cols, r = Math.floor(k / cols) % rowsD, y = Math.floor(k / (cols * rowsD));
          const lx = L.x + (c - (cols - 1) / 2) * (pw + 0.012);
          let lz;
          if (L.surface) lz = L.z + (r - (rowsD - 1) / 2) * (pd + 0.012);
          else if (L.side === 1) lz = 0.04 + pd / 2 + r * (pd + 0.012);
          else if (d.two) lz = -0.04 - pd / 2 - r * (pd + 0.012);
          else lz = zback - pd / 2 - r * (pd + 0.012);
          const ly = L.y + ph / 2 + y * ph + (L.surface ? 0.04 * (y ? 1 : 0) : 0);
          const wx = cen.x + lx * cs + lz * sn, wz = cen.z - lx * sn + lz * cs;
          p3.set(wx, ly, wz); q4.setFromAxisAngle(yAxis, th); s3.set(pw, ph, pd);
          m4.compose(p3, q4, s3);
          const im = this.inst[kind]; const n = idx[kind];
          if (n >= MAXI) break;
          im.setMatrixAt(n, m4); im.setColorAt(n, col); idx[kind] = n + 1;
        }
        if (this.tags && !L.surface) {
          const price = Math.round(effectivePrice(S, sl.pid, sl).price);
          const t = textSprite(p.emoji + ' ' + price, { w: 200, h: 80, font: 'bold 38px sans-serif', bg: 'rgba(255,255,255,0.92)', sx: 0.62, sy: 0.25 });
          const wx = cen.x + L.x * cs + (d.two && L.side === 1 ? 0.5 : -0.4) * sn, wz = cen.z - L.x * sn + (d.two && L.side === 1 ? 0.5 : -0.4) * cs;
          t.position.set(wx, L.y + 0.05, wz); this.tagG.add(t);
        }
      });
    }
    for (const k of ['box', 'cyl', 'sph']) {
      const im = this.inst[k]; im.count = idx[k]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
    // storeroom crates reflect warehouse usage
    const n = Math.min(380, Math.round((use.dry / 2.5) + (use.cold / 2) + (use.frozen / 2)));
    const W = S.store.W, D = S.store.D;
    for (let i = 0; i < n; i++) {
      const perRow = Math.max(4, Math.floor((W - 3.5) / 0.55));
      const c = i % perRow, r = Math.floor(i / perRow) % 4, y = Math.floor(i / (perRow * 4));
      const cat = i % 3;
      p3.set(5 + c * 0.5 - 1.2, 0.14 + y * 0.27, D + 1.2 + r * 0.8);
      q4.identity(); s3.set(0.38, 0.26, 0.42); m4.compose(p3, q4, s3);
      this.crates.setMatrixAt(i, m4); col.set(cat === 0 ? '#c8a26b' : cat === 1 ? '#a9cce3' : '#e8b04a'); this.crates.setColorAt(i, col);
    }
    this.crates.count = n; this.crates.instanceMatrix.needsUpdate = true; if (this.crates.instanceColor) this.crates.instanceColor.needsUpdate = true;
  }

  // ---------- people ----------
  rigFor(key, make) {
    let r = this.rigs.get(key);
    if (!r) { r = make(); r.alive = true; this.peopleG.add(r.g); this.rigs.set(key, r); }
    return r;
  }
  bubbleSprite(r, emoji) {
    r.bub = r.bub || {};
    let sp = r.bub[emoji];
    if (!sp) { sp = textSprite(emoji, { w: 96, h: 96, bg: 'rgba(255,255,255,0.92)', sx: 0.46, sy: 0.46 }); sp.position.set(0, 1.75, 0); r.g.add(sp); r.bub[emoji] = sp; }
    return sp;
  }
  syncPeople(dt) {
    const S = this.S;
    for (const r of this.rigs.values()) r.alive = false;
    const wob = (r, x, z, rot, walk, moving, carry, work) => {
      r.g.position.set(x, 0, z); r.g.rotation.y = rot;
      animatePerson(r.g, walk, moving, carry, work);
    };
    for (const a of S._agents || []) {
      const r = this.rigFor('c' + a.id, () => {
        const g = buildPerson({ color: a.color, skin: a.skin, hair: a.hair, gender: a.gender, kid: a.kid, cap: a.type === 'student' ? '#2c3e50' : a.type === 'hasty' ? '#c0392b' : null });
        const bk = new THREE.Mesh(geo.box, mat('#e74c3c')); bk.scale.set(0.34, 0.16, 0.22); bk.position.set(0, 0.62, -0.28); g.add(bk);
        g.userData.pid = 'c' + a.id; return { g, basket: bk };
      });
      r.alive = true; r.basket.visible = a.cart.length > 0;
      const moving = a.state === 'in' || a.state === 'toShelf' || a.state === 'toQueue' || a.state === 'toExit';
      wob(r, a.x, a.z, a.rot, a.walk, moving && a.path.length > 0, false, a.state === 'look');
      for (const k in r.bub || {}) r.bub[k].visible = false;
      if (a.bubble) this.bubbleSprite(r, a.bubble.e).visible = true;
    }
    for (const s of S.staff) {
      if (s._hidden || s._x == null) continue;
      const r = this.rigFor('s' + s.id, () => {
        const role = s.role;
        const colors = { cashier: '#e74c3c', stocker: '#27ae60', cleaner: '#16a085', guard: '#2c3e50', manager: '#34495e', warehouse: '#8e6e53', receiver: '#d35400' };
        const g = buildPerson({ color: colors[role] || '#7f8c8d', skin: s.skin, hair: '#2c1b0e', gender: s.gender, apron: role === 'stocker' ? '#f4f6f7' : null, cap: role === 'guard' ? '#17202a' : role === 'cleaner' ? '#f4d03f' : null, tie: role === 'manager' ? '#f1c40f' : null });
        const mop = new THREE.Mesh(geo.cyl, mat('#d4ac0d')); mop.scale.set(0.04, 1.2, 0.04); mop.position.set(0.3, 0.6, -0.25); mop.visible = false; g.add(mop);
        const box = new THREE.Mesh(geo.box, mat('#c8a26b')); box.scale.set(0.34, 0.26, 0.3); box.position.set(0, 0.7, -0.3); box.visible = false; g.add(box);
        g.userData.pid = 's' + s.id; return { g, mop, box };
      });
      r.alive = true; r.mop.visible = !!s._mop; r.box.visible = !!s._carry;
      wob(r, s._x, s._z, s._rot || 0, s._walk || 0, !!(s._path && s._path.length), !!s._carry, !!s._mop || s._task === 'work');
    }
    // owner
    const pr = this.rigFor('p', () => {
      const g = buildPerson({ color: '#f4f6f7', skin: '#e0ac69', hair: '#1b1b1b', tie: '#c0392b', pants: '#1f2d3d' });
      const ar = new THREE.Mesh(geo.cone, new THREE.MeshBasicMaterial({ color: 0xffd34d })); ar.scale.set(0.22, 0.3, 0.22); ar.rotation.x = Math.PI; ar.position.y = 1.75; g.add(ar); g.userData.arrow = ar;
      g.userData.pid = 'p'; return { g };
    });
    pr.alive = true;
    wob(pr, player.x, player.z, player.rot, player.walk, player.moving, player.carry, false);
    pr.g.userData.arrow.position.y = 1.7 + Math.sin(this._t * 4) * 0.06;
    for (const [k, r] of this.rigs) if (!r.alive) { this.peopleG.remove(r.g); this.rigs.delete(k); }
  }

  // ---------- dirt ----------
  syncDirt() {
    const S = this.S, seen = new Set();
    for (const d of S.store.dirt) {
      seen.add(d.id);
      let m = this.dirtMap.get(d.id);
      if (!m) {
        m = new THREE.Mesh(geo.plane, new THREE.MeshBasicMaterial({ map: this.blotTex, transparent: true, depthWrite: false }));
        m.rotation.x = -Math.PI / 2; m.position.set(d.x + 0.5, 0.025, d.z + 0.5); m.userData.dirt = d.id; this.dirtG.add(m); this.dirtMap.set(d.id, m);
      }
      m.scale.setScalar(0.5 + 0.7 * d.a);
    }
    for (const [id, m] of this.dirtMap) if (!seen.has(id)) { this.dirtG.remove(m); this.dirtMap.delete(id); }
  }

  // ---------- truck ----------
  syncTruck() {
    const S = this.S, now = absMin(S), W = S.store.W, D = S.store.D;
    let o = S.orders.find((x) => x.status === 'arrived' || x.status === 'unloading');
    let x = null, state = '';
    const dockX = W - 4.2;
    if (o) { x = dockX; state = 'dock'; }
    else {
      const tr = S.orders.filter((q) => q.status === 'transit');
      if (tr.length) { const t = tr.reduce((a, b) => (a.eta < b.eta ? a : b)); const pr = Math.max(0, Math.min(1, (now - t.readyAt) / Math.max(1, t.eta - t.readyAt))); x = -40 + (dockX + 40) * (1 - Math.pow(1 - pr, 2)); state = 'drive'; o = t; }
      else {
        const done = S.orders.filter((q) => q.status === 'done' && q.doneAt != null && now - q.doneAt < 40).pop();
        if (done) { x = dockX + (now - done.doneAt) * 2.2 * ((now - done.doneAt) / 20 + 0.2); state = 'leave'; }
      }
    }
    if (x == null || x > W + 90) { if (this.truck) this.truck.visible = false; return; }
    if (!this.truck) { this.truck = buildTruck(); this.truck.userData.truck = true; this.scene.add(this.truck); }
    this.truck.visible = true;
    this.truck.position.set(x, 0, D + 8.4);
    this.truckState = state; this.truckOrder = o ? o.id : null;
  }

  // ---------- build mode FX ----------
  setBuild(b) {
    this.build = b && b.active ? b : null;
    const S = this.S;
    if (!this.fx.grid) {
      const pts = [];
      const W = S.store.W, D = S.store.D;
      for (let i = 0; i <= W; i++) pts.push(i, 0.035, 0, i, 0.035, D);
      for (let j = 0; j <= D; j++) pts.push(0, 0.035, j, W, 0.035, j);
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      this.fx.grid = new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }));
      this.store.add(this.fx.grid);
    }
    if (this._gridKey !== S.store.W + 'x' + S.store.D) { this.store.remove(this.fx.grid); this.fx.grid = null; this._gridKey = S.store.W + 'x' + S.store.D; if (this.build) this.setBuild(b); return; }
    this.fx.grid.visible = !!this.build;
    if (!this.build) { if (this.fx.ghost) this.fx.ghost.visible = false; return; }
    const key = b.type + '|' + (b.color || '');
    if (!this.fx.ghost || this.fx.ghostKey !== key) {
      if (this.fx.ghost) this.scene.remove(this.fx.ghost);
      const gm = buildEquip(b.type, b.color);
      gm.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.6; o.material.depthWrite = false; if (o.material.emissive) o.material.emissive.set(0x00aa44); o.castShadow = false; } });
      this.scene.add(gm); this.fx.ghost = gm; this.fx.ghostKey = key;
    }
    const gh = this.fx.ghost; gh.visible = true;
    const def = EQUIP[b.type]; const fpt = footprint(def, b.x, b.z, b.rot);
    gh.position.set((fpt.x0 + fpt.x1 + 1) / 2, def.ceil ? 0 : 0.02, (fpt.z0 + fpt.z1 + 1) / 2); gh.rotation.y = -b.rot * Math.PI / 2;
    gh.traverse((o) => { if (o.isMesh && o.material.emissive) o.material.emissive.set(b.valid ? 0x00aa44 : 0xcc2233); });
  }
  setHeat(on) {
    const S = this.S;
    if (!on) { if (this.fx.heat) this.fx.heat.visible = false; return; }
    const W = S.store.W, D = S.store.D, c = document.createElement('canvas'); c.width = W * 8; c.height = D * 8;
    const x = c.getContext('2d'); let mx = 1; for (const k in S._heat) mx = Math.max(mx, S._heat[k]);
    for (const k in S._heat) { const i = +k % W, j = Math.floor(+k / W), v = Math.min(1, S._heat[k] / mx); x.fillStyle = `rgba(${Math.round(255 * v)},${Math.round(200 * (1 - v))},40,${0.25 + 0.55 * v})`; x.fillRect(i * 8, j * 8, 8, 8); }
    const t = new THREE.CanvasTexture(c);
    if (!this.fx.heat) { this.fx.heat = new THREE.Mesh(geo.plane, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); this.fx.heat.rotation.x = -Math.PI / 2; this.store.add(this.fx.heat); }
    else { this.fx.heat.material.map = t; this.fx.heat.material.needsUpdate = true; }
    this.fx.heat.scale.set(W, D, 1); this.fx.heat.position.set(W / 2, 0.04, D / 2); this.fx.heat.visible = true;
  }
  setTags(on) { this.tags = on; this.syncProducts(true); }
  highlight(spec) {
    const r = this.fx.ring;
    if (!spec) { r.visible = false; return; }
    r.visible = true; r.position.set(spec.x, 0.06, spec.z); r.scale.setScalar(spec.r || 1); r.material.color.set(spec.color || 0xffd34d);
  }
  eqHighlight(uid, color) {
    const e = this.S.store.eq.find((x) => x.uid === uid);
    if (!e) return this.highlight(null);
    const f = footprint(EQUIP[e.type], e.x, e.z, e.rot), c = centerOf(e);
    this.highlight({ x: c.x, z: c.z, r: Math.max(f.sw, f.sd) * 1.15, color });
  }

  // ---------- picking ----------
  pick(cx, cy) {
    const ray = rayFrom(this.camera, this.canvas, cx, cy);
    const targets = [];
    for (const r of this.rigs.values()) targets.push(r.g);
    if (this.truck && this.truck.visible) targets.push(this.truck);
    for (const m of this.dirtMap.values()) targets.push(m);
    targets.push(this.equipG);
    const hits = ray.intersectObjects(targets, true);
    for (const h of hits) {
      let o = h.object;
      while (o) {
        const u = o.userData || {};
        if (u.pid) return { type: u.pid === 'p' ? 'player' : u.pid[0] === 'c' ? 'customer' : 'staff', id: u.pid.slice(1) };
        if (u.truck) return { type: 'truck' };
        if (u.dirt) return { type: 'dirt', id: u.dirt };
        if (u.uid) return { type: 'equip', uid: u.uid };
        o = o.parent;
      }
    }
    const gp = groundPoint(this.camera, this.canvas, cx, cy);
    return { type: 'ground', x: gp ? gp.x : 0, z: gp ? gp.z : 0 };
  }
  ground(cx, cy) { return groundPoint(this.camera, this.canvas, cx, cy); }

  // ---------- frame ----------
  sync(force) {
    const S = this.S;
    if (!S) return;
    const key = S.district + S.store.W + 'x' + S.store.D + S.store.parking;
    if (!this.visit && key !== this._cityKey) { this.buildCity(); this.ctl.fit(S.store.W, S.store.D); }
    if (force || S.store.v !== this._ver) {
      this._ver = S.store.v;
      this.buildShell(); this.buildEquipment(); this.syncProducts(true); fixPlayer(S);
      if (this.fx.grid && this._gridKey !== S.store.W + 'x' + S.store.D) { this.store.remove(this.fx.grid); this.fx.grid = null; }
    }
  }
  frame(dt, joyVec) {
    const S = this.S;
    if (!S) return;
    this._t += dt;
    this._fpsAcc += dt; this._fpsN++;
    if (this._fpsAcc >= 1) { this.fps = this._fpsN / this._fpsAcc; this._fpsAcc = 0; this._fpsN = 0; this.adapt(); }
    if (!this.visit) {
      this.sync(false);
      this._pt = (this._pt || 0) + dt;
      if (this._pt > 0.2) { this._pt = 0; this.syncProducts(false); }
      updatePlayer(S, dt, joyVec, this.ctl.yaw);
      this.syncPeople(dt); this.syncDirt(); this.syncTruck();
      // sliding door
      let near = Math.hypot(player.x - 2, player.z - 0.5) < 2.2;
      if (!near) for (const a of S._agents || []) if (a.z < 2.2 && a.z > -1.8 && a.x > -0.5 && a.x < 4.5) { near = true; break; }
      this.door += ((near ? 1 : 0) - this.door) * Math.min(1, dt * 6);
      if (this.doorL) { this.doorL.position.x = 1.5 - this.door * 0.9; this.doorR.position.x = 2.5 + this.door * 0.9; }
      const e = this.fx.ring; if (e.visible) e.material.opacity = 0.6 + 0.35 * Math.sin(this._t * 6);
    }
    const h = hour(S) + S.minute % 60 / 60;
    if (Math.floor(this._t * 2) !== this._lt) {
      this._lt = Math.floor(this._t * 2);
      const L = lightFor(h);
      const out = hasMod(S, 'outage') && !S.store.eq.some((x) => x.type === 'generator');
      this.hemi.intensity = L.amb * (out ? 0.65 : 1); this.sun.intensity = L.sun * 0.9;
      this.renderer.setClearColor(L.sky); this.scene.fog.color.copy(L.sky);
      this.city.setTime(h);
    }
    this.city.update(dt, this._t);
    this.ctl.update(dt, this.ctl.mode === 'close' ? player : null);
    this.sun.position.set(this.ctl.t.x - 14, 26, this.ctl.t.z + 18); this.sun.target.position.set(this.ctl.t.x, 0, this.ctl.t.z);
    this.renderer.render(this.scene, this.camera);
  }
  // adaptive resolution: if the device cannot hold ~24 fps, reduce the pixel ratio
  adapt() {
    if (this.fps < 22 && this.dpr > 0.75) { this.dpr = Math.max(0.75, this.dpr - 0.25); this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false); }
    else if (this.fps > 55 && this.dpr < this.dprBase) { this.dpr = Math.min(this.dprBase, this.dpr + 0.25); this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false); }
  }
  dispose() { this.renderer.dispose(); }
}
void STORE_LEVELS; void backDoor; void cellsOf; void staffOnShift; void whCap; void C;
