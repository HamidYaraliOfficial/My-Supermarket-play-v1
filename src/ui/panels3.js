// Panels: missions & achievements, daily rewards, challenge, shop, settings, help, about.
import { MISSIONS, ACHIEVEMENTS, ACH_REWARDS, DAILY_REWARDS, PACKS, GEM_PRODUCTS, AD_REWARDS, CHALLENGES } from '../data/catalog.js';
import { G, saveGame } from '../sim/game.js';
import { metric, claimMission, isDone, missionProgress, dailyStatus, claimDaily, challengeProgress } from '../sim/missions.js';
import { MON, adStatus, adsAvailable, iapAvailable, watchAd, purchase, packOwned, buyPackWithGems, packDetails } from '../sim/monetization.js';
import { setOpenHours } from '../sim/actions.js';
import { listSlots } from '../sim/save.js';
import { num, coin, coinT, gem, t, nm, pct, bar, toast, plain, esc, openModal, confirmBox, L, clock } from './dom.js';
import { panel, fail, UI } from './panelkit.js';
import { PROFILE, setLang, save as saveProf } from './profile.js';
import { setVolumes, sfx } from './audio.js';

export const APP = { name: 'My Supermarket', fa: 'سوپرمارکت من', version: '1.0.0', build: 10000, author: 'Hamid & Hamed Yarali', authorFa: 'حمید و حامد یارعلی' };

const rewardTxt = (r) => [r.coins ? coin(r.coins) : '', r.gems ? gem(r.gems) : '', r.xp ? '<span class="xp">⭐ ' + num(r.xp) + ' XP</span>' : ''].filter(Boolean).join(' ');

