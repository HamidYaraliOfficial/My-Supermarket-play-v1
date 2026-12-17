// In-game HUD: status bar, speed, mission tracker, dock, joystick, context action, notifications and dialogs.
import { WEEKDAYS, SEASONS, EVENTS, MISSIONS, ACHIEVEMENTS, STAFF_ROLES, CAMPAIGNS, MARKETING, AD_REWARDS } from '../data/catalog.js';
import { G, bailout } from '../sim/game.js';
import { isOpen, seasonIdx, xpForLevel, weekday } from '../sim/state.js';
import { activeMissions, missionProgress, isDone, metric, claimMission } from '../sim/missions.js';
import { resolveEvent } from '../sim/events.js';
import { dockOrder, startUnload } from '../sim/orders.js';
import { lowStockList } from '../sim/inventory.js';
import { cleanDirt } from '../sim/actions.js';
import { nearby, targetCellFor, walkTo, player } from '../world/player.js';
import { $, esc, num, coin, coinT, gem, t, nm, pct, bar, toast, clock, plain, openModal, modalCount, closeAll, confirmBox, L } from './dom.js';
import { UI } from './panelkit.js';
import { openCheckout } from './checkout.js';
import { BUILD } from './build.js';
import { sfx } from './audio.js';
import { PROFILE } from './profile.js';
import { SUPPLIERS } from '../data/catalog.js';
import { CATEGORIES, PRODUCT_BY_ID as P } from '../data/products.js';

const DOCK = [
  ['orders', '🛒', 'm_orders'], ['shelves', '🗄️', 'm_shelves'], ['warehouse', '📦', 'm_warehouse'], ['products', '🛍️', 'm_products'], ['build', '🔨', 'm_build'],
  ['staff', '👥', 'm_staff'], ['registers', '🧾', 'm_registers'], ['marketing', '📣', 'm_marketing'], ['finance', '📊', 'm_finance'], ['map', '🗺️', 'm_map'],
  ['expand', '🏗️', 'm_expand'], ['decor', '🎨', 'm_decor'], ['missions', '🎯', 'm_missions'], ['shop', '💎', 'm_shop'],
];
const SPEEDS = [[0, '⏸'], [1, '▶'], [2, '⏩'], [4, '⏭']];
export const HUD = { ctx: null, built: false, ctxKey: '', lastSig: '' };

export function buildHud() {
  const hud = $('#hud');
  hud.innerHTML = '<div class="top">' +
    '<div class="pill money" id="h-money" title=""></div><div class="pill gems" id="h-gems"></div><div class="pill lvl" id="h-lvl"></div><div class="pill rep" id="h-rep"></div>' +
    '<div class="pill clock" id="h-clock"></div><div class="speeds" id="h-speeds">' + SPEEDS.map((s) => '<button data-speed="' + s[0] + '">' + s[1] + '</button>').join('') + '</div>' +
    '<button class="menu-btn" id="h-menu" aria-label="menu">☰</button></div>' +
    '<div class="mission" id="h-mission"></div><div class="alerts" id="h-alerts"></div>' +
    '<div class="joy" id="joy"><div class="stick" id="stick"></div></div>' +
    '<div class="side"><button class="fab main" id="act-main" hidden></button><button class="fab" id="act-cam" aria-label="camera">🎥</button><button class="fab" id="act-tags" aria-label="tags">🏷️</button><button class="fab" id="act-heat" aria-label="heatmap">🔥</button></div>' +
    '<div class="dock" id="dock">' + DOCK.map((d) => '<button data-dock="' + d[0] + '"><i>' + d[1] + '</i><span data-t="' + d[2] + '"></span><em hidden></em></button>').join('') + '</div>' +
    '<div class="visit-bar" id="visit-bar" hidden><span id="visit-name"></span><button class="btn pri" id="visit-back"></button></div>';
  hud.addEventListener('click', onClick);
  initJoystick();
  HUD.built = true;
  relangHud();
  refreshHud(true);
}

