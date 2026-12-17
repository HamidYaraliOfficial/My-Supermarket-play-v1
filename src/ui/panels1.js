// Panels: products, orders, shelves, warehouse, registers.
import { PRODUCTS, PRODUCT_BY_ID as P, CATEGORIES, CAT_BY_KEY } from '../data/products.js';
import { SUPPLIERS, EQUIP, WH_UNITS, VEHICLES } from '../data/catalog.js';
import { G } from '../sim/game.js';
import { suppliersFor, wholesale, sellPrice, refPrice, supplierByKey, effectivePrice, seasonDemand } from '../sim/market.js';
import { quote, placeOrder, startUnload, activeOrders, fleetCap } from '../sim/orders.js';
import { whQty, shelfQty, totalQty, productInventory, whCap, whUsage, slotQty, slotCap, canHold, lowStockList } from '../sim/inventory.js';
import * as A from '../sim/actions.js';
import { buyWhUnit, buyVehicle, sellVehicle } from '../sim/branches.js';
import { absMin, hour } from '../sim/state.js';
import { openModal, esc, num, coin, coinT, t, nm, pct, bar, toast, clock, plain, isFa, confirmBox } from './dom.js';
import { panel, S, pic, stp, fail, UI } from './panelkit.js';
import { sfx } from './audio.js';

const carts = {};
const cartOf = (sup) => carts[sup] || (carts[sup] = {});

function matchP(p, q) {
  if (!q) return true;
  q = q.toLowerCase();
  return p.fa.indexOf(q) >= 0 || p.en.toLowerCase().indexOf(q) >= 0 || p.id.toLowerCase().indexOf(q) >= 0;
}
function chips(cur, list, act) {
  return '<div class="chips">' + list.map((c) => '<button class="chip' + (c.k === cur ? ' on' : '') + '" data-act="' + act + '" data-a="' + c.k + '">' + (c.i || '') + ' ' + c.l + '</button>').join('') + '</div>';
}
const catChips = () => [{ k: '', l: t('all'), i: '🧺' }].concat(CATEGORIES.map((c) => ({ k: c.key, l: nm(c), i: c.icon })));
function bestSupplier(S, p) { const s = suppliersFor(S, p).sort((a, b) => wholesale(S, p, a) - wholesale(S, p, b)); return s[0] || null; }

// ====================== PRODUCTS ======================
export function openProducts(initial) {
  const st = panel({
    id: 'products', title: '🛍️ ' + t('m_products'), data: { q: '', cat: '', sort: 'name', lim: 60, ...(initial || {}) },
    render(tab, st) {
      const S = G.S, d = st.data;
      return '<div class="toolbar"><input class="inp" data-in="q" placeholder="🔍 ' + t('search') + '" value="' + esc(d.q) + '"><select class="inp" data-in="sort">' +
        ['name', 'price', 'profit', 'demand', 'stock', 'sold'].map((k) => '<option value="' + k + '"' + (d.sort === k ? ' selected' : '') + '>' + t('sort_' + k) + '</option>').join('') +
        '</select><button class="btn" data-act="custom">＋ ' + t('custom_product') + '</button></div>' + chips(d.cat, catChips(), 'cat') +
        '<div class="muted small">' + t('products_count', { n: num(PRODUCTS.length) }) + '</div><div id="plist">' + list(S, d) + '</div>';
    },
    acts: {
      cat: (a, el, st) => { st.data.cat = a; st.data.lim = 60; },
      more: (a, el, st) => { st.data.lim += 60; },
      pd: (a) => { openProductDetail(a); return false; },
      custom: () => { openCustomProduct(); return false; },
    },
    inputs: {
      q: (v, el, st) => { st.data.q = v; st.data.lim = 60; document.getElementById('plist').innerHTML = list(G.S, st.data); },
      sort: (v, el, st) => { st.data.sort = v; document.getElementById('plist').innerHTML = list(G.S, st.data); },
    },
  });
  function list(S, d) {
    let arr = PRODUCTS.filter((p) => (!d.cat || p.cat === d.cat) && matchP(p, d.q));
    const key = {
      name: (p) => nm(p), price: (p) => sellPrice(S, p.id), profit: (p) => -(sellPrice(S, p.id) - p.cost), demand: (p) => -p.demand * seasonDemand(S, p),
      stock: (p) => -totalQty(S, p.id), sold: (p) => -((S.pstats[p.id] || {}).sold || 0),
    }[d.sort];
    arr = arr.slice().sort((a, b) => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : 0; });
    const total = arr.length;
    arr = arr.slice(0, d.lim);
    let h = arr.map((p) => {
      const inv = totalQty(S, p.id), price = sellPrice(S, p.id), best = bestSupplier(S, p);
      const mg = (price - p.cost) / price;
      return '<div class="rw prod" data-act="pd" data-a="' + p.id + '">' + pic(p) + '<div class="grow"><b>' + esc(nm(p)) + '</b><small>' + nm(CAT_BY_KEY[p.cat]) + ' · ' + (best ? t('cost') + ' ' + num(wholesale(S, p, best)) : '—') + ' · ' + t('margin') + ' ' + pct(mg) +
        (p.life ? ' · ⏳' + plain(p.life) + t('d') : '') + (p.st === 'cold' ? ' ❄' : p.st === 'frozen' ? ' 🧊' : '') + (p.season ? ' · ' + t('season_' + p.season) : '') + '</small></div><div class="num">' + coin(price) + '<small>' + t('stock') + ': ' + num(inv) + '</small></div></div>';
    }).join('');
    if (!arr.length) h = '<p class="muted center">' + t('no_results') + '</p>';
    if (total > d.lim) h += '<button class="btn wide" data-act="more">' + t('show_more') + ' (' + num(total - d.lim) + ')</button>';
    return h;
  }
  return st;
}

