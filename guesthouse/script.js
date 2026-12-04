(function () {
  var IMG = function (id, w) { return 'https://images.unsplash.com/' + id + '?auto=format&fit=crop&w=' + (w || 1000) + '&q=70'; };
  var ICONS = {
    area: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    guests: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 20a6 6 0 0 0-3-5"/></svg>',
    sea: '<svg viewBox="0 0 24 24"><path d="M2 15c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1M2 20c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1"/><circle cx="12" cy="7" r="3"/></svg>',
    leaf: '<svg viewBox="0 0 24 24"><path d="M5 19C5 10 10 5 20 4c0 10-5 15-14 15zM5 19l8-8"/></svg>',
    bath: '<svg viewBox="0 0 24 24"><path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM6 12V6a2 2 0 0 1 4 0"/></svg>',
    door: '<svg viewBox="0 0 24 24"><path d="M5 20V4h10v16M15 6h4v14M3 20h18"/><circle cx="12" cy="12" r=".8"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/></svg>'
  };
  var ROOMS = [
    { id: 'std', name: 'Стандарт с видом на сад', price: 4500, max: 2, img: 'photo-1611892440504-42a792e24d32',
      desc: 'Тихий номер на первом этаже с окнами в сад, где растут инжир и виноград. Выход прямо к бассейну.',
      tags: [['area', '18 м²'], ['guests', 'до 2 гостей'], ['leaf', 'вид на сад'], ['bath', 'душ']], busy: [3, 4, 5, 18, 19, 33, 34, 35, 36] },
    { id: 'cmf', name: 'Комфорт с балконом на море', price: 6200, max: 3, img: 'photo-1582719478250-c89cae4dc85b',
      desc: 'Второй этаж, свой балкон со столиком и двумя креслами. С балкона видно море и подсвеченную крепость.',
      tags: [['area', '24 м²'], ['guests', 'до 3 гостей'], ['sea', 'вид на море'], ['bath', 'душ']], busy: [1, 2, 9, 10, 11, 12, 26, 27, 41, 42] },
    { id: 'fam', name: 'Семейный, две комнаты', price: 8400, max: 5, img: 'photo-1590490360182-c33d57733427',
      desc: 'Спальня для родителей и детская с двумя кроватями, между ними дверь. Своя мини-кухня и выход во двор.',
      tags: [['area', '38 м²'], ['guests', 'до 5 гостей'], ['door', '2 комнаты'], ['bath', 'ванна']], busy: [6, 7, 8, 14, 15, 16, 17, 30, 31] },
    { id: 'lux', name: 'Мансарда с террасой', price: 11000, max: 2, img: 'photo-1618773928121-c32242e63f39',
      desc: 'Весь верхний этаж: спальня под деревянными балками и терраса 20 м² с панорамой на бухту и Алчак.',
      tags: [['area', '32 м² + терраса'], ['guests', 'до 2 гостей'], ['sun', 'терраса 20 м²'], ['sea', 'панорама']], busy: [2, 3, 12, 13, 20, 21, 22, 37, 38] }
  ];
  var MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
  var DOW = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

  var $ = function (id) { return document.getElementById(id); };
  var rub = function (n) { return n.toLocaleString('ru-RU') + ' ₽'; };
  var day0 = function (d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  var addDays = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
  var key = function (d) { return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); };
  var fmt = function (d) { return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' }); };
  var fmtShort = function (d) { return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }).replace('.', ''); };
  var plural = function (n, a, b, c) { var m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c; };

  var TODAY = day0(new Date());
  var state = { inD: null, outD: null, room: 'cmf', adults: 2, kids: 0, view: new Date(TODAY.getFullYear(), TODAY.getMonth(), 1) };

  /* header + menu */
  var top = $('top'), nav = $('nav'), burger = $('burger');
  var fab = document.getElementById('fab'), bookSec = document.getElementById('booking');
  function onScroll() {
    var y = window.scrollY;
    top.classList.toggle('scrolled', y > 60);
    if (fab) { var b = bookSec.getBoundingClientRect(); fab.classList.toggle('show', y > innerHeight * 0.7 && !(b.top < innerHeight * 0.6 && b.bottom > 200)); }
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function setMenu(open) {
    nav.classList.toggle('open', open); top.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  nav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* rooms */
  $('roomsGrid').innerHTML = ROOMS.map(function (r, i) {
    return '<article class="room" data-fx="up" data-tilt="4" style="transition-delay:' + (i % 2) * 120 + 'ms">' +
      '<figure class="room-photo ph" data-ph="Фото номера: ' + r.name.toLowerCase() + '"><img loading="lazy" src="' + IMG(r.img, 1100) + '" alt="' + r.name + '" onerror="this.remove()">' +
      '<span class="room-chip glass">' + r.tags[2][1] + '</span></figure>' +
      '<div class="room-body"><div class="room-top"><h3>' + r.name + '</h3><p class="room-price"><b>' + rub(r.price) + '</b>за ночь</p></div>' +
      '<p class="room-desc">' + r.desc + '</p>' +
      '<ul class="room-tags">' + r.tags.map(function (t) { return '<li>' + ICONS[t[0]] + t[1] + '</li>'; }).join('') + '</ul>' +
      '<a href="#booking" class="btn btn-line btn-sm" data-room="' + r.id + '">Выбрать даты</a></div></article>';
  }).join('');
  $('roomPick').innerHTML = ROOMS.map(function (r) {
    return '<label class="rp"><input type="radio" name="room" value="' + r.id + '"' + (r.id === state.room ? ' checked' : '') + '>' +
      '<span class="rp-ph ph"><img loading="lazy" src="' + IMG(r.img, 200) + '" alt="" onerror="this.remove()"></span>' +
      '<span><b>' + r.name + '</b><small>до ' + r.max + ' ' + plural(r.max, 'гостя', 'гостей', 'гостей') + '</small><br><span class="rp-price">' + rub(r.price) + ' / ночь</span></span></label>';
  }).join('');
  document.querySelectorAll('[data-room]').forEach(function (a) {
    a.addEventListener('click', function () { selectRoom(a.dataset.room); });
  });
  $('roomPick').addEventListener('change', function (e) { if (e.target.name === 'room') selectRoom(e.target.value); });

  function room() { return ROOMS.filter(function (r) { return r.id === state.room; })[0]; }
  function busySet() {
    var s = {}; room().busy.forEach(function (n) { s[key(addDays(TODAY, n))] = 1; }); return s;
  }
  function rangeFree(a, b) { // nights a .. b-1
    var s = busySet();
    for (var d = new Date(a); d < b; d = addDays(d, 1)) if (s[key(d)]) return false;
    return true;
  }
  function selectRoom(id) {
    state.room = id;
    var input = document.querySelector('.rp input[value="' + id + '"]'); if (input) input.checked = true;
    if (state.inD && state.outD && !rangeFree(state.inD, state.outD)) {
      state.outD = null; hint('Эти даты в выбранном номере заняты, выберите дату выезда заново', true);
    }
    renderCal(); update();
  }

  /* calendar */
  var months = $('calMonths');
  function hint(t, warn) { var h = $('calHint'); h.textContent = t; h.style.color = warn ? '#9A4B12' : ''; }
  function monthHTML(base) {
    var y = base.getFullYear(), m = base.getMonth();
    var first = new Date(y, m, 1), shift = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    var busy = busySet(), html = '<div class="cal-month"><h4>' + MONTHS[m] + ' ' + y + '</h4><div class="cal-grid">';
    DOW.forEach(function (d) { html += '<span class="cal-dow">' + d + '</span>'; });
    for (var i = 0; i < shift; i++) html += '<span></span>';
    for (var d = 1; d <= days; d++) {
      var dt = new Date(y, m, d), k = key(dt), cls = ['cal-day'], dis = false;
      if (dt < TODAY) dis = true;
      if (busy[k]) {
        cls.push('busy');
        // a busy day can still be a check-out day if the nights before it are free
        var canOut = state.inD && !state.outD && dt > state.inD && rangeFree(state.inD, dt);
        if (!canOut) dis = true;
      }
      if (+dt === +TODAY) cls.push('today');
      if (state.inD && +dt === +state.inD) cls.push('start');
      if (state.outD && +dt === +state.outD) cls.push('end');
      if (state.inD && state.outD && dt > state.inD && dt < state.outD) cls.push('in-range');
      html += '<button type="button" class="' + cls.join(' ') + '" data-d="' + dt.getTime() + '"' + (dis ? ' disabled' : '') +
        ' aria-label="' + fmt(dt) + (busy[k] ? ', занято' : '') + '"><span>' + d + '</span></button>';
    }
    return html + '</div></div>';
  }
  function renderCal() {
    var v = state.view;
    months.innerHTML = monthHTML(v) + monthHTML(new Date(v.getFullYear(), v.getMonth() + 1, 1));
    $('calPrev').disabled = v.getFullYear() === TODAY.getFullYear() && v.getMonth() === TODAY.getMonth();
  }
  $('calPrev').addEventListener('click', function () { state.view = new Date(state.view.getFullYear(), state.view.getMonth() - 1, 1); renderCal(); });
  $('calNext').addEventListener('click', function () { state.view = new Date(state.view.getFullYear(), state.view.getMonth() + 1, 1); renderCal(); });
  months.addEventListener('click', function (e) {
    var b = e.target.closest('.cal-day'); if (!b || b.disabled) return;
    var d = new Date(+b.dataset.d);
    if (!state.inD || state.outD || d <= state.inD) {
      if (busySet()[key(d)]) return;
      state.inD = d; state.outD = null; hint('Теперь выберите дату выезда');
    } else if (!rangeFree(state.inD, d)) {
      hint('Внутри этих дат есть занятые ночи, выберите другой выезд', true); return;
    } else {
      state.outD = d; hint('Даты выбраны. Нажмите на другую дату, чтобы начать заново');
    }
    renderCal(); update();
  });

  /* steppers */
  function guestsTotal() { return state.adults + state.kids; }
  document.querySelectorAll('[data-stepper]').forEach(function (s) {
    s.addEventListener('click', function (e) {
      var b = e.target.closest('[data-step]'); if (!b) return;
      var step = +b.dataset.step, t = s.dataset.stepper;
      if (t === 'adults' || t === 'hero') state.adults = Math.min(8, Math.max(1, state.adults + step));
      if (t === 'kids') state.kids = Math.min(4, Math.max(0, state.kids + step));
      update();
    });
  });

  /* summary */
  var lastTotal = 0;
  function calc() {
    if (!state.inD || !state.outD) return null;
    var nights = Math.round((state.outD - state.inD) / 864e5), base = nights * room().price;
    var disc = nights >= 7 ? Math.round(base * 0.1) : 0;
    return { nights: nights, base: base, disc: disc, total: base - disc, pre: room().price };
  }
  function update() {
    var r = room(), c = calc(), g = guestsTotal();
    $('adults').textContent = state.adults; $('kids').textContent = state.kids; $('qGuests').textContent = g;
    document.querySelector('[data-stepper="adults"] [data-step="-1"]').disabled = state.adults <= 1;
    document.querySelector('[data-stepper="hero"] [data-step="-1"]').disabled = state.adults <= 1;
    document.querySelector('[data-stepper="kids"] [data-step="-1"]').disabled = state.kids <= 0;
    $('qIn').textContent = state.inD ? fmtShort(state.inD) : 'Выберите дату';
    $('qOut').textContent = state.outD ? fmtShort(state.outD) : 'Выберите дату';

    $('sumRoom').textContent = r.name;
    var ph = $('sumPhoto');
    ph.innerHTML = '<img src="' + IMG(r.img, 800) + '" alt="" onerror="this.remove()">';
    $('sumIn').textContent = state.inD ? fmt(state.inD) + ', с 14:00' : '-';
    $('sumOut').textContent = state.outD ? fmt(state.outD) + ', до 12:00' : '-';
    $('sumGuests').textContent = state.adults + ' взр.' + (state.kids ? ' + ' + state.kids + ' дет.' : '');
    if (c) {
      $('sumCalc').textContent = rub(r.price) + ' × ' + c.nights + ' ' + plural(c.nights, 'ночь', 'ночи', 'ночей');
      $('sumNightsTotal').textContent = rub(c.base);
      $('sumDiscRow').hidden = !c.disc; $('sumDisc').textContent = '−' + rub(c.disc);
      $('sumPre').textContent = 'Предоплата при бронировании: ' + rub(c.pre) + '. Остальное при заезде.';
    } else {
      $('sumCalc').textContent = 'Ночей'; $('sumNightsTotal').textContent = '-'; $('sumDiscRow').hidden = true;
      $('sumPre').textContent = state.inD ? 'Выберите дату выезда' : 'Выберите даты в календаре';
    }
    var total = c ? c.total : 0, tb = $('sumTotal');
    tb.textContent = rub(total);
    if (total !== lastTotal) { tb.classList.remove('bump'); void tb.offsetWidth; tb.classList.add('bump'); setTimeout(function () { tb.classList.remove('bump'); }, 250); }
    lastTotal = total;

    var over = g > r.max, w = $('capWarn');
    w.hidden = !over;
    if (over) w.textContent = 'В номер «' + r.name + '» помещается до ' + r.max + ' ' + plural(r.max, 'гостя', 'гостей', 'гостей') + '. Выберите номер побольше или уменьшите число гостей.';
    $('formErr').textContent = '';
  }

  /* hero quick bar */
  document.querySelectorAll('[data-open-cal]').forEach(function (b) {
    b.addEventListener('click', function () { $('booking').scrollIntoView({ behavior: 'smooth' }); });
  });

  /* phone mask */
  var form = $('bookForm');
  form.elements.phone.addEventListener('input', function (e) {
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
    e.target.closest('.field').classList.remove('error');
  });
  form.elements.name.addEventListener('input', function (e) { e.target.closest('.field').classList.remove('error'); });

  /* submit */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('formErr'), c = calc(), r = room();
    var name = form.elements.name, phone = form.elements.phone;
    if (!c) { err.textContent = 'Выберите даты заезда и выезда в календаре.'; $('cal').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (guestsTotal() > r.max) { err.textContent = 'Слишком много гостей для этого номера.'; $('capWarn').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (name.value.trim().length < 2) { name.closest('.field').classList.add('error'); err.textContent = 'Укажите имя, чтобы мы знали, кого встречать.'; name.focus(); return; }
    if (phone.value.replace(/\D/g, '').length < 11) { phone.closest('.field').classList.add('error'); err.textContent = 'Проверьте номер телефона: нужно 11 цифр.'; phone.focus(); return; }

    var num = 'БК-' + String(Math.floor(1000 + Math.random() * 9000));
    $('confLead').textContent = name.value.trim().split(' ')[0] + ', спасибо! Номер брони ' + num + '. Мы держим номер за вами 24 часа до предоплаты.';
    var rows = [
      ['Номер', r.name],
      ['Заезд', fmt(state.inD) + ', с 14:00'],
      ['Выезд', fmt(state.outD) + ', до 12:00'],
      ['Гостей', $('sumGuests').textContent],
      [rub(r.price) + ' × ' + c.nights + ' ' + plural(c.nights, 'ночь', 'ночи', 'ночей'), rub(c.base)]
    ];
    if (c.disc) rows.push(['Скидка за 7+ ночей', '−' + rub(c.disc)]);
    rows.push(['Предоплата', rub(c.pre)]);
    $('confList').innerHTML = rows.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') +
      '<div class="total"><dt>Итого за проживание</dt><dd>' + rub(c.total) + '</dd></div>';
    form.hidden = true;
    document.querySelector('.booking .sec-head').hidden = true;
    var cf = $('confirm'); cf.hidden = false;
    cf.scrollIntoView({ behavior: 'smooth', block: 'start' });
    cf.focus({ preventScroll: true });
  });
  $('newBooking').addEventListener('click', function () {
    form.reset(); state.inD = state.outD = null; state.adults = 2; state.kids = 0; selectRoom('cmf');
    hint('Выберите дату заезда');
    $('confirm').hidden = true; form.hidden = false; document.querySelector('.booking .sec-head').hidden = false;
    $('booking').scrollIntoView({ behavior: 'smooth' });
  });

  /* rooms were rendered after fx.js ran: hand them to the observer */
  document.querySelectorAll('#roomsGrid .room').forEach(function (el) { if (window.fxObserve) window.fxObserve(el); });

  /* smooth FAQ open/close */
  document.querySelectorAll('.faq-list details').forEach(function (d) {
    var sum = d.querySelector('summary'), body = d.querySelector('p');
    sum.addEventListener('click', function (e) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || !body.animate) return;
      e.preventDefault();
      if (d.open) {
        var h = body.offsetHeight;
        body.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 350, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = function () { d.open = false; };
      } else {
        d.open = true;
        var h2 = body.offsetHeight;
        body.animate([{ height: '0px', opacity: 0 }, { height: h2 + 'px', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    });
  });

  renderCal(); update();
})();
