(function () {
  'use strict';
  var root = document.getElementById('rc');
  if (!root) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DATA = {};
  try { DATA = JSON.parse(($('#rc-data') || {}).textContent || '{}'); } catch (e) { DATA = {}; }
  var SYS = DATA.systems || {};
  var fmt = function (n) { return '$' + Math.round(n).toLocaleString('en-AU'); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ARROW = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var TICK = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function swap(el, cls) { if (!el || reduce) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function press(btns, on) { btns.forEach(function (b) { b.setAttribute('aria-pressed', b === on ? 'true' : 'false'); }); }
  function headerRoom() { return innerWidth < 1080 ? 84 : 100; }
  function goTo(el) {
    if (!el) return;
    var y = el.getBoundingClientRect().top + scrollY - headerRoom() + 20;
    var l = window.__ffyLenis;
    if (l && l.scrollTo) l.scrollTo(y, { duration: 1 });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  
  window.ffyGoTo = goTo;
  var QUOTED = 'Priced in your quote';
  function priceLabel(s) { return s.quoted ? QUOTED : (s.frm ? 'From ' : '') + fmt(s.price); }

  
  var pending = $$('.rc-rise,.rc-pop', root);
  function scan() {
    var h = innerHeight;
    pending = pending.filter(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < h * 0.92 || r.bottom < 0) { el.classList.add('is-in'); return false; }
      return true;
    });
    if (!pending.length) removeEventListener('scroll', onScroll);
  }
  var raf = 0;
  function onScroll() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; scan(); }); }
  if (reduce) { pending.forEach(function (el) { el.classList.add('is-in'); }); pending = []; }
  else { addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); requestAnimationFrame(scan); }

  
  $$('details', root).forEach(function (d) {
    var sum = $('summary', d); if (!sum) return;
    var anim = null, closing = false;
    if (d.open) d.classList.add('is-open');
    sum.addEventListener('click', function (e) {
      if (reduce || !d.animate) { requestAnimationFrame(function () { d.classList.toggle('is-open', d.open); }); return; }
      e.preventDefault();
      var from = d.offsetHeight, to;
      if (anim) { anim.cancel(); anim = null; }
      d.style.overflow = 'hidden';
      if (!d.open || closing) { closing = false; d.open = true; d.classList.add('is-open'); to = d.offsetHeight; }
      else {
        closing = true; d.classList.remove('is-open');
        var cs = getComputedStyle(d);
        to = sum.offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
      }
      anim = d.animate({ height: [from + 'px', to + 'px'] }, { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
      anim.onfinish = function () { anim = null; if (closing) { d.open = false; closing = false; } d.style.overflow = ''; };
    });
  });

  
  var railLinks = $$('.rc-est__nav a', root);
  if (railLinks.length && 'IntersectionObserver' in window) {
    var mark = function (id) { railLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + id); }); };
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); }); }, { rootMargin: '-30% 0px -60% 0px' });
    $$('.rc-ch', root).forEach(function (c) { if (c.id) io.observe(c); });
    railLinks.forEach(function (a) {
      a.addEventListener('click', function (e) {
        var t = document.getElementById(a.getAttribute('href').slice(1)); if (!t) return;
        e.preventDefault();
        if (!t.open) { t.open = true; t.classList.add('is-open'); }
        goTo(t);
      });
    });
  }

  
  $$('[data-rc-range]', root).forEach(function (box) {
    var tabs = $$('[data-panel-tab]', box), panels = $$('.rc-panel', box);
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        var k = t.getAttribute('data-panel-tab');
        tabs.forEach(function (o) { o.setAttribute('aria-selected', o === t ? 'true' : 'false'); o.tabIndex = o === t ? 0 : -1; });
        panels.forEach(function (p) {
          var on = p.getAttribute('data-panel') === k;
          p.hidden = !on;
          if (on) swap(p, 'is-enter');
        });
      });
      t.addEventListener('keydown', function (e) {
        var i = tabs.indexOf(t), n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!n) return;
        e.preventDefault(); var x = tabs[(i + n + tabs.length) % tabs.length]; x.focus(); x.click();
      });
    });
  });

  
  $$('[data-rc-flow]', root).forEach(function (box) {
    var STAGES = DATA.stages || {};
    var chips = $$('[data-flow-sys]', box);
    var shelf = $('.rc-flow__shelf', box), carts = $('.rc-flow__carts', box), drop = $('.rc-flow__drop', box), pipe = $('.rc-flow__pipe', box);
    var info = $('.rc-flow__txt', box), count = $('[data-flow-count]', box), dots = $('.rc-flow__dots', box);
    var outEl = $('[data-flow-out]', box), link = $('[data-flow-link]', box), inEl = $('[data-flow-in]', box);
    var sys = box.getAttribute('data-start'), i = 0;
    function cartsFor(k) {
      var st = STAGES[k];
      return st.stages.map(function (s, n) {
        return '<button class="rc-cart" type="button" aria-pressed="false" data-i="' + n + '" aria-label="Stage ' + (n + 1) + ', ' + esc(s.t) + '">' +
          '<span class="rc-cart__n" aria-hidden="true">' + (n + 1) + '</span><img src="' + s.img + '" alt="" width="' + s.w + '" height="' + s.h + '" style="--h:' + (s.hp || 82) + '%" decoding="async"></button>';
      }).join('');
    }
    function place() {
      var b = $$('.rc-cart', carts)[i]; if (!b) return;
      var sr = shelf.getBoundingClientRect(), br = b.getBoundingClientRect();
      var x = br.left + br.width / 2 - sr.left;
      drop.style.setProperty('--x', x + 'px');
      var pr = pipe.getBoundingClientRect();
      pipe.style.setProperty('--p', Math.max(0, Math.min(1, (x - (pr.left - sr.left)) / pr.width)));
    }
    function stage(n, quiet) {
      var st = STAGES[sys]; if (!st) return;
      i = Math.max(0, Math.min(st.stages.length - 1, n));
      var s = st.stages[i];
      press($$('.rc-cart', carts), $$('.rc-cart', carts)[i]);
      count.textContent = 'Stage ' + (i + 1) + ' of ' + st.stages.length;
      dots.innerHTML = st.stages.map(function (_, k) { return '<i class="' + (k === i ? 'on' : '') + '"></i>'; }).join('');
      var html = '<h3>' + esc(s.t) + '</h3><span class="rc-chip rc-chip--y">' + esc(s.c) + '</span><p>' + esc(s.d) + '</p>';
      place();
      if (quiet || reduce) { info.innerHTML = html; return; }
      clearTimeout(info._t); info.classList.add('is-out');
      info._t = setTimeout(function () { info.innerHTML = html; info.classList.remove('is-out'); swap(info, 'is-swap'); }, 160);
    }
    function system(k, quiet) {
      if (!STAGES[k]) return;
      sys = k;
      press(chips, chips.filter(function (c) { return c.getAttribute('data-flow-sys') === k; })[0]);
      var st = STAGES[k];
      function fill() {
        carts.innerHTML = cartsFor(k);
        outEl.textContent = st.out; inEl.textContent = st.inn;
        link.href = st.href; link.querySelector('span').textContent = 'See ' + st.name;
        $$('img', carts).forEach(function (im) { if (!im.complete) im.addEventListener('load', place, { once: true }); });
        stage(0, quiet);
      }
      if (quiet || reduce) { fill(); return; }
      clearTimeout(carts._t); carts.classList.add('is-out');
      carts._t = setTimeout(function () {
        fill();
        var ims = $$('img', carts).map(function (im) { return im.decode ? im.decode().catch(function () {}) : null; });
        Promise.all(ims).then(function () { requestAnimationFrame(function () { carts.classList.remove('is-out'); place(); }); });
      }, 240);
    }
    box.addEventListener('click', function (e) {
      var c = e.target.closest('.rc-cart'); if (c && box.contains(c)) { stage(+c.getAttribute('data-i')); return; }
      var ch = e.target.closest('[data-flow-sys]'); if (ch) { system(ch.getAttribute('data-flow-sys')); return; }
      if (e.target.closest('[data-flow-prev]')) stage(i - 1);
      if (e.target.closest('[data-flow-next]')) stage(i + 1 >= STAGES[sys].stages.length ? 0 : i + 1);
    });
    carts.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); stage(i + (e.key === 'ArrowRight' ? 1 : -1)); var b = $$('.rc-cart', carts)[i]; if (b) b.focus(); }
    });
    box.addEventListener('fb:pick', function (e) { var k = e.detail && e.detail.key; if (k && k !== sys) system(k); });
    addEventListener('resize', place);
    if ('ResizeObserver' in window) new ResizeObserver(place).observe(shelf);
    system(sys, true);
    addEventListener('load', function () { Object.keys(STAGES).forEach(function (k) { STAGES[k].stages.forEach(function (s) { var im = new Image(); im.src = s.img; }); }); });
    $$('img', carts).forEach(function (im) { if (!im.complete) im.addEventListener('load', place, { once: true }); });
  });

  
  $$('[data-rc-scale]', root).forEach(function (box) {
    var btns = $$('[data-x]', box), knob = $('.rc-scale__knob', box), val = $('[data-scale-v]', box), txt = $('[data-scale-t]', box);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        press(btns, b);
        knob.style.setProperty('--x', b.getAttribute('data-x'));
        val.innerHTML = esc(b.getAttribute('data-v')) + '<small>micron</small>';
        txt.textContent = b.getAttribute('data-t');
        swap(val, 'is-bump');
      });
    });
  });

  
  $$('[data-rc-quiz]', root).forEach(function (box) {
    var steps = $$('.rc-quiz__step', box), bars = $$('.rc-quiz__prog i', box), back = $('.rc-quiz__back', box);
    var res = $('.rc-res', box), cards = $$('[data-res]', box), empty = $('.rc-res__empty', box);
    var trail = [];
    function show(id, quiet) {
      steps.forEach(function (s) { var on = s.getAttribute('data-step') === id; s.hidden = !on; if (on && !quiet) swap(s, 'is-enter'); });
      bars.forEach(function (b, k) { b.classList.toggle('on', k <= trail.length); });
      back.hidden = !trail.length;
    }
    function result(k) {
      cards.forEach(function (c) { c.hidden = c.getAttribute('data-res') !== k; });
      if (empty) empty.hidden = true;
      bars.forEach(function (b) { b.classList.add('on'); });
      swap(res, 'is-swap');
      if (innerWidth < 900) goTo(res);
    }
    box.addEventListener('click', function (e) {
      var o = e.target.closest('.rc-quiz__opt'); if (!o) return;
      var step = o.closest('.rc-quiz__step');
      press($$('.rc-quiz__opt', step), o);
      var next = o.getAttribute('data-next'), r = o.getAttribute('data-res-key');
      if (next) { trail.push(step.getAttribute('data-step')); show(next); var f = $('[data-step="' + next + '"] .rc-quiz__opt', box); if (f && e.detail === 0) f.focus(); }
      if (r) result(r);
    });
    back.addEventListener('click', function () { if (trail.length) { var p = trail.pop(); show(p); } });
    var restart = $$('[data-quiz-restart]', box);
    restart.forEach(function (b) {
      b.addEventListener('click', function () {
        trail = []; $$('.rc-quiz__opt', box).forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
        cards.forEach(function (c) { c.hidden = true; }); if (empty) empty.hidden = false;
        show(steps[0].getAttribute('data-step')); goTo(box);
      });
    });
    show(steps[0].getAttribute('data-step'), true);
  });

  
  function fill(r) { var p = (r.value - r.min) / (r.max - r.min) * 100; r.style.setProperty('--fill', p + '%'); }
  var CARE = { diy: 'DIY kit', service: 'Professional yearly service', life: 'Filtered for Life' };
  var COVER = { life: 'Lifetime warranty: parts, labour and the callout, while you stay on the Filtered for Life plan.', diy: 'The maker’s parts warranty, plus our lifetime promise on our own workmanship.', service: 'The maker’s parts warranty, plus our lifetime promise on our own workmanship.' };
  
  function bump(el, v) {
    if (el.textContent === v) return;
    var re = /^(From )?\$([\d,]+)$/, a = re.exec(el.textContent.trim()), b = re.exec(v);
    if (reduce || !a || !b) { el.textContent = v; swap(el, 'is-bump'); return; }
    var from = +a[2].replace(/,/g, ''), to = +b[2].replace(/,/g, ''), pre = b[1] || '', t0 = performance.now(), dur = 520;
    cancelAnimationFrame(el._raf);
    (function f(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = pre + fmt(from + (to - from) * e);
      if (k < 1) el._raf = requestAnimationFrame(f); else el.textContent = v;
    })(t0);
  }

  
  $$('[data-rc-cost]', root).forEach(function (box) {
    var cares = $$('[data-care]', box), yrs = $('input[type=range]', box);
    var k = box.getAttribute('data-start') || 'premium', care = 'life';
    var o = function (n) { return $('[data-o="' + n + '"]', box); };
    function paint() {
      var s = SYS[k]; if (!s) return;
      var y = +yrs.value, yearly = s[care];
      o('img').src = s.img || s.parts_img || ''; o('img').alt = '';
      o('name').textContent = s.name; o('spec').textContent = s.spec;
      bump(o('install'), priceLabel(s));
      o('carelab').textContent = CARE[care] + ', each year';
      bump(o('yearly'), fmt(yearly));
      o('years').textContent = y + (y === 1 ? ' year' : ' years');
      o('yrs').textContent = y === 1 ? 'one year' : y + ' years';
      var lab = o('yrs').parentNode;
      lab.firstChild.nodeValue = s.quoted ? 'Care for ' : 'Installed, plus ';
      lab.lastChild.nodeValue = s.quoted ? ', with the system priced in your quote' : ' of care';
      bump(o('total'), s.quoted ? fmt(yearly * y) : (s.frm ? 'From ' : '') + fmt(s.price + yearly * y));
      o('week').textContent = 'Your yearly care works out at about ' + fmt(yearly / 52) + ' a week.';
      o('cover').textContent = COVER[care];
      o('seal').className = 'rc-seal ' + (care === 'life' ? 'rc-seal--gold' : 'rc-seal--blue');
      var cta = o('cta'); cta.setAttribute('data-rc-sys', k);
      var lk = o('link'); lk.href = s.href; lk.querySelector('span').textContent = 'See ' + s.name;
      fill(yrs);
    }
    box.addEventListener('fb:pick', function (e) { var key = e.detail && e.detail.key; if (key && SYS[key] && key !== k) { k = key; paint(); } });
    cares.forEach(function (b) { b.addEventListener('click', function () { care = b.getAttribute('data-care'); press(cares, b); paint(); }); });
    yrs.addEventListener('input', paint);
    paint();
  });

  
  $$('[data-rc-save]', root).forEach(function (box) {
    var cares = $$('[data-care]', box), price = $('input[type=range]', box);
    var n = +box.getAttribute('data-bottles') || 12, k = box.getAttribute('data-start') || 'premium', care = 'life';
    var o = function (x) { return $('[data-o="' + x + '"]', box); };
    var lastIcons = 0;
    function paint() {
      var s = SYS[k], p = +price.value, yearly = s[care];
      var bottled = n * p * 52, perYear = n * 52;
      o('n').textContent = n; o('price').textContent = '$' + p.toFixed(2);
      bump(o('bottled'), fmt(bottled));
      o('count').textContent = perYear.toLocaleString('en-AU') + ' bottles a year';
      var icons = Math.min(120, Math.round(perYear / 10)), wall = o('wall');
      if (icons !== lastIcons) {
        var html = '';
        for (var j = 0; j < icons; j++) html += '<i' + (j >= lastIcons ? ' class="is-new" style="--i:' + (j - lastIcons) + '"' : '') + '></i>';
        wall.innerHTML = html + '<small>' + (icons ? 'Each one is 10 bottles.' : '') + '</small>';
        lastIcons = icons;
      }
      o('img').src = s.img; o('name').textContent = s.name; o('spec').textContent = s.spec;
      bump(o('install'), fmt(s.price));
      o('carelab').textContent = CARE[care] + ', each year from your first service';
      bump(o('yearly'), fmt(yearly));
      var five = s.price + yearly * 4, bottled5 = bottled * 5;
      var fiveEl = o('five'); cancelAnimationFrame(fiveEl._raf);
      if (bottled > 0 && bottled5 >= five) bump(fiveEl, fmt(bottled5 - five));
      o('fivecmp').textContent = 'Five years of bottles ' + fmt(bottled5) + '. ' + s.name + ' installed plus four yearly ' + (care === 'diy' ? 'kits' : 'visits') + ' ' + fmt(five) + '.';
      var month = 0, paid = s.price, saved = 0;
      for (var m = 1; m <= 120; m++) { saved += bottled / 12; if (m % 12 === 0) paid += yearly; if (saved >= paid) { month = m; break; } }
      var pb = o('payback');
      if (bottled <= 0) { o('fivelab').textContent = 'Not buying bottles?'; o('five').textContent = 'Then it’s about what’s in the water.'; o('fivecmp').textContent = ''; pb.textContent = ''; }
      else {
        o('fivelab').textContent = bottled5 >= five ? 'Kept over five years' : 'Over five years';
        if (bottled5 < five) { fiveEl.textContent = fmt(five - bottled5) + ' more'; }
        pb.textContent = month ? 'Covers its install and care in about ' + (month < 24 ? month + ' months' : (Math.round(month / 6) / 2) + ' years') + ', if those are the bottles you buy.' : 'At this many bottles, it’s about what’s in the water more than the money.';
      }
      var hy = o('hydro'); if (hy) hy.hidden = !(box.getAttribute('data-kind') === 'hydrogen' && k !== 'premium');
      o('cta').setAttribute('data-rc-sys', k);
      fill(price);
    }
    $$('[data-step-by]', box).forEach(function (b) { b.addEventListener('click', function () { n = Math.max(0, Math.min(80, n + +b.getAttribute('data-step-by'))); paint(); }); });
    box.addEventListener('fb:pick', function (e) { var key = e.detail && e.detail.key; if (key && SYS[key] && key !== k) { k = key; paint(); } });
    cares.forEach(function (b) { b.addEventListener('click', function () { care = b.getAttribute('data-care'); press(cares, b); paint(); }); });
    price.addEventListener('input', paint);
    paint();
  });

  
  $$('[data-rc-faqf]', root).forEach(function (box) {
    var input = $('input', box), chips = $$('[data-cat]', box), count = $('.rc-faqf__count', box);
    var list = $('[data-faq-list]', root), qs = $$('.rc-fq', list), cats = $$('.rc-faqcat', list), none = $('.rc-faqnone', list);
    var cat = 'all', tmr = 0;
    var norm = function (s) { return s.toLowerCase().replace(/[^a-z0-9$ ]+/g, ' '); };
    qs.forEach(function (q) { q._t = norm(q.textContent); });
    function run() {
      var words = norm(input.value).split(/\s+/).filter(function (w) { return w.length > 1; }), shown = 0;
      qs.forEach(function (q) {
        var ok = (cat === 'all' || q.getAttribute('data-cat') === cat) && words.every(function (w) { return q._t.indexOf(w) > -1; });
        q.hidden = !ok; if (ok) shown++;
      });
      cats.forEach(function (c) { c.hidden = !$$('.rc-fq', c).some(function (q) { return !q.hidden; }); });
      none.hidden = shown > 0;
      count.textContent = shown === qs.length ? 'All ' + shown + ' questions' : shown + (shown === 1 ? ' question' : ' questions') + ' found';
      if (words.length === 1 || words.length > 1) { var first = qs.filter(function (q) { return !q.hidden; })[0]; if (first && shown <= 3 && !first.open) { first.open = true; first.classList.add('is-open'); } }
    }
    input.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(run, 120); });
    chips.forEach(function (c) { c.addEventListener('click', function () { cat = c.getAttribute('data-cat'); press(chips, c); run(); goTo(list); }); });
    run();
  });

  
  $$('[data-rc-build]', root).forEach(function (box) {
    var R = DATA.build || {};
    var st = { whole: box.getAttribute('data-whole') || 'home', drink: box.getAttribute('data-drink') || 'premium', chill: false, mixer: false, care: 'life' };
    var o = function (x) { return $('[data-o="' + x + '"]', box); };
    var mixT = $('[data-tog="mixer"]', box), chillT = $('[data-tog="chill"]', box), first = true;
    function line(img, name, sub, price, was, key) {
      return '<li data-k="' + esc(key || name) + '"><img src="' + img + '" alt=""><span>' + esc(name) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><b>' + (was ? '<s>' + was + '</s>' : '') + price + '</b></li>';
    }
    function paint() {
      $$('[data-whole]', box).forEach(function (b) { if (b !== box) b.setAttribute('aria-pressed', b.getAttribute('data-whole') === st.whole ? 'true' : 'false'); });
      $$('[data-drink]', box).forEach(function (b) { if (b !== box) b.setAttribute('aria-pressed', b.getAttribute('data-drink') === st.drink ? 'true' : 'false'); });
      var w = st.whole !== 'none' ? SYS[st.whole] : null, d = st.drink !== 'none' ? SYS[st.drink] : null;
      var pack = w && d ? (st.whole === 'home' && st.drink === 'essential' ? 'deluxe' : st.whole === 'reserve' && st.drink === 'premium' ? 'deluxe-reserve' : '') : '';
      var mixOk = !!pack || st.drink === 'essential' || st.drink === 'premium';
      if (!mixOk) st.mixer = false;
      if (!d) st.chill = false;
      mixT.disabled = !mixOk || !!pack; chillT.disabled = !d;
      mixT.setAttribute('aria-pressed', pack || st.mixer ? 'true' : 'false'); chillT.setAttribute('aria-pressed', st.chill ? 'true' : 'false');
      $('small', mixT).textContent = pack ? 'Free in ' + SYS[pack].name : mixOk ? fmt(R.mixer) + ', hot, cold and filtered from one tap' : 'Pairs with Pure Essential or Pure Premium';
      $('small', chillT).textContent = d ? fmt(R.chiller) + ' installed with a system' : 'Choose a drinking water system first';
      var lines = '', total = 0, yearly = 0, notes = [];
      if (pack) {
        var P = SYS[pack];
        lines += line(P.parts_img[0], w.name, 'Whole house', 'In your quote') + line(P.parts_img[1], d.name, 'Drinking water', 'In your quote') + line(R.mixer_img, 'Classic three way mixer', 'Free in ' + P.name, 'Free', fmt(R.mixer));
        total = 0; yearly = P[st.care];
        notes.push(P.name + ', priced in your quote.' + (pack === 'deluxe-reserve' ? ' First year of servicing free on both.' : ''));
      } else {
        if (w) { lines += line(w.img, w.name, 'Whole house', 'In your quote'); yearly += w[st.care]; }
        if (d) { lines += line(d.img, d.name, 'Drinking water', fmt(d.price)); total += d.price; yearly += d[st.care]; }
        if (w && d) {
          total -= R.extra_off; lines += line(R.two_img, 'Two systems at one address', 'Off the extra system’s install', '−' + fmt(R.extra_off));
          if (st.care !== 'diy') { yearly -= R.service_off; notes.push('Two systems: ' + fmt(R.service_off) + ' off the cheaper system’s yearly ' + (st.care === 'life' ? 'plan.' : 'service.')); }
        }
        if (st.mixer) { lines += line(R.mixer_img, 'Classic three way mixer', 'Hot, cold and filtered', fmt(R.mixer)); total += R.mixer; }
      }
      if (st.chill) { lines += line(R.chiller_img, 'Undersink chiller', 'Add on, no yearly servicing', fmt(R.chiller), '', 'chill'); total += R.chiller; }
      var list = o('lines'), before = {};
      $$('li[data-k]', list).forEach(function (li) { before[li.getAttribute('data-k')] = li.textContent; });
      list.innerHTML = lines || '<li class="rc-bill__empty">Choose what you’d like filtered.</li>';
      if (!first) $$('li[data-k]', list).forEach(function (li) { if (before[li.getAttribute('data-k')] !== li.textContent) li.classList.add('is-new'); });
      first = false;
      o('lines').hidden = false;
      bump(o('total'), w ? QUOTED : total ? fmt(total) : '$0');
      o('carelab').textContent = CARE[st.care] + ', each year';
      bump(o('yearly'), yearly ? fmt(yearly) : '$0');
      o('note').textContent = notes.join(' ');
      o('cover').textContent = COVER[st.care];
      o('seal').className = 'rc-seal ' + (st.care === 'life' ? 'rc-seal--gold' : 'rc-seal--blue');
      o('cta').setAttribute('data-rc-sys', pack || (w && d ? w.name + ' + ' + d.name : st.whole !== 'none' ? st.whole : st.drink !== 'none' ? st.drink : ''));
      o('cta').setAttribute('data-rc-addon', st.chill ? 'chiller' : '');
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.hasAttribute('data-whole') && b !== box) { st.whole = b.getAttribute('data-whole'); paint(); }
      else if (b.hasAttribute('data-drink')) { st.drink = b.getAttribute('data-drink'); paint(); }
      else if (b === mixT) { st.mixer = !st.mixer; paint(); }
      else if (b === chillT) { st.chill = !st.chill; paint(); }
      else if (b.hasAttribute('data-care')) { st.care = b.getAttribute('data-care'); press($$('[data-care]', box), b); paint(); }
    });
    paint();
  });

  
  (function () {
    var wrap = $('#rmq', root); if (!wrap) return;
    var phone = matchMedia('(max-width:859px)');
    var clamp = function (n, a, b) { return Math.max(a, Math.min(b, n)); };
    var lanes = $$('.rrow', wrap).map(function (row) {
      var originals = [].slice.call(row.children);
      var setW = row.scrollWidth, need = Math.max(innerWidth, 1920) + setW + 200;
      for (var n = 0; n < 8 && row.scrollWidth < need; n++) originals.forEach(function (card) { var copy = card.cloneNode(true); copy.inert = true; copy.setAttribute('aria-hidden', 'true'); row.appendChild(copy); });
      return { el: row, first: originals[0], copy: row.children[originals.length], dir: parseInt(row.getAttribute('data-dir') || '-1', 10), pos: 0, half: 0 };
    });
    function measure() { lanes.forEach(function (l) { if (!l.copy) return; l.half = l.copy.offsetLeft - l.first.offsetLeft; if (l.dir > 0 && l.pos === 0) l.pos = -l.half; }); }
    measure(); if ('ResizeObserver' in window) new ResizeObserver(measure).observe(wrap);
    if (reduce) return;
    var visible = false, last = 0, vel = 0, lastY = scrollY, raf = 0;
    function step(t) {
      if (!visible || document.hidden) { raf = 0; last = 0; return; }
      if (last) {
        var dt = Math.min((t - last) / 1000, .05), dy = scrollY - lastY; lastY = scrollY;
        var target = phone.matches ? 0 : clamp(dy / Math.max(dt, .001) / 900, -1, 1);
        vel += (target - vel) * Math.min(1, dt * 6);
        lanes.forEach(function (l) { if (!l.half || l.el.offsetParent === null) return; l.pos += l.dir * (30 + Math.abs(vel) * 260) * dt; if (l.pos <= -l.half) l.pos += l.half; if (l.pos > 0) l.pos -= l.half; l.el.style.transform = 'translateX(' + l.pos.toFixed(2) + 'px) skewX(' + (-vel * 4).toFixed(2) + 'deg)'; });
      }
      last = t; raf = requestAnimationFrame(step);
    }
    function sync() { cancelAnimationFrame(raf); raf = 0; last = 0; lastY = scrollY; if (visible && !document.hidden) raf = requestAnimationFrame(step); }
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; sync(); }, { rootMargin: '80px 0px' }).observe(wrap);
    document.addEventListener('visibilitychange', sync);
  })();

})();
(function () {
  document.querySelectorAll('#rc [data-rc-copy]').forEach(function (b) {
    var box = b.closest('.rc-note'), txt = box && box.querySelector('[data-rc-copytext]'), lab = b.querySelector('span'), orig = lab.textContent;
    b.addEventListener('click', function () {
      var done = function () { lab.textContent = 'Copied'; b.classList.remove('is-done'); void b.offsetWidth; b.classList.add('is-done'); setTimeout(function () { lab.textContent = orig; }, 2200); };
      var text = txt.textContent.trim();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { sel(); });
      else sel();
      function sel() { var r = document.createRange(); r.selectNodeContents(txt); var s = getSelection(); s.removeAllRanges(); s.addRange(r); lab.textContent = 'Selected, now copy it'; }
    });
  });
})();

