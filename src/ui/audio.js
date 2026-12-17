// Procedural audio (Web Audio): effects + ambient music, separate volumes. No audio files needed.
const A = { ctx: null, master: null, sfxG: null, musG: null, vol: { music: 0.5, sfx: 0.8 }, started: false, timer: null, step: 0, enabled: true };

function ensure() {
  if (A.ctx) return A.ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    A.ctx = new AC();
    A.master = A.ctx.createGain(); A.master.gain.value = 0.9; A.master.connect(A.ctx.destination);
    A.sfxG = A.ctx.createGain(); A.sfxG.gain.value = A.vol.sfx; A.sfxG.connect(A.master);
    A.musG = A.ctx.createGain(); A.musG.gain.value = A.vol.music * 0.35; A.musG.connect(A.master);
  } catch (e) { A.ctx = null; }
  return A.ctx;
}
export function unlock() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume();
  if (c && !A.started) { A.started = true; startMusic(); }
}
export function setVolumes(music, sfx) {
  A.vol.music = music; A.vol.sfx = sfx;
  if (A.musG) { A.musG.gain.value = music * 0.35; A.sfxG.gain.value = sfx; }
}
export function suspend() { if (A.ctx && A.ctx.state === 'running') A.ctx.suspend(); }
export function resume() { if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); }

function tone(freq, dur, type, vol, when, dest, slideTo) {
  const c = A.ctx; if (!c) return;
  const t0 = c.currentTime + (when || 0);
  const o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dest || A.sfxG); o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise(dur, vol, when, freq) {
  const c = A.ctx; if (!c) return;
  const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource(); s.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 800;
  const g = c.createGain(); g.gain.value = vol || 0.2;
  s.connect(f); f.connect(g); g.connect(A.sfxG); s.start(c.currentTime + (when || 0));
}
const last = {};
export function sfx(name) {
  if (!A.ctx || A.vol.sfx <= 0) return;
  const now = A.ctx.currentTime;
  if (last[name] && now - last[name] < 0.06) return;
  last[name] = now;
  switch (name) {
    case 'click': tone(660, 0.06, 'triangle', 0.12); break;
    case 'beep': tone(1760, 0.07, 'square', 0.08); break;
    case 'cash': tone(1318, 0.1, 'triangle', 0.18); tone(1976, 0.25, 'triangle', 0.16, 0.08); noise(0.08, 0.1, 0, 3000); break;
    case 'door': tone(880, 0.18, 'sine', 0.12); tone(1175, 0.3, 'sine', 0.1, 0.14); break;
    case 'truck': noise(0.9, 0.18, 0, 160); tone(90, 0.9, 'sawtooth', 0.07, 0, null, 60); tone(520, 0.18, 'square', 0.08, 0.7); break;
    case 'mission': tone(523, 0.12, 'triangle', 0.18); tone(659, 0.12, 'triangle', 0.18, 0.11); tone(784, 0.28, 'triangle', 0.2, 0.22); break;
    case 'levelup': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, i * 0.1)); break;
    case 'alarm': tone(880, 0.16, 'square', 0.1); tone(660, 0.16, 'square', 0.1, 0.18); tone(880, 0.16, 'square', 0.1, 0.36); break;
    case 'error': tone(220, 0.18, 'sawtooth', 0.12); tone(180, 0.22, 'sawtooth', 0.12, 0.12); break;
    case 'build': tone(330, 0.08, 'square', 0.1); noise(0.12, 0.12, 0.02, 400); break;
    case 'sell': tone(520, 0.1, 'triangle', 0.14, 0, null, 260); break;
    case 'mop': noise(0.25, 0.12, 0, 1200); break;
    default: tone(500, 0.05, 'sine', 0.1);
  }
}

// soft generative lounge music: slow chord pads + pentatonic melody
const CH = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
const PENTA = [523.3, 587.3, 659.3, 784, 880, 1046.5];
function startMusic() {
  if (A.timer || !A.ctx) return;
  const bar = () => {
    if (!A.ctx || A.ctx.state !== 'running' || A.vol.music <= 0) return;
    const ch = CH[A.step % 4]; A.step++;
    ch.forEach((f, i) => tone(f, 3.8, 'sine', 0.16, i * 0.02, A.musG));
    for (let i = 0; i < 4; i++) if (Math.random() < 0.7) tone(PENTA[Math.floor(Math.random() * PENTA.length)], 0.9, 'triangle', 0.1, 0.1 + i * 0.95, A.musG);
  };
  bar();
  A.timer = setInterval(bar, 3800);
}
