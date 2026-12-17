// Application wiring: world, HUD, menus, input, game loop, Android bridge (window.__ic).
import { World } from './world/view.js';
import { attachInput } from './world/controls.js';
import { player, walkTo, cancelWalk, initPlayer } from './world/player.js';
import { G, startGame, loadGame, saveGame, update, visibilityPause } from './sim/game.js';
import { newGame } from './sim/state.js';
import { advance } from './sim/game.js';
import { restockAll } from './sim/inventory.js';
import { canPlace } from './sim/grid.js';
import { dockOrder } from './sim/orders.js';
import { rng } from './core/util.js';
import { setDict, t, $, toast, topModal, modalCount, closeAll, closeTop, findModal, nm, L } from './ui/dom.js';
import { DICT } from './ui/i18n.js';
import { initProfile, PROFILE, applyLang } from './ui/profile.js';
import { UI } from './ui/panelkit.js';
import { sfx, unlock, suspend, resume } from './ui/audio.js';
import { buildHud, refreshHud, tickHud, relangHud, showEvent, showBankrupt, showChallengeEnd, showDaySummary, showVisitBar, walkAndUse, toggleCam, doContext } from './ui/hud.js';
import { showMainMenu, hideMainMenu, openPause, openNewGame } from './ui/menus.js';
import { openOrders, openShelves, openWarehouse, openProducts, openRegisters } from './ui/panels1.js';
import { openStaff, openDecor, openExpansion, openMarketing, openFinance, openMap } from './ui/panels2.js';
import { openMissions, openShop, openSettings, openHelp, installMonUI } from './ui/panels3.js';
import { BUILD, startBuild, stopBuild, setBuildFromGround, initBuildBar, openPalette, openEqMenu, rotateBuild, confirmBuild } from './ui/build.js';
import { DISTRICTS } from './data/catalog.js';
import { districtByKey } from './sim/market.js';
import { MON } from './sim/monetization.js';

let world = null, input = null, demo = null, inGame = false, hiddenPage = false;

const PANELS = {
  orders: openOrders, shelves: openShelves, warehouse: openWarehouse, products: openProducts, build: openPalette, staff: openStaff, registers: openRegisters,
  marketing: openMarketing, finance: openFinance, map: openMap, expand: openExpansion, decor: openDecor, missions: openMissions, shop: openShop, pause: openPause, settings: openSettings,
};

function fatal(e) { if (window.__bootFail) window.__bootFail(e); else if (typeof console !== 'undefined') console.error(e); }

function init() {
  setDict(DICT);
  initProfile();
  installMonUI();
  const canvas = $('#c');
  world = new World(canvas, PROFILE.quality);
  window.__world = world;
  window.__ms = { G: G, UI: UI, BUILD: BUILD, MON: MON };
  UI.world = world;
  input = attachInput(canvas, world.ctl, {
    onTap: onTap, onDragStart: onDragStart, onDragMove: onDragMove, onKey: onKey,
  });
  UI.input = input; UI.ctl = world.ctl;
  window.addEventListener('resize', () => world.resize());
  window.addEventListener('orientationchange', () => setTimeout(() => world.resize(), 200));
  buildHud(); initBuildBar();
  wireUI();
  wireGame();
  $('#hud').hidden = true;
  startDemo();
  showMainMenu();
  window.__ic = { back, pause: onHide, resume: onShow };
  document.addEventListener('visibilitychange', () => { if (document.hidden) onHide(); else onShow(); });
  window.addEventListener('pagehide', onHide);
  window.addEventListener('pageshow', onShow);
  window.addEventListener('beforeunload', () => { if (inGame) saveGame(false); });
  window.addEventListener('error', (e) => { if (window.__bootNote) window.__bootNote(e && e.message); });
  let last = performance.now(), hudT = 0;
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    try {
      if (inGame && G.S) {
        G.paused = hiddenPage || (PROFILE.pauseMenus && modalCount() > 0) || !!world.visit;
        update(dt);
        const S = G.S;
        // the player only helps with unloading while standing at the dock
        const o = dockOrder(S);
        if (o && o.playerUnload) { const bd = { x: S.store.W - 2 + 0.5, z: S.store.D - 0.5 }; if (Math.hypot(player.x - bd.x, player.z - bd.z) > 3.2) o.playerUnload = false; }
        const joy = BUILD.active || modalCount() > 0 ? { x: 0, y: 0 } : input.vector();
        world.frame(dt, joy);
        tickHud();
        hudT += dt;
        if (hudT > 0.25) { hudT = 0; refreshHud(); checkDialogs(S); }
      } else if (demo) {
        demo.pendingEvent = null; demo.bankrupt = false; if (demo.money < 20000) demo.money = 50000; advance(demo, dt * 2);
        world.ctl.gyaw += dt * 0.06; world.ctl.setView(world.ctl.gyaw, 0.62, world.ctl.iso.dist * 0.85, demo.store.W / 2, demo.store.D / 2 + 1, false);
        world.frame(dt, { x: 0, y: 0 });
      }
    } catch (e) { if (!loop.err) { loop.err = true; fatal(e); } }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  window.__booted = true;
  if (window.__bootDone) window.__bootDone();
}

