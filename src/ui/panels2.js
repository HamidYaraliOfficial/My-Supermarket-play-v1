// Panels: staff, decor, expansion, marketing, finance, map & branches.
import { STAFF_ROLES, SHIFTS, FLOORS, WALLS, EQUIP, MARKETING, CAMPAIGNS, STORE_LEVELS, DISTRICTS, BRANCH_SIZES, PRICE_MODES, SEASONS, VEHICLES } from '../data/catalog.js';
import { CAT_BY_KEY } from '../data/products.js';
import { G } from '../sim/game.js';
import { PRODUCT_BY_ID as P } from '../data/products.js';
import { absDay, season, seasonIdx } from '../sim/state.js';
import { hire, fire, train, promote, setSalary, trainCost, expectedSalary, refreshCandidates, postJobAd } from '../sim/staff.js';
import { canRun, run, activeList } from '../sim/marketing.js';
import { report, EXPENSE_KEYS, productAnalysis, missedDemand } from '../sim/economy.js';
import { priceIndex, marketShare, cityRanking, competitorAttr, variety, districtByKey } from '../sim/market.js';
import * as B from '../sim/branches.js';
import * as A from '../sim/actions.js';
import { num, coin, coinT, t, nm, pct, bar, toast, clock, plain, esc, confirmBox, gem } from './dom.js';
import { panel, pic, stp, fail, UI } from './panelkit.js';
import { sfx } from './audio.js';

const stars = (n) => '<span class="stars">' + '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i></span>';
const chipsH = (cur, list, act) => '<div class="chips">' + list.map((c) => '<button class="chip' + (c.k === cur ? ' on' : '') + '" data-act="' + act + '" data-a="' + c.k + '">' + (c.i || '') + ' ' + c.l + '</button>').join('') + '</div>';
const kv = (a, b) => '<div class="kv"><span>' + a + '</span><b>' + b + '</b></div>';
const netOf = (L) => L.revenue + L.bonus - EXPENSE_KEYS.reduce((a, k) => a + (L[k] || 0), 0);
const sgn = (v) => '<span class="' + (v >= 0 ? 'good' : 'bad') + '">' + (v >= 0 ? '+' : '−') + num(Math.abs(Math.round(v))) + ' 🪙</span>';

