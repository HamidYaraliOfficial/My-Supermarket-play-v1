// SaveManager: 3 profiles, manual + auto save, checksum, rolling backup and atomic write.
import { hashStr } from '../core/util.js';
import { SAVE_VERSION } from './state.js';
import { registerCustomProduct } from '../data/products.js';

export const SLOTS = 3;
const PFX = 'mysm_';

function store() {
  try { const t = window.localStorage; t.setItem(PFX + 't', '1'); t.removeItem(PFX + 't'); return t; } catch (e) { return memStore; }
}
const mem = {};
const memStore = {
  getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; },
};

export function serialize(S) {
  const body = JSON.stringify(S, (k, v) => (typeof k === 'string' && k.charAt(0) === '_' ? undefined : v));
  const head = { v: SAVE_VERSION, t: Date.now(), h: hashStr(body) };
  return JSON.stringify(head) + '\n' + body;
}
export function parse(txt) {
  if (!txt) return null;
  const i = txt.indexOf('\n');
  if (i < 0) return null;
  let head;
  try { head = JSON.parse(txt.slice(0, i)); } catch (e) { return null; }
  const body = txt.slice(i + 1);
  if (hashStr(body) !== head.h) return null;
  let S;
  try { S = JSON.parse(body); } catch (e) { return null; }
  return migrate(S, head);
}
export function migrate(S, head) {
  if (!S || !S.store || !S.ledger) return null;
  // forward-compatible defaults for fields added in later versions
  S.settings = S.settings || {};
  S.mods = S.mods || [];
  S.owned = S.owned || { floors: { tile_gray: 1 }, walls: { white: 1 }, packs: {}, items: {} };
  S.owned.items = S.owned.items || {};
  S.market = S.market || { inflation: 1, catMod: {}, drift: {} };
  S.stats = S.stats || {};
  S.fleet = S.fleet || []; S.branches = S.branches || []; S.ownedLand = S.ownedLand || [];
  S.central = S.central || { built: false, crates: 0 };
  S.boosts = S.boosts || [];
  S.custom = S.custom || [];
  for (const p of S.custom) registerCustomProduct(p);
  S._loadedAt = head ? head.t : 0;
  return S;
}

export function saveSlot(slot, S) {
  const st = store();
  const key = PFX + 'slot' + slot;
  const data = serialize(S);
  try {
    const prev = st.getItem(key);
    if (prev) st.setItem(key + '_bak', prev);
    st.setItem(key + '_tmp', data);
    // verify the temp write before committing
    if (st.getItem(key + '_tmp') !== data) throw new Error('verify');
    st.setItem(key, data);
    st.removeItem(key + '_tmp');
    const meta = slotMeta(S);
    st.setItem(key + '_meta', JSON.stringify(meta));
    return true;
  } catch (e) { return false; }
}
export function slotMeta(S) {
  return { name: S.name, mode: S.mode, day: S.day, money: Math.round(S.money), level: S.store.level, plvl: S.level, gems: S.gems, t: Date.now(), district: S.district, branches: S.branches.length };
}
export function loadSlot(slot) {
  const st = store();
  const key = PFX + 'slot' + slot;
  let S = parse(st.getItem(key));
  if (S) return { S, from: 'main' };
  S = parse(st.getItem(key + '_bak'));
  if (S) return { S, from: 'backup' };
  S = parse(st.getItem(key + '_tmp'));
  if (S) return { S, from: 'tmp' };
  return null;
}
export function listSlots() {
  const st = store();
  const out = [];
  for (let i = 1; i <= SLOTS; i++) {
    const key = PFX + 'slot' + i;
    let m = null;
    try { m = JSON.parse(st.getItem(key + '_meta') || 'null'); } catch (e) { m = null; }
    const has = !!(st.getItem(key) || st.getItem(key + '_bak'));
    out.push({ slot: i, has, meta: has ? m : null });
  }
  return out;
}
export function deleteSlot(slot) {
  const st = store(); const key = PFX + 'slot' + slot;
  for (const s of ['', '_bak', '_tmp', '_meta']) st.removeItem(key + s);
}
export function lastSlot() { const v = store().getItem(PFX + 'last'); return v ? +v : 0; }
export function setLastSlot(n) { try { store().setItem(PFX + 'last', String(n)); } catch (e) { /* ignore */ } }

// global (non-game) profile: language, volumes, quality, purchases that belong to the user
export function loadProfile() {
  try { return JSON.parse(store().getItem(PFX + 'profile') || '{}') || {}; } catch (e) { return {}; }
}
export function saveProfile(p) { try { store().setItem(PFX + 'profile', JSON.stringify(p)); } catch (e) { /* ignore */ } }
