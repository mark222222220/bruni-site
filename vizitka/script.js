(function () {
  var header = document.getElementById('top');
  var nav = document.getElementById('nav');
  var burger = document.getElementById('burger');

  // header background on scroll
  function onScroll() { header.classList.toggle('scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // mobile menu
  function setMenu(open) {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  nav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // reveal on scroll
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el, i) { el.style.transitionDelay = (i % 3) * 80 + 'ms'; io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // menu tabs
  var tabs = document.querySelectorAll('.tabs [role="tab"]');
  var panels = document.querySelectorAll('.menu-panel');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t === tab)); });
      panels.forEach(function (p) { p.hidden = p.dataset.panel !== tab.dataset.tab; });
    });
  });

  // today's sunset in Yalta (approximate NOAA formula)
  (function () {
    var lat = 44.495, lng = 34.169, d = new Date();
    var start = new Date(d.getFullYear(), 0, 0);
    var n = Math.floor((d - start) / 864e5);
    var rad = Math.PI / 180;
    var g = 2 * Math.PI / 365 * (n - 1);
    var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    var decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    var ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl)) / rad;
    var utcMin = 720 - 4 * (lng - ha) - eq;
    var local = Math.round(utcMin + 180); // Moscow time, UTC+3
    var h = Math.floor(local / 60) % 24, m = local % 60;
    var el = document.getElementById('sunset');
    if (el && isFinite(local)) el.textContent = h + ':' + (m < 10 ? '0' : '') + m;
  })();

  // booking form
  var form = document.getElementById('bookForm');
  var success = document.getElementById('formSuccess');
  var dateInput = form.elements.date;
  var today = new Date();
  var iso = new Date(today.getTime() - today.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  dateInput.min = iso;
  dateInput.value = iso;

  function mark(field, bad) { field.closest('.field').classList.toggle('error', bad); }

  form.elements.phone.addEventListener('input', function (e) {
    var digits = e.target.value.replace(/\D/g, '');
    if (digits.length && digits[0] === '8') digits = '7' + digits.slice(1);
    if (digits.length && digits[0] !== '7') digits = '7' + digits;
    digits = digits.slice(0, 11);
    var out = '+7';
    if (digits.length > 1) out += ' (' + digits.slice(1, 4);
    if (digits.length >= 4) out += ') ' + digits.slice(4, 7);
    if (digits.length >= 7) out += '-' + digits.slice(7, 9);
    if (digits.length >= 9) out += '-' + digits.slice(9, 11);
    e.target.value = digits.length ? out : '';
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.elements.name, phone = form.elements.phone;
    var badName = name.value.trim().length < 2;
    var badPhone = phone.value.replace(/\D/g, '').length < 11;
    mark(name, badName); mark(phone, badPhone);
    if (badName) { name.focus(); return; }
    if (badPhone) { phone.focus(); return; }

    var d = new Date(form.elements.date.value + 'T00:00');
    var dateText = d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    document.getElementById('successText').textContent =
      name.value.trim() + ', ждём вас ' + dateText + ' в ' + form.elements.time.value +
      ' (' + form.elements.place.value.toLowerCase() + ', гостей: ' + form.elements.guests.value + '). Перезвоним в течение 15 минут, чтобы подтвердить.';
    success.hidden = false;
    success.querySelector('button').focus();
  });

  [form.elements.name, form.elements.phone].forEach(function (f) {
    f.addEventListener('input', function () { mark(f, false); });
  });

  document.getElementById('formReset').addEventListener('click', function () {
    form.reset();
    dateInput.value = iso;
    success.hidden = true;
    form.elements.name.focus();
  });
})();