// ====================== STAFF ======================
export function openStaff(tab) {
  const S0 = G.S;
  if (!S0.candidates.length || S0.candDay !== S0.day) refreshCandidates(S0);
  return panel({
    id: 'staff', title: '👥 ' + t('m_staff'), tab: tab || 'team', live: 2500,
    tabs: () => [{ k: 'team', l: t('team') + ' (' + num(G.S.staff.length) + ')', i: '🧑‍🤝‍🧑' }, { k: 'hire', l: t('hire'), i: '📋' }],
    data: { role: '', offer: {}, shift: {} },
    render(tab, st) {
      const S = G.S;
      if (tab === 'hire') {
        const roles = Object.keys(STAFF_ROLES).filter((r) => STAFF_ROLES[r].lvl <= S.level);
        const list = S.candidates.filter((c) => !st.data.role || c.role === st.data.role);
        return '<div class="toolbar"><button class="btn" data-act="refresh">🔄 ' + t('new_candidates') + '</button><button class="btn pri" data-act="ad">📢 ' + t('job_ad') + ' (80 🪙)</button></div>' +
          '<p class="muted small">' + t('hire_hint') + '</p>' + chipsH(st.data.role, [{ k: '', l: t('all') }].concat(roles.map((r) => ({ k: r, l: nm(STAFF_ROLES[r]) }))), 'role') +
          (list.length ? list.map((c) => {
            const exp = expectedSalary(c.role, c.skill), off = st.data.offer[c.id] || c.salary, sh = st.data.shift[c.id] || 'full';
            return '<div class="card"><div class="rw"><span class="pic" style="background:' + STAFF_ROLES[c.role].color + '44">🧑</span><div class="grow"><b>' + esc(nm(c)) + '</b> <small>(' + plain(c.age) + ')</small><small>' + esc(nm(STAFF_ROLES[c.role])) + ' · ' + stars(c.skill) + ' · ' + t('exp') + ' ' + plain(c.exp) + t('y') + '</small></div></div>' +
              '<div class="mini">' + [['⚡', t('speed'), c.speed], ['🎯', t('accuracy'), c.acc], ['🤝', t('responsibility'), c.resp]].map((x) => '<span>' + x[0] + ' ' + x[1] + ' <b>' + pct(x[2]) + '</b></span>').join('') + '</div>' +
              '<div class="row gap wrap"><span>' + t('salary') + ' / ' + t('d') + ':</span>' + stp('off', c.id, off) + '<small class="muted">' + t('market_wage') + ' ' + coinT(exp) + '</small>' +
              '<select class="inp sm" data-in="sh" data-c="' + c.id + '">' + Object.keys(SHIFTS).map((k) => '<option value="' + k + '"' + (sh === k ? ' selected' : '') + '>' + nm(SHIFTS[k]) + '</option>').join('') + '</select>' +
              '<button class="btn pri" data-act="hire" data-a="' + c.id + '">✔ ' + t('hire_btn') + '</button></div></div>';
          }).join('') : '<p class="muted center">' + t('no_candidates') + '</p>');
      }
      if (!S.staff.length) return '<p class="muted center">' + t('no_staff') + '</p>';
      return '<div class="muted small">' + t('wages_day') + ': <b>' + coinT(S.staff.reduce((a, s) => a + s.salary, 0)) + '</b></div>' + S.staff.map((s) => {
        const def = STAFF_ROLES[s.role];
        return '<div class="card"><div class="rw"><span class="pic" style="background:' + def.color + '55">🧑</span><div class="grow"><b>' + esc(nm(s)) + '</b><small>' + esc(nm(def)) + ' · ' + stars(s.skill) + (s.title ? ' · ⭐' + plain(s.title) : '') + (s._task ? ' · ' + t('task_' + s._task) : '') + (s._onShift ? '' : ' · 💤') + '</small></div></div>' +
          '<div class="mini"><span>😊 ' + t('satisfaction') + bar(s.sat, 100, s.sat < 40 ? 'bad' : '') + '</span><span>🔋 ' + t('energy') + bar(s.energy, 100, s.energy < 25 ? 'warn' : '') + '</span></div>' +
          '<div class="row gap wrap"><span>' + t('salary') + ':</span>' + stp('sal', s.id, s.salary) + '<select class="inp sm" data-in="shift" data-c="' + s.id + '">' + Object.keys(SHIFTS).map((k) => '<option value="' + k + '"' + (s.shift === k ? ' selected' : '') + '>' + nm(SHIFTS[k]) + '</option>').join('') + '</select>' +
          '<button class="btn sm" data-act="train" data-a="' + s.id + '"' + (s.skill >= 5 ? ' disabled' : '') + '>🎓 ' + t('train') + ' ' + coinT(trainCost(s)) + '</button><button class="btn sm" data-act="promote" data-a="' + s.id + '">⬆ ' + t('promote') + '</button><button class="btn sm bad" data-act="fire" data-a="' + s.id + '">✕ ' + t('fire') + '</button></div></div>';
      }).join('');
    },
    acts: {
      role: (a, el, st) => { st.data.role = a; },
      refresh: () => { refreshCandidates(G.S); },
      ad: () => { const r = postJobAd(G.S, null); if (!r) return fail({ r: 'money' }); },
      off: (a, el, st) => { const [id, d] = a.split('|'); const c = G.S.candidates.find((x) => x.id === id); st.data.offer[id] = Math.max(20, (st.data.offer[id] || c.salary) + (+d) * 5); },
      hire: (a, el, st) => { const c = G.S.candidates.find((x) => x.id === a); if (!c) return false; const offer = st.data.offer[a] || c.salary; const exp = expectedSalary(c.role, c.skill); if (offer < exp * 0.8) { toast('⚠ ' + t('offer_low'), 'bad'); sfx('error'); return false; } if (G.S.money < offer) return fail({ r: 'money' }); const h = hire(G.S, a, offer, st.data.shift[a] || 'full'); if (h) { toast('✔ ' + t('hired', { n: nm(h) }), 'good'); sfx('cash'); } },
      sal: (a) => { const [id, d] = a.split('|'); const s = G.S.staff.find((x) => x.id === id); setSalary(G.S, id, s.salary + (+d) * 5); },
      train: (a) => { if (!train(G.S, a)) return fail({ r: 'money' }); sfx('levelup'); },
      promote: (a) => { promote(G.S, a); toast('⭐ ' + t('promoted'), 'good'); },
      fire: (a, el, st) => { confirmBox(t('confirm_fire'), () => { fire(G.S, a); st.draw(); if (UI.refresh) UI.refresh(); }); return false; },
    },
    inputs: {
      sh: (v, el, st) => { st.data.shift[el.getAttribute('data-c')] = v; },
      shift: (v, el) => { const s = G.S.staff.find((x) => x.id === el.getAttribute('data-c')); if (s) s.shift = v; },
    },
  });
}

