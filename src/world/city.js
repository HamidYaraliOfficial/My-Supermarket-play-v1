// SHOPVILLE exterior: streets, buildings, trees, cars, pedestrians & day/night lighting. District-specific styling.
import * as THREE from 'three';
import { mat, B, C, S_, buildCar, buildPerson, animatePerson, geo, emissive } from './models.js';
import { RNG } from '../core/util.js';

export const STYLE = {
  residential: { ground: '#9fd18b', bld: ['#f5cba7', '#fad7a0', '#aed6f1', '#f9e79f', '#d7bde2'], h: [2.5, 5], pitched: true, trees: 0.8, ped: 6, cars: 3, lamps: 1 },
  commercial: { ground: '#b8c2c9', bld: ['#85c1e9', '#aed6f1', '#f5b7b1', '#f9e79f', '#d5dbdb'], h: [4, 9], trees: 0.2, ped: 8, cars: 5, lamps: 1, signs: true },
  office: { ground: '#aeb6bf', bld: ['#5d6d7e', '#85929e', '#7fb3d5', '#aab7b8'], h: [8, 20], glass: true, trees: 0.15, ped: 7, cars: 5, lamps: 1 },
  industrial: { ground: '#b9a58b', bld: ['#a0907a', '#8d8d8d', '#b0a08a', '#9c8a7a'], h: [3, 6], trees: 0.05, ped: 3, cars: 4, lamps: 0.6, chimney: true },
  downtown: { ground: '#b5bcc2', bld: ['#f0b27a', '#85c1e9', '#f1948a', '#f7dc6f', '#a9cce3'], h: [6, 14], trees: 0.15, ped: 11, cars: 7, lamps: 1.2, signs: true },
  tourist: { ground: '#e7d8a8', bld: ['#f8c471', '#76d7c4', '#f1948a', '#f9e79f'], h: [3, 6], pitched: true, trees: 0.5, ped: 9, cars: 3, lamps: 1.2, palm: true },
  suburb: { ground: '#a9d58f', bld: ['#e8daef', '#fdebd0', '#d6eaf8', '#d5f5e3'], h: [2.2, 3.5], pitched: true, trees: 1.2, ped: 3, cars: 2, lamps: 0.5 },
  luxury: { ground: '#86c27a', bld: ['#fdfefe', '#f5eef8', '#fcf3cf', '#eaf2f8'], h: [3, 6], pitched: true, trees: 1.0, ped: 4, cars: 3, lamps: 0.9, fancy: true },
  modern: { ground: '#bfc9d2', bld: ['#48c9b0', '#5dade2', '#af7ac5', '#ecf0f1'], h: [7, 18], glass: true, trees: 0.35, ped: 7, cars: 5, lamps: 1.1 },
};

