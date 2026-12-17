// Game state creation and shared helpers.
import { EQUIP, STORE_LEVELS, DISTRICTS, COMPETITORS, CHALLENGES, DAYS_PER_SEASON, SEASONS, WH_BASE } from '../data/catalog.js';
import { PRODUCT_BY_ID } from '../data/products.js';
import { rng, uid } from '../core/util.js';

export const SAVE_VERSION = 1;
export const MIN_PER_SEC = 2; // game minutes per real second at 1x speed

export function absMin(S) { return (S.day - 1) * 1440 + S.minute; }
export function absDay(S) { return S.day - 1 + S.minute / 1440; }
export function hour(S) { return Math.floor(S.minute / 60) % 24; }
export function seasonIdx(S) { return Math.floor((S.day - 1) / DAYS_PER_SEASON) % 4; }
export function season(S) { return SEASONS[seasonIdx(S)].key; }
export function weekday(S) { return (S.day - 1) % 7; }
export function isWeekend(S) { const w = weekday(S); return w === 5 || w === 6; }
export function isOpen(S) { return S.minute >= S.openHour * 60 && S.minute < S.closeHour * 60; }
export function xpForLevel(L) { return Math.round(120 * Math.pow(L, 1.55)); }
export function district(S) { return DISTRICTS.find((d) => d.key === S.district) || DISTRICTS[0]; }
export function levelDef(S) { return STORE_LEVELS[S.store.level - 1]; }

export function emptyLedger(day) {
  return { day, revenue: 0, cogs: 0, purchases: 0, wages: 0, rent: 0, power: 0, transport: 0, waste: 0, theft: 0, marketing: 0, tax: 0, maint: 0, capex: 0, bonus: 0, other: 0,
    customers: 0, served: 0, lost: 0, items: 0, satSum: 0, satN: 0, idx: {}, missed: 0, net: 0, spoiledQty: 0 };
}

// Book money movements. kind: income categories (revenue, bonus) or expense categories.
export function book(S, cat, amt) {
  if (!amt) return;
  const L = S.ledger.today;
  L[cat] = (L[cat] || 0) + amt;
  if (cat === 'revenue' || cat === 'bonus') S.money += amt;
  else if (cat !== 'cogs' && cat !== 'waste' && cat !== 'theft') S.money -= amt; // cogs/waste/theft are accrual-only (goods were paid on purchase)
}
export function canAfford(S, amt) { return S.money >= amt - 1e-6; }

export function notify(S, key, params, type = 'info') {
  if (!S._notes) S._notes = [];
  S._notes.push({ key, params: params || {}, type, t: Date.now() });
  if (S._notes.length > 30) S._notes.shift();
}
export function addXP(S, n) {
  S.xp += n;
  let up = false;
  while (S.xp >= xpForLevel(S.level)) { S.xp -= xpForLevel(S.level); S.level++; up = true; }
  if (up) { notify(S, 'n_levelup', { n: S.level }, 'good'); S.gems += 2; if (S._onLevelUp) S._onLevelUp(); }
}

export function makeEq(S, type, x, z, rot = 0, color) {
  const def = EQUIP[type];
  const eq = { uid: uid('e'), type, x, z, rot, color: color || def.color };
  if (def.slots) eq.slots = Array.from({ length: def.slots }, () => ({ pid: null, lots: [], tidy: 1, disc: 0 }));
  if (def.cat === 'checkout') eq.cashier = null;
  return eq;
}

function startLayout(S) {
  const E = (t, x, z, r) => S.store.eq.push(makeEq(S, t, x, z, r));
  E('checkout_manual', 4, 1, 3);
  E('wall_shelf', 0, 6, 1);
  E('small_shelf', 3, 4, 0);
  E('small_shelf', 3, 6, 2);
  E('small_shelf', 6, 4, 0);
  E('produce_stand', 7, 1, 3);
  E('basket_stand', 0, 1, 0);
  E('ceiling_light', 4, 3, 0);
  E('ceiling_light', 7, 5, 0);
  E('plant', 9, 7, 0);
}

const START_STOCK = [
  // pid search by product key, qty in warehouse, qty on shelves
  'rice_hashemi_0', 'pasta_spaghetti_0', 'oil_sunflower_0', 'paste_tomato_0', 'can_tuna', 'sugar_0', 'tea_black_0', 'biscuit_tea',
  'chips_salt_0', 'pofak_0', 'water_0', 'soda_cola_0', 'juice_orange_1', 'tissue_0', 'dish_liquid_0', 'eggs_0', 'salt_0',
  'lentil_green', 'bean_pinto', 'noodles_instant', 'detergent_powder_0', 'toothpaste', 'soap_bar_0', 'choc_wafer_bar',
];
const START_FRESH = ['tomato', 'cucumber', 'potato_0', 'onion_yellow_0'];

export function findByKey(key) {
  for (const id in PRODUCT_BY_ID) if (PRODUCT_BY_ID[id].key === key) return PRODUCT_BY_ID[id];
  return null;
}