// ====================== DECOR ======================
export function openDecor(tab) {
  return panel({
    id: 'decor', title: '🎨 ' + t('m_decor'), tab: tab || 'floor',
    tabs: [{ k: 'floor', l: t('floors'), i: '🟫' }, { k: 'wall', l: t('walls'), i: '🧱' }, { k: 'items', l: t('my_items'), i: '🎁' }],
    render(tab) {
      const S = G.S;
      if (tab === 'items') {
        const keys = Object.keys(S.owned.items).filter((k) => S.owned.items[k] > 0 && EQUIP[k]);
        if (!keys.length) return '<p class="muted center">' + t('no_items') + '</p>';
        return keys.map((k) => '<div class="rw"><div class="grow"><b>' + esc(nm(EQUIP[k])) + '</b><small>×' + num(S.owned.items[k]) + '</small></div><button class="btn pri sm" data-act="place" data-a="' + k + '">' + t('place') + '</button></div>').join('');
      }
      const list = tab === 'floor' ? FLOORS : WALLS, cur = tab === 'floor' ? S.store.floor : S.store.wall, owned = tab === 'floor' ? S.owned.floors : S.owned.walls;
      return '<div class="swgrid">' + list.map((f) => {
        const own = !!owned[f.key];
        return '<div class="sw' + (cur === f.key ? ' on' : '') + '"><div class="swc" style="background:linear-gradient(135deg,' + f.color + ' 50%,' + (f.alt || f.color) + ' 50%)"></div><b>' + esc(nm(f)) + '</b>' +
          (own ? '<button class="btn sm' + (cur === f.key ? '' : ' pri') + '" data-act="use" data-a="' + f.key + '"' + (cur === f.key ? ' disabled' : '') + '>' + (cur === f.key ? '✔ ' + t('in_use') : t('apply')) + '</button>' :
            '<button class="btn sm pri" data-act="use" data-a="' + f.key + '">' + coinT(f.cost) + '</button>' + (f.gems ? '<button class="btn sm" data-act="usegem" data-a="' + f.key + '">' + f.gems + ' 💎</button>' : '')) + '</div>';
      }).join('') + '</div>';
    },
    acts: {
      use: (a, el, st) => { const r = st.tab === 'floor' ? A.buyFloor(G.S, a, false) : A.buyWall(G.S, a, false); if (!r.ok) return fail(r); sfx('build'); },
      usegem: (a, el, st) => { const r = st.tab === 'floor' ? A.buyFloor(G.S, a, true) : A.buyWall(G.S, a, true); if (!r.ok) return fail(r); sfx('build'); },
      place: (a) => { if (UI.closeAllPanels) UI.closeAllPanels(); if (UI.startBuild) UI.startBuild(a); return false; },
    },
  });
}