export function openProductDetail(pid) {
  const p = P[pid];
  panel({
    id: 'pd', title: p.emoji + ' ' + esc(nm(p)), cls: 'mid', data: { sup: null },
    render(tab, st) {
      const S = G.S, inv = productInventory(S, pid), price = sellPrice(S, pid), ref = refPrice(S, p);
      const sups = suppliersFor(S, p);
      if (!st.data.sup && sups.length) st.data.sup = sups[0].key;
      const ps = S.pstats[pid] || { sold: 0, rev: 0, cogs: 0, spoiled: 0, missed: 0 };
      const mg = (price - p.cost * S.market.inflation) / price;
      const cart = cartOf(st.data.sup);
      return '<div class="grid2"><div><div class="kv"><span>ID</span><b>' + p.id + '</b></div>' +
        '<div class="kv"><span>' + t('category') + '</span><b>' + nm(CAT_BY_KEY[p.cat]) + '</b></div>' +
        '<div class="kv"><span>' + t('weight') + '</span><b>' + plain(p.weight) + ' kg</b></div>' +
        '<div class="kv"><span>' + t('pack') + '</span><b>' + num(p.pack) + '</b></div>' +
        '<div class="kv"><span>' + t('volume') + '</span><b>' + plain(p.volume.toFixed(2)) + ' L</b></div>' +
        '<div class="kv"><span>' + t('shelf_space') + '</span><b>' + plain(p.space) + '</b></div>' +
        '<div class="kv"><span>' + t('shelf_life') + '</span><b>' + (p.life ? plain(p.life) + ' ' + t('d') : t('no_expiry')) + '</b></div>' +
        '<div class="kv"><span>' + t('storage') + '</span><b>' + t('st_' + p.st) + ' (' + p.storage + ')</b></div>' +
        '<div class="kv"><span>' + t('temp_sens') + '</span><b>' + (p.temp ? t('yes') : t('no')) + '</b></div>' +
        '<div class="kv"><span>' + t('demand') + '</span><b>' + bar(p.demand * seasonDemand(S, p), 1.6) + '</b></div>' +
        '<div class="kv"><span>' + t('ship_cost') + '</span><b>' + coin(p.ship) + '</b></div></div>' +
        '<div><div class="kv"><span>' + t('ref_price') + '</span><b>' + coin(ref) + '</b></div>' +
        '<div class="kv"><span>' + t('my_price') + '</span><b>' + stp('pp', pid, price) + '</b></div>' +
        '<div class="kv"><span></span><b><button class="btn sm" data-act="pp" data-a="' + pid + '|-10">−10</button><button class="btn sm" data-act="pp" data-a="' + pid + '|10">+10</button><button class="btn sm" data-act="rp">' + t('reset') + '</button></b></div>' +
        '<div class="kv"><span>' + t('margin') + '</span><b class="' + (mg < 0.05 ? 'bad' : 'good') + '">' + pct(mg) + '</b></div>' +
        '<div class="kv"><span>' + t('min_stock') + '</span><b>' + stp('mn', pid, S.minStock[pid] || 0) + '</b></div>' +
        '<div class="kv"><span>' + t('in_wh') + ' / ' + t('on_shelf') + '</span><b>' + num(inv.wh) + '/' + num(inv.shelf) + '</b></div>' +
        '<div class="kv"><span>' + t('incoming') + '</span><b>' + num(inv.incoming) + '</b></div>' +
        '<div class="kv"><span>' + t('sold') + ' / ' + t('spoiled') + ' / ' + t('missed') + '</span><b>' + num(ps.sold) + '/' + num(ps.spoiled) + '/' + num(ps.missed) + '</b></div></div></div>' +
        '<h4>' + t('suppliers') + '</h4>' + sups.map((s) => '<div class="rw' + (st.data.sup === s.key ? ' sel' : '') + '" data-act="sup" data-a="' + s.key + '"><div class="grow"><b>' + esc(nm(s)) + '</b><small>' + t('min_order') + ' ' + num(s.min) + ' · ' + t('delivery') + ' ' + clock(s.prep + s.travel) + '</small></div><div class="num">' + coin(wholesale(S, p, s)) + '</div></div>').join('') +
        '<div class="row end gap"><span>' + t('qty') + '</span>' + stp('cq', pid, cart[pid] || 0) + '<button class="btn pri" data-act="cqq" data-a="' + pid + '">🛒 ' + t('add_to_order') + '</button></div>';
    },
    acts: {
      pp: (a) => { const [id, d] = a.split('|'); const S = G.S; const r = A.setPrice(S, id, sellPrice(S, id) + (+d)); if (r.ok) sfx('beep'); },
      rp: () => { A.resetPrice(G.S, pid); },
      mn: (a) => { const [id, d] = a.split('|'); const cur = G.S.minStock[id] || 0; A.setMinStock(G.S, id, Math.max(0, cur + (+d) * (cur >= 20 ? 5 : 2))); },
      sup: (a, el, st) => { st.data.sup = a; },
      cq: (a, el, st) => { const [id, d] = a.split('|'); const c = cartOf(st.data.sup); c[id] = Math.max(0, (c[id] || 0) + (+d) * 6); },
      cqq: (a, el, st) => { const c = cartOf(st.data.sup); if (!c[a]) c[a] = 6; toast('🛒 ' + t('added_to_order'), 'good'); },
    },
  });
}