(function () {
  'use strict';
  var root = document.getElementById('rc');
  if (!root) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };

  
  var mph = matchMedia('(max-width:859px)').matches;
  var lenis = null;
  if (!reduce && typeof Lenis !== 'undefined' && matchMedia('(pointer:fine)').matches && !mph) {
    lenis = new Lenis({ duration: 1.35, smoothWheel: true, syncTouch: false, wheelMultiplier: 1.0,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    document.documentElement.classList.add('lenis');
    window.lenis = lenis;
    window.__ffyLenis = lenis;
    var loop = function (t) { lenis.raf(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  
  $$('dialog, .msheet, [data-sx-scroll]').forEach(function (d) { d.setAttribute('data-lenis-prevent', ''); });

  
  var eGlide = function (t) { return t <= 0 ? 0 : (t >= 1 ? 1 : -(Math.cos(Math.PI * t) - 1) / 2); };
  function room() { return innerWidth < 1080 ? 84 : 100; }
  root.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    var t = document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    var want = a.getAttribute('data-sx-pick');
    if (want) { var tile = t.querySelector('[data-fb-pick="' + want + '"]'); if (tile && tile.getAttribute('aria-pressed') !== 'true') tile.click(); }
    if (t.tagName === 'DETAILS' && !t.open) { t.open = true; t.classList.add('is-open'); }
    var y = Math.max(0, t.getBoundingClientRect().top + scrollY - room() + 12);
    if (lenis) lenis.scrollTo(y, { duration: 1.0, easing: eGlide });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    if (history.replaceState) history.replaceState(null, '', '#' + id);
  });

  
  var scenes = $$('[data-sx]', root);
  if (reduce || !scenes.length) return;
  document.documentElement.classList.add('sx-on');
  var items = scenes.map(function (el) {
    el.classList.add('is-armed');
    var it = { el: el, type: el.getAttribute('data-sx'), run: el.querySelector('[data-sx-run]') || el,
      steps: $$('[data-sx-step]', el), ats: $$('[data-at]', el).map(function (a) { return { el: a, at: parseFloat(a.getAttribute('data-at')) || 0, on: false }; }),
      stops: $$('[data-stops]', el).map(function (s) { return { el: s, at: s.getAttribute('data-stops').split(',').map(parseFloat) }; }),
      p: -1, cur: -1, state: 0, dur: parseFloat(el.getAttribute('data-dur') || '2200') };
    setP(it, 0);
    return it;
  });
  function setP(it, p) {
    if (Math.abs(p - it.p) < 0.0005) return;
    it.p = p;
    it.el.style.setProperty('--p', p.toFixed(4));
    it.ats.forEach(function (a) {
      var on = p >= a.at - 0.0001;
      if (on !== a.on) { a.on = on; a.el.classList.toggle('is-lit', on); if (on && a.el.classList.contains('sx-count')) count(a.el); }
    });
    it.stops.forEach(function (s) { s.at.forEach(function (v, i) { s.el.classList.toggle('is-s' + (i + 1), p >= v - 0.0001); }); });
  }
  
  
  function count(el) {
    if (el._ran) return; el._ran = true;
    var done = el.textContent, to = parseFloat(el.getAttribute('data-to')), from = parseFloat(el.getAttribute('data-from') || '0');
    var log = el.hasAttribute('data-log'), dur = parseFloat(el.getAttribute('data-ms') || '1600'), t0 = performance.now();
    var fmt = function (v) {
      if (v >= 100) return Math.round(v).toLocaleString('en-AU');
      if (v >= 10) return String(Math.round(v));
      if (v >= 1) return v.toFixed(log ? 1 : 0);
      var d = Math.min(4, Math.max(1, 1 - Math.floor(Math.log(v) / Math.LN10)));
      return v.toFixed(d);
    };
    el.classList.add('is-run');
    if (el.parentNode && el.parentNode.classList) el.parentNode.classList.add('is-on');
    (function f(now) {
      var k = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
      if (k >= 1) { el.textContent = done; return; }
      var v = log ? Math.exp(Math.log(from) + (Math.log(to) - Math.log(from)) * e) : from + (to - from) * e;
      el.textContent = fmt(v);
      requestAnimationFrame(f);
    })(t0);
  }
  function setCur(it, cur) {
    if (cur === it.cur) return;
    it.cur = cur;
    it.el.setAttribute('data-cur', String(cur));
    it.steps.forEach(function (s, i) { s.classList.toggle('is-lit', i <= cur); s.classList.toggle('is-cur', i === cur); });
  }
  function play(it) {
    it.state = 1;
    var t0 = performance.now(), from = it.p > 0 ? it.p : 0;
    (function f(now) {
      var k = clamp((now - t0) / it.dur, 0, 1);
      setP(it, from + (1 - from) * k);
      if (k < 1) requestAnimationFrame(f); else it.state = 2;
    })(t0);
  }
  function frame() {
    var vh = innerHeight, line = vh * (vh < 700 ? 0.66 : 0.6);
    items.forEach(function (it) {
      if (it.type === 'track') {
        var rr = it.run.getBoundingClientRect();
        setP(it, clamp((line - rr.top) / Math.max(1, rr.height), 0, 1));
        var cur = 0;
        it.steps.forEach(function (s, i) { if (s.getBoundingClientRect().top < line) cur = i; });
        setCur(it, cur);
      } else if (it.state === 0) {
        var r = it.el.getBoundingClientRect();
        if (r.bottom < 0) { it.state = 2; setP(it, 1); }
        else if (r.top < vh * 0.8 && r.bottom > vh * 0.12) play(it);
      }
    });
  }
  var raf = 0;
  var onScroll = function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; frame(); }); };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  addEventListener('load', onScroll);
  frame();
})();
