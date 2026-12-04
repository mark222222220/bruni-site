(function () {
  var U = function (id, w) { return 'https://images.unsplash.com/' + id + '?auto=format&fit=crop&w=' + (w || 800) + '&q=70'; };
  var C = {
    milk: ['Молочный', '#EDE6D8'], olive: ['Олива', '#7A7A55'], black: ['Чёрный', '#1E1E1E'], navy: ['Морской', '#2F4B5A'],
    sand: ['Песок', '#D8C7A8'], white: ['Белый', '#FAFAF7'], sky: ['Голубой', '#B9CCD6'], grey: ['Графит', '#4A4A48'],
    denim: ['Деним', '#56708A'], camel: ['Кэмел', '#B08A5E'], rose: ['Пудра', '#E3C8C0'], choc: ['Шоколад', '#5A4034']
  };
  var P = [
    { id: 1, name: 'Платье-рубашка «Херсонес»', cat: 'Платья', price: 7900, isNew: true, colors: ['milk', 'olive'], sizes: ['XS', 'S', 'M', 'L'], out: ['XS'],
      img: ['photo-1515886657613-9f3515b0c78f', 'photo-1496747611176-843222e1e57c', 'photo-1485968579580-b6d095142e6e'],
      desc: 'Свободное платье длины миди с поясом и карманами в боковых швах. Застёжка на перламутровые пуговицы до талии.', comp: '100% лён, стирка при 30°' },
    { id: 2, name: 'Платье миди «Балаклава»', cat: 'Платья', price: 8900, colors: ['black', 'navy'], sizes: ['S', 'M', 'L', 'XL'], out: [],
      img: ['photo-1595777457583-95e059d581b8', 'photo-1572804013309-59a88b7e92f1', 'photo-1539109136881-3be0616acf4b'],
      desc: 'Приталенное платье с V-образным вырезом и разрезом сзади. Ткань струится и не мнётся в дороге.', comp: '100% вискоза' },
    { id: 3, name: 'Сарафан «Учкуевка»', cat: 'Платья', price: 6400, isNew: true, colors: ['white', 'sky'], sizes: ['XS', 'S', 'M', 'L'], out: ['L'],
      img: ['photo-1572804013309-59a88b7e92f1', 'photo-1595777457583-95e059d581b8', 'photo-1496747611176-843222e1e57c'],
      desc: 'Лёгкий сарафан на тонких бретелях с открытой спиной. Регулируемые лямки, подкладка из батиста.', comp: '100% хлопок' },
    { id: 4, name: 'Платье-комбинация «Причал»', cat: 'Платья', price: 11900, colors: ['choc', 'black'], sizes: ['XS', 'S', 'M'], out: [],
      img: ['photo-1539109136881-3be0616acf4b', 'photo-1485968579580-b6d095142e6e', 'photo-1515886657613-9f3515b0c78f'],
      desc: 'Платье в бельевом стиле, крой по косой. Носите отдельно летом или с кардиганом осенью.', comp: '92% шёлк, 8% эластан' },
    { id: 5, name: 'Рубашка оверсайз «Графская»', cat: 'Рубашки и блузы', price: 5900, colors: ['white', 'sand', 'sky'], sizes: ['XS', 'S', 'M', 'L', 'XL'], out: [],
      img: ['photo-1598554747436-c9293d6a588f', 'photo-1503342217505-b0a15ec3261c', 'photo-1490481651871-ab68de25d43d'],
      desc: 'Рубашка свободного кроя со спущенным плечом. Можно носить как жакет поверх платья.', comp: '100% лён, умягчённый' },
    { id: 6, name: 'Блуза «Маяк» с объёмным рукавом', cat: 'Рубашки и блузы', price: 5400, colors: ['milk', 'black'], sizes: ['XS', 'S', 'M', 'L'], out: ['M'],
      img: ['photo-1564257631407-4deb1f99d992', 'photo-1598554747436-c9293d6a588f', 'photo-1503342217505-b0a15ec3261c'],
      desc: 'Блуза с воротником-стойкой и рукавом-фонариком на манжете. Пуговицы обтянуты тканью.', comp: '100% хлопок поплин' },
    { id: 7, name: 'Топ в рубчик', cat: 'Трикотаж', price: 2400, colors: ['white', 'black', 'sand'], sizes: ['XS', 'S', 'M', 'L'], out: [],
      img: ['photo-1554568218-0f1715e72254', 'photo-1503342217505-b0a15ec3261c', 'photo-1564257631407-4deb1f99d992'],
      desc: 'Облегающая майка с широкими бретелями. Плотный трикотаж не просвечивает.', comp: '95% хлопок, 5% эластан' },
    { id: 8, name: 'Брюки палаццо «Северная»', cat: 'Брюки и юбки', price: 6200, isNew: true, colors: ['sand', 'black', 'olive'], sizes: ['XS', 'S', 'M', 'L', 'XL'], out: [],
      img: ['photo-1594633312681-425c7b97ccd1', 'photo-1541099649105-f69ad21f3246', 'photo-1583496661160-fb5886a0aaaa'],
      desc: 'Широкие брюки с высокой посадкой и мягкими складками. Пояс на резинке сзади, спереди стрелки.', comp: '100% лён' },
    { id: 9, name: 'Юбка плиссе «Фиолент»', cat: 'Брюки и юбки', price: 5800, colors: ['grey', 'rose'], sizes: ['XS', 'S', 'M', 'L'], out: ['XS'],
      img: ['photo-1583496661160-fb5886a0aaaa', 'photo-1594633312681-425c7b97ccd1', 'photo-1541099649105-f69ad21f3246'],
      desc: 'Юбка миди в мелкую складку на широком поясе. Красиво двигается на ветру и при ходьбе.', comp: '100% полиэстер, складка не расправляется после стирки' },
    { id: 10, name: 'Джинсы прямые «Казачья»', cat: 'Брюки и юбки', price: 6900, colors: ['denim', 'white'], sizes: ['XS', 'S', 'M', 'L', 'XL'], out: ['XL'],
      img: ['photo-1541099649105-f69ad21f3246', 'photo-1542272604-787c3835535d', 'photo-1594633312681-425c7b97ccd1'],
      desc: 'Прямые джинсы с высокой посадкой и укороченной длиной. Плотный деним без стрейча, держит форму.', comp: '100% хлопок' },
    { id: 11, name: 'Шорты-бермуды льняные', cat: 'Брюки и юбки', price: 3900, colors: ['milk', 'olive'], sizes: ['XS', 'S', 'M', 'L'], out: [],
      img: ['photo-1591195853828-11db59a44f6b', 'photo-1583496661160-fb5886a0aaaa', 'photo-1541099649105-f69ad21f3246'],
      desc: 'Длинные шорты с отворотами и защипами. Пара к рубашке «Графская».', comp: '100% лён' },
    { id: 12, name: 'Кардиган «Инкерман»', cat: 'Трикотаж', price: 9800, isNew: true, colors: ['camel', 'grey'], sizes: ['S', 'M', 'L'], out: [],
      img: ['photo-1620799140408-edc6dcb6d633', 'photo-1576566588028-4147f3842f27', 'photo-1434389677669-e08b4cac3105'],
      desc: 'Мягкий кардиган крупной вязки с V-вырезом и роговыми пуговицами. Тёплый, но не колючий.', comp: '70% мериносовая шерсть, 30% кашемир' },
    { id: 13, name: 'Джемпер хлопковый', cat: 'Трикотаж', price: 6700, colors: ['milk', 'navy'], sizes: ['XS', 'S', 'M', 'L', 'XL'], out: ['XS'],
      img: ['photo-1576566588028-4147f3842f27', 'photo-1620799140408-edc6dcb6d633', 'photo-1434389677669-e08b4cac3105'],
      desc: 'Джемпер с круглым вырезом и рукавом три четверти. Для прохладных вечеров на набережной.', comp: '100% хлопок' },
    { id: 14, name: 'Тренч «Приморский бульвар»', cat: 'Верхняя одежда', price: 14900, colors: ['sand', 'black'], sizes: ['XS', 'S', 'M', 'L'], out: [],
      img: ['photo-1591047139829-d91aecb6caea', 'photo-1509631179647-0177331693ae', 'photo-1525507119028-ed4c629a60a3'],
      desc: 'Двубортный тренч с поясом и съёмной кокеткой. Пропитка от мороси, подкладка из хлопка.', comp: '100% хлопок габардин' },
    { id: 15, name: 'Жакет «Артбухта»', cat: 'Верхняя одежда', price: 10400, colors: ['milk', 'grey'], sizes: ['XS', 'S', 'M', 'L'], out: ['L'],
      img: ['photo-1525507119028-ed4c629a60a3', 'photo-1591047139829-d91aecb6caea', 'photo-1509631179647-0177331693ae'],
      desc: 'Однобортный жакет прямого силуэта без подкладки. Лёгкий, подходит для лета и офиса.', comp: '55% лён, 45% вискоза' },
    { id: 16, name: 'Футболка базовая', cat: 'Трикотаж', price: 2900, colors: ['white', 'black', 'sky'], sizes: ['XS', 'S', 'M', 'L', 'XL'], out: [],
      img: ['photo-1503342217505-b0a15ec3261c', 'photo-1554568218-0f1715e72254', 'photo-1598554747436-c9293d6a588f'],
      desc: 'Плотная футболка прямого кроя, не теряет форму после стирок. Ворот на мягкой бейке.', comp: '100% хлопок супима, 200 г/м²' }
  ];
  var CATS = ['Все', 'Платья', 'Рубашки и блузы', 'Брюки и юбки', 'Трикотаж', 'Верхняя одежда'];
  var SIZES = ['XS', 'S', 'M', 'L', 'XL'];
  var SHIP = { pickup: 0, courier: 300, cdek: 450 };
  var FREE = 10000, MAXP = 15000, LS = 'grafskaya-cart';

  var $ = function (id) { return document.getElementById(id); };
  var rub = function (n) { return n.toLocaleString('ru-RU') + ' ₽'; };
  var byId = function (id) { return P.filter(function (p) { return p.id === id; })[0]; };
  var plural = function (n, a, b, c) { var m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; };
  function ph(cls, tone, label, src, alt, extra) {
    return '<div class="ph ' + (cls || '') + '" style="--tone:' + tone + '" data-ph="' + label + '">' +
      (src ? '<img ' + (extra || '') + ' loading="lazy" src="' + src + '" alt="' + (alt || '') + '" onerror="this.remove()">' : '') + '</div>';
  }

  var f = { cat: 'Все', sizes: [], max: MAXP, sort: 'new' };
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem(LS)) || []; } catch (e) { cart = []; }

  /* filters UI */
  $('cats').innerHTML = CATS.map(function (c) {
    var n = c === 'Все' ? P.length : P.filter(function (p) { return p.cat === c; }).length;
    return '<button role="tab" aria-selected="' + (c === f.cat) + '" data-cat="' + c + '">' + c + '<sup>' + n + '</sup></button>';
  }).join('');
  $('sizeFilter').innerHTML = SIZES.map(function (s) { return '<button type="button" aria-pressed="false" data-size="' + s + '">' + s + '</button>'; }).join('');
  var range = $('priceMax'); range.max = MAXP; range.value = MAXP;

  function setCat(c) {
    f.cat = c;
    document.querySelectorAll('[data-cat]').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.cat === c)); });
    render();
  }
  $('cats').addEventListener('click', function (e) { var b = e.target.closest('[data-cat]'); if (b) setCat(b.dataset.cat); });
  $('sizeFilter').addEventListener('click', function (e) {
    var b = e.target.closest('[data-size]'); if (!b) return;
    var s = b.dataset.size, i = f.sizes.indexOf(s);
    if (i > -1) f.sizes.splice(i, 1); else f.sizes.push(s);
    b.setAttribute('aria-pressed', String(i === -1)); render();
  });
  range.addEventListener('input', function () { f.max = +range.value; render(); });
  $('sort').addEventListener('change', function (e) { f.sort = e.target.value; render(); });
  function resetAll() {
    f.sizes = []; f.max = MAXP; range.value = MAXP; f.sort = 'new'; $('sort').value = 'new';
    document.querySelectorAll('[data-size]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    setCat('Все');
  }
  $('resetFilters').addEventListener('click', resetAll);
  $('emptyReset').addEventListener('click', resetAll);
  $('filterToggle').addEventListener('click', function () {
    var open = $('filters').classList.toggle('open');
    this.setAttribute('aria-expanded', String(open));
  });
  document.querySelectorAll('[data-cat-link]').forEach(function (a) {
    a.addEventListener('click', function () { setCat(a.dataset.catLink === 'all' ? 'Все' : a.dataset.catLink); });
  });

  /* catalog render */
  function render() {
    $('priceOut').textContent = rub(f.max);
    var list = P.filter(function (p) {
      if (f.cat !== 'Все' && p.cat !== f.cat) return false;
      if (p.price > f.max) return false;
      if (f.sizes.length && !f.sizes.some(function (s) { return p.sizes.indexOf(s) > -1 && p.out.indexOf(s) === -1; })) return false;
      return true;
    });
    if (f.sort === 'asc') list.sort(function (a, b) { return a.price - b.price; });
    else if (f.sort === 'desc') list.sort(function (a, b) { return b.price - a.price; });
    else list.sort(function (a, b) { return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || a.id - b.id; });

    $('grid').innerHTML = list.map(function (p, i) {
      var tone = C[p.colors[0]][1];
      return '<article class="card" data-id="' + p.id + '" data-fx="up" style="transition-delay:' + (i % 4) * 90 + 'ms">' +
        '<div class="card-img ph" style="--tone:' + tone + '" data-ph="Фото: ' + p.name.toLowerCase() + '">' +
        '<img loading="lazy" src="' + U(p.img[0], 700) + '" alt="' + p.name + '" onerror="this.remove()">' +
        '<img class="alt" loading="lazy" src="' + U(p.img[1], 700) + '" alt="" onerror="this.remove()">' +
        (p.isNew ? '<span class="badge">Новинка</span>' : '') +
        '<button class="quick-add" type="button" tabindex="-1">Выбрать размер</button></div>' +
        '<div class="card-body"><a href="#" class="card-name" data-open>' + p.name + '</a><span class="card-price">' + rub(p.price) + '</span>' +
        '<span class="card-dots">' + p.colors.map(function (c) { return '<i style="background:' + C[c][1] + '" title="' + C[c][0] + '"></i>'; }).join('') + '</span></div></article>';
    }).join('');
    $('grid').querySelectorAll('.card').forEach(function (c) { if (window.fxObserve) window.fxObserve(c); });
    $('empty').hidden = list.length > 0;
    $('resultCount').textContent = list.length + ' ' + plural(list.length, 'модель', 'модели', 'моделей');
    var active = f.sizes.length + (f.max < MAXP ? 1 : 0);
    $('filterBadge').textContent = active || '';
  }
  $('grid').addEventListener('click', function (e) {
    var card = e.target.closest('.card'); if (!card) return;
    e.preventDefault(); openProduct(+card.dataset.id);
  });

  /* overlay management */
  var overlay = $('overlay'), openEl = null, lastFocus = null;
  function show(el) {
    if (openEl && openEl !== el) openEl.hidden = true;
    lastFocus = lastFocus || document.activeElement;
    overlay.hidden = false; el.hidden = false; openEl = el; document.body.classList.add('lock');
    var first = el.querySelector('[data-close]'); if (first) first.focus({ preventScroll: true });
  }
  function hide() {
    if (!openEl) return;
    openEl.hidden = true; overlay.hidden = true; openEl = null; document.body.classList.remove('lock');
    if (lastFocus) { lastFocus.focus({ preventScroll: true }); lastFocus = null; }
  }
  overlay.addEventListener('click', hide);
  document.addEventListener('click', function (e) {
    var c = e.target.closest('[data-close]'); if (!c) return;
    hide();
    if (c.dataset.goto) $(c.dataset.goto).scrollIntoView({ behavior: 'smooth' });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { hide(); setMenu(false); } });

  /* product modal */
  var cur = null, sel = { color: null, size: null };
  function openProduct(id) {
    var p = byId(id); cur = p; sel = { color: p.colors[0], size: null };
    $('pCat').textContent = p.cat; $('pName').textContent = p.name; $('pPrice').textContent = rub(p.price);
    $('pDesc').textContent = p.desc; $('pComp').textContent = 'Состав: ' + p.comp;
    $('pErr').textContent = ''; $('sizeGuide').hidden = true;
    $('pColors').innerHTML = p.colors.map(function (c) {
      return '<button type="button" aria-pressed="' + (c === sel.color) + '" data-color="' + c + '" style="background:' + C[c][1] + '" aria-label="' + C[c][0] + '"></button>';
    }).join('');
    $('pSizes').innerHTML = SIZES.map(function (s) {
      var has = p.sizes.indexOf(s) > -1 && p.out.indexOf(s) === -1;
      return '<button type="button" aria-pressed="false" data-psize="' + s + '"' + (has ? '' : ' disabled title="Нет в наличии"') + '>' + s + '</button>';
    }).join('');
    // preselect if only one size left available or filter has one size
    if (f.sizes.length === 1) pickSize(f.sizes[0]);
    drawGallery(); paintColor();
    show($('product'));
  }
  function drawGallery() {
    var p = cur, tone = C[sel.color][1];
    var labels = ['спереди', 'сзади', 'детали ткани'];
    $('pTrack').innerHTML = p.img.map(function (im, i) {
      return ph('', tone, 'Фото ' + (i + 1) + ' из 3: ' + p.name.toLowerCase() + ', ' + labels[i], U(im, 1100), p.name);
    }).join('');
    $('pTrack').scrollLeft = 0;
    $('pThumbs').innerHTML = p.img.map(function (im, i) {
      return '<button type="button" class="' + (i ? '' : 'on') + '" data-i="' + i + '" aria-label="Фото ' + (i + 1) + '">' + ph('', tone, '', U(im, 160), '') + '</button>';
    }).join('');
    var dots = document.querySelector('.pm-gallery .dots');
    if (!dots) { dots = document.createElement('div'); dots.className = 'dots'; document.querySelector('.pm-gallery').appendChild(dots); }
    dots.innerHTML = p.img.map(function (_, i) { return '<i class="' + (i ? '' : 'on') + '"></i>'; }).join('');
  }
  function slide(i) {
    var t = $('pTrack'); var n = cur.img.length; i = (i + n) % n;
    t.scrollTo({ left: i * t.clientWidth, behavior: 'smooth' });
  }
  function curIndex() { var t = $('pTrack'); return Math.round(t.scrollLeft / Math.max(1, t.clientWidth)); }
  $('pTrack').addEventListener('scroll', function () {
    var i = curIndex();
    document.querySelectorAll('#pThumbs button').forEach(function (b, k) { b.classList.toggle('on', k === i); });
    document.querySelectorAll('.pm-gallery .dots i').forEach(function (d, k) { d.classList.toggle('on', k === i); });
  }, { passive: true });
  $('pPrev').addEventListener('click', function () { slide(curIndex() - 1); });
  $('pNext').addEventListener('click', function () { slide(curIndex() + 1); });
  $('pThumbs').addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b) slide(+b.dataset.i); });
  function paintColor() {
    $('pColorName').textContent = C[sel.color][0];
    document.querySelectorAll('#pTrack .ph, #pThumbs .ph').forEach(function (el) { el.style.setProperty('--tone', C[sel.color][1]); });
  }
  $('pColors').addEventListener('click', function (e) {
    var b = e.target.closest('[data-color]'); if (!b) return;
    sel.color = b.dataset.color;
    document.querySelectorAll('[data-color]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    paintColor();
  });
  function pickSize(s) {
    var b = document.querySelector('[data-psize="' + s + '"]'); if (!b || b.disabled) return;
    sel.size = s; $('pErr').textContent = '';
    document.querySelectorAll('[data-psize]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
  }
  $('pSizes').addEventListener('click', function (e) { var b = e.target.closest('[data-psize]'); if (b) pickSize(b.dataset.psize); });
  $('sizeGuideBtn').addEventListener('click', function () { $('sizeGuide').hidden = !$('sizeGuide').hidden; });
  $('addToCart').addEventListener('click', function () {
    if (!sel.size) { $('pErr').textContent = 'Выберите размер'; return; }
    var key = cur.id + '|' + sel.size + '|' + sel.color;
    var row = cart.filter(function (r) { return r.key === key; })[0];
    if (row) row.qty = Math.min(9, row.qty + 1); else cart.push({ key: key, id: cur.id, size: sel.size, color: sel.color, qty: 1 });
    lastAdded = key;
    flyToCart();
    save(); hide(); toast('Добавлено в корзину: ' + cur.name + ', ' + sel.size);
  });

  /* fly-to-cart: a small copy of the photo travels to the bag icon */
  var lastAdded = null;
  function flyToCart() {
    var t = $('pTrack'), slideEl = t.children[curIndex()] || t.children[0], bag = $('cartOpen');
    var bump = function () {
      bag.classList.remove('hit'); void bag.offsetWidth; bag.classList.add('hit');
      var cc = $('cartCount'); cc.classList.add('pulse'); setTimeout(function () { cc.classList.remove('pulse'); }, 300);
    };
    if (!slideEl || !document.body.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { bump(); return; }
    var a = slideEl.getBoundingClientRect(), b = bag.getBoundingClientRect();
    var size = Math.min(a.width, 220), fly = slideEl.cloneNode(true);
    fly.classList.add('fly');
    fly.style.cssText += ';left:' + (a.left + (a.width - size) / 2) + 'px;top:' + (a.top + (a.height - size * 1.33) / 2) + 'px;width:' + size + 'px;height:' + size * 1.33 + 'px;--tone:' + C[sel.color][1];
    document.body.appendChild(fly);
    var dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    fly.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1, borderRadius: '12px' },
      { transform: 'translate(' + dx * 0.55 + 'px,' + (dy * 0.55 - 80) + 'px) scale(.45)', opacity: 1, borderRadius: '30px', offset: 0.55 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.08)', opacity: 0.2, borderRadius: '50%' }
    ], { duration: 850, easing: 'cubic-bezier(.5,0,.2,1)' }).onfinish = function () { fly.remove(); bump(); };
  }

  /* cart */
  function save() { try { localStorage.setItem(LS, JSON.stringify(cart)); } catch (e) {} drawCart(); }
  function itemsSum() { return cart.reduce(function (s, r) { return s + byId(r.id).price * r.qty; }, 0); }
  function drawCart() {
    var count = cart.reduce(function (s, r) { return s + r.qty; }, 0), sum = itemsSum();
    var cc = $('cartCount'); cc.textContent = count; cc.classList.toggle('empty', !count);
    $('cartOpen').setAttribute('aria-label', 'Открыть корзину, товаров: ' + count);
    $('cartList').innerHTML = cart.map(function (r) {
      var p = byId(r.id);
      return '<li class="ci' + (r.key === lastAdded ? ' new' : '') + '" data-key="' + r.key + '">' + ph('', C[r.color][1], '', U(p.img[0], 200), p.name) +
        '<div><p class="ci-name">' + p.name + '</p><p class="ci-meta">' + C[r.color][0] + ', размер ' + r.size + '</p>' +
        '<div class="qty"><button type="button" data-q="-1" aria-label="Уменьшить">-</button><span>' + r.qty + '</span><button type="button" data-q="1" aria-label="Увеличить">+</button></div></div>' +
        '<div class="ci-right"><span class="ci-price">' + rub(p.price * r.qty) + '</span><button type="button" class="ci-del">Удалить</button></div></li>';
    }).join('');
    $('cartEmpty').hidden = !!cart.length; $('cartFoot').hidden = !cart.length; $('freeShip').hidden = !cart.length;
    $('cartSum').textContent = rub(sum);
    $('freeText').textContent = sum >= FREE ? 'Доставка курьером по Севастополю бесплатно' : 'До бесплатной доставки по Севастополю ' + rub(FREE - sum);
    $('freeBar').style.width = Math.min(100, sum / FREE * 100) + '%';
  }
  $('cartList').addEventListener('click', function (e) {
    var li = e.target.closest('.ci'); if (!li) return;
    var r = cart.filter(function (x) { return x.key === li.dataset.key; })[0];
    var q = e.target.closest('[data-q]');
    if (q) { r.qty += +q.dataset.q; if (r.qty < 1) r.qty = 1; if (r.qty > 9) r.qty = 9; save(); }
    if (e.target.closest('.ci-del')) { cart = cart.filter(function (x) { return x !== r; }); save(); }
  });
  $('cartOpen').addEventListener('click', function () { show($('cart')); setTimeout(function () { lastAdded = null; }, 700); });
  document.querySelector('[data-look]').addEventListener('click', function () { openProduct(+this.dataset.look); });

  /* checkout */
  var co = $('coForm');
  function shipCost() {
    var m = co.elements.ship.value;
    if (m === 'courier' && itemsSum() >= FREE) return 0;
    return SHIP[m];
  }
  function drawTotals() {
    var m = co.elements.ship.value, s = shipCost();
    document.querySelector('[data-ship-price="courier"]').textContent = itemsSum() >= FREE ? 'Бесплатно' : '300 ₽';
    $('coItems').textContent = rub(itemsSum());
    $('coShip').textContent = s ? rub(s) : 'Бесплатно';
    $('coTotal').textContent = rub(itemsSum() + s);
    $('addrField').hidden = m === 'pickup';
    $('addrLabel').textContent = m === 'cdek' ? 'Город и адрес пункта СДЭК' : 'Адрес доставки';
    co.elements.addr.placeholder = m === 'cdek' ? 'Симферополь, ул. Киевская, 41' : 'Улица, дом, квартира';
  }
  co.addEventListener('change', drawTotals);
  $('toCheckout').addEventListener('click', function () {
    co.hidden = false; $('done').hidden = true; $('coErr').textContent = '';
    drawTotals(); show($('checkout'));
  });
  co.elements.phone.addEventListener('input', function (e) {
    var d = e.target.value.replace(/\D/g, '');
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d && d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    var o = '+7';
    if (d.length > 1) o += ' (' + d.slice(1, 4);
    if (d.length >= 4) o += ') ' + d.slice(4, 7);
    if (d.length >= 7) o += '-' + d.slice(7, 9);
    if (d.length >= 9) o += '-' + d.slice(9, 11);
    e.target.value = d ? o : '';
  });
  ['name', 'phone', 'addr'].forEach(function (n) {
    co.elements[n].addEventListener('input', function () { co.elements[n].closest('.field').classList.remove('error'); $('coErr').textContent = ''; });
  });
  co.addEventListener('submit', function (e) {
    e.preventDefault();
    var el = co.elements, err = $('coErr');
    function bad(field, msg) { field.closest('.field').classList.add('error'); err.textContent = msg; field.focus(); }
    if (el.name.value.trim().length < 2) return bad(el.name, 'Укажите имя');
    if (el.phone.value.replace(/\D/g, '').length < 11) return bad(el.phone, 'Проверьте телефон: нужно 11 цифр');
    if (el.ship.value !== 'pickup' && el.addr.value.trim().length < 5) return bad(el.addr, 'Укажите адрес доставки');

    var num = String(Math.floor(10000 + Math.random() * 90000)), total = itemsSum() + shipCost();
    var how = { pickup: 'Заберёте в шоуруме на Большой Морской, 21 сегодня после 16:00.', courier: 'Курьер привезёт заказ завтра, предварительно позвонит.', cdek: 'Отправим СДЭК в течение дня и пришлём трек-номер.' }[el.ship.value];
    $('doneText').textContent = el.name.value.trim() + ', номер заказа ' + num + '. ' + how + ' Менеджер позвонит в течение 30 минут.';
    $('doneList').innerHTML = cart.map(function (r) {
      var p = byId(r.id);
      return '<li><span>' + p.name + ', ' + r.size + (r.qty > 1 ? ' × ' + r.qty : '') + '</span><span>' + rub(p.price * r.qty) + '</span></li>';
    }).join('') + '<li><span>Доставка</span><span>' + (shipCost() ? rub(shipCost()) : 'бесплатно') + '</span></li>' +
      '<li><span><b>Итого</b></span><span><b>' + rub(total) + '</b></span></li>';
    cart = []; save(); co.reset();
    co.hidden = true; $('done').hidden = false;
    $('checkout').scrollTop = 0;
  });

  /* toast */
  var tt;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* mobile menu */
  var nav = $('nav'), burger = $('burger');
  function setMenu(open) {
    nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }
  burger.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  nav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  render(); drawCart();
})();
