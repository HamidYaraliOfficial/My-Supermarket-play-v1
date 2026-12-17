// Build mode (palette, ghost placement, move/rotate/sell) and the equipment context menu.
import { EQUIP, EQUIP_CATS, COLOR_SWATCHES } from '../data/catalog.js';
import { canPlace, footprint } from '../sim/grid.js';
import * as A from '../sim/actions.js';
import { G } from '../sim/game.js';
import { slotQty } from '../sim/inventory.js';
import { openModal, closeAll, esc, num, coinT, gem, t, nm, plain, toast, confirmBox, $ } from './dom.js';
import { UI, reason } from './panelkit.js';
import { sfx } from './audio.js';

export const BUILD = { active: false, type: null, x: 0, z: 0, rot: 0, uid: null, valid: false, why: '', gems: false, placed: 0 };

function sizeOf(type, rot) { const d = EQUIP[type]; return rot % 2 === 0 ? { w: d.w, d: d.d } : { w: d.d, d: d.w }; }
function evaluate() {
  const S = G.S;
  const v = canPlace(S, BUILD.type, BUILD.x, BUILD.z, BUILD.rot, BUILD.uid || undefined);
  BUILD.valid = v.ok; BUILD.why = v.ok ? '' : v.reason;
}
function push() {
  if (UI.world) UI.world.setBuild(BUILD.active ? { active: true, type: BUILD.type, x: BUILD.x, z: BUILD.z, rot: BUILD.rot, valid: BUILD.valid, color: BUILD.uid ? (G.S.store.eq.find((e) => e.uid === BUILD.uid) || {}).color : null } : { active: false });
  renderBar();
}

export function startBuild(type, uid) {
  const S = G.S;
  if (!EQUIP[type]) return;
  const e = uid && S.store.eq.find((x) => x.uid === uid);
  BUILD.active = true; BUILD.type = type; BUILD.uid = uid || null; BUILD.gems = false; BUILD.placed = 0;
  if (e) { BUILD.x = e.x; BUILD.z = e.z; BUILD.rot = e.rot; }
  else {
    BUILD.rot = 0;
    // start near the middle of the visible store
    BUILD.x = Math.max(1, Math.floor(S.store.W / 2) - 1); BUILD.z = Math.max(1, Math.floor(S.store.D / 2));
    // find a valid free place close to the middle
    let found = false;
    for (let r = 0; r < 8 && !found; r++) for (let dz = -r; dz <= r && !found; dz++) for (let dx = -r; dx <= r && !found; dx++) {
      const x = Math.floor(S.store.W / 2) + dx, z = Math.floor(S.store.D / 2) + dz;
      if (canPlace(S, type, x, z, 0).ok) { BUILD.x = x; BUILD.z = z; found = true; }
    }
  }
  document.body.classList.add('building');
  if (UI.input) UI.input.joy.x = UI.input.joy.y = 0;
  evaluate(); push();
}
export function stopBuild() {
  BUILD.active = false; BUILD.uid = null;
  document.body.classList.remove('building');
  push();
}
export function setBuildFromGround(gx, gz) {
  if (!BUILD.active) return;
  const s = sizeOf(BUILD.type, BUILD.rot);
  BUILD.x = Math.round(gx - s.w / 2); BUILD.z = Math.round(gz - s.d / 2);
  evaluate(); push();
}
export function nudge(dx, dz) { if (!BUILD.active) return; BUILD.x += dx; BUILD.z += dz; evaluate(); push(); }
export function rotateBuild() {
  if (!BUILD.active) return;
  BUILD.rot = (BUILD.rot + 1) % 4; evaluate(); push(); sfx('click');
}
export function confirmBuild() {
  if (!BUILD.active) return;
  const S = G.S;
  evaluate();
  if (!BUILD.valid) { toast('⚠ ' + reason(BUILD.why), 'bad'); sfx('error'); return; }
  let r;
  if (BUILD.uid) { r = A.moveEquip(S, BUILD.uid, BUILD.x, BUILD.z, BUILD.rot); if (r.ok) { stopBuild(); sfx('build'); } }
  else { r = A.placeEquip(S, BUILD.type, BUILD.x, BUILD.z, BUILD.rot, BUILD.gems); if (r.ok) { BUILD.placed++; sfx('build'); const next = BUILD.type; const fromInv = (S.owned.items[next] || 0) > 0; if (!fromInv && S.money < EQUIP[next].cost && !BUILD.gems) toast('ℹ ' + t('build_no_money'), 'info'); evaluate(); } }
  if (!r.ok) { toast('⚠ ' + reason(r.r), 'bad'); sfx('error'); }
  push(); if (UI.refresh) UI.refresh();
}

