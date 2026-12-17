// Game catalogs: equipment, suppliers, districts, customers, staff, marketing, packs, missions…
// All names are original/fictional. My Supermarket — Hamid & Hamed Yarali

// ---------- Equipment (build mode) ----------
// w,d = footprint in grid cells (1 cell = 1 m). slots/vol/st = shelf slots, slot volume, storage type.
// ceil = mounted on ceiling/wall (does not block walking). gems = premium decoration price.
export const EQUIP = {
  small_shelf: { cat: 'shelf', fa: 'قفسه کوچک', en: 'Small Shelf', w: 2, d: 1, cost: 400, lvl: 1, model: 'shelf', h: 1.3, slots: 4, vol: 10, st: 'dry', color: '#e9eef3' },
  wall_shelf: { cat: 'shelf', fa: 'قفسه دیواری', en: 'Wall Shelf', w: 2, d: 1, cost: 650, lvl: 1, model: 'shelf', h: 2.1, slots: 6, vol: 10, st: 'dry', wall: true, color: '#dfe6ec' },
  produce_stand: { cat: 'shelf', fa: 'غرفه میوه و سبزی', en: 'Produce Stand', w: 2, d: 2, cost: 1100, lvl: 1, model: 'produce', h: 0.95, slots: 4, vol: 16, st: 'fresh', color: '#b5835a' },
  large_shelf: { cat: 'shelf', fa: 'قفسه بزرگ', en: 'Large Shelf', w: 3, d: 1, cost: 950, lvl: 2, model: 'shelf', h: 1.9, slots: 9, vol: 12, st: 'dry', color: '#e9eef3' },
  bakery_rack: { cat: 'shelf', fa: 'قفسه نان و شیرینی', en: 'Bakery Rack', w: 2, d: 1, cost: 700, lvl: 2, model: 'bakery', h: 1.5, slots: 4, vol: 12, st: 'dry', color: '#a0703f' },
  gondola: { cat: 'shelf', fa: 'قفسه دوطرفه', en: 'Double-sided Gondola', w: 3, d: 2, cost: 1700, lvl: 3, model: 'gondola', h: 1.6, slots: 12, vol: 12, st: 'dry', two: true, color: '#eef2f6' },
  fridge: { cat: 'cold', fa: 'یخچال ایستاده', en: 'Upright Fridge', w: 2, d: 1, cost: 1800, lvl: 1, model: 'fridge', h: 2.0, slots: 4, vol: 10, st: 'cold', power: 1.2, color: '#f4f8fb' },
  freezer: { cat: 'cold', fa: 'فریزر صندوقی', en: 'Chest Freezer', w: 2, d: 1, cost: 2200, lvl: 2, model: 'freezer', h: 0.9, slots: 4, vol: 10, st: 'frozen', power: 1.5, color: '#eaf4ff' },
  open_chiller: { cat: 'cold', fa: 'یخچال روباز', en: 'Open Chiller', w: 3, d: 1, cost: 3200, lvl: 3, model: 'chiller', h: 1.8, slots: 8, vol: 12, st: 'cold', power: 2.0, color: '#2d3e50' },
  freezer_up: { cat: 'cold', fa: 'فریزر ایستاده', en: 'Upright Freezer', w: 2, d: 1, cost: 3400, lvl: 4, model: 'fridge', h: 2.0, slots: 6, vol: 10, st: 'frozen', power: 2.0, color: '#d8ecff' },
  checkout_manual: { cat: 'checkout', fa: 'صندوق دستی', en: 'Manual Register', w: 2, d: 1, cost: 500, lvl: 1, model: 'checkout', speed: 2.0, color: '#b98b5e' },
  checkout_normal: { cat: 'checkout', fa: 'صندوق معمولی', en: 'Standard Register', w: 2, d: 1, cost: 1600, lvl: 2, model: 'checkout', speed: 3.0, color: '#7f8c8d' },
  checkout_pro: { cat: 'checkout', fa: 'صندوق حرفه‌ای', en: 'Pro Register', w: 2, d: 1, cost: 3600, lvl: 4, model: 'checkout', speed: 4.5, belt: 1, color: '#2c3e50' },
  checkout_multi: { cat: 'checkout', fa: 'صندوق چندمنظوره', en: 'Multi-purpose Register', w: 3, d: 1, cost: 6000, lvl: 5, model: 'checkout', speed: 6.0, belt: 1, color: '#1f618d' },
  self_checkout: { cat: 'checkout', fa: 'صندوق خودپرداز', en: 'Self Checkout', w: 1, d: 1, cost: 5200, lvl: 5, model: 'selfcheck', speed: 2.6, self: true, color: '#34495e' },
  basket_stand: { cat: 'service', fa: 'جای سبد خرید', en: 'Basket Stand', w: 1, d: 1, cost: 150, lvl: 1, model: 'basket', comfort: 2, color: '#e74c3c' },
  cart_corral: { cat: 'service', fa: 'جای چرخ خرید', en: 'Shopping Cart Bay', w: 2, d: 1, cost: 450, lvl: 2, model: 'cart', comfort: 3, bulk: 1, color: '#95a5a6' },
  price_board: { cat: 'service', fa: 'تابلو قیمت', en: 'Price Board', w: 1, d: 1, cost: 220, lvl: 1, model: 'board', priceSat: 2, color: '#f1c40f' },
  trash_bin: { cat: 'service', fa: 'سطل زباله', en: 'Trash Bin', w: 1, d: 1, cost: 180, lvl: 1, model: 'bin', clean: 6, color: '#27ae60' },
  ceiling_light: { cat: 'utility', fa: 'چراغ سقفی', en: 'Ceiling Light', w: 1, d: 1, cost: 260, lvl: 1, model: 'light', light: 6, power: 0.1, ceil: true, color: '#fffbe6' },
  camera: { cat: 'utility', fa: 'دوربین امنیتی', en: 'Security Camera', w: 1, d: 1, cost: 900, lvl: 2, model: 'camera', security: 12, ceil: true, color: '#2c3e50' },
  ac_unit: { cat: 'utility', fa: 'سیستم تهویه', en: 'Air Conditioner', w: 1, d: 1, cost: 1400, lvl: 2, model: 'ac', comfort: 5, power: 1.0, ceil: true, color: '#ecf0f1' },
  fire_alarm: { cat: 'utility', fa: 'سیستم اعلام حریق', en: 'Fire Alarm', w: 1, d: 1, cost: 600, lvl: 2, model: 'alarm', safety: 1, ceil: true, color: '#e74c3c' },
  generator: { cat: 'utility', fa: 'برق اضطراری', en: 'Backup Generator', w: 1, d: 1, cost: 4200, lvl: 3, model: 'generator', backup: 1, color: '#f39c12' },
  safe_box: { cat: 'utility', fa: 'صندوق امن', en: 'Safe', w: 1, d: 1, cost: 1500, lvl: 3, model: 'safe', security: 6, color: '#566573' },
  security_gate: { cat: 'utility', fa: 'گیت امنیتی', en: 'Security Gate', w: 1, d: 1, cost: 2500, lvl: 4, model: 'gate', security: 18, color: '#bdc3c7' },
  plant: { cat: 'decor', fa: 'گلدان', en: 'Potted Plant', w: 1, d: 1, cost: 120, lvl: 1, model: 'plant', decor: 3, color: '#27ae60' },
  bench: { cat: 'decor', fa: 'نیمکت', en: 'Bench', w: 2, d: 1, cost: 300, lvl: 2, model: 'bench', comfort: 2, decor: 1, color: '#a0703f' },
  staff_room: { cat: 'staff', fa: 'اتاق استراحت کارکنان', en: 'Staff Room', w: 3, d: 2, cost: 2600, lvl: 2, model: 'room', rest: 1, label: '☕', color: '#d6eaf8' },
  restroom: { cat: 'staff', fa: 'سرویس بهداشتی', en: 'Restroom', w: 2, d: 2, cost: 2000, lvl: 3, model: 'room', comfort: 6, label: 'WC', color: '#e8f8f5' },
  office: { cat: 'staff', fa: 'اتاق مدیریت', en: 'Manager Office', w: 3, d: 2, cost: 3200, lvl: 3, model: 'room', office: 1, label: '📋', color: '#fdebd0' },
  // premium decoration (buy with coins or gems)
  store_sign: { cat: 'decor', fa: 'تابلوی فروشگاه', en: 'Store Sign', w: 1, d: 1, cost: 900, gems: 10, lvl: 1, model: 'sign', decor: 5, color: '#e67e22' },
  big_plant: { cat: 'decor', fa: 'گیاه تزئینی بزرگ', en: 'Large Decorative Plant', w: 1, d: 1, cost: 800, gems: 8, lvl: 2, model: 'tree', decor: 6, color: '#1e8449' },
  seasonal_decor: { cat: 'decor', fa: 'دکوراسیون فصلی', en: 'Seasonal Decoration', w: 1, d: 1, cost: 700, gems: 6, lvl: 1, model: 'seasonal', decor: 5, color: '#c0392b' },
  lux_light: { cat: 'utility', fa: 'نورپردازی حرفه‌ای', en: 'Pro Lighting', w: 1, d: 1, cost: 1100, gems: 10, lvl: 2, model: 'chandelier', light: 12, decor: 3, ceil: true, power: 0.2, color: '#f9e79f' },
  lux_shelf: { cat: 'shelf', fa: 'قفسه ویژه', en: 'Premium Shelf', w: 3, d: 1, cost: 3000, gems: 25, lvl: 2, model: 'shelf', h: 1.9, slots: 9, vol: 13, st: 'dry', decor: 4, color: '#c8a26b' },
  vitrine: { cat: 'shelf', fa: 'ویترین اختصاصی', en: 'Display Showcase', w: 2, d: 1, cost: 4000, gems: 30, lvl: 3, model: 'vitrine', h: 1.4, slots: 4, vol: 10, st: 'dry', decor: 6, color: '#d5dbdb' },
  lux_fridge: { cat: 'cold', fa: 'یخچال لوکس', en: 'Luxury Fridge', w: 3, d: 1, cost: 6500, gems: 45, lvl: 3, model: 'chiller', h: 1.9, slots: 9, vol: 13, st: 'cold', power: 1.6, decor: 4, color: '#7d6608' },
  fountain: { cat: 'decor', fa: 'آب‌نما', en: 'Fountain', w: 2, d: 2, cost: 6000, gems: 40, lvl: 3, model: 'fountain', decor: 14, color: '#5dade2' },
  statue: { cat: 'decor', fa: 'مجسمه', en: 'Statue', w: 1, d: 1, cost: 3500, gems: 25, lvl: 3, model: 'statue', decor: 9, color: '#d5d8dc' },
  manager_desk: { cat: 'decor', fa: 'مبلمان مدیریتی', en: 'Executive Furniture', w: 2, d: 1, cost: 2500, gems: 20, lvl: 3, model: 'desk', decor: 4, office: 0.5, color: '#6e2c00' },
  vip_entrance: { cat: 'decor', fa: 'ورودی ویژه', en: 'Grand Entrance Arch', w: 2, d: 1, cost: 5000, gems: 35, lvl: 4, model: 'arch', decor: 12, color: '#d4ac0d' },
};
export const EQUIP_CATS = ['shelf', 'cold', 'checkout', 'service', 'utility', 'decor', 'staff'];