// ====================== EXPANSION ======================
export function openExpansion() {
  return panel({
    id: 'expand', title: '🏗️ ' + t('m_expand'), cls: 'mid', live: 3000,
    render() {
      const S = G.S, cur = STORE_LEVELS[S.store.level - 1], n = B.nextLevel(S), c = B.canExpand(S);
      let h = '<div class="card"><b>' + t('current_store') + ': ' + esc(nm(cur)) + '</b><div class="muted">' + plain(cur.W) + '×' + plain(cur.D) + ' m · ' + t('level') + ' ' + plain(cur.lvl) + '</div></div>';
      if (!n) return h + '<p class="center good">🏆 ' + t('max_level') + '</p>' + parking(S);
      const ok = (v) => (v ? '✅' : '❌');
      h += '<div class="card"><b>' + t('next_store') + ': ' + esc(nm(n)) + '</b><div class="muted">' + plain(n.W) + '×' + plain(n.D) + ' m' + (n.parking ? ' · 🅿️' : '') + '</div>' +
        kv(ok(S.level >= n.plvl) + ' ' + t('player_level'), plain(n.plvl) + ' (' + t('you') + ': ' + plain(S.level) + ')') +
        kv(ok(S.reputation >= n.rep) + ' ' + t('reputation'), plain(n.rep) + ' (' + t('you') + ': ' + plain(Math.round(S.reputation)) + ')') +
        (n.branches ? kv(ok(S.branches.length >= n.branches || S.mode === 'free') + ' ' + t('branches'), plain(n.branches) + ' (' + t('you') + ': ' + plain(S.branches.length) + ')') : '') +
        kv(ok(S.money >= n.cost) + ' ' + t('cost'), coin(n.cost)) +
        '<button class="btn pri wide" data-act="go"' + (c.ok ? '' : ' disabled') + '>🏗️ ' + t('expand_now') + '</button></div><p class="muted small">' + t('expand_hint') + '</p>';
      return h + parking(S);
    },
    acts: {
      go: () => { confirmBox(t('confirm_expand'), () => { const r = B.expand(G.S); if (!r.ok) return fail(r); sfx('levelup'); if (UI.world) UI.world.load(G.S); if (UI.refresh) UI.refresh(); toast('🏗️ ' + t('expanded'), 'good'); UI.closeAllPanels && UI.closeAllPanels(); }); return false; },
      park: () => { if (!B.buyParking(G.S)) return fail({ r: 'money' }); sfx('build'); },
    },
  });
  function parking(S) {
    if (S.store.parking) return '<div class="rw"><div class="grow">🅿️ ' + t('parking_owned') + '</div></div>';
    return '<div class="rw"><div class="grow"><b>🅿️ ' + t('parking') + '</b><small>' + t('parking_hint') + ' · ' + t('level') + ' ≥ ' + plain(3) + '</small></div><button class="btn sm pri" data-act="park"' + (S.store.level < 3 ? ' disabled' : '') + '>' + coinT(6000) + '</button></div>';
  }
}

// ====================== MARKETING ======================
export function openMarketing(tab) {
  return panel({
    id: 'mkt', title: '📣 ' + t('m_marketing'), tab: tab || 'ads', live: 3000,
    tabs: [{ k: 'ads', l: t('ads'), i: '📢' }, { k: 'camp', l: t('campaigns'), i: '🏷️' }, { k: 'active', l: t('active'), i: '▶' }, { k: 'hist', l: t('results'), i: '📈' }],
    render(tab) {
      const S = G.S;
      if (tab === 'ads' || tab === 'camp') {
        const kind = tab === 'ads' ? 'ad' : 'campaign', src = tab === 'ads' ? MARKETING : CAMPAIGNS;
        return '<p class="muted small">' + t('mkt_hint') + '</p>' + Object.keys(src).map((k) => {
          const d = src[k], c = canRun(S, kind, k);
          return '<div class="rw"><span class="pic">' + d.icon + '</span><div class="grow"><b>' + esc(nm(d)) + '</b><small>' + plain(d.days) + ' ' + t('days') + ' · +' + pct(d.boost) + ' ' + t('traffic') + (d.disc ? ' · −' + pct(d.disc) + ' ' + t('prices') : '') + (d.types ? ' · 🎯 ' + d.types.map((x) => t('ct_' + x)).join('/') : '') + '</small></div>' +
            '<button class="btn pri sm" data-act="run" data-a="' + kind + '|' + k + '"' + (!c.ok && c.r !== 'money' ? ' disabled' : '') + '>' + (c.r === 'level' ? '🔒 ' + plain(d.lvl || 1) : c.r === 'active' ? '▶' : coinT(d.cost)) + '</button></div>';
        }).join('');
      }
      if (tab === 'active') {
        const l = activeList(S);
        if (!l.length) return '<p class="muted center">' + t('no_active_ads') + '</p>';
        const now = absDay(S);
        return l.map((a) => { const d = (a.kind === 'campaign' ? CAMPAIGNS : MARKETING)[a.key]; return '<div class="rw"><span class="pic">' + d.icon + '</span><div class="grow"><b>' + esc(nm(d)) + '</b><small>' + t('ends_in') + ' ' + plain(Math.max(0, Math.ceil(a.until - now))) + ' ' + t('days') + '</small></div></div>'; }).join('');
      }
      if (!S.marketing.history.length) return '<p class="muted center">' + t('no_results_yet') + '</p>';
      return '<p class="muted small">' + t('lift_hint') + '</p>' + S.marketing.history.map((h) => { const d = (h.kind === 'campaign' ? CAMPAIGNS : MARKETING)[h.key]; return '<div class="rw"><span class="pic">' + d.icon + '</span><div class="grow"><b>' + esc(nm(d)) + '</b><small>' + t('day') + ' ' + plain(h.startDay) + '–' + plain(h.endDay) + ' · ' + t('cost') + ' ' + coinT(h.cost) + ' · ' + t('customers') + ' ' + num(h.base) + ' → ' + num(h.custDuring) + '</small></div><div class="num ' + (h.lift >= 0 ? 'good' : 'bad') + '">' + (h.lift >= 0 ? '+' : '') + pct(h.lift) + '</div></div>'; }).join('');
    },
    acts: { run: (a) => { const [kind, k] = a.split('|'); const r = run(G.S, kind, k); if (!r.ok) return fail(r); sfx('cash'); toast('📣 ' + t('campaign_started'), 'good'); } },
  });
}