export function openCustomProduct() {
  const m = openModal({ title: '＋ ' + t('custom_product'), cls: 'small' });
  m.body.innerHTML = '<div class="form"><label>' + t('name_fa') + '<input class="inp" id="cp_fa"></label><label>' + t('name_en') + '<input class="inp" id="cp_en"></label>' +
    '<label>' + t('category') + '<select class="inp" id="cp_cat">' + CATEGORIES.map((c) => '<option value="' + c.key + '">' + c.icon + ' ' + nm(c) + '</option>').join('') + '</select></label>' +
    '<label>' + t('ref_price') + '<input class="inp" id="cp_price" type="number" min="1" value="50"></label>' +
    '<label>' + t('storage') + '<select class="inp" id="cp_st"><option value="dry">' + t('st_dry') + '</option><option value="cold">' + t('st_cold') + '</option><option value="frozen">' + t('st_frozen') + '</option><option value="fresh">' + t('st_fresh') + '</option></select></label>' +
    '<label>' + t('shelf_life') + ' (' + t('d') + ')<input class="inp" id="cp_life" type="number" min="0" value="0"></label></div>' +
    '<div class="row end"><button class="btn" data-close>' + t('cancel') + '</button><button class="btn pri" id="cp_ok">' + t('add') + '</button></div>';
  m.body.querySelector('#cp_ok').onclick = () => {
    const v = (id) => m.body.querySelector('#' + id).value;
    const r = A.addCustomProduct(G.S, { fa: v('cp_fa').trim(), en: v('cp_en').trim(), cat: v('cp_cat'), price: +v('cp_price'), st: v('cp_st'), life: +v('cp_life') });
    if (!r.ok) return fail(r);
    toast('✔ ' + t('product_added'), 'good'); m.close();
  };
}