export const FLOORS = [
  { key: 'tile_gray', fa: 'سرامیک طوسی', en: 'Grey Tiles', color: '#d5dbe0', alt: '#c9d0d6', cost: 0 },
  { key: 'tile_white', fa: 'سرامیک سفید', en: 'White Tiles', color: '#f2f3f5', alt: '#e6e8eb', cost: 400 },
  { key: 'checker', fa: 'شطرنجی', en: 'Checkerboard', color: '#f4f6f7', alt: '#566573', cost: 900 },
  { key: 'wood', fa: 'پارکت چوبی', en: 'Wood Parquet', color: '#c8a27a', alt: '#b8916a', cost: 1200 },
  { key: 'mint', fa: 'کفپوش نعنایی', en: 'Mint Vinyl', color: '#cdeee0', alt: '#bfe5d4', cost: 700 },
  { key: 'marble', fa: 'سنگ مرمر لوکس', en: 'Luxury Marble', color: '#efebe4', alt: '#e2dbd0', cost: 5000, gems: 30 },
  { key: 'dark_modern', fa: 'کفپوش مدرن تیره', en: 'Modern Dark Floor', color: '#3b4552', alt: '#343d49', cost: 4500, gems: 25 },
];
export const WALLS = [
  { key: 'white', fa: 'سفید', en: 'White', color: '#f4f1ea', cost: 0 },
  { key: 'mint', fa: 'نعنایی', en: 'Mint', color: '#bfe8d6', cost: 300 },
  { key: 'peach', fa: 'هلویی', en: 'Peach', color: '#f8d3b8', cost: 300 },
  { key: 'sky', fa: 'آسمانی', en: 'Sky Blue', color: '#c7e3f7', cost: 300 },
  { key: 'modern_gray', fa: 'طوسی مدرن', en: 'Modern Grey', color: '#7b8a99', cost: 800 },
  { key: 'brick', fa: 'آجری', en: 'Brick', color: '#b5654a', cost: 3000, gems: 20 },
  { key: 'wood_panel', fa: 'دیوارپوش چوبی', en: 'Wood Panels', color: '#8b5e3c', cost: 3500, gems: 25 },
];
export const COLOR_SWATCHES = ['#e9eef3', '#f9e79f', '#aed6f1', '#a9dfbf', '#f5b7b1', '#d7bde2', '#f0b27a', '#2c3e50', '#c8a26b', '#e74c3c'];

