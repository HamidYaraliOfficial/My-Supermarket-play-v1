// Offline product database generator for My Supermarket.
// Every SKU is a distinct item (different product or different package size/price/shelf space).
// Format per line: key|Persian|English|sizes|retail price of first size|emoji|options
// options: L<days> shelf life (L0 = no expiry) · C cold · F frozen · R fresh · D dry ·
//          S<shape> · d<demand 0..1> · w<kg per piece> · #rrggbb colour · @season
import { hashStr } from '../core/util.js';

export const CATEGORIES = [
  { key: 'STA', fa: 'مواد غذایی اصلی', en: 'Staple Foods', icon: '🍚', color: '#e8b04a', st: 'D', life: 365, shape: 'bag', margin: 0.24, sup: 'food' },
  { key: 'DAI', fa: 'لبنیات', en: 'Dairy', icon: '🥛', color: '#7fb8e6', st: 'C', life: 14, shape: 'carton', margin: 0.22, sup: 'dairy' },
  { key: 'PRO', fa: 'میوه و سبزیجات', en: 'Fruits & Vegetables', icon: '🍎', color: '#5cbf5a', st: 'R', life: 8, shape: 'round', margin: 0.32, sup: 'fresh' },
  { key: 'MEA', fa: 'گوشت و پروتئین', en: 'Meat & Protein', icon: '🥩', color: '#d9534f', st: 'C', life: 4, shape: 'tray', margin: 0.2, sup: 'food' },
  { key: 'BAK', fa: 'نان و شیرینی', en: 'Bakery & Sweets', icon: '🥐', color: '#c98a4b', st: 'D', life: 60, shape: 'box', margin: 0.3, sup: 'food' },
  { key: 'BEV', fa: 'نوشیدنی‌ها', en: 'Beverages', icon: '🥤', color: '#3aa6c9', st: 'D', life: 270, shape: 'bottle', margin: 0.28, sup: 'drinks' },
  { key: 'SNK', fa: 'تنقلات', en: 'Snacks', icon: '🍿', color: '#f28c28', st: 'D', life: 180, shape: 'bag', margin: 0.3, sup: 'food' },
  { key: 'HYG', fa: 'محصولات بهداشتی', en: 'Personal Care', icon: '🧴', color: '#b07cc6', st: 'D', life: 0, shape: 'bottle', margin: 0.33, sup: 'hygiene' },
  { key: 'CLN', fa: 'شوینده و نظافت', en: 'Cleaning', icon: '🧽', color: '#4bb3a8', st: 'D', life: 0, shape: 'bottle', margin: 0.3, sup: 'detergent' },
  { key: 'HOM', fa: 'لوازم خانه', en: 'Household', icon: '💡', color: '#8a94a6', st: 'D', life: 0, shape: 'box', margin: 0.36, sup: 'home' },
  { key: 'BAB', fa: 'محصولات کودک', en: 'Baby & Kids', icon: '🍼', color: '#f2a7c3', st: 'D', life: 0, shape: 'box', margin: 0.3, sup: 'hygiene' },
  { key: 'PET', fa: 'حیوانات خانگی', en: 'Pet Supplies', icon: '🐾', color: '#a8794e', st: 'D', life: 0, shape: 'bag', margin: 0.32, sup: 'home' },
  { key: 'SEA', fa: 'فصلی و مناسبتی', en: 'Seasonal & Gifts', icon: '🎁', color: '#e5484d', st: 'D', life: 0, shape: 'box', margin: 0.38, sup: 'seasonal' },
];