// ====================== ORDERS ======================
export function openOrders(supKey) {
  const stt = panel({
    id: 'orders', title: '🛒 ' + t('m_orders'), live: 1500, tabs: () => [{ k: 'new', l: t('new_order'), i: '🛒' }, { k: 'active', l: t('active_orders') + ' (' + num(activeOrders(G.S).length) + ')', i: '🚚' }, { k: 'hist', l: t('history'), i: '🧾' }],
    data: { sup: supKey || 'food', q: '', cat: '', low: false },
    render(tab, st) {
      const S = G.S;
      if (tab === 'new') return newTab(S, st);
      if (tab === 'active') return activeTab(S);
      return histTab(S);
    },
    acts: {
      sup: (a, el, st) => { st.data.sup = a; st.data.cat = ''; },
      cat: (a, el, st) => { st.data.cat = a; },
      q: (a, el, st) => { st.data.low = !st.data.low; },
      oq: (a, el, st) => { const [id, d] = a.split('|'); const c = cartOf(st.data.sup); const p = P[id]; const step = Math.abs(+d) >= 10 ? 10 : p.price > 150 ? 1 : 3; c[id] = Math.max(0, (c[id] || 0) + (+d > 0 ? step : -step)); if (!c[id]) delete c[id]; sfx('beep'); },
      clear: (a, el, st) => { carts[st.data.sup] = {}; },
      fill: (a, el, st) => { const S = G.S, c = cartOf(st.data.sup); const sup = supplierByKey(st.data.sup); for (const l of lowStockList(S)) { const p = P[l.pid]; if (sup.cats.indexOf(p.cat) >= 0) c[l.pid] = Math.max(c[l.pid] || 0, l.min * 2 - l.qty); } },
      place: (a, el, st) => {
        const items = Object.keys(cartOf(st.data.sup)).map((pid) => ({ pid, qty: cartOf(st.data.sup)[pid] }));
        const r = placeOrder(G.S, st.data.sup, items);
        if (!r.ok) { toast('⚠ ' + (r.q.errors[0] ? errText(r.q.errors[0]) : '?'), 'bad'); sfx('error'); return false; }
        carts[st.data.sup] = {}; toast('✔ ' + t('order_placed', { id: num(r.order.id) }), 'good'); sfx('cash'); st.tab = 'active';
      },
      unload: (a) => { if (UI.walkAndUse) UI.walkAndUse({ kind: 'dock', order: +a }); else startUnload(G.S, +a); return false; },
    },
    inputs: { q: (v, el, st) => { st.data.q = v; document.getElementById('olist').innerHTML = oList(G.S, st); } },
  });
  function oList(S, st) {
    const sup = supplierByKey(st.data.sup), cart = cartOf(st.data.sup);
    let arr = PRODUCTS.filter((p) => sup.cats.indexOf(p.cat) >= 0 && (!st.data.cat || p.cat === st.data.cat) && matchP(p, st.data.q));
    if (st.data.low) { const low = {}; for (const l of lowStockList(S)) low[l.pid] = 1; arr = arr.filter((p) => low[p.id]); }
    arr = arr.slice().sort((a, b) => (cart[b.id] ? 1 : 0) - (cart[a.id] ? 1 : 0) || a.id.localeCompare(b.id));
    return arr.slice(0, 70).map((p) => {
      const q = cart[p.id] || 0, u = wholesale(S, p, sup);
      return '<div class="rw prod' + (q ? ' sel' : '') + '">' + pic(p) + '<div class="grow"><b>' + esc(nm(p)) + '</b><small>' + coinT(u) + ' · ' + t('stock') + ' ' + num(totalQty(S, p.id)) + (S.minStock[p.id] ? ' / ' + t('min') + ' ' + num(S.minStock[p.id]) : '') + '</small></div>' +
        '<div class="qty"><button data-act="oq" data-a="' + p.id + '|-10">−10</button><button data-act="oq" data-a="' + p.id + '|-1">−</button><b>' + num(q) + '</b><button data-act="oq" data-a="' + p.id + '|1">+</button><button data-act="oq" data-a="' + p.id + '|10">+10</button></div></div>';
    }).join('') + (arr.length > 70 ? '<p class="muted center small">' + t('refine_search') + '</p>' : '') + (arr.length ? '' : '<p class="muted center">' + t('no_results') + '</p>');
  }
  function errText(e) { return t(e.k, e.p ? { n: num(e.p.n), name: e.p.name && P[e.p.name] ? nm(P[e.p.name]) : '' } : null); }
  function newTab(S, st) {
    const sups = SUPPLIERS.map((s) => ({ k: s.key, l: nm(s) + ((s.lvl || 1) > S.level ? ' 🔒' + plain(s.lvl) : ''), i: '' }));
    const sup = supplierByKey(st.data.sup), cart = cartOf(st.data.sup);
    if ((sup.lvl || 1) > S.level) return chips(st.data.sup, sups, 'sup') + '<p class="muted center">🔒 ' + t('supplier_locked', { n: plain(sup.lvl) }) + '</p>';
    const items = Object.keys(cart).map((pid) => ({ pid, qty: cart[pid] }));
    const q = items.length ? quote(S, st.data.sup, items) : null;
    const cats = sup.cats.map((k) => ({ k, l: nm(CAT_BY_KEY[k]), i: CAT_BY_KEY[k].icon }));
    const lowN = lowStockList(S).length;
    return chips(st.data.sup, sups.filter((s) => true), 'sup') +
      '<div class="sinfo">' + [['💵', t('min_order'), coinT(sup.min)], ['🚚', t('delivery'), clock(sup.prep + sup.travel)], ['⭐', t('quality'), pct(sup.quality)], ['🤝', t('reliability'), pct(sup.rel)], ['📦', t('max_per_item'), num(sup.limit)]].map((x) => '<span>' + x[0] + ' ' + x[1] + ': <b>' + x[2] + '</b></span>').join('') +
      '<span>🏷️ ' + t('bulk_disc') + ': <b>' + sup.bulk.map((b) => num(b[0]) + '→' + pct(b[1])).join(' · ') + '</b></span></div>' +
      '<div class="toolbar"><input class="inp" data-in="q" placeholder="🔍 ' + t('search') + '" value="' + esc(st.data.q) + '">' +
      '<button class="btn' + (st.data.low ? ' pri' : '') + '" data-act="q">⚠ ' + t('low_stock') + ' (' + num(lowN) + ')</button><button class="btn" data-act="fill">' + t('fill_min') + '</button></div>' +
      chips(st.data.cat, [{ k: '', l: t('all') }].concat(cats), 'cat') + '<div id="olist">' + oList(S, st) + '</div>' + cartBar(S, q, items);
  }
  function cartBar(S, q, items) {
    if (!q) return '<div class="cartbar muted">🛒 ' + t('cart_empty') + '</div>';
    return '<div class="cartbar"><div><b>' + num(items.length) + '</b> ' + t('items') + ' · ' + t('subtotal') + ' ' + coinT(q.sub) + (q.discount ? ' · ' + t('bulk_disc') + ' −' + coinT(q.discount) : '') + (q.rewardDisc ? ' · ' + t('reward') + ' −' + coinT(q.rewardDisc) : '') + ' · ' + t('shipping') + ' ' + coinT(q.ship) +
      '<br><b class="big">' + t('total') + ': ' + coinT(q.total) + '</b> <small>' + t('truck_load') + ' ' + num(Math.round(q.totalVol)) + '/' + num(Math.round(q.truck)) + (q.ownFleet ? ' · 🚛 ' + t('own_fleet') : '') + '</small>' +
      (q.errors.length ? '<div class="errs">' + q.errors.map((e) => '⚠ ' + errText(e)).join('<br>') + '</div>' : '') + '</div><div class="col"><button class="btn pri" data-act="place"' + (q.ok ? '' : ' disabled') + '>' + t('place_order') + '</button><button class="btn sm" data-act="clear">' + t('clear') + '</button></div></div>';
  }
  function activeTab(S) {
    const list = activeOrders(S), now = absMin(S);
    if (!list.length) return '<p class="muted center">' + t('no_active_orders') + '</p>';
    return list.map((o) => {
      const sup = supplierByKey(o.sup);
      const stages = ['prep', 'transit', 'arrived', 'unloading'];
      const si = stages.indexOf(o.status);
      const eta = o.status === 'prep' ? o.readyAt - now : o.status === 'transit' ? o.eta - now : 0;
      return '<div class="card"><div class="rw"><div class="grow"><b>#' + num(o.id) + ' · ' + esc(nm(sup)) + '</b><small>' + num(o.items.length) + ' ' + t('items') + ' · ' + coinT(o.total) + (o.auto ? ' · 🤖' : '') + '</small></div>' +
        '<div class="num">' + (eta > 0 ? '⏱ ' + clock(eta) : '') + '</div></div><div class="steps">' + stages.map((k, i) => '<span class="step' + (i <= si ? ' on' : '') + '">' + t('os_' + k) + '</span>').join('') + '</div>' +
        (o.status === 'unloading' ? bar(o.unload, 1, 'ok') : '') +
        (o.status === 'arrived' || o.status === 'unloading' ? '<button class="btn pri" data-act="unload" data-a="' + o.id + '">📦 ' + t('unload') + '</button>' : '') +
        '<details><summary>' + t('order_items') + '</summary>' + o.items.map((i) => '<div class="kv"><span>' + (P[i.pid] ? P[i.pid].emoji + ' ' + esc(nm(P[i.pid])) : i.pid) + '</span><b>×' + num(i.qty) + '</b></div>').join('') + '</details></div>';
    }).join('');
  }
  function histTab(S) {
    const list = S.orders.filter((o) => o.status === 'done').slice().reverse();
    if (!list.length) return '<p class="muted center">' + t('no_history') + '</p>';
    return list.map((o) => '<div class="rw"><div class="grow"><b>#' + num(o.id) + ' · ' + esc(nm(supplierByKey(o.sup))) + '</b><small>' + num(o.items.reduce((a, i) => a + i.qty, 0)) + ' ' + t('units') + '</small></div><div class="num">' + coin(o.total) + '</div></div>').join('');
  }
  return stt;
}

