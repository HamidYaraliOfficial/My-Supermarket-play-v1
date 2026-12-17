// Shared panel framework: modal + tabs + delegated actions + live refresh.
import { openModal, setTabs, t, esc, nm, num, toast } from './dom.js';
import { G } from '../sim/game.js';
import { sfx } from './audio.js';

export const UI = { world: null, ctl: null, input: null, openPanel: null, startBuild: null, refresh: null, closeAllPanels: null, walkAndUse: null };
export const S = () => G.S;

export function panel(o) {
  const m = openModal({ id: o.id, title: o.title, tabs: !!o.tabs, cls: o.cls || 'big', onClose: () => { if (st.timer) clearInterval(st.timer); if (o.onClose) o.onClose(st); } });
  const tl0 = o.tabs ? (typeof o.tabs === 'function' ? o.tabs() : o.tabs) : null;
  const st = { tab: o.tab || (tl0 && tl0[0].k), m, data: o.data || {}, timer: null };
  const draw = () => {
    const sc = m.body.scrollTop;
    if (o.tabs) setTabs(m, typeof o.tabs === 'function' ? o.tabs() : o.tabs, st.tab, (k) => { st.tab = k; m.body.scrollTop = 0; draw(); });
    m.body.innerHTML = o.render(st.tab, st);
    m.body.scrollTop = sc;
    if (o.after) o.after(st);
  };
  st.draw = draw;
  m.body.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || !m.body.contains(el)) return;
    const fn = o.acts && o.acts[el.getAttribute('data-act')];
    if (!fn) return;
    sfx('click');
    const r = fn(el.getAttribute('data-a'), el, st, e);
    if (r !== false) { draw(); if (UI.refresh) UI.refresh(); }
  });
  const onIn = (e) => {
    const el = e.target.closest('[data-in]');
    if (!el || !m.body.contains(el)) return;
    const fn = o.inputs && o.inputs[el.getAttribute('data-in')];
    if (fn) fn(el.value, el, st, e);
  };
  m.body.addEventListener('input', onIn); m.body.addEventListener('change', onIn);
  if (o.live) st.timer = setInterval(() => { const ae = document.activeElement; if (ae && m.body.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'SELECT')) return; draw(); }, o.live);
  m.title(o.title);
  draw();
  return st;
}

export const pic = (p) => '<span class="pic" style="background:' + esc(p.color) + '33;border-color:' + esc(p.color) + '">' + p.emoji + '</span>';
export const row = (cls, inner) => '<div class="rw ' + cls + '">' + inner + '</div>';
export function stp(act, arg, val, label) {
  return '<span class="stp"><button data-act="' + act + '" data-a="' + arg + '|-1">−</button><b>' + (label != null ? label : num(val)) + '</b><button data-act="' + act + '" data-a="' + arg + '|1">+</button></span>';
}
export function reason(r) {
  const k = { money: 'e_money', level: 'e_level', gems: 'e_gems', overlap: 'e_overlap', outside: 'e_outside', entrance: 'e_entrance', wall: 'e_wall', access: 'e_access', blocks: 'e_blocks', operator: 'e_operator', storage: 'e_storage', nostock: 'e_nostock', lastCheckout: 'e_lastcheckout', name: 'e_name', price: 'e_price', limit: 'e_limit2', plvl: 'e_plvl', rep: 'e_rep', branches: 'e_branches', max: 'e_max', exists: 'e_exists', unavailable: 'e_unavail', cap: 'e_adcap', cooldown: 'e_adcool', busy: 'e_busy', skipped: 'e_adskip', branch: 'e_needbranch', active: 'e_active' }[r];
  return k ? t(k) : String(r);
}
export function fail(res) { toast('⚠ ' + reason(res && res.r), 'bad'); sfx('error'); return false; }
export { toast, nm, esc, num, t };
