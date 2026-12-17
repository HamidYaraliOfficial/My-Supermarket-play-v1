// Manual checkout mini-game: scan items, take cash (give exact change) or card payment.
import { G } from '../sim/game.js';
import { beginManual, finishManual, cancelManual, manualHead } from '../sim/customers.js';
import { PRODUCT_BY_ID as P } from '../data/products.js';
import { openModal, esc, num, coinT, t, nm, plain, toast, bar } from './dom.js';
import { sfx } from './audio.js';
import { rng } from '../core/util.js';

const DENOMS = [500, 200, 100, 50, 20, 10, 5, 1];

export function openCheckout(uid, onDone) {
  const S = G.S;
  const a = beginManual(S, uid);
  if (!a) { toast('ℹ ' + t('no_customer_waiting'), 'info'); return null; }
  const items = a.cart.map((c) => ({ pid: c.pid, q: c.q, price: c.price, scanned: false }));
  const total = Math.round(a.cart.reduce((s, c) => s + c.price * c.q, 0));
  const card = rng.next() < 0.35;
  const given = card ? total : Math.ceil((total + 1) / 50) * 50 + (rng.next() < 0.3 ? 50 : 0);
  const due = given - total;
  let stage = 'scan', change = 0, scanned = 0, auto = false, finished = false;
  const m = openModal({ title: '🧾 ' + t('checkout'), cls: 'mid checkout', sticky: true });
  m.onClose = () => { if (!finished) { cancelManual(S); } if (onDone) onDone(); };
  const draw = () => {
    const sc = items.reduce((s, i) => s + (i.scanned ? i.price * i.q : 0), 0);
    let h = '<div class="co-grid"><div class="co-left"><div class="co-title">' + (stage === 'scan' ? '📷 ' + t('co_scan') : stage === 'pay' ? '💵 ' + t('co_pay') : '') + '</div>';
    if (stage === 'scan') {
      h += '<div class="co-items">' + items.map((it, i) => '<button class="co-item' + (it.scanned ? ' done' : '') + '" data-scan="' + i + '"><span>' + P[it.pid].emoji + '</span><b>' + esc(nm(P[it.pid])) + '</b><small>×' + num(it.q) + ' · ' + coinT(it.price * it.q) + '</small></button>').join('') + '</div>';
    } else {
      h += '<div class="co-pay">' + (card ? '<div class="big">💳 ' + t('co_card') + '</div><p>' + t('co_card_hint') + '</p><button class="btn pri big" data-card>✔ ' + t('co_confirm_card') + '</button>' :
        '<div class="kv"><span>' + t('co_given') + '</span><b>' + coinT(given) + '</b></div><div class="kv"><span>' + t('co_change_due') + '</span><b>' + coinT(due) + '</b></div><div class="kv"><span>' + t('co_change_given') + '</span><b class="' + (change === due ? 'good' : change > due ? 'bad' : '') + '">' + coinT(change) + '</b></div>' +
        '<div class="denoms">' + DENOMS.map((d) => '<button class="den" data-den="' + d + '">' + num(d) + '</button>').join('') + '</div><div class="row gap"><button class="btn" data-clear>' + t('clear') + '</button><button class="btn pri" data-give>✔ ' + t('co_give') + '</button></div>') + '</div>';
    }
    h += '</div><div class="co-right"><div class="co-total"><small>' + t('total') + '</small><b>' + coinT(total) + '</b></div>' + bar(scanned, items.length, 'ok') + '<small>' + num(scanned) + '/' + num(items.length) + '</small>' +
      (stage === 'scan' ? '<button class="btn" data-all>⚡ ' + t('co_scan_all') + '</button>' : '') + '<button class="btn" data-skip>⏭ ' + t('co_auto') + '</button></div></div>';
    void sc;
    m.body.innerHTML = h;
  };
  const finish = (correct, usedCard) => { finished = true; const r = finishManual(S, uid, correct, usedCard); m.close(); if (r) { sfx('cash'); toast('💰 +' + num(Math.round(r)) + ' 🪙', 'good'); } };
  m.body.addEventListener('click', (e) => {
    const sc = e.target.closest('[data-scan]');
    if (sc) { const it = items[+sc.getAttribute('data-scan')]; if (!it.scanned) { it.scanned = true; scanned++; sfx('beep'); if (scanned === items.length) { stage = 'pay'; } draw(); } return; }
    if (e.target.closest('[data-all]')) { items.forEach((i) => { i.scanned = true; }); scanned = items.length; auto = true; stage = 'pay'; sfx('beep'); draw(); return; }
    const dn = e.target.closest('[data-den]');
    if (dn) { change += +dn.getAttribute('data-den'); sfx('click'); draw(); return; }
    if (e.target.closest('[data-clear]')) { change = 0; draw(); return; }
    if (e.target.closest('[data-give]')) { if (change === due) finish(true, false); else { toast('⚠ ' + t('co_wrong_change'), 'bad'); sfx('error'); change = 0; auto = true; draw(); } return; }
    if (e.target.closest('[data-card]')) { finish(!auto, true); return; }
    if (e.target.closest('[data-skip]')) { finish(false, card); }
  });
  draw();
  return m;
}
export function servable(S, uid) { return !!manualHead(S, uid); }
void plain;
