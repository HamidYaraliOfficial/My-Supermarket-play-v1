import test from 'node:test'; import assert from 'node:assert/strict';
import { PRODUCTS, CATEGORIES, PRODUCT_BY_ID } from '../../src/data/products.js';
import { SUPPLIERS, DISTRICTS, CUSTOMER_TYPES, STAFF_ROLES, STORE_LEVELS, EQUIP, MISSIONS, ACHIEVEMENTS, EVENTS, CHALLENGES } from '../../src/data/catalog.js';
import { DICT } from '../../src/ui/i18n.js';

test('product database: 500+ distinct products in 13 categories', () => {
  assert.ok(PRODUCTS.length >= 500, 'products: ' + PRODUCTS.length);
  assert.equal(CATEGORIES.length, 13);
  assert.equal(new Set(PRODUCTS.map((p) => p.id)).size, PRODUCTS.length, 'ids unique');
  assert.equal(new Set(PRODUCTS.map((p) => p.fa)).size, PRODUCTS.length, 'Persian names unique');
  assert.equal(new Set(PRODUCTS.map((p) => p.en)).size, PRODUCTS.length, 'English names unique');
  for (const c of CATEGORIES) assert.ok(PRODUCTS.some((p) => p.cat === c.key), 'category has products: ' + c.key);
});
test('every product has valid price, storage, size, demand and names', () => {
  for (const p of PRODUCTS) {
    assert.ok(p.fa && p.en && p.emoji, p.id + ' names/emoji');
    assert.ok(p.price > 0 && Number.isFinite(p.price), p.id + ' price');
    assert.ok(['dry', 'cold', 'frozen', 'fresh'].includes(p.st), p.id + ' storage ' + p.st);
    assert.ok(p.space > 0, p.id + ' space');
    assert.ok(p.demand > 0 && p.demand <= 1.01, p.id + ' demand');
    assert.ok(p.life >= 0, p.id + ' life');
    assert.equal(PRODUCT_BY_ID[p.id], p);
  }
  assert.ok(PRODUCTS.some((p) => p.st === 'frozen') && PRODUCTS.some((p) => p.st === 'cold') && PRODUCTS.some((p) => p.st === 'fresh'));
});
test('catalog sizes required by the design: 12 staff roles, 7 store levels, 9 districts, 12 customer types, 4+ suppliers', () => {
  assert.equal(Object.keys(STAFF_ROLES).length, 12);
  assert.equal(STORE_LEVELS.length, 7);
  assert.equal(DISTRICTS.length, 9);
  assert.equal(Object.keys(CUSTOMER_TYPES).length, 12);
  assert.ok(SUPPLIERS.length >= 6);
  assert.ok(Object.keys(EQUIP).length >= 40);
  assert.ok(MISSIONS.length >= 30 && ACHIEVEMENTS.length >= 8 && Object.keys(EVENTS).length >= 10 && CHALLENGES.length >= 5);
  for (let i = 1; i < STORE_LEVELS.length; i++) assert.ok(STORE_LEVELS[i].W > STORE_LEVELS[i - 1].W && STORE_LEVELS[i].cost > STORE_LEVELS[i - 1].cost, 'levels grow');
});
test('every product category is served by a supplier', () => {
  for (const c of CATEGORIES) assert.ok(SUPPLIERS.some((s) => s.cats.includes(c.key)), 'supplier for ' + c.key);
});
test('i18n: every entry has non-empty Persian and English with the same {placeholders}', () => {
  const ph = (s) => (String(s).match(/\{[a-zA-Z0-9_]+\}/g) || []).sort().join(',');
  let n = 0;
  for (const k of Object.keys(DICT)) {
    const v = DICT[k]; n++;
    assert.ok(Array.isArray(v) && v.length >= 2 && String(v[0]).length && String(v[1]).length, 'entry ' + k);
    assert.equal(ph(v[0]), ph(v[1]), 'placeholders differ in ' + k);
  }
  assert.ok(n >= 500, 'dict size ' + n);
});