// ---------- Suppliers ----------
export const SUPPLIERS = [
  { key: 'food', fa: 'عمده‌فروشی مواد غذایی آریا', en: 'Arya Food Wholesale', cats: ['STA', 'MEA', 'BAK', 'SNK'], mult: 1.0, min: 250, ship: 60, shipVol: 0.5, prep: 60, travel: 120, quality: 0.8, rel: 0.9, bulk: [[40, 0.03], [120, 0.06], [300, 0.1]], limit: 300, lvl: 1 },
  { key: 'dairy', fa: 'شرکت لبنیات دشت‌نور', en: 'Dashtnour Dairy Co.', cats: ['DAI'], mult: 0.98, min: 150, ship: 50, shipVol: 0.6, prep: 30, travel: 90, quality: 0.9, rel: 0.95, bulk: [[40, 0.03], [100, 0.07]], limit: 200, lvl: 1, cold: true },
  { key: 'fresh', fa: 'تره‌بار سبزینه', en: 'Sabzineh Fresh Produce', cats: ['PRO'], mult: 0.96, min: 120, ship: 40, shipVol: 0.5, prep: 20, travel: 60, quality: 0.85, rel: 0.9, bulk: [[50, 0.04], [150, 0.08]], limit: 250, lvl: 1, cold: true },
  { key: 'drinks', fa: 'پخش نوشیدنی آبشار', en: 'Cascade Beverage Distribution', cats: ['BEV'], mult: 0.97, min: 200, ship: 55, shipVol: 0.45, prep: 45, travel: 100, quality: 0.85, rel: 0.92, bulk: [[48, 0.04], [144, 0.08], [400, 0.12]], limit: 500, lvl: 1 },
  { key: 'hygiene', fa: 'شرکت بهداشتی نیلوفر', en: 'Niloufar Personal Care', cats: ['HYG', 'BAB'], mult: 1.0, min: 200, ship: 50, shipVol: 0.4, prep: 60, travel: 120, quality: 0.85, rel: 0.95, bulk: [[30, 0.03], [100, 0.07]], limit: 300, lvl: 1 },
  { key: 'detergent', fa: 'تأمین شوینده پاکان', en: 'Pakan Detergent Supply', cats: ['CLN'], mult: 0.98, min: 180, ship: 50, shipVol: 0.45, prep: 60, travel: 110, quality: 0.85, rel: 0.93, bulk: [[30, 0.04], [100, 0.08]], limit: 300, lvl: 1 },
  { key: 'home', fa: 'لوازم خانگی خانه‌مهر', en: 'Khaneh-Mehr Household Goods', cats: ['HOM', 'PET'], mult: 1.0, min: 200, ship: 55, shipVol: 0.4, prep: 90, travel: 150, quality: 0.8, rel: 0.9, bulk: [[30, 0.04], [80, 0.08]], limit: 200, lvl: 1 },
  { key: 'seasonal', fa: 'تأمین فصلی جشنواره', en: 'Jashnvareh Seasonal Supply', cats: ['SEA'], mult: 1.02, min: 150, ship: 45, shipVol: 0.4, prep: 60, travel: 120, quality: 0.8, rel: 0.88, bulk: [[30, 0.05], [100, 0.1]], limit: 200, lvl: 1 },
  { key: 'mega', fa: 'هایپر عمده شهر', en: 'City Mega Wholesale', cats: ['STA', 'BAK', 'SNK', 'BEV', 'HYG', 'CLN', 'HOM', 'BAB', 'PET'], mult: 0.91, min: 2500, ship: 120, shipVol: 0.35, prep: 240, travel: 300, quality: 0.75, rel: 0.82, bulk: [[200, 0.04], [600, 0.08]], limit: 800, lvl: 6 },
  { key: 'premium', fa: 'تأمین‌کننده ممتاز برتر', en: 'Bartar Premium Supply', cats: ['DAI', 'PRO', 'MEA', 'BAK', 'BEV'], mult: 1.12, min: 400, ship: 70, shipVol: 0.5, prep: 30, travel: 60, quality: 1.0, rel: 0.99, bulk: [[50, 0.02]], limit: 200, lvl: 5, cold: true },
];

// ---------- Districts of SHOPVILLE ----------
export const DISTRICTS = [
  { key: 'residential', fa: 'منطقه مسکونی', en: 'Residential Area', traffic: 14, wealth: 1.0, sens: 1.1, rent: 3, land: 60000, car: 0.3, gx: 0, gz: 0, color: '#f5cba7', mix: { economic: 3, normal: 4, family: 4, senior: 2, student: 1, weekly: 2, discount: 2, loyal: 1 } },
  { key: 'commercial', fa: 'منطقه تجاری', en: 'Commercial District', traffic: 20, wealth: 1.1, sens: 1.0, rent: 5, land: 120000, car: 0.5, gx: 1, gz: 0, color: '#aed6f1', mix: { normal: 5, hasty: 3, family: 2, rich: 1, discount: 2, picky: 1 } },
  { key: 'office', fa: 'منطقه اداری', en: 'Office District', traffic: 18, wealth: 1.2, sens: 0.9, rent: 6, land: 150000, car: 0.4, gx: 2, gz: 0, color: '#d6dbdf', mix: { hasty: 5, normal: 3, rich: 2, student: 1 } },
  { key: 'industrial', fa: 'منطقه صنعتی', en: 'Industrial Zone', traffic: 10, wealth: 0.85, sens: 1.3, rent: 1.8, land: 40000, car: 0.6, gx: 0, gz: 1, color: '#c39b77', mix: { economic: 5, bulk: 3, hasty: 2, normal: 2 } },
  { key: 'downtown', fa: 'مرکز پرتردد شهر', en: 'Busy Downtown', traffic: 26, wealth: 1.0, sens: 1.0, rent: 7, land: 200000, car: 0.3, gx: 1, gz: 1, color: '#f9e79f', mix: { normal: 4, hasty: 4, student: 3, economic: 2, rich: 1, discount: 1 } },
  { key: 'tourist', fa: 'منطقه گردشگری', en: 'Tourist Quarter', traffic: 16, wealth: 1.3, sens: 0.8, rent: 6, land: 180000, car: 0.5, gx: 2, gz: 1, color: '#a3e4d7', mix: { normal: 3, rich: 3, hasty: 2, picky: 2, family: 2 } },
  { key: 'suburb', fa: 'حاشیه شهر', en: 'Suburbs', traffic: 8, wealth: 0.9, sens: 1.2, rent: 1.5, land: 30000, car: 0.9, gx: 0, gz: 2, color: '#abebc6', mix: { family: 5, weekly: 4, bulk: 2, economic: 2, senior: 1 } },
  { key: 'luxury', fa: 'منطقه لوکس', en: 'Luxury Hills', traffic: 9, wealth: 1.8, sens: 0.6, rent: 9, land: 300000, car: 0.8, gx: 1, gz: 2, color: '#d7bde2', mix: { rich: 6, picky: 4, normal: 2, family: 1 } },
  { key: 'modern', fa: 'منطقه مدرن', en: 'Tech & Modern City', traffic: 15, wealth: 1.5, sens: 0.8, rent: 8, land: 260000, car: 0.6, gx: 2, gz: 2, color: '#85c1e9', mix: { rich: 3, normal: 3, picky: 3, student: 2, hasty: 2 } },
];