// ====================== MISSIONS ======================
export function openMissions(tab) {
  return panel({
    id: 'missions', title: '🎯 ' + t('m_missions'), tab: tab || 'missions', live: 2500,
    tabs: () => {
      const l = [{ k: 'missions', l: t('missions'), i: '🎯' }, { k: 'ach', l: t('achievements'), i: '🏆' }, { k: 'daily', l: t('daily_rewards'), i: '🎁' }];
      if (G.S.challenge) l.push({ k: 'chal', l: t('challenge'), i: '⚔️' });
      return l;
    },
    render(tab) {
      const S = G.S;
      if (tab === 'ach') {
        return ACHIEVEMENTS.map((a) => {
          const tier = S.achievements[a.key] || 0, v = metric(S, a.metric), next = a.tiers[Math.min(tier, a.tiers.length - 1)];
          return '<div class="rw"><span class="pic">' + a.icon + '</span><div class="grow"><b>' + esc(nm(a)) + '</b> <span class="stars">' + '★'.repeat(tier) + '<i>' + '★'.repeat(a.tiers.length - tier) + '</i></span>' +
            (tier >= a.tiers.length ? '<small class="good">✔ ' + t('completed') + '</small>' : bar(Math.min(v, next), next) + '<small>' + num(Math.floor(v)) + '/' + num(next) + ' · ' + rewardTxt(ACH_REWARDS[tier]) + '</small>') + '</div></div>';
        }).join('');
      }
      if (tab === 'daily') {
        const st = dailyStatus(S);
        return '<p class="muted small">' + t('daily_hint') + '</p><div class="days">' + DAILY_REWARDS.map((r, i) => '<div class="day' + (i === st.index && !st.claimedToday ? ' now' : '') + (i < st.index || (st.claimedToday && i <= st.index) ? ' done' : '') + '"><small>' + t('day') + ' ' + plain(i + 1) + '</small>' + rewardTxt(r) + '</div>').join('') + '</div>' +
          '<button class="btn pri wide" data-act="claimd"' + (st.claimedToday ? ' disabled' : '') + '>' + (st.claimedToday ? '✔ ' + t('claimed_today') : '🎁 ' + t('claim')) + '</button><p class="muted center small">' + t('streak') + ': ' + plain(st.streak) + '</p>';
      }
      if (tab === 'chal') {
        const pr = challengeProgress(S);
        if (!pr) return '';
        const c = pr.ch, status = S.challenge.status;
        return '<div class="card"><b>' + c.icon + ' ' + esc(nm(c)) + '</b><div class="muted">' + t('days_left') + ': ' + plain(Math.max(0, pr.daysLeft)) + ' · ' + t('reward') + ': ' + gem(c.reward) + '</div>' +
          (status !== 'active' ? '<p class="' + (status === 'won' ? 'good' : 'bad') + ' big">' + (status === 'won' ? '🏆 ' + t('challenge_won') : '💥 ' + t('challenge_lost')) + '</p>' : '') +
          pr.parts.map((p) => '<div class="kv"><span>' + (p.ok ? '✅' : '⬜') + ' ' + t('goal_' + p.k) + '</span><b>' + num(Math.round(p.v)) + '/' + (p.max ? '≤ ' : '') + num(p.t) + '</b></div>' + bar(p.max ? (p.ok ? p.t : 0) : Math.min(p.v, p.t), p.t, p.ok ? 'ok' : '')).join('') + '</div>';
      }
      const claimable = MISSIONS.filter((m) => !S.missions.claimed[m.key] && isDone(S, m));
      const open = MISSIONS.filter((m) => !S.missions.claimed[m.key] && !isDone(S, m));
      const doneN = MISSIONS.filter((m) => S.missions.claimed[m.key]).length;
      const row = (m, state) => '<div class="rw' + (state === 'claim' ? ' sel' : '') + (state === 'lock' ? ' dim' : '') + '"><div class="grow"><b>' + esc(nm(m)) + '</b>' + bar(missionProgress(S, m), m.target, state === 'claim' ? 'ok' : '') + '<small>' + num(Math.floor(metric(S, m.type))) + '/' + num(m.target) + ' · ' + rewardTxt(m.r) + '</small></div>' + (state === 'claim' ? '<button class="btn pri" data-act="claim" data-a="' + m.key + '">' + t('claim') + '</button>' : '') + '</div>';
      return '<div class="muted small">' + t('missions_done') + ': ' + num(doneN) + '/' + num(MISSIONS.length) + '</div>' + bar(doneN, MISSIONS.length) +
        (claimable.length ? '<h4>🎁 ' + t('ready_to_claim') + '</h4>' + claimable.map((m) => row(m, 'claim')).join('') : '') +
        '<h4>🎯 ' + t('current') + '</h4>' + (open.slice(0, 3).map((m) => row(m, 'open')).join('') || '<p class="muted center">' + t('all_done') + '</p>') +
        (open.length > 3 ? '<h4>🔒 ' + t('upcoming') + '</h4>' + open.slice(3).map((m) => row(m, 'lock')).join('') : '');
    },
    acts: {
      claim: (a) => { if (!claimMission(G.S, a)) return false; sfx('mission'); toast('🎁 ' + t('reward_claimed'), 'good'); },
      claimd: () => { const r = claimDaily(G.S); if (!r) return false; sfx('mission'); toast('🎁 ' + t('reward_claimed'), 'good'); },
    },
  });
}