function onClick(e) {
  const sp = e.target.closest('[data-speed]');
  if (sp) { G.S.speed = +sp.getAttribute('data-speed'); sfx('click'); refreshHud(true); return; }
  const dk = e.target.closest('[data-dock]');
  if (dk) { sfx('click'); UI.openPanel(dk.getAttribute('data-dock')); return; }
  const id = e.target.closest('button') && e.target.closest('button').id;
  if (id === 'h-menu') { sfx('click'); UI.openPanel('pause'); }
  else if (id === 'act-main') { doContext(); }
  else if (id === 'act-cam') { toggleCam(); }
  else if (id === 'act-tags') { PROFILE.tags = !PROFILE.tags; if (UI.world) UI.world.setTags(PROFILE.tags); refreshHud(true); }
  else if (id === 'act-heat') { HUD.heat = !HUD.heat; if (UI.world) UI.world.setHeat(HUD.heat); refreshHud(true); }
  else if (id === 'visit-back') { if (UI.leaveVisit) UI.leaveVisit(); }
  else if (e.target.closest('#h-mission')) { UI.openPanel('missions'); }
  else if (e.target.closest('#h-alerts [data-al]')) { UI.openPanel(e.target.closest('[data-al]').getAttribute('data-al')); }
  else if (e.target.closest('#h-money')) { UI.openPanel('finance'); }
  else if (e.target.closest('#h-gems')) { UI.openPanel('shop'); }
  else if (e.target.closest('#h-lvl')) { UI.openPanel('missions'); }
}

export function toggleCam() {
  const w = UI.world; if (!w) return;
  const S = G.S;
  w.ctl.setMode(w.ctl.mode === 'iso' ? 'close' : 'iso', S.store.W, S.store.D);
  sfx('click'); refreshHud(true);
}

// ---------- joystick ----------
function initJoystick() {
  const joy = $('#joy'), stick = $('#stick');
  let id = null, cx = 0, cy = 0;
  const R = 46;
  const set = (x, y) => { const d = Math.hypot(x, y), k = d > R ? R / d : 1; x *= k; y *= k; stick.style.transform = 'translate(' + x + 'px,' + y + 'px)'; if (UI.input) { UI.input.joy.x = x / R; UI.input.joy.y = -y / R; } };
  joy.addEventListener('pointerdown', (e) => { id = e.pointerId; joy.setPointerCapture(id); const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; set(e.clientX - cx, e.clientY - cy); e.preventDefault(); });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; set(e.clientX - cx, e.clientY - cy); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; stick.style.transform = ''; if (UI.input) { UI.input.joy.x = 0; UI.input.joy.y = 0; } };
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
}

// ---------- context action ----------
function ctxInfo(S) {
  const n = nearby(S);
  if (!n) return null;
  if (n.kind === 'shelf') return { ...n, icon: '🗄️', label: t('act_stock') };
  if (n.kind === 'register') return { ...n, icon: '🧾', label: t('act_serve') };
  if (n.kind === 'dirt') return { ...n, icon: '🧹', label: t('act_clean') };
  if (n.kind === 'dock') { const o = dockOrder(S); return { ...n, icon: '📦', label: o ? t('act_unload') : t('act_dock'), order: o && o.id }; }
  return null;
}
export function doContext() {
  const S = G.S, c = HUD.ctx;
  if (!c) return;
  useObject(c);
  void S;
}
export function useObject(c) {
  const S = G.S;
  if (c.kind === 'shelf') UI.openPanel('shelves', c.uid);
  else if (c.kind === 'register') { const m = openCheckout(c.uid); if (!m) sfx('error'); }
  else if (c.kind === 'dirt') { cleanDirt(S, c.id); sfx('mop'); toast('🧹 ' + t('cleaned'), 'good', 1200); }
  else if (c.kind === 'dock') {
    const o = dockOrder(S);
    if (!o) { UI.openPanel('orders'); return; }
    if (startUnload(S, o.id)) { sfx('build'); toast('📦 ' + t('unloading'), 'info', 1500); }
  }
  refreshHud(true);
}
export function walkAndUse(obj) {
  const S = G.S;
  const tg = targetCellFor(S, obj);
  if (!tg) return;
  if (obj.kind === 'dock' && !obj.order) { const o = dockOrder(S); obj = { ...obj, order: o && o.id }; }
  walkTo(S, tg.x + 0.5, tg.z + 0.5, () => useObject(obj));
}