// ====================== SHELVES ======================
export function openShelves(focusUid) {
  const stt = panel({
    id: 'shelves', title: '🗄️ ' + t('m_shelves'), data: { open: focusUid || null }, live: 2500,
    render(tab, st) {
      const S = G.S;
      const eqs = S.store.eq.filter((e) => e.slots);
      let h = '<div class="toolbar"><button class="btn pri" data-act="all">⚡ ' + t('restock_all') + '</button><button class="btn" data-act="tags">🏷 ' + t('toggle_tags') + '</button></div>';
      if (!eqs.length) return h + '<p class="muted center">' + t('no_shelves') + '</p>';
      eqs.forEach((e, ei) => {
        const d = EQUIP[e.type];
        const used = e.slots.filter((s) => s.pid).length;
        const open = st.data.open === e.uid || (!st.data.open && eqs.length <= 3);
        h += '<div class="card' + (st.data.open === e.uid ? ' hl' : '') + '"><div class="rw" data-act="tog" data-a="' + e.uid + '"><b>' + esc(nm(d)) + ' #' + num(ei + 1) + '</b><small class="grow">' + t('st_' + d.st) + ' · ' + num(used) + '/' + num(e.slots.length) + '</small><span>' + (open ? '▾' : '▸') + '</span></div>';
        if (open) {
          h += '<div class="slots">' + e.slots.map((s, i) => {
            if (!s.pid) return '<button class="slot empty" data-act="slot" data-a="' + e.uid + '|' + i + '">＋<small>' + t('empty') + '</small></button>';
            const p = P[s.pid], q = slotQty(s), cap = slotCap(e, s);
            return '<button class="slot' + (q === 0 ? ' out' : q < cap * 0.3 ? ' low' : '') + '" data-act="slot" data-a="' + e.uid + '|' + i + '"><span class="pic" style="background:' + esc(p.color) + '55">' + p.emoji + '</span><b>' + num(q) + '/' + num(cap) + '</b><small>' + coinT(effectivePrice(S, s.pid, s).price) + (s.disc ? ' −' + pct(s.disc) : '') + '</small>' + bar(s.tidy, 1, s.tidy < 0.6 ? 'warn' : '') + '</button>';
          }).join('') + '</div>';
        }
        h += '</div>';
      });
      return h;
    },
    acts: {
      tog: (a, el, st) => { st.data.open = st.data.open === a ? '__none' : a; },
      all: () => { const r = A.restockEverything(G.S); toast('📦 ' + t('moved_n', { n: num(r.n) }), r.n ? 'good' : 'info'); sfx('build'); },
      tags: () => { if (UI.world) { UI.world.setTags(!UI.world.tags); } return false; },
      slot: (a) => { const [uid, i] = a.split('|'); openSlotEditor(uid, +i); return false; },
    },
  });
  return stt;
}