function renderBar() {
  const el = $('#build-bar');
  if (!el) return;
  if (!BUILD.active) { el.hidden = true; el.innerHTML = ''; return; }
  const S = G.S, d = EQUIP[BUILD.type], pr = A.equipPrice(S, BUILD.type);
  el.hidden = false;
  el.innerHTML = '<div class="bb-info"><b>' + esc(nm(d)) + '</b><small>' + (BUILD.uid ? t('moving') : pr.fromInv ? '🎁 ' + t('from_inventory') + ' ×' + num(pr.inv) : (BUILD.gems ? num(d.gems) + ' 💎' : coinT(d.cost))) + '</small><small class="' + (BUILD.valid ? 'good' : 'bad') + '">' + (BUILD.valid ? '✔ ' + t('can_place') : '✖ ' + reason(BUILD.why)) + '</small></div>' +
    '<div class="bb-nudge"><button data-b="l">◀</button><button data-b="u">▲</button><button data-b="d">▼</button><button data-b="r">▶</button></div>' +
    '<button class="btn" data-b="rot">⟳ ' + t('rotate') + '</button>' + (d.gems && !pr.fromInv && !BUILD.uid ? '<button class="btn' + (BUILD.gems ? ' pri' : '') + '" data-b="gems">💎</button>' : '') +
    '<button class="btn pri" data-b="ok" ' + (BUILD.valid ? '' : 'disabled') + '>✔ ' + (BUILD.uid ? t('confirm') : t('place')) + '</button><button class="btn" data-b="more">📋</button><button class="btn bad" data-b="stop">✕</button>';
}
export function initBuildBar() {
  const el = $('#build-bar');
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-b]');
    if (!b) return;
    const k = b.getAttribute('data-b');
    sfx('click');
    if (k === 'l') nudge(-1, 0); else if (k === 'r') nudge(1, 0); else if (k === 'u') nudge(0, -1); else if (k === 'd') nudge(0, 1);
    else if (k === 'rot') rotateBuild(); else if (k === 'ok') confirmBuild(); else if (k === 'stop') stopBuild();
    else if (k === 'gems') { BUILD.gems = !BUILD.gems; renderBar(); }
    else if (k === 'more') openPalette();
  });
}

// ---------- palette ----------
export function openPalette(cat) {
  const S = G.S;
  const m = openModal({ id: 'palette', title: '🔨 ' + t('m_build'), tabs: true, cls: 'big' });
  let cur = cat || 'shelf';
  const draw = () => {
    const tabs = EQUIP_CATS.map((c) => ({ k: c, l: t('ec_' + c), i: { shelf: '🗄️', cold: '❄️', checkout: '🧾', service: '🛒', utility: '💡', decor: '🪴', staff: '☕' }[c] }));
    m.tabsEl.innerHTML = tabs.map((tb) => '<button class="tab' + (tb.k === cur ? ' on' : '') + '" data-tab="' + tb.k + '"><i>' + tb.i + '</i><span>' + tb.l + '</span></button>').join('');
    const items = Object.keys(EQUIP).filter((k) => EQUIP[k].cat === cur);
    const owned = Object.keys(S.owned.items).filter((k) => S.owned.items[k] > 0 && EQUIP[k] && EQUIP[k].cat === cur);
    // premium (pack) items are listed only once owned
    m.body.innerHTML = '<div class="palette">' + items.filter((k) => !EQUIP[k].pack || S.owned.items[k] > 0).map((k) => {
      const d = EQUIP[k], pr = A.equipPrice(S, k), lock = S.level < d.lvl;
      const cnt = S.store.eq.filter((e) => e.type === k).length;
      return '<button class="pal' + (lock ? ' lock' : '') + '" data-pick="' + k + '"><b>' + esc(nm(d)) + '</b><small>' + plain(d.w) + '×' + plain(d.d) + (d.slots ? ' · ' + t('slots') + ' ' + plain(d.slots) : '') + (d.speed ? ' · ⚡' + plain(d.speed) : '') + (d.power ? ' · ⚡' + plain(d.power) + 'kW' : '') + '</small>' +
        '<span class="price">' + (lock ? '🔒 ' + t('level') + ' ' + plain(d.lvl) : pr.fromInv ? '🎁 ×' + num(pr.inv) : coinT(d.cost) + (d.gems ? ' / ' + num(d.gems) + '💎' : '')) + '</span>' + (cnt ? '<i class="cnt">' + num(cnt) + '</i>' : '') + '</button>';
    }).join('') + '</div>' + (owned.length ? '' : '');
  };
  m.tabsEl.onclick = (e) => { const b = e.target.closest('[data-tab]'); if (b) { cur = b.getAttribute('data-tab'); draw(); } };
  m.body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (!b) return;
    const k = b.getAttribute('data-pick'), d = EQUIP[k];
    if (S.level < d.lvl) { toast('🔒 ' + t('e_level'), 'bad'); sfx('error'); return; }
    sfx('click'); m.close(); startBuild(k);
  });
  draw();
  return m;
}