// ---------- Customer types ----------
// sens = price sensitivity, pat = queue patience (game minutes), deal = attraction to discounts
export const CUSTOMER_TYPES = {
  economic: { fa: 'اقتصادی', en: 'Budget shopper', budget: [80, 260], sens: 1.6, speed: 1.0, pat: 14, items: [2, 5], deal: 1.5, qty: 1, sub: 0.7, color: '#7f8c8d', aff: { STA: 1.5, PRO: 1.2 } },
  normal: { fa: 'معمولی', en: 'Regular', budget: [120, 420], sens: 1.0, speed: 1.0, pat: 12, items: [2, 6], deal: 0.8, qty: 1, sub: 0.6, color: '#3498db', aff: {} },
  rich: { fa: 'ثروتمند', en: 'Wealthy', budget: [450, 1600], sens: 0.4, speed: 1.0, pat: 9, items: [3, 8], deal: 0.2, qty: 1, sub: 0.5, color: '#8e44ad', aff: { MEA: 1.4, BAK: 1.3, BEV: 1.2 } },
  family: { fa: 'خانواده', en: 'Family', budget: [300, 950], sens: 1.1, speed: 0.85, pat: 16, items: [5, 11], deal: 1.0, qty: 1.4, sub: 0.7, color: '#e67e22', aff: { DAI: 1.4, BAB: 2.0, PRO: 1.3, BAK: 1.2 } },
  student: { fa: 'دانشجو', en: 'Student', budget: [50, 180], sens: 1.4, speed: 1.2, pat: 10, items: [1, 4], deal: 1.3, qty: 1, sub: 0.8, color: '#16a085', aff: { SNK: 2.0, BEV: 1.6, STA: 1.1 } },
  senior: { fa: 'سالمند', en: 'Senior', budget: [100, 360], sens: 1.2, speed: 0.65, pat: 20, items: [2, 5], deal: 1.0, qty: 1, sub: 0.5, color: '#95a5a6', aff: { PRO: 1.5, DAI: 1.3, BAK: 1.4 } },
  hasty: { fa: 'عجول', en: 'In a hurry', budget: [100, 500], sens: 0.8, speed: 1.5, pat: 5, items: [1, 3], deal: 0.4, qty: 1, sub: 0.8, color: '#e74c3c', aff: { BEV: 1.5, SNK: 1.4, BAK: 1.3 } },
  picky: { fa: 'سخت‌پسند', en: 'Picky', budget: [200, 700], sens: 0.9, speed: 0.9, pat: 11, items: [2, 6], deal: 0.6, qty: 1, sub: 0.2, color: '#c0392b', aff: { PRO: 1.3, MEA: 1.2 } },
  bulk: { fa: 'عمده‌خر', en: 'Bulk buyer', budget: [600, 2300], sens: 1.3, speed: 0.9, pat: 15, items: [4, 9], deal: 1.2, qty: 3.2, sub: 0.6, color: '#d35400', aff: { STA: 1.6, BEV: 1.4, CLN: 1.3, HYG: 1.2 } },
  loyal: { fa: 'وفادار', en: 'Loyal', budget: [150, 520], sens: 0.8, speed: 1.0, pat: 18, items: [3, 7], deal: 0.7, qty: 1, sub: 0.7, color: '#27ae60', aff: {}, loyal: 1 },
  discount: { fa: 'تخفیف‌جو', en: 'Deal hunter', budget: [80, 420], sens: 1.8, speed: 1.0, pat: 12, items: [2, 7], deal: 2.2, qty: 1.3, sub: 0.8, color: '#f1c40f', aff: {} },
  weekly: { fa: 'خرید هفتگی', en: 'Weekly shopper', budget: [400, 1250], sens: 1.0, speed: 0.9, pat: 18, items: [8, 14], deal: 1.0, qty: 1.3, sub: 0.6, color: '#2980b9', aff: { STA: 1.3, DAI: 1.3, PRO: 1.3, CLN: 1.2, HYG: 1.2 } },
};

// ---------- Staff ----------
export const STAFF_ROLES = {
  cashier: { fa: 'صندوق‌دار', en: 'Cashier', salary: 60, lvl: 1, color: '#e74c3c', floor: true },
  stocker: { fa: 'مسئول چیدن اجناس', en: 'Shelf Stocker', salary: 55, lvl: 1, color: '#27ae60', floor: true },
  cleaner: { fa: 'نیروی نظافت', en: 'Cleaner', salary: 45, lvl: 1, color: '#16a085', floor: true },
  warehouse: { fa: 'انباردار', en: 'Warehouse Keeper', salary: 60, lvl: 2, color: '#8e6e53', floor: false },
  receiver: { fa: 'مسئول دریافت بار', en: 'Goods Receiver', salary: 55, lvl: 2, color: '#d35400', floor: false },
  guard: { fa: 'نگهبان', en: 'Security Guard', salary: 65, lvl: 3, color: '#2c3e50', floor: true },
  orders: { fa: 'مدیر سفارشات', en: 'Purchasing Manager', salary: 110, lvl: 4, color: '#2980b9', floor: false },
  manager: { fa: 'مدیر فروشگاه', en: 'Store Manager', salary: 140, lvl: 5, color: '#34495e', floor: true },
  transport: { fa: 'کارگر حمل‌ونقل', en: 'Transport Worker', salary: 80, lvl: 5, color: '#f39c12', floor: false },
  accountant: { fa: 'حسابدار', en: 'Accountant', salary: 120, lvl: 6, color: '#7f8c8d', floor: false },
  marketer: { fa: 'بازاریاب', en: 'Marketer', salary: 110, lvl: 6, color: '#9b59b6', floor: false },
  branch_manager: { fa: 'مدیر شعبه', en: 'Branch Manager', salary: 200, lvl: 8, color: '#1abc9c', floor: false },
};
export const FIRST_NAMES = [
  ['علی', 'Ali', 'm'], ['رضا', 'Reza', 'm'], ['محمد', 'Mohammad', 'm'], ['امیر', 'Amir', 'm'], ['سینا', 'Sina', 'm'], ['کاوه', 'Kaveh', 'm'],
  ['آرش', 'Arash', 'm'], ['بهرام', 'Bahram', 'm'], ['پویا', 'Pouya', 'm'], ['حسین', 'Hossein', 'm'], ['مهدی', 'Mahdi', 'm'], ['نیما', 'Nima', 'm'],
  ['فرهاد', 'Farhad', 'm'], ['کیان', 'Kian', 'm'], ['سامان', 'Saman', 'm'], ['مریم', 'Maryam', 'f'], ['زهرا', 'Zahra', 'f'], ['سارا', 'Sara', 'f'],
  ['نگار', 'Negar', 'f'], ['الهام', 'Elham', 'f'], ['مینا', 'Mina', 'f'], ['شیرین', 'Shirin', 'f'], ['نرگس', 'Narges', 'f'], ['آزاده', 'Azadeh', 'f'],
  ['پریسا', 'Parisa', 'f'], ['یاسمن', 'Yasaman', 'f'], ['فاطمه', 'Fatemeh', 'f'], ['لیلا', 'Leila', 'f'], ['ترانه', 'Taraneh', 'f'], ['هانیه', 'Hanieh', 'f'],
];
export const LAST_NAMES = [
  ['احمدی', 'Ahmadi'], ['رضایی', 'Rezaei'], ['کریمی', 'Karimi'], ['حسینی', 'Hosseini'], ['موسوی', 'Mousavi'], ['جعفری', 'Jafari'], ['صادقی', 'Sadeghi'],
  ['نوری', 'Nouri'], ['کاظمی', 'Kazemi'], ['رحیمی', 'Rahimi'], ['محمدی', 'Mohammadi'], ['عباسی', 'Abbasi'], ['شریفی', 'Sharifi'], ['قاسمی', 'Ghasemi'],
  ['فرهادی', 'Farhadi'], ['امینی', 'Amini'], ['بهرامی', 'Bahrami'], ['زارعی', 'Zarei'], ['طاهری', 'Taheri'], ['یوسفی', 'Yousefi'],
];
export const SHIFTS = { morning: { fa: 'صبح', en: 'Morning' }, evening: { fa: 'عصر', en: 'Evening' }, full: { fa: 'تمام‌وقت', en: 'Full day' } };