// ---------- refresh ----------
function setText(id, html) { const e = document.getElementById(id); if (e && e._h !== html) { e._h = html; e.innerHTML = html; } }
export function relangHud() {
  $('#hud').querySelectorAll('[data-t]').forEach((e) => { e.textContent = t(e.getAttribute('data-t')); });
  const b = $('#visit-back'); if (b) b.textContent = '↩ ' + t('return_store');
  refreshHud(true);
}
export function refreshHud(force) {
  const S = G.S;
  if (!S || !HUD.built) return;
  const need = xpForLevel(S.level);
  setText('h-money', '<i>🪙</i><b>' + num(Math.floor(S.money)) + '</b>');
  $('#h-money').classList.toggle('neg', S.money < 0);
  setText('h-gems', '<i>💎</i><b>' + num(S.gems) + '</b>');
  setText('h-lvl', '<i>⭐</i><b>' + plain(S.level) + '</b><div class="bar"><i style="width:' + Math.min(100, (S.xp / need) * 100).toFixed(0) + '%"></i></div>');
  setText('h-rep', '<i>❤</i><b>' + plain(Math.round(S.reputation)) + '</b>');
  const wd = WEEKDAYS[weekday(S)], se = SEASONS[seasonIdx(S)], open = isOpen(S);
  setText('h-clock', '<span>' + t('day') + ' ' + plain(S.day) + ' · ' + (L.lang === 'fa' ? wd[0] : wd[1]) + ' ' + se.icon + '</span><b>' + clock(S.minute) + '</b><em class="' + (open ? 'open' : 'closed') + '">' + (open ? t('open') : t('closed')) + '</em>');
  document.querySelectorAll('#h-speeds button').forEach((b) => b.classList.toggle('on', +b.getAttribute('data-speed') === S.speed));
  $('#act-tags').classList.toggle('on', !!PROFILE.tags); $('#act-heat').classList.toggle('on', !!HUD.heat);
  const w = UI.world; $('#act-cam').classList.toggle('on', !!(w && w.ctl.mode === 'close'));
  // mission tracker
  const am = activeMissions(S, 1)[0], cl = MISSIONS.filter((m) => !S.missions.claimed[m.key] && isDone(S, m));
  const mEl = $('#h-mission');
  if (cl.length) mEl.innerHTML = '<b>🎁 ' + t('ready_to_claim') + ' (' + plain(cl.length) + ')</b>';
  else if (am) mEl.innerHTML = '<b>🎯 ' + esc(nm(am)) + '</b>' + bar(missionProgress(S, am), am.target) + '<small>' + num(Math.floor(metric(S, am.type))) + '/' + num(am.target) + '</small>';
  else mEl.innerHTML = '';
  mEl.classList.toggle('claim', cl.length > 0);
  // dock badges
  const arrived = dockOrder(S) ? 1 : 0, low = lowStockList(S).length;
  setBadge('orders', arrived ? '!' : '', true); setBadge('products', '', false);
  setBadge('warehouse', low ? plain(low) : '', true); setBadge('missions', cl.length ? plain(cl.length) : '', true);
  // alerts
  const al = [];
  if (S.store.dirt.length > 8) al.push(['🧹', t('al_dirty')]);
  const empties = emptyShelves(S); if (empties) al.push(['🗄️', t('al_empty', { n: plain(empties) }), 'shelves']);
  const broken = Object.keys(S.store.broken).length; if (broken) al.push(['🔧', t('al_broken'), 'shelves']);
  if (S.money < 0) al.push(['⚠', t('al_debt', { n: plain(S.debtDays || 0) }), 'finance']);
  if (low) al.push(['📦', t('al_low', { n: plain(low) }), 'orders']);
  const sig = al.map((a) => a[1]).join('|');
  if (sig !== HUD.lastSig) { HUD.lastSig = sig; $('#h-alerts').innerHTML = al.slice(0, 3).map((a) => '<button class="al" data-al="' + (a[2] || 'shelves') + '"><i>' + a[0] + '</i>' + a[1] + '</button>').join(''); }
  void force; void SUPPLIERS; void CATEGORIES; void P; void STAFF_ROLES; void CAMPAIGNS; void MARKETING; void AD_REWARDS; void ACHIEVEMENTS; void pct; void coinT;
}
function setBadge(k, txt) { const b = document.querySelector('[data-dock="' + k + '"] em'); if (!b) return; b.hidden = !txt; if (b.textContent !== txt) b.textContent = txt; }
function emptyShelves(S) {
  let n = 0;
  for (const e of S.store.eq) if (e.slots) for (const s of e.slots) if (s.pid && !s.lots.length) n++;
  return n;
}