const RAW = {
STA: `rice_hashemi|برنج هاشمی|Hashemi Rice|1kg,5kg,10kg|95|🍚|d.8 #f3ead2
rice_tarom|برنج طارم|Tarom Rice|1kg,5kg,10kg|88|🍚|d.7 #efe3c4
rice_basmati|برنج باسماتی|Basmati Rice|1kg,5kg|70|🍚|d.6
rice_sadri|برنج صدری|Sadri Rice|2kg,5kg|160|🍚|d.4
rice_broken|برنج نیم‌دانه|Broken Rice|1kg|40|🍚|d.4
flour_white|آرد سفید|White Flour|1kg,2kg,5kg|22|🌾|d.6 #f5f1e8
flour_whole|آرد سبوس‌دار|Whole Wheat Flour|1kg,2kg|26|🌾|d.4
flour_bread|آرد نان|Bread Flour|2kg,10kg|40|🌾|d.3
wheat_grain|گندم|Wheat Grain|1kg|18|🌾|d.2
pasta_spaghetti|ماکارونی اسپاگتی|Spaghetti|500g,700g,1kg|24|🍝|Sbox d.8 #f2c14e
pasta_penne|ماکارونی پنه|Penne Pasta|500g,1kg|25|🍝|Sbox d.5 #f2c14e
pasta_fusilli|ماکارونی فرمی|Fusilli Pasta|500g|26|🍝|Sbox d.4
pasta_elbow|ماکارونی شاخ‌گاوی|Elbow Macaroni|500g|24|🍝|Sbox d.4
pasta_lasagna|لازانیا|Lasagna Sheets|500g|38|🍝|Sbox d.3
pasta_shells|ماکارونی صدفی|Shell Pasta|500g|26|🍝|Sbox d.3
reshteh_ash|رشته آشی|Ash Noodles|500g|22|🍜|d.5
reshteh_polo|رشته پلویی|Reshteh Polo Noodles|500g|24|🍜|d.3
vermicelli|رشته سوپی|Soup Vermicelli|300g|15|🍜|d.4
lentil_green|عدس سبز|Green Lentils|900g|55|🍲|d.5 #8a7a3a
lentil_red|عدس قرمز|Red Lentils|900g|58|🍲|d.4 #d9772b
bean_red|لوبیا قرمز|Red Beans|900g|75|🍲|d.5 #8b2e2e
bean_pinto|لوبیا چیتی|Pinto Beans|900g|72|🍲|d.5 #b5845a
bean_white|لوبیا سفید|White Beans|900g|78|🍲|d.3
chickpea|نخود|Chickpeas|900g|70|🍲|d.5 #e1c48f
split_pea|لپه|Split Peas|900g|62|🍲|d.5 #e8c64a
mung_bean|ماش|Mung Beans|900g|66|🍲|d.3 #4f7a2a
fava_dried|باقالی خشک|Dried Fava Beans|900g|64|🍲|d.2
barley_pearl|جو پوست‌کنده|Pearl Barley|900g|34|🌾|d.3
oat_flakes|جو دوسر پرک|Rolled Oats|400g,900g|45|🥣|Sbox d.4
bulgur_coarse|بلغور درشت|Coarse Bulgur|900g|36|🌾|d.2
bulgur_fine|بلغور ریز|Fine Bulgur|900g|36|🌾|d.2
oil_sunflower|روغن آفتابگردان|Sunflower Oil|810g,1.5l|85|🌻|Sbottle d.8 #f6d23c
oil_frying|روغن سرخ‌کردنی|Frying Oil|1.35kg,2.7kg|110|🍶|Sbottle d.6 #f2c94c
oil_olive|روغن زیتون|Olive Oil|500ml,1l|210|🍶|Sbottle d.4 #6b8e23
oil_canola|روغن کانولا|Canola Oil|1.5l|120|🍶|Sbottle d.4
oil_corn|روغن ذرت|Corn Oil|1.5l|130|🍶|Sbottle d.3
oil_solid|روغن جامد|Vegetable Shortening|2.7kg|150|🥫|Scan d.3
paste_tomato|رب گوجه‌فرنگی|Tomato Paste|400g,800g|48|🍅|Scan L730 d.9 #c0392b
paste_pepper|رب فلفل|Pepper Paste|400g|55|🌶️|Scan L730 d.3
paste_pomegranate|رب انار|Pomegranate Molasses|450g|85|🍷|Sjar d.3 #6d1b2a
can_tuna|کنسرو ماهی تن|Canned Tuna|180g|75|🐟|Scan L900 d.8 #2e86c1
can_tuna_olive|تن ماهی در روغن زیتون|Tuna in Olive Oil|180g|95|🐟|Scan L900 d.4 #1f618d
can_beans|کنسرو لوبیا چیتی|Canned Pinto Beans|420g|38|🥫|Scan L730 d.5
can_chickpea|کنسرو نخود|Canned Chickpeas|400g|36|🥫|Scan L730 d.3
can_corn|کنسرو ذرت|Canned Sweet Corn|380g|42|🌽|Scan L730 d.4 #f4d03f
can_mushroom|کنسرو قارچ|Canned Mushrooms|380g|48|🍄|Scan L730 d.3
can_peas|کنسرو نخودفرنگی|Canned Green Peas|380g|40|🥫|Scan L730 d.3 #58d68d
can_eggplant|کنسرو کشک بادمجان|Canned Kashk-e Bademjan|380g|58|🍆|Scan L540 d.3
can_ghormeh|خورش قورمه‌سبزی آماده|Ready Ghormeh Sabzi Stew|285g|85|🥘|Scan L540 d.5 #3c6e2f
can_gheymeh|خورش قیمه آماده|Ready Gheymeh Stew|285g|82|🥘|Scan L540 d.4 #a04000
olives_jar|زیتون شور|Pickled Olives|650g|90|🍸|Sjar d.4 #556b2f
pickles_jar|خیارشور|Pickled Cucumbers|700g|55|🥒|Sjar d.5 #7d9a3f
pickle_mixed|ترشی مخلوط|Mixed Pickles (Torshi)|700g|50|🥒|Sjar d.3
jam_strawberry|مربای توت‌فرنگی|Strawberry Jam|300g|45|🍓|Sjar d.5 #c0392b
jam_cherry|مربای آلبالو|Sour Cherry Jam|300g|48|🍒|Sjar d.4 #7b241c
jam_carrot|مربای هویج|Carrot Jam|300g|40|🥕|Sjar d.3 #e67e22
honey|عسل|Honey|500g,1kg|160|🍯|Sjar L730 d.5 #d4a017
sugar|شکر|Sugar|1kg,5kg|30|🍬|d.7 #ffffff
sugar_cubes|قند|Sugar Cubes|1kg|42|🍬|Sbox d.6 #fdfefe
salt|نمک|Salt|500g,1kg|8|🧂|L0 d.6 #eaf2f8
pepper_black|فلفل سیاه|Black Pepper|75g|35|🌶️|Sjar d.4 #2c2c2c
turmeric|زردچوبه|Turmeric|100g|28|🌼|Sjar d.5 #f1c40f
saffron|زعفران|Saffron|1g,4g|120|🌺|Sbox L730 d.4 #c0392b
cinnamon|دارچین|Cinnamon|75g|32|🌰|Sjar d.3 #8e5b3a
curry|پودر کاری|Curry Powder|75g|30|🍛|Sjar d.3 #e1a73c
dates|خرما|Dates|650g|70|🌴|Sbox d.5 #5d4037
ketchup|سس کچاپ|Ketchup|450g|38|🍅|Sbottle d.6 #d62d20
mayo|سس مایونز|Mayonnaise|450g|42|🥚|Sbottle d.6 #fff3c4
mustard|سس خردل|Mustard|250g|30|🌭|Sbottle d.2 #e1ad01
vinegar|سرکه|Vinegar|500ml|18|🍶|Sbottle L730 d.3
lemon_juice|آبلیمو|Lemon Juice|500ml|25|🍋|Sbottle d.5 #f7dc6f
verjuice|آبغوره|Verjuice|500ml|24|🍇|Sbottle d.3 #a9cce3
noodles_instant|نودل فوری|Instant Noodles|75g|14|🍜|d.6 #e74c3c
breakfast_cereal|کورن‌فلکس|Corn Flakes|375g|65|🥣|Sbox d.5 #f39c12`,
DAI: `milk_full|شیر پرچرب|Whole Milk|1l,2l|28|🥛|L7 d.9 #ffffff
milk_low|شیر کم‌چرب|Low-fat Milk|1l,2l|27|🥛|L7 d.8 #e8f4fd
milk_lactose|شیر بدون لاکتوز|Lactose-free Milk|1l|38|🥛|L10 d.3
milk_uht|شیر استریل|UHT Milk|1l|32|🥛|D L120 d.5 #d6eaf8
milk_choco|شیر کاکائو|Chocolate Milk|200ml,1l|12|🍫|L10 d.6 #6e3b1f
milk_banana|شیر موز|Banana Milk|200ml|13|🍌|L10 d.4 #f9e79f
milk_strawberry|شیر توت‌فرنگی|Strawberry Milk|200ml|13|🍓|L10 d.4 #f5b7b1
yogurt_plain|ماست ساده|Plain Yogurt|900g,1.5kg|42|🥛|Stub L14 d.9 #fdfefe
yogurt_low|ماست کم‌چرب|Low-fat Yogurt|900g|40|🥛|Stub L14 d.6
yogurt_greek|ماست یونانی|Greek Yogurt|400g|55|🥛|Stub L14 d.3
yogurt_musir|ماست موسیر|Shallot Yogurt (Musir)|750g|48|🧅|Stub L14 d.5 #eafaf1
yogurt_fruit|ماست میوه‌ای|Fruit Yogurt|150g|14|🍑|Stub L14 d.4 #fadbd8
cheese_white|پنیر سفید ایرانی|Iranian White Cheese|400g|65|🧀|Sbox L45 d.8 #fffde7
cheese_feta|پنیر فتا|Feta Cheese|400g|70|🧀|Sbox L45 d.5
cheese_cheddar|پنیر چدار|Cheddar Cheese|200g|85|🧀|Sbox L60 d.3 #f5b041
cheese_mozzarella|پنیر پیتزا موزارلا|Mozzarella Pizza Cheese|500g,1kg|95|🧀|Sbag L45 d.5 #fef9e7
cheese_cream|پنیر خامه‌ای|Cream Cheese|350g|55|🧀|Stub L45 d.4
cheese_lighvan|پنیر لیقوان|Lighvan Cheese|500g|110|🧀|Stub L60 d.3
cheese_slices|پنیر ورقه‌ای|Cheese Slices|180g|58|🧀|Sbox L60 d.4 #f9e79f
butter|کره|Butter|100g,250g|40|🧈|Sbox L90 d.7 #f7dc6f
butter_unsalted|کره بی‌نمک|Unsalted Butter|250g|92|🧈|Sbox L90 d.3
cream|خامه|Cream|200g|32|🥛|Stub L10 d.5
cream_whip|خامه قنادی|Whipping Cream|1l|120|🍰|L20 d.2
doogh|دوغ|Doogh (Yogurt Drink)|300ml,1.5l|10|🥛|Sbottle L30 d.7 #f2f3f4
doogh_mint|دوغ نعنایی|Mint Doogh|1.5l|38|🌿|Sbottle L30 d.4 #d5f5e3
kashk|کشک|Kashk|450g|45|🥣|Sjar L60 d.5 #f8f9f9
ice_cream_vanilla|بستنی وانیلی|Vanilla Ice Cream|1l,2l|85|🍨|F Stub L180 d.5 #fff9e6 @summer
ice_cream_choco|بستنی شکلاتی|Chocolate Ice Cream|1l|90|🍨|F Stub L180 d.4 #6e3b1f @summer
ice_cream_saffron|بستنی سنتی زعفرانی|Saffron Ice Cream|1l|110|🍨|F Stub L180 d.4 #f4d03f @summer
ice_cream_cone|بستنی قیفی|Ice Cream Cone|1pc|25|🍦|F L180 d.5 @summer
ice_cream_stick|بستنی چوبی|Ice Cream Bar|1pc|18|🍦|F L180 d.5 @summer
kefir|کفیر|Kefir|1l|45|🥛|Sbottle L20 d.2
labneh|لبنه|Labneh|400g|60|🥛|Stub L30 d.2
cream_sour|خامه ترش|Sour Cream|250g|45|🥛|Stub L20 d.2
milk_powder|شیرخشک بزرگسال|Milk Powder|400g|120|🥛|D Scan L365 d.2
condensed_milk|شیر عسلی|Sweetened Condensed Milk|397g|55|🍯|D Scan L365 d.2`,
PRO: `apple_red|سیب قرمز|Red Apple|1kg,3kg|45|🍎|L20 d.8 #c0392b
apple_yellow|سیب زرد|Yellow Apple|1kg|45|🍏|L20 d.5 #f4d03f
apple_green|سیب سبز|Green Apple|1kg|50|🍏|L20 d.4 #82e0aa
orange|پرتقال|Orange|1kg,3kg|40|🍊|L21 d.8 #f39c12 @winter
tangerine|نارنگی|Tangerine|1kg|45|🍊|L18 d.6 #eb984e @winter
banana|موز|Banana|1kg|60|🍌|L7 d.8 #f7dc6f
grape_white|انگور سفید|White Grapes|1kg|70|🍇|L7 d.5 #a9dfbf @autumn
grape_red|انگور قرمز|Red Grapes|1kg|75|🍇|L7 d.4 #7d3c98 @autumn
pomegranate|انار|Pomegranate|1kg|65|🍎|L30 d.5 #922b21 @autumn
watermelon|هندوانه|Watermelon|1pc|120|🍉|w7 L14 d.6 #27ae60 @summer
melon|طالبی|Cantaloupe|1pc|70|🍈|w2 L10 d.5 #f5cba7 @summer
peach|هلو|Peach|1kg|80|🍑|L6 d.5 #f8c471 @summer
cherry|گیلاس|Cherries|500g|90|🍒|L5 d.4 #922b21 @summer
strawberry|توت‌فرنگی|Strawberries|500g|85|🍓|L4 d.5 #e74c3c @spring
kiwi|کیوی|Kiwi|1kg|75|🥝|L20 d.4 #7d6608
lemon|لیمو ترش|Lemon|1kg|60|🍋|L21 d.5 #f4d03f
pear|گلابی|Pear|1kg|70|🍐|L14 d.3 #d4ac0d
persimmon|خرمالو|Persimmon|1kg|65|🍅|L10 d.3 #e67e22 @autumn
pineapple|آناناس|Pineapple|1pc|140|🍍|w1.5 L10 d.2 #d4ac0d
cucumber|خیار|Cucumber|1kg|30|🥒|L7 d.9 #229954
tomato|گوجه‌فرنگی|Tomato|1kg|35|🍅|L7 d.9 #e74c3c
potato|سیب‌زمینی|Potato|1kg,5kg|20|🥔|L40 d.9 #c9a66b
onion_yellow|پیاز زرد|Yellow Onion|1kg,5kg|18|🧅|L40 d.9 #d4a373
onion_red|پیاز قرمز|Red Onion|1kg|22|🧅|L40 d.4 #8e44ad
carrot|هویج|Carrot|1kg|22|🥕|L20 d.6 #e67e22
lettuce|کاهو|Lettuce|1pc|25|🥬|w.6 L5 d.6 #7dcea0
pepper_bell_green|فلفل دلمه‌ای سبز|Green Bell Pepper|1kg|45|🫑|L10 d.5 #28b463
pepper_bell_red|فلفل دلمه‌ای قرمز|Red Bell Pepper|1kg|75|🫑|L10 d.3 #cb4335
pepper_hot|فلفل تند|Hot Chili Pepper|250g|20|🌶️|L10 d.3 #c0392b
eggplant|بادمجان|Eggplant|1kg|30|🍆|L10 d.6 #5b2c6f
zucchini|کدو سبز|Zucchini|1kg|28|🥒|L10 d.4 #1e8449
cabbage|کلم|Cabbage|1pc|30|🥬|w1.5 L20 d.3 #a9dfbf
cauliflower|گل‌کلم|Cauliflower|1pc|40|🥦|w1.2 L10 d.3 #fdfefe
broccoli|بروکلی|Broccoli|500g|45|🥦|L7 d.3 #1d8348
garlic|سیر|Garlic|250g|30|🧄|L60 d.6 #f8f9f9
mushroom_fresh|قارچ تازه|Fresh Mushrooms|400g|45|🍄|L5 d.5 #f5eee6
herbs_mixed|سبزی خوردن|Fresh Herb Mix (Sabzi Khordan)|500g|28|🌿|L4 d.7 #27ae60
herbs_ghormeh|سبزی قورمه|Ghormeh Herbs|500g|30|🌿|L4 d.5 #196f3d
parsley|جعفری|Parsley|250g|15|🌿|L5 d.4 #229954
coriander|گشنیز|Coriander|250g|15|🌿|L5 d.3 #52be80
spinach|اسفناج|Spinach|500g|25|🥬|L5 d.3 #145a32
mint|نعناع تازه|Fresh Mint|200g|15|🌿|L5 d.3 #58d68d
corn_fresh|ذرت تازه|Sweet Corn Cob|1pc|15|🌽|w.4 L5 d.3 #f4d03f @summer
avocado|آووکادو|Avocado|1pc|45|🥑|w.25 L7 d.2 #1e8449
sweet_potato|سیب‌زمینی شیرین|Sweet Potato|1kg|50|🍠|L30 d.2 #ca6f1e
apricot|زردآلو|Apricot|1kg|75|🍑|L6 d.3 #f5b041 @summer
plum|آلو|Plum|1kg|65|🍑|L8 d.3 #6c3483 @summer
fig|انجیر تازه|Fresh Figs|500g|70|🍈|L4 d.2 #6e2c00 @summer`,
MEA: `beef|گوشت گوساله|Beef|500g,1kg|280|🥩|L4 d.7 #a93226
lamb|گوشت گوسفندی|Lamb|500g,1kg|320|🥩|L4 d.6 #922b21
beef_ground|گوشت چرخ‌کرده|Ground Beef|500g,1kg|250|🥩|L3 d.8 #c0392b
beef_stew|گوشت خورشتی|Stewing Beef|1kg|520|🥩|L4 d.4 #7b241c
chicken_whole|مرغ کامل|Whole Chicken|1pc|210|🍗|w1.8 L3 d.9 #f5cba7
chicken_breast|سینه مرغ|Chicken Breast|1kg|230|🍗|L3 d.7 #fae5d3
chicken_thigh|ران مرغ|Chicken Thighs|1kg|180|🍗|L3 d.6 #f0b27a
chicken_wings|بال مرغ|Chicken Wings|1kg|140|🍗|L3 d.4 #edbb99
chicken_fillet|فیله مرغ|Chicken Fillet|900g|250|🍗|L3 d.5 #fdebd0
fish_salmon|ماهی سالمون|Salmon Fillet|500g|380|🐟|L2 d.3 #f1948a
fish_trout|ماهی قزل‌آلا|Rainbow Trout|1kg|260|🐟|L2 d.4 #a9cce3
fish_white|ماهی سفید|Caspian White Fish|1kg|300|🐟|L2 d.3 #d6dbdf
fish_tilapia|ماهی تیلاپیا|Tilapia|1kg|200|🐟|L2 d.2 #aeb6bf
shrimp|میگو|Shrimp|500g|350|🦐|F L180 d.3 #f5b7b1
fish_frozen|فیله ماهی منجمد|Frozen Fish Fillet|500g|180|🐟|F Sbox L180 d.3
chicken_nuggets|ناگت مرغ|Chicken Nuggets|500g|140|🍗|F Sbox L180 d.5 #f0b27a
burger_patty|همبرگر|Beef Burger Patties|500g|170|🍔|F Sbox L180 d.6 #6e2c00
schnitzel|شنیسل مرغ|Chicken Schnitzel|500g|150|🍗|F Sbox L180 d.4
eggs|تخم‌مرغ|Eggs|6x,12x,30x|30|🥚|D Sbox w.06 L25 d.9 #f6ddcc
eggs_free|تخم‌مرغ محلی|Free-range Eggs|6x|45|🥚|D Sbox w.06 L25 d.3 #edbb99
sausage|سوسیس|Sausages|300g,500g|75|🌭|L30 d.6 #cd6155
sausage_cocktail|سوسیس کوکتل|Cocktail Sausages|300g|70|🌭|L30 d.4 #e59866
coldcut_chicken|کالباس مرغ|Chicken Cold Cut (Kalbas)|300g|70|🥓|L30 d.5 #f5b7b1
coldcut_beef|کالباس گوشت|Beef Cold Cut|300g|90|🥓|L30 d.3 #c39bd3
coldcut_turkey|کالباس بوقلمون|Turkey Cold Cut|300g|95|🥓|L30 d.2 #fadbd8
hotdog|هات‌داگ|Hot Dogs|500g|85|🌭|L30 d.4 #dc7633
kebab_koobideh|کباب کوبیده آماده|Ready Koobideh Kebab|500g|210|🍢|F Sbox L180 d.4 #873600
kebab_joojeh|جوجه‌کباب آماده|Marinated Joojeh Kebab|500g|190|🍢|L3 d.4 #f39c12
turkey_breast|سینه بوقلمون|Turkey Breast|1kg|300|🍗|L4 d.2
liver|جگر مرغ|Chicken Liver|500g|60|🍖|L2 d.3 #78281f
meatballs|کوفته قلقلی منجمد|Frozen Meatballs|500g|160|🍖|F Sbox L180 d.3
falafel|فلافل منجمد|Frozen Falafel|500g|70|🧆|F Sbox L180 d.3 #9a7d0a
tofu|توفو|Tofu|400g|65|⬜|Sbox L20 d.1 #fdfefe`,
BAK: `bread_lavash|نان لواش|Lavash Bread|10x|15|🍞|w.04 L4 d.8 #f5deb3
bread_barbari|نان بربری|Barbari Bread|1pc|8|🍞|w.35 L2 d.8 #deb887
bread_sangak|نان سنگک|Sangak Bread|1pc|10|🍞|w.4 L2 d.7 #d2a679
bread_taftoon|نان تافتون|Taftoon Bread|5x|12|🍞|w.08 L3 d.5 #e6c48a
bread_toast|نان تست|Toast Bread|500g|30|🍞|L7 d.6 #f0d9b5
bread_bran|نان سبوس‌دار|Whole-grain Bread|500g|35|🍞|L6 d.4 #a0522d
bread_baguette|نان باگت|Baguette|1pc|12|🥖|w.25 L3 d.5 #d4a017
bread_burger|نان همبرگر|Burger Buns|4x|18|🍔|w.07 L5 d.4 #e3a857
bread_hotdog|نان هات‌داگ|Hot Dog Buns|4x|18|🌭|w.06 L5 d.3 #e3a857
croissant|کروسان|Croissant|1pc,6x|12|🥐|w.07 L10 d.5 #e0a458
cake_sponge|کیک اسفنجی|Sponge Cake|400g|60|🍰|L30 d.4 #f9e79f
cake_cup|کیک فنجانی|Cupcake|1pc,6x|9|🧁|w.05 L30 d.5 #f5b7b1
cake_layer|کیک لایه‌ای|Layer Cake|1pc|22|🍰|w.07 L45 d.5 #a04000
cake_roll|رولت|Swiss Roll|1pc|25|🍰|w.2 L30 d.4 #f0b27a
koloocheh|کلوچه|Koloocheh (Persian Cookie)|1pc,6x|8|🍪|w.06 L60 d.5 #ca6f1e
biscuit_tea|بیسکویت چای|Tea Biscuits|200g|18|🍪|L240 d.7 #f5cba7
biscuit_cocoa|بیسکویت کاکائویی|Cocoa Biscuits|200g|22|🍪|L240 d.5 #6e3b1f
biscuit_cream|بیسکویت کرم‌دار|Cream Sandwich Biscuits|150g|20|🍪|L240 d.5 #fdebd0
biscuit_digestive|بیسکویت سبوس‌دار|Digestive Biscuits|250g|32|🍪|L240 d.3 #b9770e
wafer|ویفر|Wafer|1pc,10x|6|🍫|w.04 L240 d.6 #f0b27a
cookies_choc|کوکی شکلاتی|Chocolate Chip Cookies|200g|40|🍪|L180 d.4 #a04000
cracker|کراکر|Crackers|100g|15|🍘|L240 d.4 #f5cba7
crispbread|نان سوخاری|Crispbread Rusk|400g|35|🍞|L180 d.3 #d68910
pastry_napoleon|شیرینی ناپلئونی|Napoleon Pastry|500g|120|🍰|C L3 d.3 #fdfefe
pastry_cream|شیرینی خامه‌ای|Cream Puffs|500g|130|🍰|C L3 d.4 #fef5e7
pastry_dry|شیرینی خشک|Dry Persian Pastries|500g|100|🍪|L30 d.4 #e59866
gaz|گز|Gaz (Persian Nougat)|250g|110|🍬|L180 d.3 #fdfefe
sohan|سوهان|Sohan (Saffron Brittle)|250g|90|🍬|L180 d.3 #d4ac0d
baklava|باقلوا|Baklava|500g|160|🍯|L30 d.3 #d68910
donut|دونات|Donut|1pc,4x|15|🍩|w.07 L4 d.5 #e59866
choc_bar|شکلات تخته‌ای|Chocolate Bar|100g|35|🍫|L365 d.6 #5d4037
choc_dark|شکلات تلخ|Dark Chocolate|100g|45|🍫|L365 d.4 #3e2723
choc_box|جعبه شکلات کادویی|Chocolate Gift Box|300g|180|🎁|L365 d.2 #922b21
muffin|مافین|Muffin|1pc|14|🧁|w.09 L20 d.4 #a04000
pizza_dough|خمیر پیتزا|Pizza Dough|2x|45|🍕|F w.3 L90 d.3 #f5deb3
puff_pastry|خمیر هزارلا|Puff Pastry Sheets|500g|55|🥐|F L90 d.2 #fdebd0
waffle|وافل|Waffles|6x|40|🧇|w.05 L60 d.3 #e0a458`,
BEV: `water|آب معدنی|Mineral Water|500ml,1.5l|6|💧|L365 d.9 #aed6f1
water_pack|آب معدنی شش‌تایی|Mineral Water 6-pack|6x|40|💧|w1.5 L365 d.6 #85c1e9
water_sparkling|آب گازدار|Sparkling Water|330ml,1l|9|💧|L365 d.4 #d6eaf8
juice_orange|آبمیوه پرتقال|Orange Juice|1l,200ml|45|🍊|Scarton L270 d.7 #f39c12
juice_apple|آبمیوه سیب|Apple Juice|1l,200ml|42|🍎|Scarton L270 d.6 #f7dc6f
juice_mango|آبمیوه انبه|Mango Juice|1l|48|🥭|Scarton L270 d.5 #f5b041
juice_pomegranate|آب انار|Pomegranate Juice|1l|75|🍷|L270 d.4 #922b21
juice_peach|آبمیوه هلو|Peach Nectar|1l|44|🍑|Scarton L270 d.4 #f8c471
juice_cherry|آبمیوه آلبالو|Sour Cherry Juice|1l|50|🍒|Scarton L270 d.4 #7b241c
juice_carrot|آب هویج|Carrot Juice|1l|40|🥕|C L7 d.3 #e67e22
soda_cola|نوشابه کولا|Cola|330ml,1.5l|12|🥤|Scan L270 d.9 #6e2c00 @summer
soda_orange|نوشابه پرتقالی|Orange Soda|330ml,1.5l|12|🥤|Scan L270 d.6 #f39c12 @summer
soda_lemon|نوشابه لیمویی|Lemon-Lime Soda|330ml,1.5l|12|🥤|Scan L270 d.6 #58d68d @summer
soda_diet|نوشابه رژیمی|Diet Cola|330ml|13|🥤|Scan L270 d.4 #aab7b8
malt_drink|ماءالشعیر|Malt Drink (non-alcoholic)|330ml,1l|14|🍺|Scan L270 d.6 #b7950b
energy_drink|نوشیدنی انرژی‌زا|Energy Drink|250ml,500ml|28|⚡|Scan L365 d.5 #1f618d
sports_drink|نوشیدنی ورزشی|Sports Drink|500ml|25|🏃|L270 d.3 #5dade2
iced_tea|چای سرد|Iced Tea|500ml|18|🍹|L270 d.4 #ca6f1e @summer
lemonade|لیموناد|Lemonade|1l|30|🍋|L180 d.4 #f9e79f @summer
sharbat_cherry|شربت آلبالو|Sour Cherry Syrup|650ml|55|🍒|L365 d.3 #922b21 @summer
sharbat_rose|شربت گلاب|Rosewater Syrup|650ml|50|🌹|L365 d.3 #f5b7b1
rosewater|گلاب|Rosewater|500ml|35|🌹|L730 d.4 #fadbd8
tea_black|چای سیاه|Black Tea|100g,450g|55|🍵|Sbox L730 d.8 #784212
tea_green|چای سبز|Green Tea|100g|60|🍵|Sbox L730 d.3 #27ae60
tea_bags|چای کیسه‌ای|Tea Bags|25x,100x|35|🍵|Sbox w.002 L730 d.6 #a04000
tea_earl|چای عطری|Earl Grey Tea|450g|240|🍵|Sbox L730 d.3 #1a5276
coffee_ground|قهوه آسیاب‌شده|Ground Coffee|250g|160|☕|Sbag L365 d.4 #4e342e
coffee_instant|قهوه فوری|Instant Coffee|100g,200g|120|☕|Sjar L365 d.5 #3e2723
coffee_beans|دانه قهوه|Coffee Beans|500g|320|☕|Sbag L365 d.2 #2e1503
coffee_mix|کافی‌میکس|Coffee Mix 3-in-1|20x|75|☕|Sbox w.02 L365 d.5 #a04000
hot_choc|پودر هات‌چاکلت|Hot Chocolate Powder|250g|85|☕|Sjar L365 d.3 #5d4037 @winter
herbal_mint|دمنوش نعناع|Mint Herbal Tea|20x|40|🌿|Sbox w.002 L730 d.3 #58d68d
herbal_chamomile|دمنوش بابونه|Chamomile Tea|20x|42|🌼|Sbox w.002 L730 d.3 #f7dc6f
herbal_borage|دمنوش گل‌گاوزبان|Borage Flower Tea|50g|55|🌸|Sbox L730 d.3 #7d3c98 @winter
herbal_ginger|دمنوش زنجبیل|Ginger Herbal Tea|20x|45|🌿|Sbox w.002 L730 d.2 #d68910 @winter
coffee_cold|قهوه سرد آماده|Iced Coffee Drink|240ml|28|☕|C Scan L60 d.3 #6e2c00 @summer
milkshake|میلک‌شیک|Milkshake|300ml|30|🥤|C L20 d.3 #f5b7b1 @summer
coconut_water|آب نارگیل|Coconut Water|330ml|35|🥥|Scan L270 d.2 #fdfefe`,
SNK: `chips_salt|چیپس نمکی|Salted Potato Chips|60g,150g|18|🍟|d.8 #f4d03f
chips_vinegar|چیپس سرکه|Salt & Vinegar Chips|60g|18|🍟|d.5 #48c9b0
chips_cheese|چیپس پنیری|Cheese Chips|60g,150g|19|🍟|d.6 #f39c12
chips_chili|چیپس فلفلی|Chili Chips|60g|19|🍟|d.5 #e74c3c
chips_ketchup|چیپس کچاپی|Ketchup Chips|60g|18|🍟|d.4 #c0392b
pofak|پفک نمکی|Cheese Puffs (Pofak)|50g,90g|12|🧀|d.8 #f5b041
pofak_chili|پفک فلفلی|Spicy Puffs|50g|12|🌶️|d.4 #e74c3c
popcorn|پاپ‌کورن|Popcorn|100g|20|🍿|d.5 #fdebd0
popcorn_micro|پاپ‌کورن مایکروویوی|Microwave Popcorn|100g|28|🍿|Sbox d.3 #e74c3c
nuts_mixed|آجیل مخلوط|Mixed Nuts|250g,500g|180|🥜|L180 d.5 #a04000
pistachio|پسته|Pistachios|250g|240|🥜|L180 d.5 #82e0aa
almond|بادام|Almonds|250g|200|🥜|L180 d.4 #c39b77
walnut|گردو|Walnuts|250g|170|🥜|L180 d.4 #8d6e63
cashew|بادام هندی|Cashews|250g|230|🥜|L180 d.3 #f5deb3
hazelnut|فندق|Hazelnuts|250g|210|🥜|L180 d.3 #a0522d
peanuts|بادام‌زمینی|Peanuts|250g|70|🥜|L180 d.4 #d4a373
seeds_sunflower|تخمه آفتابگردان|Sunflower Seeds|200g|35|🌻|L180 d.6 #566573
seeds_pumpkin|تخمه کدو|Pumpkin Seeds|200g|60|🎃|L180 d.4 #f5f5dc
seeds_watermelon|تخمه هندوانه|Watermelon Seeds|200g|55|🍉|L180 d.3 #212121
raisins|کشمش|Raisins|250g|45|🍇|L365 d.4 #7e5109
dried_apricot|برگه زردآلو|Dried Apricots|250g|80|🍑|L365 d.3 #e67e22
dried_fig|انجیر خشک|Dried Figs|250g|90|🍈|L365 d.2 #a04000
dried_mulberry|توت خشک|Dried Mulberries|200g|70|🍇|L365 d.3 #f5e6ca
lavashak|لواشک|Fruit Leather (Lavashak)|100g|22|🍑|L180 d.5 #922b21
candy_fruit|آب‌نبات میوه‌ای|Fruit Candy|100g|15|🍬|L365 d.5 #e91e63
lollipop|آب‌نبات چوبی|Lollipop|1pc|4|🍭|w.02 L365 d.5 #ff4081
toffee|تافی|Toffee|200g|30|🍬|L365 d.4 #d68910
jelly_candy|پاستیل|Jelly Gummies|100g|18|🍬|L365 d.6 #f06292
gum_mint|آدامس نعنایی|Mint Chewing Gum|1pc,10x|6|🌿|w.015 L365 d.6 #76d7c4
gum_fruit|آدامس میوه‌ای|Fruit Chewing Gum|1pc|6|🍓|w.015 L365 d.4 #f1948a
choc_wafer_bar|شکلات ویفری|Chocolate Wafer Bar|1pc|10|🍫|w.04 L365 d.7 #6e2c00
choc_nut_bar|شکلات بادام‌زمینی|Peanut Chocolate Bar|1pc|14|🍫|w.05 L365 d.5 #784212
protein_bar|پروتئین بار|Protein Bar|1pc|35|💪|w.06 L270 d.3 #34495e
granola_bar|گرانولا بار|Granola Bar|1pc|18|🌾|w.04 L270 d.3 #ca6f1e
pretzel|چوب شور|Pretzel Sticks|100g|14|🥨|L240 d.4 #a04000
corn_snack|اسنک ذرتی|Corn Snack|80g|16|🌽|d.4 #f4d03f
rice_cake|کیک برنجی|Rice Cakes|100g|22|🍘|L240 d.2 #fdfefe
tortilla_chips|تورتیلا چیپس|Tortilla Chips|150g|30|🌮|d.3 #e59866
nachos_dip|ناچوز با سس پنیر|Nachos with Cheese Dip|200g|45|🧀|Sbox d.3 #f39c12
sesame_bar|کنجد عسلی|Honey Sesame Bar|1pc|9|🍯|w.03 L365 d.3 #d4ac0d`,
HYG: `soap_bar|صابون|Bar Soap|1pc,4x|12|🧼|Sbox w.1 d.6 #fadbd8
soap_liquid|مایع دستشویی|Liquid Hand Soap|500ml|35|🧴|d.6 #f5b7b1
shampoo_normal|شامپو موی معمولی|Shampoo (Normal Hair)|400ml|55|🧴|d.6 #5dade2
shampoo_dry|شامپو موی خشک|Shampoo (Dry Hair)|400ml|58|🧴|d.4 #f5b041
shampoo_anti|شامپو ضدشوره|Anti-dandruff Shampoo|400ml|70|🧴|d.4 #1a5276
conditioner|نرم‌کننده مو|Hair Conditioner|400ml|60|🧴|d.3 #d7bde2
shower_gel|شامپو بدن|Shower Gel|400ml|50|🧴|d.5 #76d7c4
toothpaste|خمیردندان|Toothpaste|100ml|30|🦷|Sbox d.7 #ffffff
toothpaste_white|خمیردندان سفیدکننده|Whitening Toothpaste|100ml|42|🦷|Sbox d.4 #d6eaf8
toothbrush|مسواک|Toothbrush|1pc,2x|18|🪥|Sbox w.02 d.5 #3498db
toothbrush_kids|مسواک کودک|Kids Toothbrush|1pc|15|🪥|Sbox w.02 d.3 #f1948a
floss|نخ دندان|Dental Floss|1pc|20|🦷|Sbox w.03 d.2 #a9cce3
mouthwash|دهانشویه|Mouthwash|500ml|55|🧴|d.3 #48c9b0
tissue|دستمال کاغذی|Facial Tissues|100x,200x|18|🤧|Sbox w.002 d.8 #ebf5fb
tissue_pocket|دستمال جیبی|Pocket Tissues|10x|15|🤧|Sbox w.01 d.4 #d6eaf8
wet_wipes|دستمال مرطوب|Wet Wipes|20x,80x|18|💧|Sbag w.005 d.5 #aed6f1
toilet_paper|دستمال توالت|Toilet Paper|4x,12x|40|🧻|Sbag w.1 d.7 #fdfefe
kitchen_roll|دستمال حوله‌ای|Kitchen Paper Towels|2x,4x|30|🧻|Sbag w.15 d.5 #fdfefe
cream_hand|کرم دست|Hand Cream|75ml|45|🧴|Stub d.3 #f8c471
cream_face|کرم مرطوب‌کننده|Moisturizing Cream|50ml|70|🧴|Sjar d.3 #fdebd0
sunscreen|کرم ضدآفتاب|Sunscreen SPF50|50ml|110|☀️|Stub d.3 #f39c12 @summer
lip_balm|بالم لب|Lip Balm|1pc|25|💋|w.01 d.3 #ec7063 @winter
deodorant|مام|Deodorant|50ml|55|🧴|d.5 #5d6d7e
body_spray|اسپری بدن|Body Spray|200ml|65|🧴|Scan d.4 #2e4053
razor|تیغ اصلاح|Disposable Razors|3x|35|🪒|Sbox w.02 d.4 #2874a6
shaving_foam|فوم اصلاح|Shaving Foam|200ml|50|🧴|Scan d.3 #eaf2f8
cotton_buds|گوش‌پاک‌کن|Cotton Buds|100x|15|☁️|Sbox w.001 d.4 #ffffff
cotton_pads|پد آرایش‌پاک‌کن|Cotton Pads|80x|25|☁️|Sbag w.001 d.3 #fdfefe
sanitary_pads|نوار بهداشتی|Sanitary Pads|10x|40|🌸|Sbag w.01 d.5 #e8daef
hair_gel|ژل مو|Hair Gel|150ml|38|🧴|Sjar d.3 #5499c7
hand_sanitizer|ژل ضدعفونی دست|Hand Sanitizer Gel|250ml|30|🧴|d.4 #a3e4d7
face_wash|ژل شستشوی صورت|Face Wash Gel|150ml|60|🧴|Stub d.3 #85c1e9
body_lotion|لوسیون بدن|Body Lotion|250ml|65|🧴|d.3 #fae5d3 @winter
comb|شانه|Hair Comb|1pc|12|💇|Sbox w.02 d.2 #34495e
bandage|چسب زخم|Adhesive Bandages|20x|18|🩹|Sbox w.001 d.4 #f5cba7
nail_clipper|ناخن‌گیر|Nail Clipper|1pc|25|💅|Sbox w.03 d.2 #95a5a6`,
CLN: `detergent_powder|پودر لباسشویی دستی|Hand-wash Laundry Powder|500g,1kg|35|🧺|Sbox d.6 #2e86c1
detergent_machine|پودر ماشین لباسشویی|Machine Laundry Powder|500g,3kg|45|🧺|Sbox d.7 #1a5276
laundry_liquid|مایع لباسشویی|Laundry Liquid|1l,2.5l|70|🧴|d.5 #5dade2
laundry_liquid_dark|مایع لباسشویی تیره‌شوی|Dark Clothes Laundry Liquid|1l|75|🧴|d.3 #17202a
fabric_softener|نرم‌کننده لباس|Fabric Softener|1l|55|🧴|d.4 #d2b4de
dish_liquid|مایع ظرفشویی|Dishwashing Liquid|750ml,3.5l|32|🍽️|d.8 #58d68d
dish_tablets|قرص ماشین ظرفشویی|Dishwasher Tablets|30x|160|🍽️|Sbox w.02 d.3 #3498db
dish_powder|پودر ماشین ظرفشویی|Dishwasher Powder|1kg|110|🍽️|Sbox d.2 #85c1e9
bleach|سفیدکننده|Bleach|1l,4l|22|🧴|d.6 #fdfefe
cleaner_surface|پاک‌کننده سطوح|Surface Cleaner|750ml|40|🧴|d.5 #f7dc6f
glass_cleaner|شیشه‌شوی|Glass Cleaner|500ml|32|🪟|d.4 #5dade2
bathroom_cleaner|جرم‌گیر سرویس بهداشتی|Bathroom Cleaner|750ml|42|🧴|d.4 #a569bd
toilet_cleaner|ژل توالت‌شوی|Toilet Cleaner Gel|750ml|38|🚽|d.4 #2980b9
degreaser|چربی‌زدای آشپزخانه|Kitchen Degreaser|500ml|45|🧴|d.3 #e67e22
floor_cleaner|مایع کف‌شوی|Floor Cleaner|1l|40|🧴|d.4 #48c9b0
scouring_cream|کرم پاک‌کننده|Scouring Cream|500ml|30|🧴|d.3 #f5b041
disinfectant|محلول ضدعفونی سطوح|Surface Disinfectant|1l|50|🧴|d.4 #ec7063
sponge|اسکاچ|Scouring Sponges|3x|15|🧽|Sbag w.01 d.6 #f4d03f
cleaning_cloth|دستمال نظافت میکروفایبر|Microfiber Cleaning Cloth|1pc,3x|18|🧽|Sbag w.03 d.4 #5dade2
rubber_gloves|دستکش ظرفشویی|Rubber Gloves|1pc|25|🧤|Sbag w.08 d.4 #f1c40f
mop_head|سر طی|Mop Head|1pc|45|🧹|Sbox w.3 d.2 #aab7b8
broom|جارو|Broom|1pc|70|🧹|Sbox w.6 d.2 #d4ac0d
air_freshener|خوشبوکننده هوا|Air Freshener|300ml|40|🌸|Scan d.4 #bb8fce
drain_opener|لوله‌بازکن|Drain Opener|500g|35|🧴|d.2 #1c2833
stain_remover|لکه‌بر|Stain Remover|500ml|48|🧴|d.3 #f5b7b1
insect_spray|اسپری حشره‌کش|Insect Spray|300ml|55|🦟|Scan d.3 #27ae60 @summer`,
HOM: `battery_aa|باتری قلمی|AA Batteries|4x|40|🔋|Sbox w.025 d.5 #212f3d
battery_aaa|باتری نیم‌قلمی|AAA Batteries|4x|40|🔋|Sbox w.012 d.4 #34495e
battery_9v|باتری کتابی|9V Battery|1pc|30|🔋|Sbox w.05 d.2 #1b2631
lamp_led|لامپ ال‌ای‌دی|LED Bulb|1pc|45|💡|Sbox w.06 d.5 #fdfefe
lamp_led18|لامپ ال‌ای‌دی ۱۸ وات|LED Bulb 18W|1pc|65|💡|Sbox w.08 d.3 #fef9e7
trash_bags|کیسه زباله|Garbage Bags|20x,50x|25|🗑️|Sbox w.01 d.7 #1c2833
trash_bags_large|کیسه زباله بزرگ|Large Garbage Bags|10x|30|🗑️|Sbox w.02 d.4 #17202a
foil|فویل آلومینیوم|Aluminium Foil|10m,25m|35|🥡|Sbox d.5 #d5d8dc
cling_film|سلفون|Cling Film|30m,100m|25|🥡|Sbox d.5 #ebf5fb
baking_paper|کاغذ روغنی|Baking Paper|10m|30|📜|Sbox d.3 #f6ddcc
freezer_bags|کیسه فریزر|Freezer Bags|50x|22|🧊|Sbox w.002 d.4 #aed6f1
plates_disp|بشقاب یک‌بارمصرف|Disposable Plates|25x|25|🍽️|Sbag w.01 d.4 #fdfefe
cups_disp|لیوان یک‌بارمصرف|Disposable Cups|50x|22|🥤|Sbag w.004 d.4 #fdfefe
cutlery_disp|قاشق و چنگال یک‌بارمصرف|Disposable Cutlery Set|25x|20|🍴|Sbag w.004 d.3 #f2f3f4
straws|نی|Drinking Straws|100x|12|🥤|Sbox w.0005 d.2 #e74c3c
food_containers|ظرف غذای یک‌بارمصرف|Food Containers|10x|30|🥡|Sbag w.02 d.3 #fdfefe
lighter|فندک|Lighter|1pc|10|🔥|Sbox w.02 d.4 #e74c3c
matches|کبریت|Matches|10x|8|🔥|Sbox w.01 d.3 #a04000
candles|شمع|Candles|6x|25|🕯️|Sbox w.04 d.3 #fdfefe
tape|چسب نواری|Adhesive Tape|1pc|15|📦|Sbox w.05 d.3 #f7dc6f
glue|چسب همه‌کاره|All-purpose Glue|1pc|20|🧪|Sbox w.04 d.3 #f4d03f
screwdriver|پیچ‌گوشتی دوسو|Screwdriver|1pc|45|🔧|Sbox w.15 d.2 #e74c3c
hammer|چکش|Hammer|1pc|80|🔨|Sbox w.5 d.2 #7b7d7d
flashlight|چراغ‌قوه|Flashlight|1pc|90|🔦|Sbox w.2 d.2 #212f3d
power_strip|سه‌راهی برق|Power Strip|1pc|120|🔌|Sbox w.4 d.3 #fdfefe
kitchen_knife|چاقوی آشپزخانه|Kitchen Knife|1pc|70|🔪|Sbox w.15 d.2 #95a5a6
cutting_board|تخته گوشت|Cutting Board|1pc|60|🪵|Sbox w.6 d.2 #d4a373
peeler|پوست‌کن|Vegetable Peeler|1pc|25|🥕|Sbox w.05 d.2 #2ecc71
can_opener|دربازکن|Can Opener|1pc|25|🥫|Sbox w.08 d.2 #7f8c8d
mug|لیوان سرامیکی|Ceramic Mug|1pc|45|☕|Sbox w.35 d.3 #fdfefe
glass_set|لیوان شیشه‌ای|Drinking Glasses|6x|90|🥛|Sbox w.25 d.2 #d6eaf8
storage_box|ظرف نگهدارنده|Food Storage Box|1pc,3x|35|📦|Sbox w.2 d.3 #a9cce3
clothes_pegs|گیره لباس|Clothes Pegs|24x|20|📎|Sbag w.005 d.2 #f5b041
hangers|چوب‌لباسی|Clothes Hangers|5x|30|👕|Sbag w.05 d.2 #2c3e50
sewing_kit|کیت خیاطی|Sewing Kit|1pc|30|🧵|Sbox w.1 d.2 #c0392b
umbrella|چتر|Umbrella|1pc|120|☂️|Sbox w.4 d.2 #1f618d @winter`,
BAB: `diaper_s1|پوشک بچه سایز ۱|Baby Diapers Size 1|24x,48x|120|👶|Sbag w.03 d.4 #aed6f1
diaper_s2|پوشک بچه سایز ۲|Baby Diapers Size 2|24x|125|👶|Sbag w.03 d.4 #a9cce3
diaper_s3|پوشک بچه سایز ۳|Baby Diapers Size 3|24x,48x|130|👶|Sbag w.035 d.5 #85c1e9
diaper_s4|پوشک بچه سایز ۴|Baby Diapers Size 4|24x|135|👶|Sbag w.04 d.4 #5dade2
diaper_s5|پوشک بچه سایز ۵|Baby Diapers Size 5|24x|140|👶|Sbag w.045 d.3 #3498db
diaper_pants|پوشک شورتی|Diaper Pants|20x|150|👶|Sbag w.05 d.3 #f5b7b1
baby_wipes|دستمال مرطوب کودک|Baby Wipes|72x|35|💧|Sbag w.005 d.5 #fadbd8
baby_formula1|شیرخشک نوزاد مرحله ۱|Infant Formula Stage 1|400g|180|🍼|Scan L365 d.4 #d6eaf8
baby_formula2|شیرخشک مرحله ۲|Follow-on Formula Stage 2|400g|180|🍼|Scan L365 d.3 #aed6f1
baby_cereal_rice|غذای کودک برنجی|Baby Rice Cereal|300g|70|🥣|L365 d.3 #fdebd0
baby_cereal_wheat|غذای کودک گندمی با شیر|Baby Wheat & Milk Cereal|300g|75|🥣|L365 d.3 #f9e79f
baby_puree_apple|پوره سیب کودک|Baby Apple Puree|120g|25|🍎|Sjar L365 d.3 #f7dc6f
baby_puree_veg|پوره سبزیجات کودک|Baby Vegetable Puree|120g|28|🥕|Sjar L365 d.2 #e59866
baby_biscuit|بیسکویت کودک|Baby Teething Biscuits|150g|30|🍪|L270 d.3 #fae5d3
baby_shampoo|شامپو بچه|Baby Shampoo|200ml|45|🧴|Sbottle d.4 #f9e79f
baby_lotion|لوسیون کودک|Baby Lotion|200ml|50|🧴|Sbottle d.3 #fadbd8
diaper_cream|کرم سوختگی پای کودک|Diaper Rash Cream|50g|40|🧴|Stub d.3 #fdfefe
baby_powder|پودر بچه|Baby Powder|200g|35|🧴|Sbottle d.2 #ffffff
baby_oil|روغن بچه|Baby Oil|200ml|45|🧴|Sbottle d.2 #fcf3cf
pacifier|پستانک|Pacifier|1pc|30|👶|w.02 d.3 #f1948a
baby_bottle|شیشه شیر|Baby Bottle|1pc|60|🍼|w.12 d.3 #d6eaf8
bib|پیش‌بند کودک|Baby Bib|2x|30|👶|w.03 d.2 #82e0aa
toy_rattle|جغجغه|Baby Rattle|1pc|35|🧸|w.08 d.2 #f7dc6f
toy_blocks|اسباب‌بازی مکعب|Toy Building Blocks|1pc|90|🧱|w.5 d.3 #e74c3c
toy_car|ماشین اسباب‌بازی|Toy Car|1pc|50|🚗|w.15 d.3 #3498db
toy_ball|توپ کوچک|Small Ball|1pc|25|⚽|w.1 d.3 #fdfefe
toy_doll|عروسک پارچه‌ای|Rag Doll|1pc|80|🧸|w.2 d.2 #f5b7b1
crayons|مداد شمعی|Crayons|12x|30|🖍️|w.01 d.3 #f39c12`,
PET: `cat_food_dry|غذای خشک گربه|Dry Cat Food|400g,2kg|75|🐈|L365 d.5 #e67e22
cat_food_wet|غذای کنسروی گربه|Wet Cat Food|85g,400g|18|🐈|Scan L730 d.5 #af7ac5
dog_food_dry|غذای خشک سگ|Dry Dog Food|1kg,3kg|90|🐕|L365 d.4 #a04000
dog_food_wet|غذای کنسروی سگ|Wet Dog Food|400g|40|🐕|Scan L730 d.3 #873600
bird_seed|دانه پرنده|Bird Seed|500g|30|🐦|L365 d.3 #f7dc6f
fish_food|غذای ماهی|Fish Flakes|50g|20|🐠|Sjar L365 d.2 #5dade2
cat_litter|خاک گربه|Cat Litter|5kg,10kg|80|🐈|L0 d.4 #bfc9ca
cat_treats|تشویقی گربه|Cat Treats|60g|25|🐟|L365 d.3 #ec7063
dog_treats|تشویقی سگ|Dog Treats|100g|30|🦴|L365 d.3 #c0392b
dog_bone|استخوان جویدنی سگ|Chew Bone|1pc|25|🦴|w.1 L730 d.2 #f5f5dc
pet_shampoo|شامپو حیوانات|Pet Shampoo|250ml|50|🧴|Sbottle d.2 #76d7c4
pet_brush|برس حیوانات|Pet Brush|1pc|40|🐾|Sbox w.1 d.2 #85929e
pet_toy_ball|توپ بازی حیوان|Pet Toy Ball|1pc|20|🎾|Sbox w.06 d.2 #c5e313
pet_toy_mouse|موش اسباب‌بازی گربه|Cat Toy Mouse|1pc|18|🐭|Sbox w.03 d.2 #aab7b8
pet_leash|قلاده|Pet Leash|1pc|80|🐕|Sbox w.2 d.2 #c0392b
pet_bowl|ظرف غذای حیوان|Pet Food Bowl|1pc|35|🥣|Sbox w.25 d.2 #3498db
pet_water|ظرف آب حیوان|Pet Water Dispenser|1pc|60|💧|Sbox w.4 d.1 #aed6f1
pet_bed|تشک حیوان خانگی|Pet Bed|1pc|150|🛏️|Sbox w.9 d.1 #8e44ad
pet_pads|پد بهداشتی حیوان|Pet Training Pads|10x|45|🐾|Sbag w.03 d.2 #d6eaf8
pet_wipes|دستمال مرطوب حیوان|Pet Wipes|40x|30|💧|Sbag w.004 d.2 #a3e4d7
hamster_food|غذای همستر|Hamster Food|500g|35|🐹|L365 d.2 #f0b27a
pet_vitamins|مکمل ویتامین حیوان|Pet Vitamins|1pc|70|💊|Sjar w.1 L730 d.1 #f39c12`,
SEA: `beach_ball|توپ ساحلی|Beach Ball|1pc|40|🏖️|w.2 d.4 #f1c40f @summer
water_toy|تفنگ آب‌پاش|Water Squirt Toy|1pc|35|💦|w.15 d.4 #3498db @summer
sun_hat|کلاه آفتابی|Sun Hat|1pc|70|👒|w.15 d.3 #f5cba7 @summer
cooler_bag|کیف خنک‌نگهدار|Cooler Bag|1pc|120|🧊|w.5 d.3 #2e86c1 @summer
hand_fan|بادبزن دستی|Hand Fan|1pc|20|🪭|w.05 d.3 #e74c3c @summer
flip_flops|دمپایی لاانگشتی|Flip-flops|1pc|45|🩴|w.3 d.3 #1abc9c @summer
gloves_wool|دستکش زمستانی|Winter Gloves|1pc|60|🧤|w.1 d.4 #7f8c8d @winter
scarf|شال گردن|Wool Scarf|1pc|90|🧣|w.2 d.3 #922b21 @winter
beanie|کلاه بافتنی|Knit Beanie|1pc|55|🧢|w.1 d.3 #2c3e50 @winter
hot_water_bottle|کیسه آب‌گرم|Hot Water Bottle|1pc|50|♨️|w.3 d.3 #e74c3c @winter
hand_warmer|گرم‌کن دست|Hand Warmers|2x|30|♨️|w.05 d.3 #f39c12 @winter
notebook|دفتر مشق|Exercise Notebook|1pc,5x|15|📓|w.2 d.5 #3498db @autumn
pencils|مداد مشکی|Pencils|12x|25|✏️|w.006 d.4 #f1c40f @autumn
pens|خودکار|Ballpoint Pens|5x|25|🖊️|w.01 d.4 #2e86c1 @autumn
eraser|پاک‌کن|Eraser|1pc|5|📐|w.02 d.3 #fdfefe @autumn
sharpener|تراش|Pencil Sharpener|1pc|6|✏️|w.02 d.3 #e74c3c @autumn
colored_pencils|مداد رنگی|Colored Pencils|12x|40|🖍️|w.008 d.4 #e67e22 @autumn
school_bag|کیف مدرسه|School Backpack|1pc|250|🎒|w.8 d.3 #c0392b @autumn
ruler|خط‌کش|Ruler|1pc|6|📏|w.03 d.3 #f7dc6f @autumn
pencil_case|جامدادی|Pencil Case|1pc|45|👝|w.1 d.3 #8e44ad @autumn
sabzeh|سبزه عید|Nowruz Sabzeh (Sprouts)|1pc|40|🌱|R w.5 L10 d.5 #27ae60 @spring
goldfish_bowl|تنگ ماهی|Goldfish Bowl|1pc|60|🐠|w.6 d.3 #5dade2 @spring
haftsin_set|ست سفره هفت‌سین|Haft-Sin Table Set|1pc|220|🌷|w1 d.3 #f5b041 @spring
nowruz_nuts|آجیل شب عید|Nowruz Nut Mix|500g|260|🥜|L180 d.5 #a04000 @spring
nowruz_sweets|شیرینی عید|Nowruz Pastry Box|1kg|200|🍪|L30 d.5 #f5cba7 @spring
painted_eggs|تخم‌مرغ رنگی تزئینی|Decorative Painted Eggs|6x|50|🥚|w.06 d.3 #e74c3c @spring
balloons|بادکنک|Balloons|10x|20|🎈|w.003 d.4 #e74c3c
party_hats|کلاه تولد|Party Hats|6x|25|🥳|w.01 d.3 #f1c40f
birthday_candles|شمع تولد|Birthday Candles|1pc|12|🎂|w.03 d.4 #f5b7b1
party_plates|ظروف جشن|Party Tableware Set|1pc|60|🎉|w.3 d.3 #af7ac5
confetti|کاغذ رنگی|Confetti|1pc|15|🎊|w.05 d.2 #52be80
xmas_tree|درخت کریسمس کوچک|Small Christmas Tree|1pc|300|🎄|w2 d.3 #196f3d @winter
xmas_ornaments|گوی تزئینی کریسمس|Christmas Ornaments|6x|60|🎄|w.03 d.3 #c0392b @winter
string_lights|ریسه چراغ تزئینی|Decorative String Lights|1pc|90|✨|w.3 d.3 #f7dc6f @winter
gift_wrap|کاغذ کادو|Gift Wrapping Paper|1pc|15|🎁|w.1 d.4 #e74c3c
gift_box|جعبه کادو|Gift Box|1pc|25|🎁|w.15 d.3 #8e44ad
greeting_card|کارت تبریک|Greeting Card|1pc|10|💌|w.02 d.3 #f5b7b1
yalda_pack|بسته شب یلدا|Yalda Night Pack|1pc|180|🍉|w1.5 L20 d.4 #922b21 @winter`,
};