export function newGame(opts = {}) {
  const mode = opts.mode || 'story';
  const ch = mode === 'challenge' ? CHALLENGES.find((c) => c.key === opts.challenge) || CHALLENGES[0] : null;
  const startLevel = mode === 'tycoon' ? 4 : Math.max(1, Math.min(7, opts.storeLevel || 1));
  const L = STORE_LEVELS[startLevel - 1];
  const S = {
    v: SAVE_VERSION, id: uid('g'), mode, name: opts.name || '', created: Date.now(), playMs: 0,
    money: ch ? ch.money : mode === 'tycoon' ? 80000 : mode === 'free' ? (opts.money || 25000) : 6000,
    gems: mode === 'free' ? 30 : 10, xp: 0, level: mode === 'tycoon' ? 10 : 1,
    reputation: mode === 'tycoon' ? 62 : 50, satAvg: 70,
    day: 1, minute: 7 * 60 + 30, speed: 1, openHour: 8, closeHour: 22,
    district: opts.district || 'residential',
    difficulty: opts.difficulty || 'normal', trafficMult: opts.traffic || 1,
    store: { level: startLevel, W: L.W, D: L.D, eq: [], v: 1, floor: 'tile_gray', wall: 'white', dirt: [], wh: { rack: 0, food_storage: 0, hygiene_storage: 0, cold_room: 0, ind_freezer: 0, receiving: 0, loading_bay: 0 }, parking: !!L.parking, broken: {} },
    wh: {}, prices: {}, minStock: {}, pstats: {},
    orders: [], nextOrder: 1,
    staff: [], candidates: [], candDay: 0, nextStaff: 1,
    ledger: { today: emptyLedger(1), days: [] },
    marketing: { active: [], history: [] },
    competitors: COMPETITORS.map((c) => ({ ...c, active: true })),
    market: { inflation: 1, catMod: {}, drift: {} },
    mods: [],
    pendingEvent: null, nextEventDay: 2,
    missions: { done: {}, claimed: {} },
    achievements: {},
    stats: { sold: 0, served: 0, customers: 0, ordersReceived: 0, manualServed: 0, priceChanges: 0, built: 0, cleaned: 0, adsRun: 0, campaignsRun: 0,
      hires: 0, totalProfit: 0, discountSold: 0, happyDays: 0, bestDaySat: 0, bestDayProfit: 0, theftCaught: 0, spoiled: 0, rank1: 0 },
    branches: [], central: { built: false, crates: 0 }, fleet: [], ownedLand: [],
    boosts: [], adState: { lastAt: 0, today: 0, day: 0 },
    owned: { floors: { tile_gray: 1 }, walls: { white: 1 }, packs: {}, items: {} },
    daily: { last: '', streak: 0 },
    challenge: ch ? { key: ch.key, startDay: 1, endDay: ch.days, status: 'active', startMoney: ch.money } : null,
    custom: [], tutorial: { step: 0, done: false }, loyalPool: 0,
    settings: {},
  };
  if (ch && ch.traffic) S.trafficMult = ch.traffic;
  if (mode === 'free' && opts.unlockAll) S.level = 12;
  // layout
  if (startLevel === 1) startLayout(S);
  else bigLayout(S);
  // starting stock (warehouse + shelves)
  const eq = S.store.eq;
  const dryShelves = eq.filter((e) => e.slots && EQUIP[e.type].st === 'dry');
  const fresh = eq.filter((e) => e.slots && EQUIP[e.type].st === 'fresh');
  const day0 = 0;
  for (const key of START_STOCK) {
    const p = findByKey(key);
    if (!p) continue;
    S.wh[p.id] = [{ q: 18, exp: p.life ? day0 + p.life * 0.9 : null, c: p.cost }];
  }
  // the opening stock must leave room in the warehouse for the first orders (about 45% of the base dry capacity)
  {
    let use = 0;
    for (const id in S.wh) use += S.wh[id][0].q * (PRODUCT_BY_ID[id].space || 1);
    const limit = WH_BASE.dry * 0.45;
    if (use > limit) {
      const k = limit / use;
      for (const id in S.wh) S.wh[id][0].q = Math.max(3, Math.floor(S.wh[id][0].q * k));
    }
  }
  let si = 0;
  const flat = [];
  dryShelves.forEach((e) => e.slots.forEach((s, i) => flat.push([e, i])));
  for (const key of START_STOCK) {
    if (si >= flat.length) break;
    const p = findByKey(key);
    if (!p) continue;
    const [e, i] = flat[si++];
    const cap = Math.max(1, Math.floor(EQUIP[e.type].vol / p.space));
    const q = Math.min(cap, 10);
    e.slots[i].pid = p.id;
    e.slots[i].lots = [{ q, exp: p.life ? day0 + p.life * 0.9 : null, c: p.cost }];
  }
  const fslots = [];
  fresh.forEach((e) => e.slots.forEach((s, i) => fslots.push([e, i])));
  START_FRESH.forEach((key, i) => {
    const p = findByKey(key);
    if (!p || !fslots[i]) return;
    const [e, j] = fslots[i];
    e.slots[j].pid = p.id;
    e.slots[j].lots = [{ q: 8, exp: day0 + p.life * 0.8, c: p.cost }];
  });
  if (mode === 'tycoon') {
    S.fleet.push({ id: uid('v'), type: 'small_truck' });
  }
  return S;
}

function bigLayout(S) {
  const E = (t, x, z, r) => S.store.eq.push(makeEq(S, t, x, z, r));
  const W = S.store.W, D = S.store.D;
  E('checkout_normal', 4, 1, 3); E('checkout_normal', 4, 4, 3);
  E('basket_stand', 0, 1, 0); E('cart_corral', 0, 3, 1);
  for (let x = 7; x + 3 < W - 1; x += 4) {
    E('large_shelf', x, 3, 0); E('large_shelf', x, 5, 2);
    if (D > 12) { E('large_shelf', x, 8, 0); E('large_shelf', x, 10, 2); }
  }
  E('fridge', 0, D - 2, 0); E('fridge', 2, D - 1, 0); E('freezer', 4, D - 1, 0);
  E('produce_stand', W - 3, 1, 3);
  for (let x = 2; x < W; x += 4) for (let z = 3; z < D; z += 4) E('ceiling_light', x, z, 0);
}

export function season0Label() { return SEASONS[0]; }
export { rng };