// ====================== SHOP ======================
export function openShop(tab) {
  return panel({
    id: 'shop', title: '💎 ' + t('m_shop'), tab: tab || 'packs', live: 1500,
    tabs: () => {
      const l = [{ k: 'packs', l: t('packs'), i: '🎁' }, { k: 'earn', l: t('earn_gems'), i: '💎' }];
      if (MON.mode !== 'off') l.push({ k: 'rewards', l: t('ad_rewards'), i: '📺' });
      if (MON.mode !== 'off') l.push({ k: 'gems', l: t('buy_gems'), i: '🛍️' });
      return l;
    },
    render(tab) {
      const S = G.S;
      const bal = '<div class="balance">' + t('your_gems') + ': ' + gem(S.gems) + '</div>';
      if (tab === 'earn') {
        return bal + '<p>' + t('earn_hint') + '</p><ul class="list">' + ['earn_1', 'earn_2', 'earn_3', 'earn_4'].map((k) => '<li>' + t(k) + '</li>').join('') + '</ul>' + (MON.mode === 'off' ? '<p class="muted small">' + t('mon_off_note') + '</p>' : '');
      }
      if (tab === 'rewards') {
        const st = adStatus(S);
        return bal + (MON.mode === 'test' ? '<p class="warn small">⚠ ' + t('test_mode_note') + '</p>' : '') + '<div class="muted small">' + t('ads_left_today') + ': <b>' + num(st.left) + '</b>' + (st.wait ? ' · ' + t('next_ad_in') + ' ' + plain(Math.ceil(st.wait / 1000)) + 's' : '') + '</div>' +
          (!adsAvailable() ? '<p class="muted center">' + t('ads_unavailable') + '</p>' : '') +
          Object.keys(AD_REWARDS).map((k) => '<div class="rw"><span class="pic">' + AD_REWARDS[k].icon + '</span><div class="grow"><b>' + esc(nm(AD_REWARDS[k])) + '</b></div><button class="btn pri sm" data-act="ad" data-a="' + k + '"' + (st.ok ? '' : ' disabled') + '>📺 ' + t('watch') + '</button></div>').join('');
      }
      if (tab === 'gems') {
        return bal + (MON.mode === 'test' ? '<p class="warn small">⚠ ' + t('test_mode_note') + '</p>' : '') + GEM_PRODUCTS.map((g) => '<div class="rw"><span class="pic">' + (g.noAds ? '🚫' : '💎') + '</span><div class="grow"><b>' + esc(nm(g)) + '</b>' + (g.gems ? '<small>' + gem(g.gems) + '</small>' : '') + '</div><button class="btn pri sm" data-act="iap" data-a="' + g.sku + '"' + (!iapAvailable() || (g.noAds && MON.profile.noAds) ? ' disabled' : '') + '>' + (g.noAds && MON.profile.noAds ? '✔' : t('buy')) + '</button></div>').join('');
      }
      return bal + '<p class="muted small">' + t('packs_hint') + '</p>' + PACKS.map((p) => {
        const own = packOwned(S, p.key);
        return '<div class="card"><div class="rw"><span class="pic">' + p.icon + '</span><div class="grow"><b>' + esc(nm(p)) + '</b></div>' + (own ? '<span class="good">✔ ' + t('owned') + '</span>' : '<button class="btn pri sm" data-act="pack" data-a="' + p.key + '"' + (S.gems < p.gems ? ' class="dim"' : '') + '>' + p.gems + ' 💎</button>') + '</div>' +
          '<div class="chips small">' + packDetails(p).map((d) => '<span class="chip">' + esc(nm(d)) + (d.n > 1 ? ' ×' + num(d.n) : '') + '</span>').join('') + '</div>' +
          (!own && MON.mode !== 'off' && iapAvailable() ? '<button class="btn sm" data-act="iap" data-a="' + p.sku + '">' + t('buy_with_store') + '</button>' : '') + '</div>';
      }).join('');
    },
    acts: {
      pack: (a) => { const p = PACKS.find((x) => x.key === a); if (G.S.gems < p.gems) return fail({ r: 'gems' }); confirmBox(t('confirm_pack', { n: nm(p), g: p.gems }), () => { if (buyPackWithGems(G.S, a)) { sfx('levelup'); toast('🎁 ' + t('pack_unlocked'), 'good'); if (UI.refresh) UI.refresh(); } panelRedraw(); }); return false; },
      ad: (a, el, st) => { watchAd(G.S, a, (ok, info) => { if (ok) { toast('🎁 ' + t('reward_granted') + rewardInfo(info), 'good'); sfx('mission'); } else toast('⚠ ' + t('ad_' + info), 'bad'); st.draw(); if (UI.refresh) UI.refresh(); }); return false; },
      iap: (a, el, st) => { purchase(G.S, a, (ok, info) => { if (ok) { toast('✔ ' + t('purchase_ok'), 'good'); sfx('cash'); } else toast('⚠ ' + t('purchase_' + info), 'bad'); st.draw(); if (UI.refresh) UI.refresh(); }); return false; },
    },
  });
  function panelRedraw() { const m = document.querySelector('.modal:last-child'); void m; if (UI.refresh) UI.refresh(); }
}
function rewardInfo(i) { if (!i) return ''; if (i.coins) return ' +' + num(i.coins) + ' 🪙'; if (i.value) return ' (' + num(i.value) + ' 🪙)'; return ''; }

