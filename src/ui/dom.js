// Tiny DOM helpers, modal stack, toasts and number formatting.
import { toFaDigits, groupNum } from '../core/util.js';

export const $ = (s, r) => (r || document).querySelector(s);
export const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const L = { lang: 'fa' };
export const isFa = () => L.lang === 'fa';
let DICT = {};
export function setDict(d) { DICT = d; }
export function t(k, p) {
  const v = DICT[k];
  if (!v) return k;
  let s = v[isFa() ? 0 : 1];
  if (p) s = s.replace(/\{(\w+)\}/g, (m, n) => (p[n] != null ? p[n] : m));
  return s;
}
export const nm = (o) => (o ? (isFa() ? o.fa || o.en : o.en || o.fa) : '');
export function num(n, d) { const s = groupNum(n, d || 0); return isFa() ? toFaDigits(s).replace(/,/g, '٬').replace(/\./g, '٫') : s; }
export function plain(n) { return isFa() ? toFaDigits(String(n)) : String(n); }
export const coin = (n) => '<span class="coin">' + num(Math.round(n)) + ' <i>🪙</i></span>';
export const coinT = (n) => num(Math.round(n)) + ' 🪙';
export const gem = (n) => '<span class="gem">' + num(n) + ' <i>💎</i></span>';
export function pct(v, d) { return plain((v * 100).toFixed(d || 0)) + '%'; }
export function clock(minute) {
  const h = Math.floor(minute / 60) % 24, m = Math.floor(minute % 60);
  return plain((h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m);
}

// ---------- modal stack ----------
const stack = [];
export function openModal(o) {
  const root = $('#modals');
  const el = document.createElement('div');
  el.className = 'modal ' + (o.cls || '');
  el.innerHTML = '<div class="mbox"><div class="mhead"><div class="mtitle"></div><button class="mclose" data-close aria-label="close">✕</button></div>' +
    (o.tabs ? '<div class="tabs"></div>' : '') + '<div class="mbody"></div></div>';
  root.appendChild(el);
  const m = {
    el, body: $('.mbody', el), box: $('.mbox', el), onClose: o.onClose, id: o.id, tabsEl: $('.tabs', el),
    title(s) { $('.mtitle', el).innerHTML = s; },
    close() { const i = stack.indexOf(m); if (i >= 0) stack.splice(i, 1); el.remove(); if (m.onClose) m.onClose(); if (!stack.length) document.body.classList.remove('modal-open'); },
  };
  m.title(o.title || '');
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]') && e.target.closest('.modal') === el) m.close();
    else if (e.target === el && !o.sticky) m.close();
  });
  stack.push(m);
  document.body.classList.add('modal-open');
  return m;
}
export function topModal() { return stack[stack.length - 1] || null; }
export function modalCount() { return stack.length; }
export function closeAll() { while (stack.length) stack[stack.length - 1].close(); }
export function closeTop() { const m = topModal(); if (m) { m.close(); return true; } return false; }
export function findModal(id) { return stack.find((m) => m.id === id); }

export function setTabs(m, tabs, active, onSel) {
  m.tabsEl.innerHTML = tabs.map((tb) => '<button class="tab' + (tb.k === active ? ' on' : '') + '" data-tab="' + tb.k + '">' + (tb.i ? '<i>' + tb.i + '</i>' : '') + '<span>' + tb.l + '</span></button>').join('');
  m.tabsEl.onclick = (e) => { const b = e.target.closest('[data-tab]'); if (b) onSel(b.getAttribute('data-tab')); };
}

// ---------- toasts ----------
export function toast(msg, type, ms) {
  const root = $('#toasts');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (type || 'info');
  el.innerHTML = msg;
  root.appendChild(el);
  while (root.children.length > 4) root.removeChild(root.firstChild);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 350); }, ms || 3200);
}

export function confirmBox(text, onYes, opt) {
  const m = openModal({ cls: 'small', title: (opt && opt.title) || t('confirm'), sticky: true });
  m.body.innerHTML = '<p class="msg">' + text + '</p><div class="row end"><button class="btn" data-close>' + t('cancel') + '</button><button class="btn pri" data-yes>' + ((opt && opt.yes) || t('ok')) + '</button></div>';
  let done = false;
  m.onClose = () => { if (!done && opt && opt.no) opt.no(); };
  $('[data-yes]', m.body).onclick = () => { done = true; m.close(); onYes(); };
  return m;
}
export function alertBox(text, title) {
  const m = openModal({ cls: 'small', title: title || t('info') });
  m.body.innerHTML = '<p class="msg">' + text + '</p><div class="row end"><button class="btn pri" data-close>' + t('ok') + '</button></div>';
  return m;
}
export function bar(v, max, cls) { const p = Math.max(0, Math.min(100, (v / Math.max(1e-9, max)) * 100)); return '<div class="bar ' + (cls || '') + '"><i style="width:' + p.toFixed(1) + '%"></i></div>'; }
export function stepper(id, val, min, max, step) {
  return '<span class="stp" data-stp="' + id + '" data-min="' + min + '" data-max="' + max + '" data-step="' + (step || 1) + '"><button data-d="-1">−</button><b>' + num(val) + '</b><button data-d="1">+</button></span>';
}
export function debounce(fn, ms) { let tm; return function () { const a = arguments; clearTimeout(tm); tm = setTimeout(() => fn.apply(null, a), ms); }; }
