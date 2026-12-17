import { startGame, advance } from '../sim/game.js';
import { World } from './view.js';
import { restockAll } from '../sim/inventory.js';
import { rng } from '../core/util.js';
rng.seed(7);
const canvas = document.getElementById('c');
const w = new World(canvas, 'high');
window.W = w;
const S = startGame({ mode: 'story' }, 1);
w.load(S);
restockAll(S);
advance(S, 60 * 4);
let last = performance.now();
function loop(t) { const dt = (t - last) / 1000; last = t; advance(S, Math.min(dt, 0.1) * 2 * 3); w.frame(Math.min(dt, 0.1), { x: 0, y: 0 }); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
window.S = S;