const UNIT = {
  g: { fa: 'گرم', en: 'g' }, kg: { fa: 'کیلوگرم', en: 'kg' }, ml: { fa: 'میلی‌لیتر', en: 'ml' },
  l: { fa: 'لیتر', en: 'L' }, pc: { fa: 'عدد', en: 'pc' }, x: { fa: 'عددی', en: 'pack' }, m: { fa: 'متری', en: 'm' },
};
const FA_D = '۰۱۲۳۴۵۶۷۸۹';
const faNum = (n) => String(n).replace('.', '٫').replace(/[0-9]/g, (d) => FA_D[+d]);

function parseSize(s) {
  const m = /^([0-9.]+)(kg|g|ml|l|pc|x|m)$/.exec(s.trim());
  if (!m) throw new Error('bad size ' + s);
  return { amt: parseFloat(m[1]), unit: m[2] };
}
function sizeLabel(sz, many) {
  const { amt, unit } = sz;
  if (unit === 'pc' && amt === 1 && !many) return { fa: '', en: '' };
  if (unit === 'x') return { fa: 'بسته ' + faNum(amt) + ' عددی', en: '(pack of ' + amt + ')' };
  if (unit === 'pc') return { fa: faNum(amt) + ' عدد', en: amt + ' pcs' };
  return { fa: faNum(amt) + ' ' + UNIT[unit].fa, en: amt + ' ' + UNIT[unit].en };
}
function weightOf(sz, w) {
  const { amt, unit } = sz;
  switch (unit) {
    case 'kg': return amt;
    case 'g': return amt / 1000;
    case 'l': return amt * 1.03;
    case 'ml': return (amt / 1000) * 1.03;
    case 'pc': return amt * (w || 0.25);
    case 'x': return amt * (w || 0.05);
    case 'm': return amt * 0.012;
  }
  return 0.3;
}
function sizeMagnitude(sz, w) { return Math.max(0.001, weightOf(sz, w)); }