// per-frame light update (context button, drains notifications)
export function tickHud() {
  const S = G.S;
  if (!S || !HUD.built) return;
  const c = ctxInfo(S);
  const key = c ? c.kind + (c.uid || c.id || '') + (c.order || '') + c.label : '';
  const b = $('#act-main');
  if (key !== HUD.ctxKey) {
    HUD.ctxKey = key; HUD.ctx = c;
    if (c) { b.hidden = false; b.innerHTML = '<i>' + c.icon + '</i><span>' + c.label + '</span>'; if (UI.world && c.uid) UI.world.eqHighlight(c.uid, 0x4dd0e1); else if (UI.world && c.kind === 'dirt') { const d = S.store.dirt.find((x) => x.id === c.id); if (d) UI.world.highlight({ x: d.x + 0.5, z: d.z + 0.5, r: 0.6, color: 0x4dd0e1 }); } }
    else { b.hidden = true; if (UI.world && !BUILD.active && !UI.keepHighlight) UI.world.highlight(null); }
  }
  drainNotes(S);
}

// ---------- notifications ----------
function noteText(n) {
  const p = Object.assign({}, n.params);
  if (n.key === 'n_mission') { const m = MISSIONS.find((x) => x.key === p.k); p.name = m ? nm(m) : ''; }
  else if (n.key === 'n_achievement') { const a = ACHIEVEMENTS.find((x) => x.key === p.k); p.name = a ? nm(a) : ''; p.tier = plain(p.tier); }
  else if (n.key === 'n_event') { const e = EVENTS[p.k]; p.name = e ? nm(e) : ''; }
  else if (n.key === 'n_campaign_end') { const d = CAMPAIGNS[p.k] || MARKETING[p.k]; p.name = d ? nm(d) : ''; }
  else if (n.key === 'n_adreward') { const d = AD_REWARDS[p.k]; p.name = d ? nm(d) : ''; }
  else if (n.key === 'n_comp_price') { const c = G.S.competitors.find((x) => x.key === p.name); p.name = c ? nm(c) : ''; }
  else if (n.key === 'n_staff_skill') { const s = G.S.staff.find((x) => x.id === p.name); p.name = s ? nm(s) : ''; }
  else if (n.key === 'n_staff_quit') p.name = L.lang === 'fa' ? p.fa : p.en;
  for (const k of ['n', 'id', 'net', 'v']) if (typeof p[k] === 'number') p[k] = k === 'net' || k === 'v' ? num(p[k]) : plain(p[k]);
  return t(n.key, p);
}
function drainNotes(S) {
  const q = S._notes;
  if (!q || !q.length) return;
  while (q.length) {
    const n = q.shift();
    if (n.key === 'n_event') continue; // the event dialog explains it
    toast(noteText(n), n.type === 'bad' ? 'bad' : n.type === 'warn' ? 'warn' : n.type === 'good' ? 'good' : 'info');
  }
}

