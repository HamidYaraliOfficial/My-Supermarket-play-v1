// Main menu, new-game dialog, save-slot list and the in-game pause menu.
import { DISTRICTS, CHALLENGES, STORE_LEVELS } from '../data/catalog.js';
import { G, saveGame } from '../sim/game.js';
import { listSlots, deleteSlot, lastSlot } from '../sim/save.js';
import { $, esc, num, coinT, t, nm, plain, openModal, confirmBox, toast, L } from './dom.js';
import { UI } from './panelkit.js';
import { PROFILE, setLang } from './profile.js';
import { openSettings, openHelp, openAbout, APP } from './panels3.js';
import { sfx, unlock } from './audio.js';

const MODES = [
  { k: 'story', i: '📖', t: 'mode_story' }, { k: 'free', i: '🏪', t: 'mode_free' }, { k: 'challenge', i: '⚔️', t: 'mode_challenge' }, { k: 'tycoon', i: '🏙️', t: 'mode_tycoon' },
];

export function showMainMenu() {
  const el = $('#menu');
  el.hidden = false;
  document.body.classList.add('in-menu');
  const slots = listSlots(), last = lastSlot();
  const cont = slots.find((s) => s.slot === last && s.has) || slots.filter((s) => s.has && s.meta).sort((a, b) => (b.meta.t || 0) - (a.meta.t || 0))[0];
  el.innerHTML = '<div class="mm"><div class="mm-logo"><img src="icons/logo.png" alt=""><h1>' + (L.lang === 'fa' ? APP.fa : APP.name) + '</h1><p class="sub">' + t('tagline') + '</p></div>' +
    '<div class="mm-btns">' + (cont ? '<button class="btn pri big" data-m="continue" data-s="' + cont.slot + '">▶ ' + t('continue') + '<small>' + esc(cont.meta && cont.meta.name || '') + ' · ' + t('day') + ' ' + plain(cont.meta ? cont.meta.day : 1) + '</small></button>' : '') +
    '<button class="btn ' + (cont ? '' : 'pri ') + 'big" data-m="new">🏪 ' + t('new_game') + '</button><button class="btn big" data-m="load"' + (slots.some((s) => s.has) ? '' : ' disabled') + '>💾 ' + t('load_game') + '</button>' +
    '<div class="row gap mm-small"><button class="btn" data-m="settings">⚙️ ' + t('m_settings') + '</button><button class="btn" data-m="help">❓ ' + t('help') + '</button><button class="btn" data-m="about">ℹ️ ' + t('about') + '</button><button class="btn" data-m="lang">🌐 ' + (L.lang === 'fa' ? 'English' : 'فارسی') + '</button></div></div>' +
    '<div class="credit-line">' + t('created_by') + ' <b>' + (L.lang === 'fa' ? APP.authorFa : APP.author) + '</b> · v' + plain(APP.version) + '</div></div>';
  el.onclick = (e) => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    unlock(); sfx('click');
    const k = b.getAttribute('data-m');
    if (k === 'continue') UI.loadSlot(+b.getAttribute('data-s'));
    else if (k === 'new') openNewGame();
    else if (k === 'load') openLoad();
    else if (k === 'settings') openSettings();
    else if (k === 'help') openHelp();
    else if (k === 'about') openAbout();
    else if (k === 'lang') { setLang(L.lang === 'fa' ? 'en' : 'fa'); UI.relang && UI.relang(); showMainMenu(); }
  };
}
export function hideMainMenu() { const el = $('#menu'); el.hidden = true; el.innerHTML = ''; document.body.classList.remove('in-menu'); }