// ---------- demo background for the main menu ----------
function startDemo() {
  rng.seed(Date.now() & 0xffff);
  demo = newGame({ mode: 'free', storeLevel: 3, money: 50000 });
  demo._agents = []; demo._q = {}; demo._heat = {}; demo._sfx = null;
  const tmp = G.S; G.S = demo;
  restockAll(demo);
  advance(demo, 60 * 9);
  G.S = tmp;
  world.load(demo);
  world.ctl.setView(0.8, 0.62, world.ctl.iso.dist * 0.85, demo.store.W / 2, demo.store.D / 2 + 1, true);
}

// ---------- UI hooks ----------
function wireUI() {
  UI.openPanel = (name, arg) => {
    if (!G.S || !inGame) return;
    if (name === 'pause' && findModal('pause')) return;
    const fn = PANELS[name];
    if (!fn) return;
    if (name !== 'pause' && name !== 'settings') closeAll();
    if (BUILD.active && name !== 'build') stopBuild();
    unlock(); fn(arg);
  };
  UI.refresh = () => refreshHud(true);
  UI.closeAllPanels = () => closeAll();
  UI.startBuild = (type) => { startBuild(type); };
  UI.walkAndUse = walkAndUse;
  UI.relang = () => { applyLang(); relangHud(); if (!$('#menu').hidden) showMainMenu(); };
  UI.toMenu = toMenu;
  UI.startNew = startNew;
  UI.loadSlot = loadSlot;
  UI.visit = visit;
  UI.leaveVisit = leaveVisit;
}
function wireGame() {
  G.on('event', (ev) => showEvent(ev));
  G.on('bankrupt', () => showBankrupt());
  G.on('day', (L0) => { if (inGame) showDaySummary(L0); });
  G.on('sfx', (k) => sfx(k));
}
function checkDialogs(S) {
  if (S.pendingEvent && !document.getElementById('ev-modal')) showEvent(S.pendingEvent);
  if (S.bankrupt && !findModal('bankrupt')) showBankrupt();
  if (S.challenge && S.challenge.status !== 'active' && !document.getElementById('ch-modal')) showChallengeEnd();
}

// ---------- game lifecycle ----------
function enter(S) {
  closeAll(); hideMainMenu();
  inGame = true; demo = null;
  world.load(S);
  world.setTags(!!PROFILE.tags);
  $('#hud').hidden = false;
  document.body.classList.remove('visiting');
  showVisitBar(null);
  S.speed = S.speed === 0 ? 1 : S.speed;
  relangHud(); refreshHud(true);
  if (!PROFILE.seenHelp) setTimeout(() => openHelp(), 400);
}
function startNew(opts, slot) {
  rng.seed((Date.now() ^ (Math.random() * 1e9)) >>> 0);
  G.slot = slot;
  const S = startGame(opts, slot);
  S.name = opts.name;
  initPlayer(S);
  saveGame(false);
  enter(S);
}
function loadSlot(slot) {
  const r = loadGame(slot);
  if (!r) { toast('⚠ ' + t('load_failed'), 'bad'); return; }
  if (r.from !== 'main') toast('ℹ ' + t('loaded_backup'), 'warn', 5000);
  enter(G.S);
}
function toMenu() {
  if (inGame && G.S) saveGame(false);
  inGame = false; closeAll(); stopBuild();
  $('#hud').hidden = true;
  G.S = null;
  startDemo();
  showMainMenu();
}
function visit(key) {
  const S = G.S; if (!S || !world) return;
  const br = S.branches.some((b) => b.district === key);
  world.visitDistrict(key, br);
  showVisitBar(nm(districtByKey(key)));
}
function leaveVisit() { world.leaveVisit(); showVisitBar(null); }