// ---------- dialogs ----------
export function showEvent(ev) {
  const S = G.S;
  if (!ev || document.getElementById('ev-modal')) return;
  const d = EVENTS[ev.key];
  const m = openModal({ id: 'event', title: d.icon + ' ' + nm(d), cls: 'small', sticky: true });
  m.el.id = 'ev-modal';
  const par = ev.params || {};
  const cat = par.cat ? nm(CATEGORIES.find((c) => c.key === par.cat)) : '';
  const sup = par.sup ? nm(SUPPLIERS.find((s) => s.key === par.sup)) : '';
  sfx('alarm');
  m.body.innerHTML = '<p class="msg">' + t('ev_' + ev.key, { cat, sup, n: par.order ? plain(par.order) : '' }) + '</p><div class="col gap">' +
    ev.choices.map((c, i) => '<button class="btn ' + (i === 0 ? 'pri' : '') + '" data-ch="' + i + '">' + t(c.k) + (c.cost ? ' — ' + coinT(c.cost) : '') + '</button>').join('') + '</div>';
  m.body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ch]');
    if (!b) return;
    const r = resolveEvent(S, +b.getAttribute('data-ch'));
    if (r === false) { toast('⚠ ' + t('e_money'), 'bad'); sfx('error'); return; }
    m.close(); refreshHud(true);
  });
}
export function showBankrupt() {
  const S = G.S;
  const m = openModal({ id: 'bankrupt', title: '💥 ' + t('bankrupt_t'), cls: 'small', sticky: true });
  m.body.innerHTML = '<p class="msg">' + t('bankrupt') + '</p><div class="col gap"><button class="btn pri" data-b="bail">🤝 ' + t('take_bailout') + '</button><button class="btn" data-b="menu">🏠 ' + t('to_menu') + '</button></div>';
  m.body.addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (!b) return; if (b.getAttribute('data-b') === 'bail') { bailout(S); m.close(); toast('🤝 ' + t('bailout_done'), 'info'); refreshHud(true); } else { m.close(); if (UI.toMenu) UI.toMenu(); } });
}
export function showChallengeEnd() {
  const S = G.S, st = S.challenge.status;
  if (document.getElementById('ch-modal')) return;
  const m = openModal({ id: 'chend', title: (st === 'won' ? '🏆 ' : '💥 ') + t(st === 'won' ? 'challenge_won' : 'challenge_lost'), cls: 'small', sticky: true });
  m.el.id = 'ch-modal';
  m.body.innerHTML = '<p class="msg">' + t(st === 'won' ? 'challenge_won_text' : 'challenge_lost_text') + '</p><div class="col gap"><button class="btn pri" data-b="menu">🏠 ' + t('to_menu') + '</button></div>';
  m.body.addEventListener('click', () => { m.close(); if (UI.toMenu) UI.toMenu(); });
}
export function showDaySummary(L0) {
  const m = openModal({ id: 'daysum', title: '🌙 ' + t('day_end', { n: plain(L0.day) }), cls: 'small', sticky: true });
  const net = L0.net;
  m.body.innerHTML = '<div class="stats">' + [['💰', t('revenue'), coin(L0.revenue)], ['🧾', t('net_profit'), '<span class="' + (net >= 0 ? 'good' : 'bad') + '">' + (net >= 0 ? '+' : '−') + num(Math.abs(Math.round(net))) + ' 🪙</span>'], ['👥', t('customers'), num(L0.customers)], ['✅', t('served'), num(L0.served)], ['🚪', t('lost'), num(L0.lost)], ['😊', t('satisfaction'), L0.avgSat ? plain(L0.avgSat) + '%' : '—']].map((x) => '<div class="stat"><span>' + x[0] + ' ' + x[1] + '</span><b>' + x[2] + '</b></div>').join('') + '</div>' +
    '<div class="row end gap"><button class="btn" data-b="fin">📊 ' + t('m_finance') + '</button><button class="btn pri" data-b="ok">▶ ' + t('next_day') + '</button></div>';
  m.body.addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (!b) return; m.close(); if (b.getAttribute('data-b') === 'fin') UI.openPanel('finance'); });
  sfx('mission');
}
export function showVisitBar(name) {
  const b = $('#visit-bar');
  $('#visit-name').textContent = '👁 ' + name;
  b.hidden = !name;
  document.body.classList.toggle('visiting', !!name);
}
void claimMission; void confirmBox; void closeAll; void modalCount; void gem;