export function openSlotEditor(uid, si) {
  const S0 = G.S;
  const eq = S0.store.eq.find((e) => e.uid === uid);
  if (!eq) return;
  panel({
    id: 'slot', title: '🧺 ' + t('slot_editor'), cls: 'mid', data: { q: '', pick: false, qty: 0 },
    render(tab, st) {
      const S = G.S, e = S.store.eq.find((x) => x.uid === uid);
      if (!e) return '';
      const s = e.slots[si], d = EQUIP[e.type];
      if (!s.pid || st.data.pick) {
        const cand = PRODUCTS.filter((p) => canHold(d.st, p) && matchP(p, st.data.q)).sort((a, b) => whQty(S, b.id) - whQty(S, a.id) || (b.demand - a.demand)).slice(0, 60);
        return '<div class="toolbar"><input class="inp" data-in="q" placeholder="🔍 ' + t('search') + '" value="' + esc(st.data.q) + '"></div><p class="muted small">' + t('pick_hint') + ' (' + t('st_' + d.st) + ')</p><div id="clist">' + clist(S, cand) + '</div>';
      }
      const p = P[s.pid], q = slotQty(s), cap = slotCap(e, s), w = whQty(S, s.pid);
      const ep = effectivePrice(S, s.pid, s);
      return '<div class="rw">' + pic(p) + '<div class="grow"><b>' + esc(nm(p)) + '</b><small>' + t('on_shelf') + ': ' + num(q) + '/' + num(cap) + ' · ' + t('in_wh') + ': ' + num(w) + '</small></div></div>' + bar(q, cap) +
        '<div class="kv"><span>' + t('sell_price') + '</span><b>' + stp('sp', s.pid, sellPrice(S, s.pid)) + '</b></div>' +
        '<div class="kv"><span>' + t('discount') + '</span><b>' + stp('sd', '0', s.disc * 100, pct(s.disc)) + '</b></div>' +
        '<div class="kv"><span>' + t('tidiness') + '</span><b>' + bar(s.tidy, 1, s.tidy < 0.6 ? 'warn' : '') + '</b></div>' +
        '<div class="kv"><span>' + t('final_price') + '</span><b>' + coin(ep.price) + '</b></div>' +
        '<div class="row wrap gap"><button class="btn pri" data-act="fill"' + (w ? '' : ' disabled') + '>⬆ ' + t('fill_from_wh') + '</button><button class="btn" data-act="half"' + (w ? '' : ' disabled') + '>½</button><button class="btn" data-act="back"' + (q ? '' : ' disabled') + '>⬇ ' + t('to_warehouse') + '</button><button class="btn" data-act="tidy">🧹 ' + t('tidy') + '</button><button class="btn" data-act="change">🔁 ' + t('change_product') + '</button><button class="btn bad" data-act="clear">✕ ' + t('clear') + '</button></div>';
    },
    acts: {
      pick: (a, el, st) => { const r = A.assignSlot(G.S, uid, si, a); if (!r.ok) return fail(r); st.data.pick = false; sfx('build'); if (r.n === 0 && !whQty(G.S, a)) toast('ℹ ' + t('no_wh_stock'), 'info'); },
      fill: () => { const e = G.S.store.eq.find((x) => x.uid === uid); A.stockMore(G.S, uid, si); sfx('build'); void e; },
      half: () => { const e = G.S.store.eq.find((x) => x.uid === uid), s = e.slots[si]; A.stockMore(G.S, uid, si, Math.ceil(slotCap(e, s) / 2)); },
      back: () => { A.emptySlotToWh(G.S, uid, si); },
      tidy: () => { A.tidySlot(G.S, uid, si); sfx('mop'); },
      change: (a, el, st) => { st.data.pick = true; },
      clear: (a, el, st) => { A.removeFromSlot(G.S, uid, si); },
      sp: (a) => { const [id, d] = a.split('|'); A.setPrice(G.S, id, sellPrice(G.S, id) + (+d)); },
      sd: (a) => { const [, d] = a.split('|'); const e = G.S.store.eq.find((x) => x.uid === uid); A.setSlotDiscount(G.S, uid, si, e.slots[si].disc + (+d) * 0.05); },
    },
    inputs: { q: (v, el, st) => { st.data.q = v; const S = G.S, e = S.store.eq.find((x) => x.uid === uid), d = EQUIP[e.type]; document.getElementById('clist').innerHTML = clist(S, PRODUCTS.filter((p) => canHold(d.st, p) && matchP(p, v)).sort((a, b) => whQty(S, b.id) - whQty(S, a.id)).slice(0, 60)); } },
  });
  function clist(S, cand) { return cand.map((p) => '<div class="rw prod" data-act="pick" data-a="' + p.id + '">' + pic(p) + '<div class="grow"><b>' + esc(nm(p)) + '</b><small>' + t('in_wh') + ': ' + num(whQty(S, p.id)) + ' · ' + coinT(sellPrice(S, p.id)) + '</small></div></div>').join('') || '<p class="muted center">' + t('no_results') + '</p>'; }
}