// ---------- Warehouse units ----------
export const WH_UNITS = {
  rack: { fa: 'قفسه انبار', en: 'Storage Rack', cost: 800, dry: 60, lvl: 1 },
  food_storage: { fa: 'انبار مواد غذایی', en: 'Food Storage Section', cost: 1500, dry: 110, lvl: 2 },
  hygiene_storage: { fa: 'انبار محصولات بهداشتی', en: 'Personal-care Storage', cost: 1200, dry: 80, lvl: 2 },
  cold_room: { fa: 'سردخانه', en: 'Cold Room', cost: 3500, cold: 70, lvl: 2, power: 1.5 },
  ind_freezer: { fa: 'فریزر صنعتی', en: 'Industrial Freezer', cost: 4000, frozen: 60, lvl: 3, power: 1.8 },
  receiving: { fa: 'محل دریافت سفارش', en: 'Receiving Area', cost: 1500, unload: 0.5, lvl: 2 },
  loading_bay: { fa: 'فضای بارگیری', en: 'Loading Bay', cost: 2500, truck: 80, lvl: 3 },
};
export const WH_BASE = { dry: 160, cold: 24, frozen: 12, truck: 140 };

// ---------- Vehicles ----------
export const VEHICLES = {
  pickup: { fa: 'وانت', en: 'Pickup', cost: 3000, cap: 40, cold: false, upkeep: 15, lvl: 3 },
  van: { fa: 'خودروی توزیع کالا', en: 'Delivery Van', cost: 6000, cap: 70, cold: false, upkeep: 22, lvl: 3 },
  small_truck: { fa: 'کامیون کوچک', en: 'Small Truck', cost: 9000, cap: 120, cold: false, upkeep: 30, lvl: 4 },
  reefer: { fa: 'کامیون یخچال‌دار', en: 'Refrigerated Truck', cost: 22000, cap: 110, cold: true, upkeep: 55, lvl: 5 },
  mid_truck: { fa: 'کامیون متوسط', en: 'Medium Truck', cost: 18000, cap: 220, cold: false, upkeep: 45, lvl: 5 },
  big_truck: { fa: 'کامیون بزرگ', en: 'Large Truck', cost: 34000, cap: 420, cold: false, upkeep: 70, lvl: 7 },
};

// ---------- Store levels ----------
export const STORE_LEVELS = [
  { lvl: 1, fa: 'مغازه کوچک', en: 'Small Shop', W: 10, D: 8, cost: 0, plvl: 1, rep: 0 },
  { lvl: 2, fa: 'فروشگاه محلی', en: 'Local Store', W: 14, D: 10, cost: 8000, plvl: 3, rep: 40 },
  { lvl: 3, fa: 'سوپرمارکت متوسط', en: 'Medium Supermarket', W: 18, D: 12, cost: 25000, plvl: 6, rep: 50 },
  { lvl: 4, fa: 'سوپرمارکت حرفه‌ای', en: 'Professional Supermarket', W: 22, D: 14, cost: 60000, plvl: 10, rep: 58 },
  { lvl: 5, fa: 'سوپرمارکت بزرگ', en: 'Large Supermarket', W: 26, D: 16, cost: 120000, plvl: 14, rep: 64, parking: true },
  { lvl: 6, fa: 'هایپرمارکت', en: 'Hypermarket', W: 32, D: 18, cost: 250000, plvl: 18, rep: 70, branches: 1 },
  { lvl: 7, fa: 'مجموعه فروشگاهی', en: 'Retail Group', W: 36, D: 20, cost: 500000, plvl: 22, rep: 75, branches: 2 },
];

// ---------- Branches ----------
export const BRANCH_SIZES = [
  { size: 1, fa: 'شعبه کوچک', en: 'Small Branch', mult: 0.6, staff: 180, setup: 15000 },
  { size: 2, fa: 'شعبه متوسط', en: 'Medium Branch', mult: 1.0, staff: 340, setup: 35000 },
  { size: 3, fa: 'شعبه بزرگ', en: 'Large Branch', mult: 1.6, staff: 600, setup: 80000 },
];
export const PRICE_MODES = {
  budget: { fa: 'اقتصادی', en: 'Budget', margin: 0.16, attract: 1.25, rep: 0.2 },
  standard: { fa: 'استاندارد', en: 'Standard', margin: 0.26, attract: 1.0, rep: 0 },
  premium: { fa: 'ممتاز', en: 'Premium', margin: 0.36, attract: 0.78, rep: 0.1 },
};