const SHAPE_SPACE = { bag: 1.0, box: 1.0, bottle: 1.15, can: 0.75, jar: 0.8, carton: 1.0, tray: 1.25, tub: 0.95, round: 1.1 };

function build() {
  const products = [];
  const byId = {};
  for (const cat of CATEGORIES) {
    const lines = RAW[cat.key].split('\n').map((l) => l.trim()).filter(Boolean);
    let n = 0;
    for (const line of lines) {
      const [key, fa, en, sizesStr, priceStr, emoji, optStr] = line.split('|');
      const sizes = sizesStr.split(',').map(parseSize);
      const opt = { st: cat.st, life: cat.life, shape: cat.shape, d: 0.5, w: 0, color: null, season: null };
      for (const tok of (optStr || '').split(/\s+/).filter(Boolean)) {
        const c = tok[0];
        if (tok === 'C' || tok === 'F' || tok === 'R' || tok === 'D') opt.st = tok;
        else if (c === 'L') opt.life = parseInt(tok.slice(1), 10);
        else if (c === 'S') opt.shape = tok.slice(1);
        else if (c === 'd') opt.d = parseFloat('0' + tok.slice(1));
        else if (c === 'w') opt.w = parseFloat(tok.slice(1).startsWith('.') ? '0' + tok.slice(1) : tok.slice(1));
        else if (c === '#') opt.color = tok;
        else if (c === '@') opt.season = tok.slice(1);
      }
      const basePrice = parseFloat(priceStr);
      const mag0 = sizeMagnitude(sizes[0], opt.w);
      sizes.forEach((sz, i) => {
        n++;
        const id = cat.key + '-' + String(n).padStart(3, '0');
        const mag = sizeMagnitude(sz, opt.w);
        const price = Math.max(2, Math.round(basePrice * Math.pow(mag / mag0, 0.9)));
        const h = parseInt(hashStr(id), 16);
        const margin = Math.max(0.12, cat.margin + ((h % 9) - 4) / 100);
        const weight = +weightOf(sz, opt.w).toFixed(3);
        const space = +Math.min(9, Math.max(0.35, (0.3 + Math.pow(weight, 0.75) * 0.95) * (SHAPE_SPACE[opt.shape] || 1))).toFixed(2);
        const lbl = sizeLabel(sz, sizes.length > 1);
        const st = { D: 'dry', C: 'cold', F: 'frozen', R: 'fresh' }[opt.st];
        const life = opt.life;
        const p = {
          id, key: key + (sizes.length > 1 ? '_' + i : ''), group: key, cat: cat.key,
          fa: (fa + (lbl.fa ? ' ' + lbl.fa : '')).trim(),
          en: (en + (lbl.en ? ' ' + lbl.en : '')).trim(),
          size: sz.amt, unit: sz.unit,
          weight, volume: sz.unit === 'l' ? sz.amt : sz.unit === 'ml' ? sz.amt / 1000 : +(weight * 1.1).toFixed(3),
          pack: sz.unit === 'x' ? sz.amt : 1,
          price, cost: +(price * (1 - margin)).toFixed(2), margin: +margin.toFixed(2),
          space, life, st,
          fridge: st === 'cold', freezer: st === 'frozen', temp: st !== 'dry',
          demand: +Math.min(1, Math.max(0.05, opt.d + ((h >> 4) % 7 - 3) / 100)).toFixed(2),
          disc: true, sup: cat.sup,
          ship: +(0.15 + weight * 0.35).toFixed(2),
          shape: opt.shape, color: opt.color || cat.color, emoji: emoji || cat.icon, season: opt.season,
          storage: st === 'dry' ? 'cool-dry' : st === 'cold' ? '2-6°C' : st === 'frozen' ? '-18°C' : '4-10°C',
        };
        products.push(p);
        byId[id] = p;
      });
    }
  }
  return { products, byId };
}