// ---------- equipment context menu ----------
export function openEqMenu(uid) {
  const S = G.S, e = S.store.eq.find((x) => x.uid === uid);
  if (!e) return null;
  const d = EQUIP[e.type];
  const m = openModal({ id: 'eqmenu', title: esc(nm(d)), cls: 'small', onClose: () => { if (UI.world) UI.world.highlight(null); } });
  if (UI.world) UI.world.eqHighlight(uid);
  const draw = () => {
    const broken = S.store.broken[uid];
    let h = '<div class="kv"><span>' + t('size') + '</span><b>' + plain(d.w) + '×' + plain(d.d) + '</b></div>';
    if (d.slots) { const used = e.slots.filter((s) => s.pid).length, items = e.slots.reduce((a, s) => a + slotQty(s), 0); h += '<div class="kv"><span>' + t('slots') + '</span><b>' + num(used) + '/' + num(e.slots.length) + ' · ' + num(items) + ' ' + t('units') + '</b></div>'; }
    if (d.cat === 'checkout' && !d.self) {
      h += '<div class="kv"><span>' + t('cashier') + '</span><b><select class="inp sm" data-cash><option value="">' + t('you_manual') + '</option>' + S.staff.filter((s) => s.role === 'cashier').map((s) => '<option value="' + s.id + '"' + (e.cashier === s.id ? ' selected' : '') + '>' + esc(nm(s)) + '</option>').join('') + '</select></b></div>';
    }
    if (broken) h += '<p class="bad">⚠ ' + t('broken') + '</p><button class="btn pri wide" data-do="repair">🔧 ' + t('repair') + ' ' + coinT(350) + '</button>';
    h += '<div class="grid2 btns">' + (d.slots ? '<button class="btn pri" data-do="stock">🗄️ ' + t('stock_shelf') + '</button>' : '') +
      '<button class="btn" data-do="move">✥ ' + t('move') + '</button><button class="btn" data-do="rot">⟳ ' + t('rotate') + '</button><button class="btn bad" data-do="sell">🗑 ' + t('sell') + ' (' + coinT(Math.round(d.cost * 0.7)) + ')</button></div>';
    if (d.color !== undefined) h += '<div class="swatches">' + COLOR_SWATCHES.map((c) => '<button class="swb' + (e.color === c ? ' on' : '') + '" style="background:' + c + '" data-col="' + c + '"></button>').join('') + '</div>';
    m.body.innerHTML = h;
  };
  m.body.addEventListener('click', (ev) => {
    const col = ev.target.closest('[data-col]');
    if (col) { A.recolorEquip(S, uid, col.getAttribute('data-col')); draw(); return; }
    const b = ev.target.closest('[data-do]');
    if (!b) return;
    const k = b.getAttribute('data-do');
    sfx('click');
    if (k === 'stock') { m.close(); if (UI.openPanel) UI.openPanel('shelves', uid); }
    else if (k === 'move') { m.close(); startBuild(e.type, uid); }
    else if (k === 'rot') { const r = A.rotateEquip(S, uid); if (!r.ok) toast('⚠ ' + reason(r.r), 'bad'); else sfx('build'); draw(); }
    else if (k === 'repair') { const r = A.repairEquip(S, uid); if (!r.ok) toast('⚠ ' + reason(r.r), 'bad'); else sfx('build'); draw(); if (UI.refresh) UI.refresh(); }
    else if (k === 'sell') {
      const doSell = () => { const r = A.sellEquip(S, uid); if (!r.ok) { toast('⚠ ' + reason(r.r), 'bad'); sfx('error'); } else { sfx('sell'); toast('💰 ' + t('sold_equip'), 'good'); m.close(); } if (UI.refresh) UI.refresh(); };
      confirmBox(t('confirm_sell', { n: nm(d) }), doSell);
    }
  });
  m.body.addEventListener('change', (ev) => {
    if (ev.target.matches('[data-cash]')) { const v = ev.target.value; for (const x of S.store.eq) if (x.cashier === v && v) x.cashier = null; e.cashier = v || null; }
  });
  draw();
  return m;
}
void closeAll; void gem;