// Test providers: clearly labelled, no network, no real money.
export function installMonUI() {
  MON.ui = {
    showAd(info, done) {
      const m = openModal({ title: '📺 TEST AD', cls: 'small', sticky: true });
      let n = 5;
      m.body.innerHTML = '<div class="testad"><div class="big">TEST REWARDED AD</div><p>' + t('test_ad_text') + '</p><p class="muted small">' + esc(info.unit) + '</p><div class="cd" id="adcd"></div><div class="row end"><button class="btn" id="adskip">' + t('skip') + '</button><button class="btn pri" id="adok" disabled>' + t('close_reward') + '</button></div></div>';
      const cd = m.body.querySelector('#adcd'), ok = m.body.querySelector('#adok');
      const tick = () => { cd.textContent = n > 0 ? plain(n) : '✔'; if (n <= 0) { ok.disabled = false; clearInterval(iv); } n--; };
      const iv = setInterval(tick, 1000); tick();
      let fired = false;
      const fin = (v) => { if (fired) return; fired = true; clearInterval(iv); m.close(); done(v); };
      ok.onclick = () => fin(true);
      m.body.querySelector('#adskip').onclick = () => fin(false);
      m.onClose = () => { clearInterval(iv); if (!fired) { fired = true; done(false); } };
    },
    confirmPurchase(info, done) {
      const nmv = info.prod ? nm(info.prod) : info.sku;
      confirmBox(t('test_purchase_text', { n: nmv }), () => done(true), { no: () => done(false) });
    },
  };
}

// ====================== SETTINGS ======================
export function openSettings(tab) {
  return panel({
    id: 'settings', title: '⚙️ ' + t('m_settings'), cls: 'mid', tab: tab || 'general',
    tabs: [{ k: 'general', l: t('general'), i: '⚙️' }, { k: 'game', l: t('gameplay'), i: '🎮' }, { k: 'saves', l: t('saves'), i: '💾' }],
    render(tab) {
      const S = G.S;
      if (tab === 'game') {
        if (!S) return '<p class="muted center">' + t('no_game') + '</p>';
        const sg = S.settings;
        const chk = (k, lbl, def) => '<label class="chk row"><input type="checkbox" data-in="' + k + '" ' + ((sg[k] === undefined ? def : sg[k]) ? 'checked' : '') + '> ' + lbl + '</label>';
        return chk('autoCheckout', t('auto_checkout'), true) + '<p class="muted small">' + t('auto_checkout_hint') + '</p>' + chk('autoDiscount', t('auto_discount'), true) + '<p class="muted small">' + t('auto_discount_hint') + '</p>' + chk('skipNight', t('skip_night'), true) +
          '<div class="kv"><span>' + t('open_hours') + '</span><b>' + stepper2('oh', S.openHour) + ' – ' + stepper2('ch', S.closeHour) + '</b></div>' +
          '<div class="kv"><span>' + t('max_customers') + '</span><b><select class="inp sm" data-in="maxc">' + [10, 16, 22, 30, 40].map((n) => '<option value="' + n + '"' + ((sg.maxCustomers || 22) === n ? ' selected' : '') + '>' + plain(n) + '</option>').join('') + '</select></b></div>' +
          '<p class="muted small">' + t('max_customers_hint') + '</p>';
      }
      if (tab === 'saves') {
        const sl = listSlots();
        return '<p class="muted small">' + t('saves_hint') + '</p>' + (S ? '<button class="btn pri wide" data-act="savenow">💾 ' + t('save_now') + '</button>' : '') + sl.map((s) => '<div class="rw' + (G.slot === s.slot && S ? ' sel' : '') + '"><b>' + t('slot') + ' ' + plain(s.slot) + '</b><small class="grow">' + (s.has && s.meta ? esc(s.meta.name || '—') + ' · ' + t('day') + ' ' + plain(s.meta.day) + ' · ' + coinT(s.meta.money) : t('empty')) + '</small></div>').join('');
      }
      return '<div class="kv"><span>' + t('language') + '</span><b><button class="chip' + (PROFILE.lang === 'fa' ? ' on' : '') + '" data-act="lang" data-a="fa">فارسی</button><button class="chip' + (PROFILE.lang === 'en' ? ' on' : '') + '" data-act="lang" data-a="en">English</button></b></div>' +
        '<div class="kv"><span>🎵 ' + t('music') + '</span><b><input type="range" min="0" max="1" step="0.05" value="' + PROFILE.music + '" data-in="music"></b></div>' +
        '<div class="kv"><span>🔊 ' + t('sfx') + '</span><b><input type="range" min="0" max="1" step="0.05" value="' + PROFILE.sfx + '" data-in="sfx"></b></div>' +
        '<div class="kv"><span>🖼️ ' + t('graphics') + '</span><b>' + ['low', 'medium', 'high'].map((q) => '<button class="chip' + (PROFILE.quality === q ? ' on' : '') + '" data-act="q" data-a="' + q + '">' + t('q_' + q) + '</button>').join('') + '</b></div><p class="muted small">' + t('graphics_hint') + '</p>' +
        '<div class="kv"><span>⏸ ' + t('pause_menus') + '</span><b><label class="chk"><input type="checkbox" data-in="pausem" ' + (PROFILE.pauseMenus ? 'checked' : '') + '></label></b></div>' +
        '<div class="kv"><span>🏷 ' + t('price_tags') + '</span><b><label class="chk"><input type="checkbox" data-in="tags" ' + (PROFILE.tags ? 'checked' : '') + '></label></b></div>' +
        '<div class="row gap wrap"><button class="btn" data-act="help">❓ ' + t('help') + '</button><button class="btn" data-act="about">ℹ️ ' + t('about') + '</button></div>';
    },
    acts: {
      lang: (a) => { setLang(a); if (UI.relang) UI.relang(); },
      q: (a) => { PROFILE.quality = a; saveProf(); if (UI.world) UI.world.setQuality(a); },
      savenow: () => { saveGame(true); toast('💾 ' + t('saved'), 'good'); },
      help: () => { openHelp(); return false; },
      about: () => { openAbout(); return false; },
      oh: (a) => { const S = G.S; const [, d] = a.split('|'); setOpenHours(S, S.openHour + (+d), S.closeHour); },
      ch: (a) => { const S = G.S; const [, d] = a.split('|'); setOpenHours(S, S.openHour, S.closeHour + (+d)); },
    },
    inputs: {
      music: (v) => { PROFILE.music = +v; setVolumes(PROFILE.music, PROFILE.sfx); saveProf(); },
      sfx: (v) => { PROFILE.sfx = +v; setVolumes(PROFILE.music, PROFILE.sfx); saveProf(); sfx('beep'); },
      pausem: (v, el) => { PROFILE.pauseMenus = el.checked; saveProf(); },
      tags: (v, el) => { PROFILE.tags = el.checked; saveProf(); if (UI.world) UI.world.setTags(PROFILE.tags); },
      autoCheckout: (v, el) => { G.S.settings.autoCheckout = el.checked; },
      autoDiscount: (v, el) => { G.S.settings.autoDiscount = el.checked; },
      skipNight: (v, el) => { G.S.settings.skipNight = el.checked; },
      maxc: (v) => { G.S.settings.maxCustomers = +v; },
    },
  });
}
function stepper2(act, v) { return '<span class="stp"><button data-act="' + act + '" data-a="x|-1">−</button><b>' + clock(v * 60) + '</b><button data-act="' + act + '" data-a="x|1">+</button></span>'; }