// ---------- Marketing ----------
export const MARKETING = {
  poster: { fa: 'پوستر', en: 'Posters', cost: 150, days: 2, boost: 0.05, lvl: 1, icon: '🖼️' },
  flyer: { fa: 'تراکت', en: 'Flyers', cost: 200, days: 2, boost: 0.07, lvl: 1, icon: '📄', types: ['economic', 'family'] },
  env_ads: { fa: 'تبلیغات محیطی', en: 'Street Ads', cost: 320, days: 3, boost: 0.08, lvl: 1, icon: '🪧' },
  discount_banner: { fa: 'بنر تخفیف', en: 'Discount Banner', cost: 260, days: 3, boost: 0.06, lvl: 1, icon: '🏷️', types: ['discount', 'economic'] },
  discount_card: { fa: 'کارت تخفیف', en: 'Discount Cards', cost: 800, days: 7, boost: 0.06, lvl: 2, icon: '💳', loyal: 0.06, types: ['loyal'] },
  billboard: { fa: 'بیلبورد', en: 'Billboard', cost: 1500, days: 5, boost: 0.18, lvl: 3, icon: '🏙️' },
  occasion_ads: { fa: 'تبلیغات مناسبتی', en: 'Occasion Ads', cost: 900, days: 4, boost: 0.14, lvl: 2, icon: '🎉', occasion: 1.6 },
  digital_ads: { fa: 'تبلیغات دیجیتال درون‌بازی', en: 'Digital Ads (in-game)', cost: 1200, days: 5, boost: 0.16, lvl: 3, icon: '📱', types: ['student', 'hasty', 'rich'] },
  city_ads: { fa: 'تبلیغات شهری', en: 'City-wide Ads', cost: 2600, days: 5, boost: 0.22, lvl: 4, icon: '📣', rep: 2 },
};
export const CAMPAIGNS = {
  weekend_discount: { fa: 'تخفیف آخر هفته', en: 'Weekend Discount', cost: 400, days: 7, disc: 0.1, cats: null, weekend: true, boost: 0.2, lvl: 2, icon: '🗓️' },
  food_festival: { fa: 'جشنواره مواد غذایی', en: 'Food Festival', cost: 900, days: 5, disc: 0.08, cats: ['STA', 'MEA', 'BAK'], boost: 0.15, lvl: 3, icon: '🍲' },
  dairy_sale: { fa: 'فروش ویژه لبنیات', en: 'Dairy Special Sale', cost: 500, days: 4, disc: 0.12, cats: ['DAI'], boost: 0.1, lvl: 2, icon: '🥛' },
  summer_sale: { fa: 'تخفیف محصولات تابستانی', en: 'Summer Sale', cost: 700, days: 5, disc: 0.15, cats: ['BEV', 'SEA'], season: 'summer', boost: 0.14, lvl: 2, icon: '☀️' },
  branch_opening: { fa: 'جشنواره بازگشایی شعبه', en: 'Branch Opening Festival', cost: 2500, days: 5, disc: 0.05, cats: null, boost: 0.3, branch: true, lvl: 6, icon: '🎊' },
  loyalty: { fa: 'کمپین مشتریان وفادار', en: 'Loyalty Campaign', cost: 1200, days: 7, disc: 0.03, cats: null, boost: 0.08, loyal: 0.12, rep: 3, lvl: 3, icon: '❤️' },
};

// ---------- Expansion packs & premium shop ----------
export const PACKS = [
  { key: 'modern_store', sku: 'pack_modern_store', fa: 'بسته فروشگاه مدرن', en: 'Modern Store Pack', gems: 120, icon: '🏬',
    items: [{ t: 'floor', k: 'dark_modern' }, { t: 'wall', k: 'modern_gray' }, { t: 'equip', k: 'lux_light', n: 4 }, { t: 'equip', k: 'self_checkout', n: 1 }] },
  { key: 'luxury_decor', sku: 'pack_luxury_decor', fa: 'بسته دکوراسیون لوکس', en: 'Luxury Decoration Pack', gems: 150, icon: '💎',
    items: [{ t: 'floor', k: 'marble' }, { t: 'equip', k: 'fountain', n: 1 }, { t: 'equip', k: 'statue', n: 2 }, { t: 'equip', k: 'big_plant', n: 4 }] },
  { key: 'fresh_market', sku: 'pack_fresh_market', fa: 'بسته بازار تازه', en: 'Fresh Market Pack', gems: 90, icon: '🥬',
    items: [{ t: 'equip', k: 'produce_stand', n: 3 }, { t: 'equip', k: 'open_chiller', n: 1 }, { t: 'wh', k: 'cold_room', n: 1 }] },
  { key: 'mega_expansion', sku: 'pack_mega_expansion', fa: 'بسته توسعه سوپرمارکت بزرگ', en: 'Mega Supermarket Expansion', gems: 220, icon: '🏗️',
    items: [{ t: 'coins', n: 30000 }, { t: 'equip', k: 'gondola', n: 4 }, { t: 'equip', k: 'checkout_pro', n: 2 }] },
  { key: 'shopping_mall', sku: 'pack_shopping_mall', fa: 'بسته مرکز خرید', en: 'Shopping Mall Pack', gems: 260, icon: '🏢',
    items: [{ t: 'equip', k: 'vip_entrance', n: 1 }, { t: 'equip', k: 'vitrine', n: 3 }, { t: 'equip', k: 'bench', n: 3 }, { t: 'wall', k: 'wood_panel' }] },
  { key: 'warehouse_exp', sku: 'pack_warehouse', fa: 'بسته توسعه انبار', en: 'Warehouse Expansion Pack', gems: 100, icon: '📦',
    items: [{ t: 'wh', k: 'food_storage', n: 2 }, { t: 'wh', k: 'ind_freezer', n: 1 }, { t: 'wh', k: 'loading_bay', n: 1 }] },
  { key: 'new_district', sku: 'pack_new_district', fa: 'بسته منطقه جدید شهر', en: 'New City District Pack', gems: 180, icon: '🗺️',
    items: [{ t: 'land', n: 1 }, { t: 'coins', n: 15000 }] },
  { key: 'premium_furniture', sku: 'pack_premium_furniture', fa: 'بسته مبلمان ممتاز', en: 'Premium Furniture Pack', gems: 110, icon: '🛋️',
    items: [{ t: 'equip', k: 'manager_desk', n: 1 }, { t: 'equip', k: 'lux_shelf', n: 3 }, { t: 'equip', k: 'lux_fridge', n: 1 }, { t: 'equip', k: 'store_sign', n: 1 }] },
];
export const GEM_PRODUCTS = [
  { sku: 'gems_small', gems: 80, fa: 'بسته کوچک الماس', en: 'Small Gem Pack' },
  { sku: 'gems_medium', gems: 250, fa: 'بسته متوسط الماس', en: 'Medium Gem Pack' },
  { sku: 'gems_large', gems: 700, fa: 'بسته بزرگ الماس', en: 'Large Gem Pack' },
  { sku: 'remove_ads', gems: 0, fa: 'حذف تبلیغات', en: 'Remove Ads', noAds: true },
];
export const AD_REWARDS = {
  income_boost: { fa: '۲۵٪ سود بیشتر به مدت ۴ ساعت بازی', en: '+25% profit for 4 game hours', icon: '📈' },
  capital: { fa: 'سرمایه کمکی', en: 'Support capital', icon: '💰' },
  supplier_discount: { fa: '۱۰٪ تخفیف عمده‌فروش برای سفارش بعدی', en: '10% wholesale discount on next order', icon: '🏷️' },
  free_goods: { fa: 'کالای رایگان محدود', en: 'Limited free goods', icon: '📦' },
  fast_delivery: { fa: 'تحویل سریع سفارش‌ها (۶ ساعت بازی)', en: 'Faster deliveries (6 game hours)', icon: '🚚' },
  customer_boost: { fa: 'جذب مشتری بیشتر (۳ ساعت بازی)', en: 'More customers (3 game hours)', icon: '🧲' },
  gems: { fa: '۲ الماس', en: '2 gems', icon: '💎' },
};