export function openNewGame() {
  const slots = listSlots();
  const firstEmpty = slots.find((s) => !s.has) || slots[0];
  const o = { mode: 'story', name: t('default_store'), district: 'residential', difficulty: 'normal', money: 25000, storeLevel: 1, challenge: CHALLENGES[0].key, unlockAll: false, slot: firstEmpty.slot };
  const m = openModal({ id: 'newgame', title: '🏪 ' + t('new_game'), cls: 'big' });
  const draw = () => {
    const modeCards = MODES.map((x) => '<button class="mode' + (o.mode === x.k ? ' on' : '') + '" data-mode="' + x.k + '"><i>' + x.i + '</i><b>' + t(x.t) + '</b><small>' + t(x.t + '_d') + '</small></button>').join('');
    let extra = '';
    if (o.mode === 'challenge') extra = '<div class="chips">' + CHALLENGES.map((c) => '<button class="chip' + (o.challenge === c.key ? ' on' : '') + '" data-chal="' + c.key + '">' + c.icon + ' ' + esc(nm(c)) + '</button>').join('') + '</div><p class="muted small">' + t('chal_goal_hint') + '</p>';
    if (o.mode === 'free') extra = '<div class="row gap wrap"><label>' + t('start_money') + ' <select class="inp sm" data-f="money">' + [10000, 25000, 100000, 500000].map((v) => '<option value="' + v + '"' + (o.money === v ? ' selected' : '') + '>' + coinT(v) + '</option>').join('') + '</select></label>' +
      '<label>' + t('start_store') + ' <select class="inp sm" data-f="storeLevel">' + STORE_LEVELS.map((s) => '<option value="' + s.lvl + '"' + (o.storeLevel === s.lvl ? ' selected' : '') + '>' + plain(s.lvl) + ' · ' + esc(nm(s)) + '</option>').join('') + '</select></label>' +
      '<label class="chk"><input type="checkbox" data-f="unlockAll" ' + (o.unlockAll ? 'checked' : '') + '> ' + t('unlock_all') + '</label></div>';
    m.body.innerHTML = '<div class="modes">' + modeCards + '</div>' + extra +
      '<div class="form row gap wrap"><label>' + t('store_name') + ' <input class="inp" data-f="name" maxlength="24" value="' + esc(o.name) + '"></label>' +
      '<label>' + t('district') + ' <select class="inp" data-f="district">' + DISTRICTS.map((d) => '<option value="' + d.key + '"' + (o.district === d.key ? ' selected' : '') + '>' + esc(nm(d)) + '</option>').join('') + '</select></label>' +
      '<label>' + t('difficulty') + ' <select class="inp" data-f="difficulty">' + ['easy', 'normal', 'hard'].map((k) => '<option value="' + k + '"' + (o.difficulty === k ? ' selected' : '') + '>' + t('diff_' + k) + '</option>').join('') + '</select></label></div>' +
      '<div class="row gap wrap"><span>' + t('save_slot') + ':</span>' + slots.map((s) => '<button class="chip' + (o.slot === s.slot ? ' on' : '') + '" data-slot="' + s.slot + '">' + t('slot') + ' ' + plain(s.slot) + (s.has ? ' ⚠' : '') + '</button>').join('') + '</div>' +
      '<div class="row end"><button class="btn pri big" data-go>▶ ' + t('start') + '</button></div>';
  };
  m.body.addEventListener('click', (e) => {
    const md = e.target.closest('[data-mode]'), ch = e.target.closest('[data-chal]'), sl = e.target.closest('[data-slot]');
    if (md) { o.mode = md.getAttribute('data-mode'); sfx('click'); draw(); }
    else if (ch) { o.challenge = ch.getAttribute('data-chal'); draw(); }
    else if (sl) { o.slot = +sl.getAttribute('data-slot'); draw(); }
    else if (e.target.closest('[data-go]')) {
      unlock();
      const go = () => { m.close(); UI.startNew({ mode: o.mode, name: o.name.trim() || t('default_store'), district: o.district, difficulty: o.difficulty, money: o.money, storeLevel: o.mode === 'free' ? o.storeLevel : 1, challenge: o.challenge, unlockAll: o.unlockAll }, o.slot); };
      if (slots[o.slot - 1].has) confirmBox(t('confirm_overwrite', { n: plain(o.slot) }), go); else go();
    }
  });
  const upd = (e) => {
    const f = e.target.closest('[data-f]');
    if (!f) return;
    const k = f.getAttribute('data-f');
    if (f.type === 'checkbox') o[k] = f.checked; else if (k === 'money' || k === 'storeLevel') o[k] = +f.value; else o[k] = f.value;
  };
  m.body.addEventListener('input', upd); m.body.addEventListener('change', upd);
  draw();
}

export function openLoad() {
  const m = openModal({ id: 'load', title: '💾 ' + t('load_game'), cls: 'mid' });
  const draw = () => {
    const sl = listSlots();
    m.body.innerHTML = sl.map((s) => '<div class="card slot"><div class="rw"><b>' + t('slot') + ' ' + plain(s.slot) + '</b><div class="grow">' + (s.has && s.meta ? '<b>' + esc(s.meta.name || '—') + '</b><small>' + t('mode_' + s.meta.mode) + ' · ' + t('day') + ' ' + plain(s.meta.day) + ' · ' + coinT(s.meta.money) + ' · ⭐' + plain(s.meta.plvl) + ' · ' + t('store_level') + ' ' + plain(s.meta.level) + (s.meta.branches ? ' · 🏬' + plain(s.meta.branches) : '') + '</small>' : s.has ? '<small>' + t('save_found') + '</small>' : '<small class="muted">' + t('empty') + '</small>') + '</div>' +
      (s.has ? '<button class="btn pri" data-load="' + s.slot + '">▶ ' + t('load') + '</button><button class="btn bad" data-del="' + s.slot + '">🗑</button>' : '') + '</div></div>').join('');
  };
  m.body.addEventListener('click', (e) => {
    const l = e.target.closest('[data-load]'), d = e.target.closest('[data-del]');
    if (l) { m.close(); UI.loadSlot(+l.getAttribute('data-load')); }
    else if (d) confirmBox(t('confirm_delete', { n: plain(d.getAttribute('data-del')) }), () => { deleteSlot(+d.getAttribute('data-del')); draw(); if (!$('#menu').hidden) showMainMenu(); });
  });
  draw();
}

export function openPause() {
  const m = openModal({ id: 'pause', title: '☰ ' + t('menu'), cls: 'small' });
  m.body.innerHTML = '<div class="col gap"><button class="btn pri" data-p="resume">▶ ' + t('resume') + '</button><button class="btn" data-p="missions">🎯 ' + t('m_missions') + '</button><button class="btn" data-p="shop">💎 ' + t('m_shop') + '</button><button class="btn" data-p="settings">⚙️ ' + t('m_settings') + '</button><button class="btn" data-p="save">💾 ' + t('save_now') + '</button><button class="btn" data-p="help">❓ ' + t('help') + '</button><button class="btn bad" data-p="menu">🏠 ' + t('to_menu') + '</button></div>';
  m.body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]');
    if (!b) return;
    const k = b.getAttribute('data-p');
    sfx('click');
    if (k === 'resume') m.close();
    else if (k === 'missions') { m.close(); UI.openPanel('missions'); }
    else if (k === 'shop') { m.close(); UI.openPanel('shop'); }
    else if (k === 'settings') { m.close(); openSettings(); }
    else if (k === 'help') { openHelp(); }
    else if (k === 'save') { saveGame(true); toast('💾 ' + t('saved'), 'good'); }
    else if (k === 'menu') confirmBox(t('confirm_menu'), () => { m.close(); UI.toMenu(); });
  });
  return m;
}
void G; void PROFILE;