// ====================== HELP / ABOUT ======================
export function openHelp() {
  const m = openModal({ title: '❓ ' + t('help'), cls: 'mid' });
  const sec = ['h_goal', 'h_move', 'h_stock', 'h_orders', 'h_checkout', 'h_staff', 'h_grow'];
  m.body.innerHTML = sec.map((k) => '<div class="card"><b>' + t(k + '_t') + '</b><p>' + t(k) + '</p></div>').join('') + '<div class="row end"><button class="btn pri" data-close>' + t('ok') + '</button></div>';
  PROFILE.seenHelp = true; saveProf();
  return m;
}
export function openAbout() {
  const m = openModal({ title: 'ℹ️ ' + t('about'), cls: 'small' });
  m.body.innerHTML = '<div class="about"><img class="logo" src="icons/logo.png" alt=""><h2>' + (L.lang === 'fa' ? APP.fa : APP.name) + '</h2><p class="muted">' + t('version') + ' ' + plain(APP.version) + '</p>' +
    '<p>' + t('created_by') + '<br><b class="credit">' + (L.lang === 'fa' ? APP.authorFa : APP.author) + '</b></p><p class="small">' + t('about_text') + '</p>' +
    '<details><summary>' + t('licenses') + '</summary><p class="small">three.js — MIT License<br>Vazirmatn font — SIL Open Font License 1.1</p></details>' +
    '<p class="muted small">' + t('privacy_note') + '</p></div><div class="row end"><button class="btn pri" data-close>' + t('ok') + '</button></div>';
  return m;
}
void CHALLENGES; void esc;