// ====================== FINANCE ======================
function lineChart(days, keys, colors) {
  if (days.length < 2) return '<p class="muted center small">' + t('chart_need_days') + '</p>';
  const W = 320, H = 110, pad = 6;
  let mn = 0, mx = 1;
  for (const d of days) for (const k of keys) { const v = d[k]; mn = Math.min(mn, v); mx = Math.max(mx, v); }
  const x = (i) => pad + (i / (days.length - 1)) * (W - 2 * pad), y = (v) => H - pad - ((v - mn) / (mx - mn || 1)) * (H - 2 * pad);
  let s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><line x1="0" x2="' + W + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="3 3"/>';
  keys.forEach((k, ki) => { s += '<polyline fill="none" stroke="' + colors[ki] + '" stroke-width="2" stroke-linejoin="round" points="' + days.map((d, i) => x(i).toFixed(1) + ',' + y(d[k]).toFixed(1)).join(' ') + '"/>'; });
  return s + '</svg>';
}
export function openFinance(tab) {
  return panel({
    id: 'fin', title: '📊 ' + t('m_finance'), tab: tab || 'sum', live: 3000, data: { period: 'today', sort: 'profit' },
    tabs: [{ k: 'sum', l: t('summary'), i: '💹' }, { k: 'prod', l: t('product_analysis'), i: '🛒' }, { k: 'market', l: t('market'), i: '🌐' }],
    render(tab, st) {
      const S = G.S;
      if (tab === 'prod') {
        const rows = productAnalysis(S, st.data.sort).slice(0, 40), miss = missedDemand(S, 5);
        return chipsH(st.data.sort, [{ k: 'profit', l: t('profit') }, { k: 'sold', l: t('sold') }, { k: 'rev', l: t('revenue') }, { k: 'spoiled', l: t('spoiled') }, { k: 'missed', l: t('missed') }], 'sort') +
          (rows.length ? '<div class="tbl hdr"><span class="grow">' + t('product') + '</span><span>' + t('sold') + '</span><span>' + t('margin') + '</span><span>' + t('profit') + '</span></div>' + rows.map((r) => '<div class="tbl"><span class="grow">' + P[r.pid].emoji + ' ' + esc(nm(P[r.pid])) + '</span><span>' + num(r.sold) + '</span><span>' + pct(r.margin) + '</span><span class="' + (r.profit >= 0 ? 'good' : 'bad') + '">' + num(Math.round(r.profit)) + '</span></div>').join('') : '<p class="muted center">' + t('no_data') + '</p>') +
          (miss.length ? '<h4>' + t('missed_demand') + '</h4>' + miss.map((m) => '<div class="kv"><span>' + P[m.pid].emoji + ' ' + esc(nm(P[m.pid])) + '</span><b>' + num(m.missed) + '</b></div>').join('') : '');
      }
      if (tab === 'market') {
        const rk = cityRanking(S), pi = priceIndex(S), ms = marketShare(S), se = SEASONS[seasonIdx(S)];
        const mods = S.mods.filter((m) => m.until > absDay(S));
        return kv(t('market_share'), pct(ms)) + bar(ms, 1) + kv(t('price_index'), plain(pi.toFixed(2)) + ' <small class="muted">(1.00 = ' + t('market_avg') + ')</small>') + kv(t('inflation'), pct(S.market.inflation - 1, 1)) + kv(t('season'), se.icon + ' ' + nm(se)) + kv(t('variety'), num(variety(S)) + ' ' + t('products')) + kv(t('reputation'), plain(Math.round(S.reputation)) + '/100') +
          '<h4>🏆 ' + t('city_ranking') + '</h4>' + rk.map((r, i) => '<div class="rw' + (r.me ? ' sel' : '') + '"><b class="rk">' + plain(i + 1) + '</b><div class="grow"><b>' + (r.me ? '🏪 ' + t('my_store') : esc(nm(r))) + '</b><small>' + t('reputation') + ' ' + plain(Math.round(r.rep)) + '</small></div><div class="num">' + coin(r.rev) + '<small>/' + t('d') + '</small></div></div>').join('') +
          (mods.length ? '<h4>' + t('active_effects') + '</h4>' + mods.map((m) => '<div class="kv"><span>' + t('mod_' + m.type) + (m.cat ? ' · ' + nm(CAT_BY_KEY[m.cat]) : '') + '</span><b>×' + plain(m.mult) + ' · ' + clock(Math.max(0, (m.until - absDay(S)) * 1440)) + '</b></div>').join('') : '');
      }
      const L = report(S, st.data.period), days = S.ledger.days.slice(-14);
      const net = netOf(L), gross = L.revenue - L.cogs;
      return chipsH(st.data.period, [{ k: 'today', l: t('today') }, { k: 'week', l: t('week') }, { k: 'month', l: t('month') }], 'period') +
        '<div class="stats">' + [['💰', t('revenue'), coin(L.revenue)], ['📉', t('gross_profit'), coin(gross)], ['🧾', t('net_profit'), sgn(net)], ['👥', t('customers'), num(L.customers)], ['✅', t('served'), num(L.served)], ['🚪', t('lost'), num(L.lost)], ['🛒', t('items_sold'), num(L.items)], ['😊', t('satisfaction'), L.satN ? pct(L.satSum / L.satN) : '—']].map((x) => '<div class="stat"><span>' + x[0] + ' ' + x[1] + '</span><b>' + x[2] + '</b></div>').join('') + '</div>' +
        '<h4>' + t('expenses') + '</h4>' + EXPENSE_KEYS.filter((k) => L[k]).map((k) => kv(t('x_' + k), coinT(L[k])) + bar(L[k], Math.max(1, L.revenue), k === 'cogs' ? '' : 'warn')).join('') +
        (L.capex ? kv(t('x_capex'), coinT(L.capex)) : '') + '<h4>' + t('trend') + '</h4>' + lineChart(days, ['revenue', 'net'], ['#2e86de', '#27ae60']) +
        '<div class="legend"><span style="color:#2e86de">● ' + t('revenue') + '</span><span style="color:#27ae60">● ' + t('net_profit') + '</span></div>';
    },
    acts: { period: (a, el, st) => { st.data.period = a; }, sort: (a, el, st) => { st.data.sort = a; } },
  });
}

