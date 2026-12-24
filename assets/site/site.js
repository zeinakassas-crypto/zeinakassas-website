// ZK — home page behaviour (index.html + ar.html)
(function () {
  'use strict';
  var AR = document.documentElement.lang === 'ar';
  var CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var num = function (n) { return Number(n).toLocaleString('en-US'); };

  /* Run fn once, the first time el is properly on screen. */
  function onSeen(el, fn, amount) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); }
    }, { threshold: amount || 0.3 });
    io.observe(el);
  }
  /* Keep track of whether el is on screen. */
  function track(el) {
    var s = { on: false, seen: false };
    if (el && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        s.on = es[es.length - 1].isIntersecting; if (s.on) s.seen = true;
      }).observe(el);
    }
    return s;
  }

  $$('.grow,.fan').forEach(function (el) { onSeen(el, function () { el.classList.add('in'); }, 0.25); });

  /* ---------- scroll-linked motion (one frame loop, only while needed) ---------- */
  var nav = $('.nav'), dock = $('.dock'), hero = $('.hero'), closing = $('.closing');
  var trackEl = $('.track'), figImg = $('.coach figure img'), cards = $$('.s-card');
  var queued = false;
  function frame() {
    queued = false;
    var y = window.scrollY, vh = innerHeight;
    nav.classList.toggle('solid', y > 24);
    dock.classList.toggle('show', hero.getBoundingClientRect().bottom < vh * 0.35 && closing.getBoundingClientRect().top > vh * 0.8);
    if (CALM) return;
    var t = trackEl.getBoundingClientRect();
    var tall = t.height > vh * 0.6;
    var p = tall ? (vh * 0.7 - t.top) / t.height : (vh * 0.92 - t.top) / (vh * 0.5);
    trackEl.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
    var f = figImg.parentNode.getBoundingClientRect();
    if (f.bottom > 0 && f.top < vh) {
      var q = (f.top + f.height) / (vh + f.height);
      figImg.style.transform = 'translateY(' + (-12 * (1 - Math.max(0, Math.min(1, q)))).toFixed(2) + '%)';
    }
    // stacked service cards: the one underneath eases back as the next covers it
    cards.forEach(function (c, i) {
      var n = cards[i + 1];
      if (!n || getComputedStyle(c).position !== 'sticky') { c.style.transform = ''; return; }
      var cover = 1 - (n.offsetTop - c.offsetTop) / (c.offsetHeight + 20);
      c.style.transform = cover > 0.01 ? 'scale(' + (1 - 0.05 * Math.min(1, cover)).toFixed(4) + ')' : '';
    });
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  frame();

  /* ---------- credentials strip: drifts, and speeds up as you scroll ---------- */
  (function () {
    var tr = $('.strip-track'); if (!tr || CALM) return;
    var one = tr.children[0], w = 0, x = 0, last = 0, lastY = scrollY, boost = 0, live = false;
    for (var i = 0; i < 2; i++) { var c = one.cloneNode(true); c.setAttribute('aria-hidden', 'true'); tr.appendChild(c); }
    function measure() { w = one.getBoundingClientRect().width; }
    measure(); addEventListener('resize', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    function run(now) {
      if (!live) return;
      var dt = Math.min(50, now - last); last = now;
      var dy = scrollY - lastY; lastY = scrollY;
      boost += (Math.max(-26, Math.min(26, dy)) - boost) * 0.12;
      x -= dt * 0.05 + boost * 0.9;
      if (w) { x = x % w; if (x > 0) x -= w; }
      tr.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
      requestAnimationFrame(run);
    }
    new IntersectionObserver(function (es) {
      var on = es[es.length - 1].isIntersecting;
      if (on && !live) { live = true; last = performance.now(); lastY = scrollY; requestAnimationFrame(run); }
      live = on;
    }).observe(tr.parentNode);
  })();

  /* ---------- 1:1 — load the bar ---------- */
  (function () {
    var bar = $('.bar'), kg = $('#kg'), add = $('#addPlate'), after = $('#barDone'), n = 0;
    function show() {
      for (var i = 1; i <= 3; i++) $$('.p' + i, bar).forEach(function (p) { p.classList.toggle('on', i <= n); });
      kg.textContent = [20, 60, 100, 130][n];
      var full = n === 3;
      add.hidden = full; after.hidden = !full;
    }
    add.addEventListener('click', function () {
      if (n >= 3) return;
      var hadFocus = document.activeElement === add;
      n++; show();
      bar.classList.remove('hop'); void bar.offsetWidth;
      if (!CALM) bar.classList.add('hop');
      if (n === 3 && hadFocus) after.focus({ preventScroll: true });
    });
    onSeen(bar, function () { if (n === 0) { n = 1; show(); } }, 0.6);
    show();
  })();

  /* ---------- online — tick off a session ---------- */
  (function () {
    var sheet = $('.sheet'), items = $$('button', sheet), count = $('#doneCount'), bar = $('.meter i', sheet), hint = $('#sheetHint');
    var touched = false, idle = hint.textContent;
    function show() {
      var d = items.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; }).length;
      count.textContent = d + '/' + items.length;
      bar.style.transform = 'scaleX(' + d / items.length + ')';
      hint.textContent = d === items.length ? hint.dataset.done : idle;
    }
    items.forEach(function (b) {
      b.addEventListener('click', function () {
        touched = true;
        b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); show();
      });
    });
    onSeen(sheet, function () {
      items.slice(0, 2).forEach(function (b, i) {
        setTimeout(function () { if (!touched) { b.setAttribute('aria-pressed', 'true'); show(); } }, CALM ? 0 : 350 + i * 420);
      });
    }, 0.6);
    show();
  })();

  /* ---------- nutrition — the plate changes with the day ---------- */
  (function () {
    var dish = $('.dish'), arcs = $$('.m1,.m2,.m3', dish), C = 2 * Math.PI * 80;
    var days = { train: [30, 45, 25], rest: [35, 30, 35] }, now = [0, 0, 0];
    function draw(v) {
      now = v; var at = 0;
      arcs.forEach(function (a, i) {
        var len = Math.max(0, v[i] / 100 * C - (v[i] ? 4 : 0));
        a.style.strokeDasharray = len + ' ' + (C - len);
        a.style.strokeDashoffset = -at / 100 * C;
        at += v[i];
      });
      $$('.key b').forEach(function (b, i) { b.textContent = v[i] + '%'; });
    }
    var btns = $$('#daySeg button');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        $('#dayName').textContent = b.textContent; draw(days[b.dataset.day]);
      });
    });
    draw([0, 0, 0]);
    onSeen(dish, function () { if (!now[0]) draw(days.train); }, 0.5);
  })();

  /* ---------- prices: 1 or 3 months, currency by location ----------
     Egypt sees EGP, everywhere else sees USD. We only switch to USD on a
     confident answer; any failure stays on EGP. There is no manual switch on
     purpose, because the EGP price is intentionally lower. */
  var INSTAPAY = 'https://ipn.eg/S/bigzee/instapay/03EiLL';
  var PAYPAL = 'https://paypal.me/CoachBigZee?locale.x=en_US&country.x=EG';
  var months = 3, currency = 'EGP';
  var PRICES = {
    online: { EGP: { 1: 4000, 3: 10500 }, USD: { 1: 150, 3: 350 } },
    both: { EGP: { 1: 5500, 3: 15000 }, USD: { 1: 195, 3: 525 } },
    food: { EGP: { 1: 2000 }, USD: { 1: 65 } }   // monthly only
  };
  function money(n) { return currency === 'USD' ? '\u2066$' + num(n) + '\u2069' : num(n) + (AR ? ' جنيه' : ' EGP'); }
  function count(el, to) {
    var from = Number(el.dataset.v || to); el.dataset.v = to;
    var id = el._run = (el._run || 0) + 1, sign = currency === 'USD' ? '$' : '';
    if (CALM || from === to) { el.textContent = sign + num(to); return; }
    var t0 = performance.now();
    (function step(t) {
      if (el._run !== id) return;
      var k = Math.min(1, Math.max(0, (t - t0) / 380)); k = 1 - Math.pow(1 - k, 3);
      el.textContent = sign + num(Math.round((from + (to - from) * k) / 10) * 10);
      if (k < 1) requestAnimationFrame(step); else el.textContent = sign + num(to);
    })(t0);
  }
  function renderPrices() {
    $$('[data-plan]').forEach(function (card) {
      var p = PRICES[card.dataset.plan][currency], term = p[months] ? months : 1;
      count($('.amount', card), p[term]);
      var per = term === 1 ? (AR ? 'شهر' : 'month') : (AR ? '3 شهور' : '3 months');
      $('.unit', card).textContent = (currency === 'EGP' ? (AR ? 'جنيه ' : 'EGP ') : '') + '/ ' + per;
      var save = p[1] * 3 - p[3];
      if (p[3]) $('.p-save', card).textContent = months === 3
        ? (AR ? 'بتوفر ' + money(save) + ' عن الدفع الشهري' : 'You save ' + money(save) + ' over paying monthly')
        : (AR ? 'خد 3 شهور ووفّر ' + money(save) : 'Take 3 months and save ' + money(save));
      var pay = $('.pay a', card), egp = currency === 'EGP';
      pay.href = egp ? INSTAPAY : PAYPAL;
      pay.textContent = AR ? (egp ? 'ادفع عن طريق إنستاباي' : 'ادفع عن طريق PayPal') : (egp ? 'Pay via InstaPay' : 'Pay via PayPal');
    });
    renderAnswerPrice();
  }
  var monthBtns = $$('#monthSeg button');
  monthBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      months = Number(b.dataset.months);
      monthBtns.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      renderPrices();
    });
  });

  /* ---------- find your plan ---------- */
  var T = AR ? {
    q2: 'تحب تتمرن إزاي؟',
    ways: [['one', 'وش لوش، والكوتش معايا'], ['online', 'في أي مكان، ومعايا خطة'], ['food', 'بتمرن فعلاً. محتاج أظبط أكلي'], ['both', 'عايز التمرين والأكل مع بعض']],
    plan: {
      one: ['تدريب شخصي 1:1', 'هكون معاك في كل عدّة، نصلّح الأداء في ساعتها ونظبط الحمل على يومك.'],
      online: ['برنامج أونلاين شخصي', 'برنامج مكتوب ليك انت، حسب معداتك وجدولك، بمتابعة كل أسبوعين وتواصل مباشر معايا.'],
      food: ['خطة تغذية مخصصة', 'خطة أكل مبنية على تمرينك ويومك والأكل اللي بتحبه.'],
      both: ['برنامج أونلاين + تغذية', 'برنامج تدريب وخطة أكل متصممين مع بعض، ومعاهم النوم والراحة والعادات.']
    },
    goal: {
      strong: 'هدفك القوة، فهنبدأ من مستواك الحقيقي ونبني عليه.',
      lean: 'هدفك شكل جسمك، فهنمشي بخطوات تقدر تكمل عليها.',
      injury: 'هنتمرن بأمان حوالين الإصابة. احكيلي عنها في المكالمة.',
      compete: 'هدفك المنافسة، وأنا كنت مكانك: نصف نهائي كروسفيت وبطولة إلفيت.'
    },
    from: 'السعر: ', per: ' لـ 3 شهور', one: '10 حصص بـ 8,000 جنيه، أو 15 حصة بـ 10,500 جنيه', month: ' في الشهر', prices: 'شوف الأسعار'
  } : {
    q2: 'How do you want to train?',
    ways: [['one', 'Face to face, coach beside me'], ['online', 'Anywhere, with a plan to follow'], ['food', 'I already train. Fix my food'], ['both', 'Training and food, together']],
    plan: {
      one: ['1:1 personal training', 'I’m with you for every rep, fixing technique on the spot and setting the load for the day you’re having.'],
      online: ['Personalized online program', 'A program written for you, your equipment and your week, with reviews every two weeks and a direct line to me.'],
      food: ['Customized nutrition plan', 'An eating plan built around your training, your day and the food you already like.'],
      both: ['Online program + nutrition', 'Your training and your food designed as one plan, with sleep, recovery and habits included.']
    },
    goal: {
      strong: 'You want strength, so we start from where you really are and build.',
      lean: 'You want to change your body, so we move at a pace you can keep.',
      injury: 'We’ll train safely around the injury. Tell me about it on the call.',
      compete: 'You want to compete. I’ve been there: CrossFit Semifinals and an Elfit title.'
    },
    from: 'Price: ', per: ' for 3 months', one: '10 sessions for 8,000 EGP, or 15 for 10,500 EGP', month: ' a month', prices: 'See prices'
  };
  var quiz = $('.quiz'), s1 = $('#q1'), s2 = $('#q2'), s3 = $('#q3'), again = $('.again'), goal = '', way = '';
  function go(step) {
    [s1, s2, s3].forEach(function (s) { s.hidden = s !== step; });
    again.hidden = step === s1;
    $('[tabindex="-1"]', step).focus({ preventScroll: true });
  }
  function renderAnswerPrice() {
    if (!way) return;
    var p = PRICES[way] && PRICES[way][currency];
    $('#ansPrice').textContent = !p ? T.one : T.from + (p[3] ? money(p[3]) + T.per : money(p[1]) + T.month);
    $('#ansMore').href = way === 'one' ? '#prices-1on1' : way === 'food' ? '#prices-food' : '#prices';
  }
  $$('button', s1).forEach(function (b) {
    b.addEventListener('click', function () { goal = b.dataset.goal; go(s2); });
  });
  $('.q-title', s2).textContent = T.q2;
  var tpl = $('button', s1);
  T.ways.forEach(function (w) {
    var b = tpl.cloneNode(true); b.removeAttribute('data-goal'); $('span', b).textContent = w[1];
    b.addEventListener('click', function () {
      way = w[0];
      $('#ansName').textContent = T.plan[way][0];
      $('#ansWhy').textContent = T.plan[way][1];
      $('#ansGoal').textContent = T.goal[goal];
      renderAnswerPrice(); go(s3);
    });
    $('.opts', s2).appendChild(b);
  });
  $('#ansMore').textContent = T.prices;
  again.addEventListener('click', function () { goal = way = ''; go(s1); });
  renderPrices();

  (async function () {
    try {
      var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 3000);
      var res = await fetch('https://ipwho.is/', { signal: ctl.signal });
      clearTimeout(timer);
      var d = await res.json();
      if (d && d.success !== false && d.country_code && d.country_code !== 'EG') {
        currency = 'USD'; $$('[data-plan] .amount').forEach(function (a) { delete a.dataset.v; }); renderPrices();
      }
    } catch (e) { /* no confident answer: stay on EGP */ }
  })();

  /* ---------- Eat Well: live price from the shop database ---------- */
  var shop = window.ZK_SHOP;
  function bookPrice() {
    var P = shop.PRODUCT, now = Date.now(), cur = AR ? ' جنيه' : ' EGP';
    var on = P.offer_egp && now >= Date.parse(P.offer_starts) && now < Date.parse(P.offer_ends);
    $$('.b-price').forEach(function (el) {
      el.textContent = num(on ? P.offer_egp : P.price_egp) + cur;
      if (!on) return;
      var s = document.createElement('s'); s.textContent = num(P.price_egp) + cur; el.appendChild(s);
      var m = document.createElement('small');
      var end = new Date(Date.parse(P.offer_ends) - 1000).toLocaleDateString(AR ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' });
      m.textContent = (AR ? 'العرض لحد ' : 'Offer ends ') + end; el.appendChild(m);
    });
  }
  if (shop) {
    bookPrice();
    fetch(shop.SUPABASE_URL + '/rest/v1/products?id=eq.eat-well&select=price_egp,offer_egp,offer_starts,offer_ends', { headers: shop.headers() })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) { if (rows[0]) { Object.assign(shop.PRODUCT, rows[0]); bookPrice(); } })
      .catch(function () { /* keep the price from shop-config.js */ });
  }

  /* ---------- Eat Well popup ----------
     At most once a day. Waits 20 seconds, never interrupts someone choosing a
     plan or reading prices, and stays away if they already saw the book. */
  (function () {
    var pop = $('#zkPop'), KEY = 'zkEatWellPopSeen', last = 0;
    if (!pop || !pop.showModal) return;
    try { last = Number(localStorage.getItem(KEY)) || 0; } catch (e) {}
    if (Date.now() - last < 864e5) return;
    var book = track($('.book')), busy = [track($('.find')), track($('.prices')), track($('.services'))];
    var start = Date.now();
    var timer = setInterval(function () {
      if (book.seen) { clearInterval(timer); return; }
      if (Date.now() - start < 20000 || document.hidden || busy.some(function (b) { return b.on; })) return;
      clearInterval(timer);
      try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
      pop.showModal();
    }, 1000);
    $$('[data-close]', pop).forEach(function (b) { b.addEventListener('click', function () { pop.close(); }); });
    pop.addEventListener('click', function (e) { if (e.target === pop) pop.close(); });
  })();
})();