// ====================== WAREHOUSE ======================
export function openWarehouse(tab) {
  const stt = panel({
    id: 'wh', title: '📦 ' + t('m_warehouse'), live: 2500, tab: tab || 'inv',
    tabs: [{ k: 'inv', l: t('inventory'), i: '📋' }, { k: 'cap', l: t('capacity'), i: '🏗️' }, { k: 'fleet', l: t('fleet'), i: '🚚' }],
    data: { f: 'all', q: '' },
    render(tab, st) {
      const S = G.S;
      if (tab === 'cap') return capTab(S);
      if (tab === 'fleet') return fleetTab(S);
      return '<div class="toolbar"><input class="inp" data-in="q" placeholder="🔍 ' + t('search') + '" value="' + esc(st.data.q) + '"><button class="btn" data-act="disc">🗑 ' + t('discard_expired') + '</button></div>' +
        chips(st.data.f, [{ k: 'all', l: t('all') }, { k: 'low', l: '⚠ ' + t('low_stock') }, { k: 'near', l: '⏳ ' + t('near_expiry') }, { k: 'noshelf', l: t('not_on_shelf') }], 'f') +
        '<div id="whlist">' + whRows(S, st) + '</div>';
    },
    acts: {
      f: (a, el, st) => { st.data.f = a; },
      mn: (a) => { const [id, d] = a.split('|'); const cur = G.S.minStock[id] || 0; A.setMinStock(G.S, id, Math.max(0, cur + (+d) * 5)); },
      disc: () => { const r = A.discardExpired(G.S); toast('🗑 ' + t('discarded_n', { n: num(r.n) }), r.n ? 'good' : 'info'); },
      buy: (a) => { const S = G.S, u = WH_UNITS[a]; if (u.lvl > S.store.level + 1) return fail({ r: 'level' }); if (S.money < u.cost) return fail({ r: 'money' }); buyWhUnit(S, a); sfx('build'); },
      vbuy: (a) => { const r = buyVehicle(G.S, a); if (!r) return fail({ r: G.S.level < VEHICLES[a].lvl ? 'level' : 'money' }); sfx('build'); },
      vsell: (a) => { sellVehicle(G.S, a); },
    },
    inputs: { q: (v, el, st) => { st.data.q = v; const e = document.getElementById('whlist'); if (e) e.innerHTML = whRows(G.S, st); } },
  });
  function whRows(S, st) {
    const pids = new Set(Object.keys(S.wh));
    for (const e of S.store.eq) if (e.slots) for (const sl of e.slots) if (sl.pid) pids.add(sl.pid);
    for (const k in S.minStock) pids.add(k);
    let rows = [...pids].map((pid) => ({ pid, p: P[pid], inv: productInventory(S, pid) })).filter((r) => r.p);
    const F = st.data.f;
    if (F === 'low') rows = rows.filter((r) => r.inv.min && r.inv.total < r.inv.min);
    if (F === 'near') rows = rows.filter((r) => r.inv.near > 0);
    if (F === 'noshelf') rows = rows.filter((r) => r.inv.wh > 0 && r.inv.shelf === 0);
    if (st.data.q) rows = rows.filter((r) => matchP(r.p, st.data.q));
    rows.sort((a, b) => b.inv.total - a.inv.total);
    const sum = rows.reduce((a, r) => a + r.inv.total * r.p.cost, 0);
    return '<div class="muted small">' + t('stock_value') + ': ' + coinT(sum) + '</div><div class="tbl hdr"><span class="grow">' + t('product') + '</span><span>' + t('in_wh') + '</span><span>' + t('on_shelf') + '</span><span>⏳</span><span>' + t('sold') + '</span><span>' + t('min') + '</span></div>' +
      rows.map((r) => '<div class="tbl' + (r.inv.min && r.inv.total < r.inv.min ? ' lowrow' : '') + '"><span class="grow">' + r.p.emoji + ' ' + esc(nm(r.p)) + '</span><span>' + num(r.inv.wh) + '</span><span>' + num(r.inv.shelf) + '</span><span class="' + (r.inv.near ? 'bad' : '') + '">' + num(r.inv.near) + '</span><span>' + num(r.inv.sold) + '</span><span>' + stp('mn', r.pid, r.inv.min) + '</span></div>').join('') + (rows.length ? '' : '<p class="muted center">' + t('no_results') + '</p>');
  }
  function capTab(S) {
    const c = whCap(S), u = whUsage(S);
    const b = (lbl, cu, cc) => '<div class="kv"><span>' + lbl + '</span><b>' + num(Math.round(cu)) + '/' + num(cc) + '</b></div>' + bar(cu, cc, cu > cc ? 'bad' : cu > cc * 0.85 ? 'warn' : '');
    return b('📦 ' + t('cap_dry'), u.dry, c.dry) + b('❄ ' + t('cap_cold'), u.cold, c.cold) + b('🧊 ' + t('cap_frozen'), u.frozen, c.frozen) +
      '<div class="kv"><span>🚚 ' + t('truck_cap') + '</span><b>' + num(c.truck + fleetCap(S).cap) + '</b></div><div class="kv"><span>⬇ ' + t('unload_speed') + '</span><b>×' + plain(c.unload.toFixed(1)) + '</b></div><h4>' + t('upgrades') + '</h4>' +
      Object.keys(WH_UNITS).map((k) => { const x = WH_UNITS[k], n = S.store.wh[k] || 0; const lock = x.lvl > S.store.level + 1;
        return '<div class="rw"><div class="grow"><b>' + esc(nm(x)) + '</b><small>' + [x.dry ? '+' + x.dry + ' ' + t('cap_dry') : '', x.cold ? '+' + x.cold + ' ' + t('cap_cold') : '', x.frozen ? '+' + x.frozen + ' ' + t('cap_frozen') : '', x.truck ? '+' + x.truck + ' ' + t('truck_cap') : '', x.unload ? '+' + x.unload + ' ' + t('unload_speed') : ''].filter(Boolean).map(plain).join(' · ') + ' · ' + t('owned') + ' ' + num(n) + '</small></div><button class="btn pri sm" data-act="buy" data-a="' + k + '"' + (lock ? ' disabled' : '') + '>' + (lock ? '🔒' : coinT(x.cost)) + '</button></div>'; }).join('');
  }
  function fleetTab(S) {
    const fc = fleetCap(S);
    return '<div class="kv"><span>' + t('fleet_cap') + '</span><b>' + num(fc.cap) + '</b></div><p class="muted small">' + t('fleet_hint') + '</p>' +
      (S.fleet.length ? '<h4>' + t('owned') + '</h4>' + S.fleet.map((v) => { const d = VEHICLES[v.type]; return '<div class="rw"><div class="grow"><b>🚚 ' + esc(nm(d)) + '</b><small>' + t('capacity') + ' ' + num(d.cap) + ' · ' + t('upkeep') + ' ' + coinT(d.upkeep) + '/' + t('d') + '</small></div><button class="btn sm" data-act="vsell" data-a="' + v.id + '">' + t('sell') + '</button></div>'; }).join('') : '') +
      '<h4>' + t('buy_vehicle') + '</h4>' + Object.keys(VEHICLES).map((k) => { const d = VEHICLES[k], lock = d.lvl > S.level; return '<div class="rw"><div class="grow"><b>🚚 ' + esc(nm(d)) + (d.cold ? ' ❄' : '') + '</b><small>' + t('capacity') + ' ' + num(d.cap) + ' · ' + t('upkeep') + ' ' + coinT(d.upkeep) + '/' + t('d') + ' · ' + t('plevel') + ' ' + plain(d.lvl) + '</small></div><button class="btn pri sm" data-act="vbuy" data-a="' + k + '"' + (lock ? ' disabled' : '') + '>' + (lock ? '🔒' : coinT(d.cost)) + '</button></div>'; }).join('');
  }
  return stt;
}

