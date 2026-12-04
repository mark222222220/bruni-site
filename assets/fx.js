/* fx.js - shared motion + liquid glass kit (same file in every site folder) */
(function () {
  var doc = document, root = doc.documentElement, body = doc.body;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.classList.add('fx-on');

  /* real refraction filter: desktop Chromium only */
  var brands = navigator.userAgentData && navigator.userAgentData.brands;
  var chromium = !!(brands && brands.some(function (b) { return /Chrom/.test(b.brand); }));
  if (chromium && fine && !reduce) {
    var svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0';
    svg.innerHTML = '<filter id="fx-lg" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="2" seed="11" result="noise"/>' +
      '<feGaussianBlur in="noise" stdDeviation="2.5" result="soft"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="soft" scale="46" xChannelSelector="R" yChannelSelector="G"/></filter>';
    body.appendChild(svg);
    root.classList.add('lg-ok');
  }

  /* ambient blobs */
  if (body.hasAttribute('data-blobs')) {
    var bl = doc.createElement('div'); bl.className = 'fx-blobs'; bl.setAttribute('aria-hidden', 'true');
    bl.innerHTML = '<i></i><i></i><i></i>';
    body.insertBefore(bl, body.firstChild);
  }

  /* split headlines into words */
  var wordIndex = 0;
  function splitNode(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var parts = n.textContent.split(/([ \t\n\r]+)/), frag = doc.createDocumentFragment();
        parts.forEach(function (p) {
          if (!p) return;
          if (/^[ \t\n\r]+$/.test(p)) { frag.appendChild(doc.createTextNode(p)); return; }
          var w = doc.createElement('span'); w.className = 'fx-w';
          var inner = doc.createElement('span'); inner.textContent = p;
          inner.style.setProperty('--i', wordIndex++);
          w.appendChild(inner); frag.appendChild(w);
        });
        n.parentNode.replaceChild(frag, n);
      } else if (n.nodeType === 1 && n.tagName !== 'BR' && n.tagName !== 'svg') {
        splitNode(n);
      }
    });
  }
  doc.querySelectorAll('[data-split]').forEach(function (el) {
    wordIndex = +(el.getAttribute('data-split') || 0);
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    splitNode(el);
    el.querySelectorAll('.fx-w').forEach(function (w) { w.setAttribute('aria-hidden', 'true'); });
  });

  /* staggered children */
  doc.querySelectorAll('[data-stagger]').forEach(function (box) {
    var kind = box.getAttribute('data-stagger') || 'up', step = +(box.getAttribute('data-step') || 90);
    Array.prototype.forEach.call(box.children, function (c, i) {
      if (!c.hasAttribute('data-fx')) c.setAttribute('data-fx', kind);
      c.style.transitionDelay = (i * step) + 'ms';
    });
  });

  /* counters */
  function runCount(el) {
    if (el.__counted) return; el.__counted = true;
    var txt = el.textContent, m = txt.match(/\d+(?:[.,]\d+)?/); if (!m) return;
    var raw = m[0], dec = (raw.split(/[.,]/)[1] || '').length, sep = raw.indexOf(',') > -1 ? ',' : '.';
    var target = parseFloat(raw.replace(',', '.')), t0 = null, dur = 1600;
    var pre = txt.slice(0, m.index), post = txt.slice(m.index + raw.length);
    if (reduce) return;
    function frame(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(2, -10 * k);
      var v = (target * (k === 1 ? 1 : e)).toFixed(dec).replace('.', sep);
      el.textContent = pre + v + post;
      if (k < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* reveal observer */
  var targets = doc.querySelectorAll('[data-fx], [data-split], [data-count], .reveal');
  // Chromium treats fully clipped elements as invisible, so clip reveals watch their parent
  var proxies = new Map();
  function watchEl(t, io) {
    var kind = t.getAttribute('data-fx') || '';
    if (kind.indexOf('clip') === 0 && t.parentElement) {
      var host = t.parentElement, list = proxies.get(host);
      if (!list) { list = []; proxies.set(host, list); io.observe(host); }
      list.push(t);
    } else io.observe(t);
  }
  // stagger delays must not slow down later hover/tilt transitions
  function clearDelay(el) { if (el.style.transitionDelay) setTimeout(function () { el.style.transitionDelay = ''; }, 1800); }
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, list = proxies.get(el);
        if (list) { list.forEach(function (c) { c.classList.add('in'); clearDelay(c); }); proxies.delete(el); if (!el.hasAttribute('data-fx') || el.classList.contains('in')) { io.unobserve(el); return; } }
        el.classList.add('in');
        if (el.hasAttribute('data-count')) runCount(el);
        io.unobserve(el);
        clearDelay(el);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (t) { watchEl(t, io); });
    window.fxObserve = function (el) { watchEl(el, io); };
  } else {
    targets.forEach(function (t) { t.classList.add('in'); });
    window.fxObserve = function (el) { el.classList.add('in'); };
  }

  /* progress bar + parallax on one rAF loop */
  var bar = null;
  if (body.hasAttribute('data-progress')) { bar = doc.createElement('div'); bar.className = 'fx-progress'; body.appendChild(bar); }
  var par = reduce ? [] : Array.prototype.slice.call(doc.querySelectorAll('[data-parallax]'));
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var vh = innerHeight;
      if (bar) { var max = root.scrollHeight - vh; bar.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')'; }
      par.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var c = (r.top + r.height / 2 - vh / 2) * -(+el.getAttribute('data-parallax') || 0.15);
        el.style.translate = '0 ' + c.toFixed(1) + 'px';
      });
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  if (!fine || reduce) return;

  /* cursor glow */
  if (body.hasAttribute('data-glow')) {
    var g = doc.createElement('div'); g.className = 'fx-glow'; body.appendChild(g);
    var gx = innerWidth / 2, gy = innerHeight / 2, tx = gx, ty = gy, running = false;
    addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY; g.classList.add('on');
      if (!running) { running = true; requestAnimationFrame(loop); }
    });
    doc.addEventListener('pointerleave', function () { g.classList.remove('on'); });
    function loop() {
      gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
      g.style.transform = 'translate(' + gx + 'px,' + gy + 'px)';
      if (Math.abs(tx - gx) + Math.abs(ty - gy) > 0.5) requestAnimationFrame(loop); else running = false;
    }
  }

  /* specular highlight follows pointer on glass + tilt */
  var curTilt = null;
  function resetTilt() { curTilt.classList.remove('tilting'); curTilt.style.transform = ''; curTilt = null; }
  doc.addEventListener('pointermove', function (e) {
    var el = e.target.closest && e.target.closest('.glass, [data-tilt]');
    if (!el) { if (curTilt) resetTilt(); return; }
    var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
    el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    var tiltEl = e.target.closest('[data-tilt]');
    if (curTilt && curTilt !== tiltEl) resetTilt();
    curTilt = tiltEl;
    if (tiltEl) {
      var tr = tiltEl.getBoundingClientRect(), tx2 = (e.clientX - tr.left) / tr.width - 0.5, ty2 = (e.clientY - tr.top) / tr.height - 0.5;
      var d = +(tiltEl.getAttribute('data-tilt') || 6);
      tiltEl.classList.add('tilting');
      tiltEl.style.transform = 'perspective(1100px) rotateX(' + (-ty2 * d).toFixed(2) + 'deg) rotateY(' + (tx2 * d).toFixed(2) + 'deg)';
      tiltEl.style.setProperty('--mx', ((tx2 + 0.5) * 100).toFixed(1) + '%');
      tiltEl.style.setProperty('--my', ((ty2 + 0.5) * 100).toFixed(1) + '%');
    }
  });
  doc.addEventListener('pointerleave', function () { if (curTilt) resetTilt(); });

  /* magnetic buttons */
  doc.querySelectorAll('[data-magnetic]').forEach(function (el) {
    var k = +(el.getAttribute('data-magnetic') || 0.3);
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.classList.add('mag');
      el.style.translate = ((e.clientX - r.left - r.width / 2) * k).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * k).toFixed(1) + 'px';
    });
    el.addEventListener('pointerleave', function () { el.classList.remove('mag'); el.style.translate = ''; });
  });
})();
