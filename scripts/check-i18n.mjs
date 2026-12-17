// Checks that every t('key') used in the UI exists in the dictionary (FA + EN), including dynamic key families.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { DICT } = await import(path.join(root, 'src/ui/i18n.js'));
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const used = new Set();
for (const f of [...walk(path.join(root, 'src/ui')), path.join(root, 'src/main.js')]) {
  if (f.includes('/i18n')) continue;
  const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(/\bt\('([a-zA-Z0-9_]+)'/g)) used.add(m[1]);
}
for (const f of walk(path.join(root, 'src/sim'))) { const s = fs.readFileSync(f, 'utf8'); for (const m of s.matchAll(/notify\(S, '([a-zA-Z0-9_]+)'/g)) used.add(m[1]); }
const cat = await import(path.join(root, 'src/data/catalog.js'));
const fam = (p, list) => list.forEach((k) => used.add(p + k));
fam('sort_', ['name', 'price', 'profit', 'demand', 'stock', 'sold']); fam('st_', ['dry', 'cold', 'frozen', 'fresh']); fam('season_', ['spring', 'summer', 'autumn', 'winter']);
fam('os_', ['prep', 'transit', 'arrived', 'unloading']); fam('ct_', Object.keys(cat.CUSTOMER_TYPES)); fam('task_', ['carry', 'clean', 'fetch', 'go', 'leave', 'rest', 'work', 'idle']);
fam('mod_', ['demand', 'cost', 'price', 'shortage', 'traffic', 'supplierDisc', 'outage', 'income', 'custBoost', 'fastDelivery', 'nextOrderDisc']); fam('ec_', cat.EQUIP_CATS);
fam('goal_', ['netProfit', 'served', 'maxSpoiled', 'money', 'avgSat']); fam('x_', ['cogs', 'wages', 'rent', 'power', 'transport', 'waste', 'theft', 'marketing', 'maint', 'tax', 'other', 'capex']);
fam('ev_', Object.keys(cat.EVENTS)); fam('mode_', ['story', 'free', 'challenge', 'tycoon', 'story_d', 'free_d', 'challenge_d', 'tycoon_d']); fam('diff_', ['easy', 'normal', 'hard']); fam('q_', ['low', 'medium', 'high']);
fam('ad_', ['unavailable', 'cap', 'cooldown', 'busy', 'skipped', 'bad']); fam('purchase_', ['unavailable', 'cancelled', 'bad']);
fam('', ['c_express', 'c_accept', 'c_repair_now', 'c_repair_later', 'c_ok', 'c_rent_gen', 'c_wait', 'c_counter_ad', 'c_ignore']);
fam('', ['e_money', 'e_level', 'e_gems', 'e_overlap', 'e_outside', 'e_entrance', 'e_wall', 'e_access', 'e_blocks', 'e_operator', 'e_storage', 'e_nostock', 'e_lastcheckout', 'e_name', 'e_price', 'e_limit2', 'e_plvl', 'e_rep', 'e_branches', 'e_max', 'e_exists', 'e_unavail', 'e_adcap', 'e_adcool', 'e_busy', 'e_adskip', 'e_needbranch', 'e_active', 'e_limit', 'e_wh_dry', 'e_wh_cold', 'e_wh_frozen', 'e_truck', 'e_min', 'e_empty']);
fam('', ['h_goal', 'h_move', 'h_stock', 'h_orders', 'h_checkout', 'h_staff', 'h_grow'].flatMap((k) => [k, k + '_t'])); fam('', ['earn_1', 'earn_2', 'earn_3', 'earn_4']);
const bad = [];
for (const k of [...used].sort()) { if (k.endsWith('_') && !DICT[k]) continue; const v = DICT[k]; if (!v || !v[0] || !v[1]) bad.push(k); }
if (process.argv.includes('--list')) console.log(bad.join(' '));
console.log('i18n: ' + used.size + ' keys used, ' + Object.keys(DICT).length + ' defined, ' + bad.length + ' missing');
if (bad.length) { if (!process.argv.includes('--list')) console.log('missing: ' + bad.join(', ')); process.exit(1); }