// ====================== REGISTERS ======================
export function openRegisters() {
  return panel({
    id: 'reg', title: '🧾 ' + t('m_registers'), live: 1500,
    render() {
      const S = G.S, regs = S.store.eq.filter((e) => EQUIP[e.type].cat === 'checkout');
      const q = S._q || {};
      return '<div class="toolbar"><label class="chk"><input type="checkbox" data-in="auto" ' + (S.settings.autoCheckout !== false ? 'checked' : '') + '> ' + t('auto_checkout') + '</label><button class="btn pri" data-act="buy">＋ ' + t('buy_register') + '</button></div><p class="muted small">' + t('register_hint') + '</p>' +
        regs.map((e, i) => { const d = EQUIP[e.type], c = e.cashier && S.staff.find((s) => s.id === e.cashier); const ql = (q[e.uid] || []).length;
          return '<div class="card"><div class="rw"><div class="grow"><b>' + esc(nm(d)) + ' #' + num(i + 1) + '</b><small>⚡ ' + t('speed') + ' ' + plain(d.speed) + (d.self ? ' · ' + t('self_service') : '') + ' · ' + t('queue') + ': <b>' + num(ql) + '</b></small></div><div>' + (d.self ? '🤖' : c ? '🧑‍💼 ' + esc(nm(c)) : '🧍 ' + t('you')) + '</div></div></div>'; }).join('') +
        '<p class="muted small">' + t('cashier_hint') + '</p>';
    },
    acts: { buy: () => { UI.startBuild && UI.startBuild('checkout'); return false; } },
    inputs: { auto: (v, el) => { G.S.settings.autoCheckout = el.checked; } },
  });
}
void hour; void confirmBox; void isFa; void CATEGORIES;
