// i18n part 3: notifications, events, failure reasons, customer types, tasks, misc.
export default {
  // notifications (sim -> HUD toasts)
  n_welcome: ['به سوپرمارکت من خوش آمدید! ماموریت‌ها شما را راهنمایی می‌کنند.', 'Welcome to My Supermarket! Missions will guide you.'],
  n_levelup: ['سطح بازیکن ← {n} (۲ الماس هدیه)', 'Player level → {n} (+2 gems)'], n_daydone: ['روز تمام شد؛ سود خالص: {net}', 'Day finished; net profit: {net}'], n_mission: ['ماموریت انجام شد: {name}', 'Mission complete: {name}'],
  n_achievement: ['دستاورد «{name}» — ستاره‌ی {tier}', 'Achievement “{name}” — tier {tier}'], n_adreward: ['جایزه فعال شد: {name}', 'Reward active: {name}'], n_campaign_end: ['کمپین «{name}» تمام شد (نتیجه را در بازاریابی ببینید)', 'Campaign “{name}” ended (see results in Marketing)'],
  n_comp_price: ['رقیب «{name}» قیمت‌ها را کم کرد', 'Competitor “{name}” cut prices'], n_staff_skill: ['{name} مهارت جدیدی یاد گرفت', '{name} learned a new skill'], n_staff_quit: ['{name} استعفا داد', '{name} quit'],
  n_lowstock: ['{n} کالا زیر حداقل موجودی است', '{n} products are below minimum stock'], n_spoiled: ['{n} عدد کالا فاسد شد', '{n} units spoiled'], n_theft: ['سرقت! {v} سکه ضرر', 'Theft! Lost {v} coins'], n_thief_caught: ['دزد گرفتار شد!', 'Thief caught!'],
  n_truck: ['کامیون سفارش #{id} رسید. به در پشتی بروید.', 'Truck for order #{id} arrived. Go to the back door.'], n_unloaded: ['سفارش #{id} در انبار تخلیه شد', 'Order #{id} unloaded into the warehouse'], n_autoorder: ['سفارش خودکار #{id} ثبت شد', 'Auto-order #{id} placed'],
  n_expanded: ['فروشگاه به سطح {n} رسید!', 'Store upgraded to level {n}!'], n_dirty: ['فروشگاه کثیف است؛ اعتبار کم شد', 'The store is dirty; reputation dropped'], n_left_queue: ['مشتری از صف خسته شد و رفت', 'A customer left the queue'],
  n_event: ['رویداد جدید!', 'New event!'], n_challenge_won: ['چالش را بردید!', 'Challenge won!'], n_challenge_lost: ['چالش را باختید', 'Challenge failed'],
  // failure reasons
  e_money: ['سکه‌ی کافی ندارید', 'Not enough coins'], e_level: ['سطح بازیکن کافی نیست', 'Player level too low'], e_gems: ['الماس کافی ندارید', 'Not enough gems'], e_overlap: ['این‌جا جا نیست', 'No room here'], e_outside: ['بیرون از فروشگاه', 'Outside the store'],
  e_entrance: ['جلوی ورودی را نمی‌شود بست', 'You cannot block the entrance'], e_wall: ['قفسه‌ی دیواری باید پشتش به دیوار باشد', 'A wall shelf must back onto a wall'], e_access: ['دسترسی مشتری به قفسه یا صندوق بسته می‌شود', 'This would cut customer access'],
  e_blocks: ['مسیر عبور بسته می‌شود', 'This would block the walkway'], e_operator: ['جای ایستادن صندوق‌دار کافی نیست', 'No room for the cashier'], e_storage: ['این کالا با نوع این قفسه سازگار نیست', 'This product does not fit this unit type'], e_nostock: ['در انبار موجودی نیست', 'Not in the warehouse'],
  e_lastcheckout: ['آخرین صندوق را نمی‌شود فروخت', 'You cannot sell the last register'], e_name: ['نام را وارد کنید', 'Enter a name'], e_price: ['قیمت معتبر نیست', 'Invalid price'], e_limit2: ['به سقف رسیدید', 'Limit reached'],
  e_plvl: ['سطح بازیکن کافی نیست', 'Player level too low'], e_rep: ['اعتبار کافی نیست', 'Reputation too low'], e_branches: ['ابتدا تعداد لازم شعبه باز کنید', 'Open the required branches first'], e_max: ['به بالاترین سطح رسیده‌اید', 'Already at maximum'],
  e_exists: ['از قبل وجود دارد', 'Already exists'], e_unavail: ['در دسترس نیست', 'Unavailable'], e_adcap: ['سقف تبلیغ امروز پر شد', 'Daily ad limit reached'], e_adcool: ['کمی بعد دوباره تلاش کنید', 'Try again shortly'], e_busy: ['مشغول', 'Busy'],
  e_adskip: ['تبلیغ کامل نشد', 'Ad not completed'], e_needbranch: ['به یک شعبه نیاز دارید', 'You need a branch'], e_active: ['از قبل فعال است', 'Already active'],
  e_limit: ['حداکثر {n} عدد برای هر قلم', 'Max {n} per item'], e_wh_dry: ['ظرفیت انبار خشک پر می‌شود', 'Dry storage would overflow'], e_wh_cold: ['ظرفیت سردخانه پر می‌شود', 'Cold storage would overflow'], e_wh_frozen: ['ظرفیت فریزر پر می‌شود', 'Freezer storage would overflow'],
  e_truck: ['بار از ظرفیت کامیون ({n}) بیشتر است', 'Load exceeds truck capacity ({n})'], e_min: ['کمتر از حداقل سفارش تأمین‌کننده', 'Below the supplier minimum order'], e_empty: ['سبد سفارش خالی است', 'The cart is empty'],
  // equipment categories
  ec_shelf: ['قفسه', 'Shelves'], ec_cold: ['یخچال/فریزر', 'Cold'], ec_checkout: ['صندوق', 'Checkout'], ec_service: ['خدمات', 'Service'], ec_utility: ['تأسیسات', 'Utility'], ec_decor: ['دکور', 'Decor'], ec_staff: ['کارکنان', 'Staff'],
  // customer types
  ct_economic: ['اقتصادی', 'Budget'], ct_normal: ['معمولی', 'Regular'], ct_rich: ['ثروتمند', 'Wealthy'], ct_family: ['خانواده', 'Family'], ct_student: ['دانشجو', 'Student'], ct_senior: ['سالمند', 'Senior'], ct_hasty: ['عجول', 'Hasty'],
  ct_picky: ['سخت‌پسند', 'Picky'], ct_bulk: ['عمده‌خر', 'Bulk'], ct_loyal: ['وفادار', 'Loyal'], ct_discount: ['تخفیف‌جو', 'Deal hunter'], ct_weekly: ['خرید هفتگی', 'Weekly'],
  // staff tasks
  task_idle: ['بیکار', 'Idle'], task_work: ['مشغول کار', 'Working'], task_carry: ['در حال حمل', 'Carrying'], task_clean: ['در حال نظافت', 'Cleaning'], task_fetch: ['رفتن به انبار', 'Fetching goods'], task_go: ['در راه', 'Walking'], task_leave: ['در حال رفتن', 'Leaving'], task_rest: ['استراحت', 'Resting'],
  // random events
  ev_demand_spike: ['تقاضا برای «{cat}» ناگهان بالا رفته. موجودی داشته باشید!', 'Demand for “{cat}” suddenly spiked. Keep it in stock!'], ev_wholesale_drop: ['قیمت عمده‌ی «{cat}» کاهش یافت؛ فرصت خرید!', 'Wholesale price of “{cat}” dropped; a good time to buy!'],
  ev_truck_delay: ['کامیون سفارش #{n} در ترافیک گیر کرده است.', 'The truck for order #{n} is stuck in traffic.'], ev_fridge_break: ['یکی از یخچال‌ها خراب شد! کالاها سریع‌تر فاسد می‌شوند.', 'A fridge broke down! Goods spoil faster.'],
  ev_power_outage: ['برق رفت! یخچال‌ها و روشنایی تحت تأثیرند.', 'Power outage! Fridges and lighting are affected.'], ev_rush: ['شلوغی ناگهانی؛ مشتریان زیادی وارد شده‌اند.', 'A sudden rush; lots of customers are coming in.'],
  ev_holiday: ['مناسبت ویژه است؛ امروز مشتری بیشتری می‌آید.', 'A special occasion; more customers come today.'], ev_festival: ['جشنواره‌ی فروش شهر شروع شد؛ ترافیک و تقاضای کالای فصلی بالاست.', 'The city shopping festival began; traffic and seasonal demand are up.'],
  ev_price_rise: ['قیمت بازار «{cat}» بالا رفت.', 'Market price of “{cat}” rose.'], ev_shortage: ['کمبود «{cat}» در بازار؛ سفارش‌ها محدود و گران‌تر می‌شوند.', 'Shortage of “{cat}” in the market; orders are limited and pricier.'],
  ev_competitor_open: ['یک فروشگاه رقیب در منطقه‌ی شما افتتاح شد!', 'A competitor opened a store in your district!'], ev_supplier_discount: ['«{sup}» امروز تخفیف ویژه می‌دهد.', '“{sup}” offers a special discount today.'],
  c_express: ['حمل اکسپرس', 'Express delivery'], c_accept: ['تحمل می‌کنم', 'Accept the delay'], c_repair_now: ['تعمیر فوری', 'Repair now'], c_repair_later: ['فردا تعمیر می‌کنم', 'Repair tomorrow'], c_ok: ['متوجه شدم', 'Got it'],
  c_rent_gen: ['اجاره‌ی ژنراتور', 'Rent a generator'], c_wait: ['صبر می‌کنم', 'Wait it out'], c_counter_ad: ['تبلیغ مقابله‌ای', 'Counter advertising'], c_ignore: ['نادیده بگیر', 'Ignore it'],
};
