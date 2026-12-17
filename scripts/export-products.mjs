// Exports the offline product database to docs/products/products.json and products.csv. usage: node scripts/export-products.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { PRODUCTS, CATEGORIES } from '../src/data/products.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const out = path.join(root, 'docs/products'); fs.mkdirSync(out, { recursive: true });
const cat = Object.fromEntries(CATEGORIES.map((c) => [c.key, c]));
const rows = PRODUCTS.map((p) => ({ id: p.id, category: p.cat, category_en: cat[p.cat].en, category_fa: cat[p.cat].fa, name_fa: p.fa, name_en: p.en, retail_price: p.price, wholesale_cost: p.cost, storage: p.st, shelf_life_days: p.life, space_units: p.space, base_demand: p.demand }));
fs.writeFileSync(path.join(out, 'products.json'), JSON.stringify(rows, null, 1));
const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
const keys = Object.keys(rows[0]);
fs.writeFileSync(path.join(out, 'products.csv'), '﻿' + keys.join(',') + '\n' + rows.map((r) => keys.map((k) => q(r[k])).join(',')).join('\n') + '\n');
console.log(rows.length + ' products exported to docs/products/');