// ====================== MAP / BRANCHES ======================
export function openMap(tab) {
  return panel({
    id: 'map', title: '🗺️ ' + t('m_map'), tab: tab || 'city', live: 3000, data: { size: 1, own: false, sel: null },
    tabs: [{ k: 'city', l: t('city'), i: '🏙️' }, { k: 'branches', l: t('branches') + ' (' + num(G.S.branches.length) + ')', i: '🏬' }, { k: 'central', l: t('central_wh'), i: '🏭' }],
    render(tab, st) {
      const S = G.S;
      if (tab === 'city') {
        return '<p class="muted small">' + t('map_hint') + '</p><div class="dgrid">' + DISTRICTS.map((d) => {
          const here = d.key === S.district, br = S.branches.find((b) => b.district === d.key), comps = S.competitors.filter((c) => c.active && c.district === d.key);
          return '<div class="dcard' + (here ? ' me' : '') + '" style="border-color:' + d.color + '"><b>' + esc(nm(d)) + '</b><small>' + (here ? '🏪 ' + t('my_store') : br ? '🏬 ' + t('my_branch') : '') + '</small>' +
            '<div class="mini"><span>🚶 ' + plain(d.traffic) + '</span><span>💎 ×' + plain(d.wealth) + '</span><span>🏷 ' + plain(d.sens) + '</span><span>🏠 ' + plain(d.rent) + '</span></div><small>' + t('competitors') + ': ' + comps.map((c) => esc(nm(c))).join(', ') + (comps.length ? '' : '—') + '</small>' +
            '<div class="row gap wrap"><button class="btn sm" data-act="visit" data-a="' + d.key + '">👁 ' + t('visit') + '</button>' + (!here && !br ? '<button class="btn sm pri" data-act="open" data-a="' + d.key + '"' + (B.canOpenBranches(S) ? '' : ' disabled') + '>' + (B.canOpenBranches(S) ? '＋ ' + t('open_branch') : '🔒 ' + t('level') + ' 4') + '</button>' : '') + '</div></div>';
        }).join('') + '</div>' + '<div class="row gap wrap"><span>' + t('branch_size') + ':</span>' + BRANCH_SIZES.map((z) => '<button class="chip' + (st.data.size === z.size ? ' on' : '') + '" data-act="size" data-a="' + z.size + '">' + esc(nm(z)) + ' · ' + coinT(z.setup) + '</button>').join('') + '<label class="chk"><input type="checkbox" data-in="own" ' + (st.data.own ? 'checked' : '') + '> ' + t('buy_land') + '</label></div>' +
          '<h4>' + t('competitors') + '</h4>' + S.competitors.filter((c) => c.active).map((c) => '<div class="rw"><span class="dot" style="background:' + c.color + '"></span><div class="grow"><b>' + esc(nm(c)) + '</b><small>' + esc(nm(districtByKey(c.district))) + ' · ' + t('price_index') + ' ' + plain(c.price.toFixed(2)) + ' · ' + t('variety') + ' ' + num(c.variety) + ' · ' + t('reputation') + ' ' + plain(Math.round(c.rep)) + '</small></div><div class="num">' + bar(competitorAttr(c), 3) + '</div></div>').join('');
      }
      if (tab === 'branches') {
        if (!B.canOpenBranches(S)) return '<p class="muted center">🔒 ' + t('branch_locked') + '</p>';
        if (!S.branches.length) return '<p class="muted center">' + t('no_branches') + '</p>';
        const mgrs = S.staff.filter((s) => s.role === 'branch_manager');
        return S.branches.map((b) => {
          const d = districtByKey(b.district), sz = BRANCH_SIZES[b.size - 1], mg = b.manager && S.staff.find((s) => s.id === b.manager);
          return '<div class="card"><div class="rw"><div class="grow"><b>🏬 ' + esc(nm(d)) + ' · ' + esc(nm(sz)) + '</b><small>' + t('opened_day') + ' ' + plain(b.opened) + ' · ' + t('reputation') + ' ' + plain(Math.round(b.rep)) + (b.own ? ' · 🏠 ' + t('owned') : '') + '</small></div></div>' +
            '<div class="mini"><span>💰 ' + coinT(b.lastRev) + '</span><span>' + t('net_profit') + ' ' + sgn(b.lastProfit) + '</span><span>👥 ' + num(b.lastCust || 0) + '</span><span>📦 ' + num(b.stock) + ' ' + t('crates') + '</span></div>' +
            lineChart(b.hist, ['rev', 'profit'], ['#2e86de', '#27ae60']) +
            '<div class="row gap wrap"><select class="inp sm" data-in="pm" data-c="' + b.id + '">' + Object.keys(PRICE_MODES).map((k) => '<option value="' + k + '"' + (b.priceMode === k ? ' selected' : '') + '>' + nm(PRICE_MODES[k]) + '</option>').join('') + '</select>' +
            '<select class="inp sm" data-in="mgr" data-c="' + b.id + '"><option value="">' + t('no_manager') + '</option>' + mgrs.map((m) => '<option value="' + m.id + '"' + (b.manager === m.id ? ' selected' : '') + '>' + esc(nm(m)) + '</option>').join('') + '</select>' +
            (b.size < 3 ? '<button class="btn sm" data-act="upg" data-a="' + b.id + '">⬆ ' + t('upgrade') + ' ' + coinT(BRANCH_SIZES[b.size].setup) + '</button>' : '') + '</div>' + (!mg ? '<small class="warn">⚠ ' + t('manager_hint') + '</small>' : '') + '</div>';
        }).join('');
      }
      // central warehouse
      if (S.store.level < 6) return '<p class="muted center">🔒 ' + t('central_locked') + '</p>';
      if (!S.central.built) return '<p class="muted">' + t('central_hint') + '</p><button class="btn pri wide" data-act="cbuild">🏭 ' + t('build_central') + ' ' + coinT(B.CENTRAL_COST) + '</button>';
      return kv(t('crates'), num(S.central.crates)) + kv(t('crate_cost'), coinT(B.CRATE_COST)) + kv(t('transfer_cap'), num(Math.max(0, B.fleetCrateCap(S) - (S._transferredToday || 0))) + '/' + num(B.fleetCrateCap(S))) +
        '<p class="muted small">' + t('central_hint2') + '</p><div class="row gap">' + [10, 50, 200].map((n) => '<button class="btn" data-act="crate" data-a="' + n + '">＋' + num(n) + ' (' + coinT(n * B.CRATE_COST) + ')</button>').join('') + '</div>' +
        (S.branches.length ? '<h4>' + t('transfer') + '</h4>' + S.branches.map((b) => '<div class="rw"><div class="grow">🏬 ' + esc(nm(districtByKey(b.district))) + '<small>' + t('crates') + ': ' + num(b.stock) + '</small></div><button class="btn sm" data-act="tr" data-a="' + b.id + '|10">+10</button><button class="btn sm" data-act="tr" data-a="' + b.id + '|50">+50</button></div>').join('') : '');
    },
    acts: {
      size: (a, el, st) => { st.data.size = +a; },
      visit: (a) => { if (UI.visit) { UI.closeAllPanels && UI.closeAllPanels(); UI.visit(a); } return false; },
      open: (a, el, st) => { const cost = B.branchCost(G.S, a, st.data.size, st.data.own); confirmBox(t('confirm_branch', { c: num(cost) }), () => { const r = B.openBranch(G.S, a, st.data.size, st.data.own); if (!r.ok) return fail(r); sfx('levelup'); toast('🏬 ' + t('branch_opened'), 'good'); st.draw(); }); return false; },
      upg: (a) => { if (!B.upgradeBranch(G.S, a)) return fail({ r: 'money' }); sfx('build'); },
      cbuild: () => { if (!B.buildCentral(G.S)) return fail({ r: 'money' }); sfx('build'); },
      crate: (a) => { if (!B.buyCrates(G.S, +a)) return fail({ r: 'money' }); sfx('cash'); },
      tr: (a) => { const [id, n] = a.split('|'); const r = B.transfer(G.S, id, +n); if (!r) { toast('⚠ ' + t('transfer_fail'), 'bad'); return false; } sfx('truck'); },
    },
    inputs: {
      own: (v, el, st) => { st.data.own = el.checked; },
      pm: (v, el) => { const b = G.S.branches.find((x) => x.id === el.getAttribute('data-c')); if (b) b.priceMode = v; },
      mgr: (v, el) => { const bid = el.getAttribute('data-c'); if (v) B.assignManager(G.S, bid, v); else { const b = G.S.branches.find((x) => x.id === bid); if (b) b.manager = null; } },
    },
  });
}
void season; void VEHICLES; void pic; void gem;