function windowsTexture(color, lit) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = color; x.fillRect(0, 0, 64, 64);
  x.fillStyle = lit ? '#ffe9a8' : '#cfe8f7';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) x.fillRect(5 + i * 15, 6 + j * 15, 9, 9);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export class City {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.cars = []; this.peds = []; this.lampMats = []; this.winMats = [];
    this.key = null;
  }
  dispose() { this.scene.remove(this.root); }
  clear() {
    while (this.root.children.length) this.root.remove(this.root.children[0]);
    this.cars = []; this.peds = []; this.lampMats = []; this.winMats = [];
  }
  build(dkey, W, D, opt = {}) {
    this.clear();
    this.key = dkey; this.W = W; this.D = D;
    const st = STYLE[dkey] || STYLE.residential;
    const rnd = new RNG(dkey.length * 977 + 13);
    const R = this.root;
    const X0 = -70, X1 = W + 70;
    // ground
    const ground = new THREE.Mesh(geo.plane, mat(st.ground));
    ground.rotation.x = -Math.PI / 2; ground.scale.set(X1 - X0 + 200, 260, 1); ground.position.set((X0 + X1) / 2, -0.02, 20); R.add(ground);
    // front sidewalk and road
    const sw = new THREE.Mesh(geo.plane, mat('#d9dcdf'));
    sw.rotation.x = -Math.PI / 2; sw.scale.set(X1 - X0, 3.6, 1); sw.position.set((X0 + X1) / 2, 0.01, -1.8); R.add(sw);
    const road = new THREE.Mesh(geo.plane, mat('#566573'));
    road.rotation.x = -Math.PI / 2; road.scale.set(X1 - X0, 6.4, 1); road.position.set((X0 + X1) / 2, 0.005, -6.8); R.add(road);
    for (let x = X0; x < X1; x += 3) B(R, 1.4, 0.01, 0.12, x, 0.02, -6.8, mat('#f4f6f7'));
    const sw2 = new THREE.Mesh(geo.plane, mat('#d9dcdf'));
    sw2.rotation.x = -Math.PI / 2; sw2.scale.set(X1 - X0, 3.4, 1); sw2.position.set((X0 + X1) / 2, 0.01, -11.7); R.add(sw2);
    B(R, X1 - X0, 0.12, 0.2, (X0 + X1) / 2, 0.06, -3.6, mat('#bfc5ca'));
    // back service road
    const road2 = new THREE.Mesh(geo.plane, mat('#5d6d7e'));
    road2.rotation.x = -Math.PI / 2; road2.scale.set(X1 - X0, 4.5, 1); road2.position.set((X0 + X1) / 2, 0.005, D + 9.5); R.add(road2);
    // front-side buildings across the street
    this.row(R, rnd, st, X0, X1, -22, -12.5, true);
    // neighbours left and right of the store (flush with the front line)
    this.row(R, rnd, st, -44, -3.5, 0.2, D + 6, false, true);
    this.row(R, rnd, st, W + 3.5, W + 44, 0.2, D + 6, false, true);
    // buildings behind the service road
    this.row(R, rnd, st, X0, X1, D + 13, D + 28, true);
    // trees / lamps along the sidewalk
    const nTrees = Math.round(18 * st.trees);
    for (let i = 0; i < nTrees; i++) {
      const x = rnd.range(X0 + 5, X1 - 5);
      if (x > -1 && x < W + 1 && rnd.next() < 0.6) continue;
      this.tree(R, x, rnd.next() < 0.5 ? -3.2 : -11.2, rnd, st);
    }
    const lampStep = st.lamps > 0 ? Math.round(9 / st.lamps) : 0;
    if (lampStep) for (let x = X0; x < X1; x += lampStep) this.lamp(R, x, -3.3);
    if (st.palm) for (let x = X0 + 4; x < X1; x += 11) this.palm(R, x, -3.1);
    // store-front canopy / sign on the front wall are created in the store view
    // traffic
    for (let i = 0; i < st.cars; i++) {
      const car = buildCar(rnd.pick(['#e74c3c', '#3498db', '#f1c40f', '#ecf0f1', '#2ecc71', '#8e44ad', '#e67e22']));
      const dir = i % 2 ? 1 : -1;
      const lane = dir > 0 ? -8.0 : -5.6;
      car.position.set(rnd.range(X0, X1), 0, lane);
      car.rotation.y = dir > 0 ? 0 : Math.PI;
      R.add(car);
      this.cars.push({ o: car, dir, speed: rnd.range(3.5, 7), lo: X0, hi: X1 });
    }
    // ambient pedestrians on the far sidewalk
    for (let i = 0; i < st.ped; i++) {
      const p = buildPerson({ color: rnd.pick(['#e74c3c', '#3498db', '#16a085', '#f39c12', '#8e44ad', '#34495e']), skin: rnd.pick(['#f1c27d', '#c68642', '#8d5524', '#ffdbac']), hair: rnd.pick(['#2c1b0e', '#000', '#7b4b2a']), gender: rnd.next() < 0.5 ? 'm' : 'f' });
      const dir = rnd.next() < 0.5 ? 1 : -1;
      p.position.set(rnd.range(X0 + 10, X1 - 10), 0, dir > 0 ? -11.3 : -12.1);
      p.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      R.add(p);
      this.peds.push({ o: p, dir, speed: rnd.range(0.5, 0.9), w: rnd.range(0, 6) });
    }
    if (opt.parking) this.parking(R, W, D);
    if (opt.branchBuilding) this.branchBuilding(R, opt.branchBuilding);
  }
  row(R, rnd, st, x0, x1, z0, z1, faceFront, tight) {
    let x = x0;
    while (x < x1) {
      const w = rnd.range(tight ? 5 : 6, tight ? 10 : 12);
      if (x + w > x1 + 4) break;
      let h = rnd.range(st.h[0], st.h[1]);
      if (tight) h = Math.min(h, 3.6);
      const color = rnd.pick(st.bld);
      const d = z1 - z0 - rnd.range(0, 1.5);
      const g = new THREE.Group();
      const m = st.glass ? mat(color, { }) : mat(color);
      B(g, w - 0.4, h, d, 0, h / 2, 0, m, true);
      // windows (emissive at night)
      const wm = this.winMat(!!st.glass);
      const rows = Math.max(1, Math.floor(h / 2.2));
      const cols = Math.max(2, Math.floor(w / 1.9));
      const face = faceFront ? 1 : -1;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const wx = -((cols - 1) * 1.9) / 2 + c * 1.9;
        B(g, 1.0, 0.9, 0.05, wx, 1.4 + r * 2.2, (d / 2 + 0.02) * (tight ? -1 : face), wm);
      }
      if (st.pitched) {
        const roof = new THREE.Mesh(geo.pyr, mat(rnd.pick(['#c0392b', '#a04000', '#7f8c8d', '#6e2c00'])));
        roof.scale.set(w - 0.2, 0.9, d + 0.2); roof.position.y = h + 0.45; g.add(roof);
      } else B(g, w - 0.2, 0.25, d + 0.2, 0, h + 0.12, 0, mat('#7b7d7d'));
      if (st.chimney && rnd.next() < 0.5) C(g, 0.5, 5, rnd.range(-w / 3, w / 3), h + 2.5, 0, mat('#7f8c8d'));
      if (st.signs && rnd.next() < 0.5) B(g, w * 0.5, 0.7, 0.1, 0, 3.2, (d / 2 + 0.1) * (tight ? -1 : face), emissive(rnd.pick(['#e74c3c', '#f1c40f', '#3498db', '#2ecc71']), 0.9));
      g.position.set(x + w / 2, 0, (z0 + z1) / 2);
      R.add(g);
      x += w + (tight ? 0.2 : rnd.range(0.5, 2.5));
    }
  }
  winMat(glass) {
    const m = new THREE.MeshBasicMaterial({ color: glass ? 0x9fd3ee : 0xcfe8f7 });
    this.winMats.push(m);
    return m;
  }
  tree(R, x, z, rnd, st) {
    const h = rnd.range(1.6, 2.6);
    C(R, 0.12, h * 0.55, x, h * 0.27, z, mat('#8e5b3a'));
    const col = st.fancy ? rnd.pick(['#27ae60', '#52be80', '#f5b7b1']) : rnd.pick(['#1e8449', '#27ae60', '#229954']);
    S_(R, h * 0.4, x, h * 0.75, z, mat(col));
  }
  palm(R, x, z) {
    C(R, 0.1, 2.6, x, 1.3, z, mat('#a0703f'));
    for (let i = 0; i < 5; i++) { const l = B(R, 1.4, 0.05, 0.3, x + Math.cos(i * 1.256) * 0.6, 2.7, z + Math.sin(i * 1.256) * 0.6, mat('#27ae60')); l.rotation.y = -i * 1.256; }
  }
  lamp(R, x, z) {
    C(R, 0.05, 3.2, x, 1.6, z, mat('#566573'));
    const l = new THREE.Mesh(geo.sph, new THREE.MeshBasicMaterial({ color: 0xfff2b0 })); l.scale.set(0.35, 0.18, 0.35); l.position.set(x, 3.3, z); R.add(l);
    this.lampMats.push(l.material);
  }
  parking(R, W, D) {
    B(R, W + 2, 0.02, 6, W / 2, 0.015, -1.8 - 3, mat('#4d5656'));
  }
  branchBuilding(R, o) {
    const g = new THREE.Group();
    B(g, 12, 4, 8, 0, 2, 0, mat(o.color || '#f8c471'), true);
    B(g, 10, 0.5, 8.4, 0, 4.2, 0, mat('#c0392b'));
    B(g, 3, 2.4, 0.1, 0, 1.2, 4.05, mat('#85c1e9'));
    B(g, 7, 1.0, 0.15, 0, 3.4, 4.1, emissive('#fff1c9', 0.9));
    g.position.set(o.x || 6, 0, o.z || -16);
    R.add(g);
  }
  update(dt, t) {
    for (const c of this.cars) {
      c.o.position.x += c.dir * c.speed * dt;
      if (c.o.position.x > c.hi) c.o.position.x = c.lo;
      if (c.o.position.x < c.lo) c.o.position.x = c.hi;
    }
    for (const p of this.peds) {
      p.o.position.x += p.dir * p.speed * dt; p.w += dt * 5 * p.speed;
      if (p.o.position.x > p.hi || p.o.position.x > 140) p.o.position.x = -70;
      if (p.o.position.x < -70) p.o.position.x = 140;
      animatePerson(p.o, p.w, true, false, false);
    }
  }
  // t: hour of day (0..24, fractional)
  setTime(h) {
    const night = h < 5.5 || h >= 20.5;
    for (const m of this.lampMats) m.color.setHex(night ? 0xfff2b0 : 0x8a8a70);
    for (const m of this.winMats) m.color.setHex(night ? 0xffe28a : 0xcfe8f7);
  }
}

// sky & light presets by hour
export function lightFor(h) {
  // returns {sky, amb, sun, sunInt, hemiInt}
  const lerp = (a, b, t) => a + (b - a) * t;
  const key = [
    [0, '#0f1b33', 0.55, 0.15], [5, '#1b2a4a', 0.55, 0.2], [6.5, '#f3b27a', 0.7, 0.55], [8, '#9fd2f2', 0.95, 0.9], [12, '#8ccdf5', 1.0, 1.0],
    [17, '#9fd2f2', 0.95, 0.9], [19, '#f09a6b', 0.75, 0.55], [20.5, '#2a3558', 0.6, 0.25], [24, '#0f1b33', 0.55, 0.15],
  ];
  let i = 0;
  while (i < key.length - 2 && h >= key[i + 1][0]) i++;
  const a = key[i], b = key[i + 1];
  const t = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0])));
  const ca = new THREE.Color(a[1]), cb = new THREE.Color(b[1]);
  return { sky: ca.lerp(cb, t), amb: lerp(a[2], b[2], t), sun: lerp(a[3], b[3], t) };
}