// ---------- Competitors ----------
export const COMPETITORS = [
  { key: 'city_fresh', fa: 'تازه‌شهر', en: 'City Fresh', district: 'residential', price: 0.96, variety: 140, service: 55, rep: 50, size: 2, cash: 40000, color: '#2ecc71' },
  { key: 'golden_basket', fa: 'سبد طلایی', en: 'Golden Basket', district: 'commercial', price: 1.0, variety: 220, service: 62, rep: 60, size: 3, cash: 90000, color: '#f1c40f' },
  { key: 'daily_plus', fa: 'روزانه پلاس', en: 'Daily Plus', district: 'downtown', price: 1.06, variety: 160, service: 58, rep: 55, size: 2, cash: 60000, color: '#3498db' },
  { key: 'mega_saver', fa: 'مگاصرفه', en: 'Mega Saver', district: 'industrial', price: 0.88, variety: 260, service: 45, rep: 46, size: 4, cash: 150000, color: '#e67e22' },
  { key: 'royal_market', fa: 'رویال مارکت', en: 'Royal Market', district: 'luxury', price: 1.3, variety: 200, service: 80, rep: 72, size: 3, cash: 200000, color: '#9b59b6' },
  { key: 'nova_mart', fa: 'نوا مارت', en: 'Nova Mart', district: 'modern', price: 1.12, variety: 210, service: 70, rep: 63, size: 3, cash: 120000, color: '#1abc9c' },
];
export const NEW_COMPETITOR_NAMES = [
  ['فروشگاه ستاره', 'Star Market'], ['هایپر آسمان', 'Sky Hyper'], ['مارکت نارنج', 'Naranj Market'], ['سوپر کوچه', 'Corner Super'], ['بازارچه پونه', 'Pooneh Bazaar'],
];

// ---------- Missions (Story) ----------
// type refers to a progress metric computed in sim/missions.js
export const MISSIONS = [
  { key: 'first_order', type: 'ordersReceived', target: 1, fa: 'اولین محموله را بخر و تحویل بگیر', en: 'Buy and receive your first shipment', r: { coins: 250, xp: 40 } },
  { key: 'sell10', type: 'sold', target: 10, fa: 'اولین ۱۰ محصول را بفروش', en: 'Sell your first 10 products', r: { coins: 200, xp: 40 } },
  { key: 'serve3', type: 'manualServed', target: 3, fa: '۳ مشتری را خودت پشت صندوق راه بینداز', en: 'Serve 3 customers yourself at the register', r: { coins: 200, xp: 40, gems: 2 } },
  { key: 'fill_shelves', type: 'fullShelves', target: 1, fa: 'همه قفسه‌ها را پر کن', en: 'Fill every shelf slot', r: { coins: 300, xp: 50 } },
  { key: 'set_price', type: 'priceChanges', target: 1, fa: 'قیمت فروش یک کالا را تغییر بده', en: 'Change the selling price of a product', r: { coins: 100, xp: 30 } },
  { key: 'customers20', type: 'served', target: 20, fa: '۲۰ مشتری جذب و تسویه کن', en: 'Serve 20 customers', r: { coins: 300, xp: 60 } },
  { key: 'first_build', type: 'built', target: 1, fa: 'یک تجهیز جدید در فروشگاه بساز', en: 'Place a new piece of equipment', r: { coins: 200, xp: 40 } },
  { key: 'first_fridge', type: 'coldUnits', target: 1, fa: 'اولین یخچال را بخر', en: 'Buy your first fridge', r: { coins: 400, xp: 60, gems: 3 } },
  { key: 'first_hire', type: 'staff', target: 1, fa: 'اولین کارمند را استخدام کن', en: 'Hire your first employee', r: { coins: 300, xp: 60 } },
  { key: 'sell100', type: 'sold', target: 100, fa: '۱۰۰ محصول بفروش', en: 'Sell 100 products', r: { coins: 500, xp: 80 } },
  { key: 'dairy_section', type: 'dairySlots', target: 3, fa: 'بخش لبنیات را افتتاح کن (۳ ردیف لبنیات)', en: 'Open a dairy section (3 dairy slots)', r: { coins: 500, xp: 80 } },
  { key: 'clean5', type: 'cleaned', target: 5, fa: '۵ نقطه کثیف را تمیز کن', en: 'Clean 5 dirty spots', r: { coins: 200, xp: 40 } },
  { key: 'second_checkout', type: 'checkouts', target: 2, fa: 'صندوق دوم را نصب کن', en: 'Install a second register', r: { coins: 500, xp: 80, gems: 3 } },
  { key: 'first_ad', type: 'adsRun', target: 1, fa: 'اولین تبلیغ را اجرا کن', en: 'Run your first advertisement', r: { coins: 300, xp: 60 } },
  { key: 'sat90', type: 'bestDaySat', target: 90, fa: 'رضایت ۹۰ درصدی مشتریان در یک روز', en: 'Reach 90% customer satisfaction in a day', r: { coins: 800, xp: 120, gems: 5 } },
  { key: 'expand2', type: 'storeLevel', target: 2, fa: 'فروشگاه را به فروشگاه محلی توسعه بده', en: 'Expand to a Local Store', r: { coins: 1000, xp: 150, gems: 5 } },
  { key: 'warehouse1', type: 'whUnits', target: 1, fa: 'انبار را توسعه بده', en: 'Upgrade your warehouse', r: { coins: 500, xp: 80 } },
  { key: 'profit500', type: 'bestDayProfit', target: 500, fa: 'سود خالص روزانه ۵۰۰ سکه', en: 'Make 500 coins net profit in one day', r: { coins: 600, xp: 100 } },
  { key: 'staff3', type: 'staff', target: 3, fa: '۳ کارمند داشته باش', en: 'Have 3 employees', r: { coins: 600, xp: 100 } },
  { key: 'sell1000', type: 'sold', target: 1000, fa: '۱۰۰۰ محصول بفروش', en: 'Sell 1,000 products', r: { coins: 1500, xp: 200, gems: 5 } },
  { key: 'cold_room', type: 'coldRoom', target: 1, fa: 'سردخانه بساز', en: 'Build a cold room', r: { coins: 1000, xp: 150 } },
  { key: 'expand3', type: 'storeLevel', target: 3, fa: 'به سوپرمارکت متوسط برس', en: 'Become a Medium Supermarket', r: { coins: 2500, xp: 300, gems: 8 } },
  { key: 'campaign1', type: 'campaignsRun', target: 1, fa: 'یک کمپین فروش برگزار کن', en: 'Run a sales campaign', r: { coins: 800, xp: 120 } },
  { key: 'first_truck', type: 'vehicles', target: 1, fa: 'اولین خودروی حمل را بخر', en: 'Buy your first delivery vehicle', r: { coins: 1500, xp: 200, gems: 5 } },
  { key: 'profit3000', type: 'bestDayProfit', target: 3000, fa: 'سود خالص روزانه ۳٬۰۰۰ سکه', en: 'Make 3,000 coins net profit in one day', r: { coins: 3000, xp: 400, gems: 8 } },
  { key: 'expand4', type: 'storeLevel', target: 4, fa: 'به سوپرمارکت حرفه‌ای برس', en: 'Become a Professional Supermarket', r: { coins: 6000, xp: 600, gems: 10 } },
  { key: 'branch1', type: 'branches', target: 1, fa: 'شعبه دوم را افتتاح کن', en: 'Open your second store (first branch)', r: { coins: 8000, xp: 800, gems: 12 } },
  { key: 'expand5', type: 'storeLevel', target: 5, fa: 'به سوپرمارکت بزرگ برس', en: 'Become a Large Supermarket', r: { coins: 12000, xp: 1000, gems: 15 } },
  { key: 'rank1', type: 'rank1', target: 1, fa: 'بهترین فروشگاه شهر شو', en: 'Become the best store in the city', r: { coins: 20000, xp: 1500, gems: 25 } },
  { key: 'expand6', type: 'storeLevel', target: 6, fa: 'هایپرمارکت بساز', en: 'Build a Hypermarket', r: { coins: 30000, xp: 2000, gems: 25 } },
  { key: 'expand7', type: 'storeLevel', target: 7, fa: 'مجموعه فروشگاهی تشکیل بده', en: 'Form a Retail Group', r: { coins: 60000, xp: 3000, gems: 50 } },
];