// ---------- Android back button ----------
function back() {
  if (!inGame) {
    if (topModal()) { closeTop(); return 'menu'; }
    return 'exit';
  }
  if (BUILD.active) { stopBuild(); return 'game'; }
  if (world && world.visit) { leaveVisit(); return 'game'; }
  if (topModal()) { const m = topModal(); if (m.id === 'event' || m.id === 'bankrupt' || m.id === 'chend') return 'busy'; closeTop(); return 'menu'; }
  openPause();
  return 'game';
}
function onHide() { hiddenPage = true; if (inGame && G.S) { try { saveGame(false); } catch (e) { /* ignore */ } } visibilityPause(true); suspend(); }
function onShow() { hiddenPage = false; visibilityPause(false); resume(); }

// ---------- world input ----------
function onDragStart() { return BUILD.active && !modalCount(); }
function onDragMove(x, y) { if (!BUILD.active) return; const g = world.ground(x, y); if (g) setBuildFromGround(g.x, g.z); }
function onTap(x, y) {
  unlock();
  if (!inGame || !G.S || modalCount() > 0) return;
  const S = G.S;
  if (world.visit) return;
  const hit = world.pick(x, y);
  if (BUILD.active) { const g = world.ground(x, y); if (g) setBuildFromGround(g.x, g.z); return; }
  if (hit.type === 'equip') { sfx('click'); openEqMenu(hit.uid); return; }
  if (hit.type === 'dirt') { walkAndUse({ kind: 'dirt', id: +hit.id }); return; }
  if (hit.type === 'truck') { UI.openPanel('orders', undefined); return; }
  if (hit.type === 'staff') { const s = S.staff.find((q) => q.id === hit.id); if (s) toast('🧑 ' + nm(s) + ' · ' + t('task_' + (s._task || 'idle')), 'info', 2200); return; }
  if (hit.type === 'customer') { toast('🛒 ' + t('customer'), 'info', 1500); return; }
  if (hit.type === 'ground') {
    const cx = Math.floor(hit.x), cz = Math.floor(hit.z);
    if (cx < 0 || cz < 0 || cx >= S.store.W || cz >= S.store.D) return;
    walkTo(S, cx + 0.5, cz + 0.5);
    if (world.fx && world.fx.ring) world.highlight({ x: cx + 0.5, z: cz + 0.5, r: 0.7, color: 0xffffff });
    setTimeout(() => { if (world && !BUILD.active) world.highlight(null); }, 700);
  }
}
function onKey(k, e) {
  if (!inGame || !G.S) return;
  if (modalCount() > 0) { if (k === 'escape') closeTop(); return; }
  if (BUILD.active) { if (k === 'r') rotateBuild(); else if (k === 'enter') confirmBuild(); else if (k === 'escape') stopBuild(); return; }
  const S = G.S;
  if (k === ' ') { S.speed = S.speed === 0 ? 1 : 0; e.preventDefault(); refreshHud(true); }
  else if (k === '1' || k === '2' || k === '3') { S.speed = [1, 2, 4][+k - 1]; refreshHud(true); }
  else if (k === 'c') toggleCam();
  else if (k === 'e') doContext();
  else if (k === 'escape') openPause();
  else if (k === 'b') openPalette();
  else if (k === 'o') UI.openPanel('orders');
  else if (k === 'p') UI.openPanel('products');
  else if (k === 'f') UI.openPanel('finance');
}

try { init(); } catch (e) { fatal(e); }
void canPlace; void L; void openNewGame; void DISTRICTS;