const built = build();
export const PRODUCTS = built.products;
export const PRODUCT_BY_ID = built.byId;
export const CAT_BY_KEY = {};
for (const c of CATEGORIES) CAT_BY_KEY[c.key] = c;

// Player-made products (stored in the save) are registered here at runtime.
export function registerCustomProduct(p) {
  if (PRODUCT_BY_ID[p.id]) return PRODUCT_BY_ID[p.id];
  PRODUCTS.push(p);
  PRODUCT_BY_ID[p.id] = p;
  return p;
}
export function makeCustomProduct(idx, { fa, en, cat, price, st, life, emoji }) {
  const c = CAT_BY_KEY[cat] || CATEGORIES[0];
  const id = 'CUS-' + String(idx).padStart(3, '0');
  return {
    id, key: 'custom_' + idx, group: 'custom_' + idx, cat: c.key, fa: fa || en, en: en || fa, size: 1, unit: 'pc',
    weight: 0.4, volume: 0.4, pack: 1, price: Math.max(2, Math.round(price)), cost: +(price * (1 - c.margin)).toFixed(2), margin: c.margin,
    space: 1, life: life | 0, st: st || 'dry', fridge: st === 'cold', freezer: st === 'frozen', temp: st && st !== 'dry',
    demand: 0.4, disc: true, sup: c.sup, ship: 0.3, shape: c.shape, color: c.color, emoji: emoji || c.icon, season: null,
    storage: 'cool-dry', custom: true,
  };
}