export const ACHIEVEMENTS = [
  { key: 'top_seller', fa: 'فروشنده برتر', en: 'Top Seller', metric: 'sold', tiers: [500, 5000, 50000], icon: '🏅' },
  { key: 'economist', fa: 'مدیر اقتصادی', en: 'Economic Manager', metric: 'totalProfit', tiers: [10000, 100000, 1000000], icon: '💹' },
  { key: 'layout_master', fa: 'استاد چیدمان', en: 'Layout Master', metric: 'built', tiers: [20, 60, 150], icon: '📐' },
  { key: 'discount_king', fa: 'پادشاه تخفیف', en: 'Discount King', metric: 'discountSold', tiers: [100, 1000, 10000], icon: '🏷️' },
  { key: 'mgmt_expert', fa: 'متخصص مدیریت', en: 'Management Expert', metric: 'hires', tiers: [5, 15, 40], icon: '🧑‍💼' },
  { key: 'customer_first', fa: 'مشتری‌مدار', en: 'Customer First', metric: 'happyDays', tiers: [3, 15, 50], icon: '😊' },
  { key: 'sultan', fa: 'سلطان سوپرمارکت', en: 'Supermarket Sultan', metric: 'storeLevel', tiers: [3, 5, 7], icon: '👑' },
  { key: 'emperor', fa: 'امپراتور فروشگاه‌ها', en: 'Store Emperor', metric: 'branches', tiers: [1, 3, 8], icon: '🏰' },
];
export const ACH_REWARDS = [{ gems: 5, xp: 100 }, { gems: 15, xp: 400 }, { gems: 40, xp: 1500 }];

// ---------- Random events ----------
export const EVENTS = {
  demand_spike: { fa: 'افزایش ناگهانی تقاضا', en: 'Sudden demand spike', icon: '📈', weight: 3 },
  wholesale_drop: { fa: 'کاهش قیمت عمده‌فروشی', en: 'Wholesale price drop', icon: '📉', weight: 3 },
  truck_delay: { fa: 'تأخیر کامیون', en: 'Truck delay', icon: '🚚', weight: 2, needsOrder: true },
  fridge_break: { fa: 'خرابی یخچال', en: 'Fridge breakdown', icon: '🧊', weight: 2, needsFridge: true },
  power_outage: { fa: 'قطعی برق', en: 'Power outage', icon: '⚡', weight: 2 },
  rush: { fa: 'شلوغی فروشگاه', en: 'Rush hour crowd', icon: '👥', weight: 3 },
  holiday: { fa: 'مناسبت خاص', en: 'Special occasion', icon: '🎉', weight: 2 },
  festival: { fa: 'جشنواره فروش شهر', en: 'City shopping festival', icon: '🎪', weight: 1 },
  price_rise: { fa: 'افزایش قیمت محصولات', en: 'Product price increase', icon: '💸', weight: 2 },
  shortage: { fa: 'کمبود برخی کالاها', en: 'Product shortage', icon: '⚠️', weight: 2 },
  competitor_open: { fa: 'افتتاح فروشگاه رقیب', en: 'Competitor opening', icon: '🏪', weight: 1 },
  supplier_discount: { fa: 'تخفیف عمده‌فروش', en: 'Supplier discount', icon: '🏷️', weight: 2 },
};

// ---------- Challenge mode ----------
export const CHALLENGES = [
  { key: 'quick_profit', fa: 'سود سریع', en: 'Quick Profit', money: 4000, days: 7, goal: { netProfit: 15000 }, reward: 30, icon: '💰' },
  { key: 'rush', fa: 'هجوم مشتری', en: 'Customer Rush', money: 6000, days: 5, goal: { served: 350 }, reward: 25, traffic: 1.8, icon: '🏃' },
  { key: 'zero_waste', fa: 'بدون ضایعات', en: 'Zero Waste', money: 6000, days: 5, goal: { served: 150, maxSpoiled: 0 }, reward: 30, icon: '♻️' },
  { key: 'tight_budget', fa: 'بودجه محدود', en: 'Tight Budget', money: 1500, days: 10, goal: { money: 10000 }, reward: 35, icon: '🪙' },
  { key: 'happy', fa: 'مشتری شاد', en: 'Happy Customers', money: 8000, days: 4, goal: { avgSat: 85, served: 120 }, reward: 30, icon: '😊' },
  { key: 'inflation', fa: 'تورم', en: 'Inflation Storm', money: 5000, days: 10, goal: { money: 20000 }, reward: 40, inflation: 0.03, icon: '📊' },
];

export const DAILY_REWARDS = [
  { coins: 200 }, { coins: 300 }, { gems: 3 }, { coins: 500 }, { coins: 700 }, { gems: 6 }, { gems: 12, coins: 1000 },
];

export const SEASONS = [
  { key: 'spring', fa: 'بهار', en: 'Spring', icon: '🌸' },
  { key: 'summer', fa: 'تابستان', en: 'Summer', icon: '☀️' },
  { key: 'autumn', fa: 'پاییز', en: 'Autumn', icon: '🍂' },
  { key: 'winter', fa: 'زمستان', en: 'Winter', icon: '❄️' },
];
export const DAYS_PER_SEASON = 14;
export const WEEKDAYS = [
  ['شنبه', 'Sat'], ['یکشنبه', 'Sun'], ['دوشنبه', 'Mon'], ['سه‌شنبه', 'Tue'], ['چهارشنبه', 'Wed'], ['پنجشنبه', 'Thu'], ['جمعه', 'Fri'],
];

// Hourly customer flow curve (index = hour 0..23)
export const HOUR_CURVE = [0.15, 0.1, 0.08, 0.08, 0.1, 0.15, 0.3, 0.45, 0.6, 0.8, 0.9, 1.0, 1.3, 1.2, 0.9, 0.9, 1.1, 1.4, 1.5, 1.4, 1.1, 0.75, 0.45, 0.3];
