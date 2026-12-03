/* Demo 2, OFF THE PAGE. Handoff sections 8.2 and 9.3.
   Signature move: the house colors itself in. Last year's 16 second opening, rebuilt from
   its own layers and cut to 3 seconds: lines, dimensions, blueprint, then the built house
   floods in from the front door.

   Order of this file:
   1. setup            2. built-work sheet     3. leaders (lines from notes to the house)
   4. note states      5. cards (dialogs)      6. nav
   7. opening          8. idle motion          9. pointer depth, crosshair, phone scroll */
(function () {
  'use strict';

  var gsap = window.gsap;
  var M = window.NHAMotion;
  var D = window.NHADialog;
  var F = window.NHAForm;
  var NHA = window.NHA;
  var root = document.documentElement;

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  var sheet = $('.sheet');
  if (!sheet || !gsap || !M || !D) { root.classList.add('is-ready'); return; }

  /* ---------- 1. setup ---------- */
  var draw = $('.draw');
  var grid = $('.sheet__grid');
  var sweep = $('.sheet__sweep');
  var lines = $('.draw__lines');
  var dims = $('.draw__dims');
  var blue = $('.draw__blue');
  var color = $('.draw__color');
  var photo = $('.draw__photo');
  var lead = $('.lead');
  var notesWrap = $('.notes');
  var notes = $$('.note');
  var noteLinks = $$('.note__link');
  var circles = $('.circles');
  var circleEls = $$('.circles__c');
  var circlesLabel = $('.circles__label');
  var tb = $('.tb');
  var tbRulesH = $$('.tb__rule--t,.tb__rule--h1,.tb__rule--h2,.tb__rule--b');
  var tbRulesV = $$('.tb__rule--l,.tb__rule--v,.tb__rule--r');
  var tbContent = $$('.tb__grid,.tb__replay');
  var arc = $('.ink__arc');
  var form = $('form[data-nha-form]');
  var mqDesk = window.matchMedia('(min-width:1024px)');
  var mqHover = window.matchMedia('(hover:hover)');

  var SERVICE_ORDER = ['new-homes', 'additions', 'renovations', 'zoning'];
  /* where each leader lands, as a fraction of the drawing box, so it stays attached at every width */
  var HOUSE = {
    'new-homes': [0.152, 0.267],     /* left roof eave */
    'zoning': [0.065, 0.532],        /* left dimension string */
    'renovations': [0.379, 0.708],   /* front door */
    'additions': [0.8, 0.761]        /* right wing */
  };
  var ARC_END = [0.932, 0.587];

  var noteById = {};
  var leaders = {};
  notes.forEach(function (n) { noteById[n.getAttribute('data-note')] = n; });
  $$('.ink__leader').forEach(function (g) {
    leaders[g.getAttribute('data-for')] = { g: g, path: $('.ink__path', g), end: $('.ink__end', g), dot: $('.ink__dot', g), halo: $('.ink__halo', g) };
  });
  var dots = SERVICE_ORDER.map(function (id) { return leaders[id].dot; });
  var halos = SERVICE_ORDER.map(function (id) { return leaders[id].halo; });
  gsap.set(dots.concat(halos), { svgOrigin: '0 0' });

  /* ---------- 2. built-work sheet: all 13 real photos, one caption (the only known project) ---------- */
  var workGrid = $('[data-work-grid]');
  if (workGrid && NHA) {
    NHA.allPhotos.forEach(function (slug) {
      workGrid.appendChild(NHA.figure(slug, { sizes: '(max-width: 767px) 44vw, 190px' }));
    });
  }

  /* ---------- 3. leaders ----------
     Measured with offset geometry, which ignores the pointer parallax, so a resize mid-hover stays true. */
  function r1(n) { return Math.round(n * 10) / 10; }

  function layoutInk() {
    if (!mqDesk.matches) return;
    var dx = draw.offsetLeft, dy = draw.offsetTop, dw = draw.offsetWidth, dh = draw.offsetHeight;

    SERVICE_ORDER.forEach(function (id) {
      var note = noteById[id], L = leaders[id];
      var name = $('.note__name', note);
      var hx = dx + HOUSE[id][0] * dw, hy = dy + HOUSE[id][1] * dh;
      var sx, sy, ex, ey;
      if (note.getAttribute('data-lead') === 'right') {
        sx = note.offsetLeft + name.offsetLeft + name.offsetWidth + 10;
        sy = note.offsetTop + name.offsetTop + name.offsetHeight / 2;
        ex = Math.max(sx + 6, Math.min(sx + 68, hx - 8));
        ey = sy;
      } else {
        sx = note.offsetLeft + name.offsetLeft + name.offsetWidth * 0.78;
        sy = note.offsetTop - 3;
        ex = sx + Math.min(64, Math.max(20, (hx - sx) * 0.3));
        ey = sy - 32;
      }
      L.path.setAttribute('d', 'M' + r1(sx) + ' ' + r1(sy) + ' L' + r1(ex) + ' ' + r1(ey) + ' L' + r1(hx) + ' ' + r1(hy));
      L.end.setAttribute('transform', 'translate(' + r1(hx) + ' ' + r1(hy) + ')');
    });

    /* dashed arc: ties the circles to the house, as in the reference drawings */
    var ax = circles.offsetLeft + 188, ay = circles.offsetTop + 22;
    var bx = dx + ARC_END[0] * dw, by = dy + ARC_END[1] * dh;
    var ddx = bx - ax, ddy = by - ay;
    arc.setAttribute('d', 'M' + r1(ax) + ' ' + r1(ay) +
      ' C' + r1(ax + ddx * 0.52) + ' ' + r1(ay + ddy * 0.15) + ' ' + r1(ax + ddx * 0.96) + ' ' + r1(ay + ddy * 0.52) + ' ' + r1(bx) + ' ' + r1(by));
  }
  layoutInk();
  if ('ResizeObserver' in window) new ResizeObserver(function () { layoutInk(); replaceOpenCard(); }).observe(sheet);
  else window.addEventListener('resize', function () { layoutInk(); replaceOpenCard(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutInk);
  window.addEventListener('load', layoutInk);

  /* ---------- 4. note states: hover, focus, and the SERVICES pulse ---------- */
  function setHot(note, on) {
    var L = leaders[note.getAttribute('data-note')];
    if (note.classList.contains('is-hot') === on) return;
    note.classList.toggle('is-hot', on);
    notesWrap.classList.toggle('has-hot', !!$('.note.is-hot'));
    L.g.classList.toggle('is-hot', on);
    if (M.reduced || !mqDesk.matches) return;
    if (on) {
      M.drawPath(L.path, 0.35, { ease: 'power2.out' });
      gsap.to(L.dot, { scale: 1.6, duration: 0.3, ease: 'back.out(2.5)', overwrite: 'auto' });
    } else {
      gsap.to(L.dot, { scale: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
    }
  }
  notes.forEach(function (note) {
    var link = $('.note__link', note);
    link.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') setHot(note, true); });
    link.addEventListener('pointerleave', function () { if (!link.matches(':focus-visible')) setHot(note, false); });
    link.addEventListener('focus', function () { if (link.matches(':focus-visible')) setHot(note, true); });
    link.addEventListener('blur', function () { setHot(note, false); });
  });

  var pulseCalls = [];
  function pulseServices() {
    pulseCalls.forEach(function (c) { c.kill(); });
    pulseCalls = [];
    notes.forEach(function (n) { setHot(n, false); });
    if (!mqDesk.matches) M.scrollTo('#services', -76);
    var first = $('.note__link', noteById[SERVICE_ORDER[0]]);
    if (M.reduced) { first.focus({ preventScroll: mqDesk.matches }); return; }
    SERVICE_ORDER.forEach(function (id, i) {
      pulseCalls.push(gsap.delayedCall(0.15 + i * 0.5, function () { setHot(noteById[id], true); }));
      pulseCalls.push(gsap.delayedCall(0.15 + i * 0.5 + 0.46, function () { setHot(noteById[id], false); }));
    });
    pulseCalls.push(gsap.delayedCall(0.15 + SERVICE_ORDER.length * 0.5 + 0.3, function () { first.focus({ preventScroll: true }); }));
  }

  /* ---------- 5. cards: trace-paper dialogs, anchored near whatever opened them ---------- */
  var anchors = {
    'new-homes': noteById['new-homes'], 'additions': noteById.additions, 'renovations': noteById.renovations, 'zoning': noteById.zoning,
    'about': tb, 'contact': $('.lead .btn'), 'work': null
  };
  var tilts = { 'new-homes': -0.6, 'additions': 0.5, 'renovations': -0.5, 'zoning': 0.6, 'work': -0.25, 'about': 0.5, 'contact': -0.6 };
  var parallax = null;

  function placeCard(card, id) {
    card.style.left = '';
    card.style.top = '';
    if (window.innerWidth < 768) return;                 /* phones: CSS docks the card above the CALL bar */
    var vw = document.documentElement.clientWidth, vh = window.innerHeight;
    var w = card.offsetWidth, h = card.offsetHeight;
    var pad = 16, navH = 60, a = anchors[id], left, top;
    if (!a || !mqDesk.matches) {
      left = (vw - w) / 2;
      top = navH + (vh - navH - h) / 2;
    } else {
      var r = a.getBoundingClientRect();
      left = r.right + 28;
      if (left + w > vw - pad) left = r.left - w - 28;
      if (left < pad) left = Math.min(Math.max(pad, r.left), vw - w - pad);
      top = r.top + r.height / 2 - h / 2;
    }
    left = Math.max(pad, Math.min(left, vw - w - pad));
    top = Math.max(navH + pad, Math.min(top, vh - h - pad));
    card.style.left = Math.round(left) + 'px';
    card.style.top = Math.round(top) + 'px';
  }
  function replaceOpenCard() {
    var id = D.current();
    if (id) placeCard(document.getElementById(id), id);
  }

  function showCard(el) {
    var id = el.id;
    gsap.killTweensOf(el);
    el.hidden = false;
    gsap.set(el, { clearProps: 'transform,opacity,pointerEvents' });
    placeCard(el, id);
    el.scrollTop = 0;
    var rot = window.innerWidth < 768 ? 0 : tilts[id] || 0;
    if (parallax) parallax.setFactor(0.5);            /* the sheet's depth halves behind an open card */
    if (M.reduced) { gsap.set(el, { rotation: rot }); return; }
    /* opacity, not visibility: focus has to be able to move into the card straight away */
    gsap.fromTo(el, { opacity: 0, y: 26, rotation: rot >= 0 ? 2 : -2 },
      { opacity: 1, y: 0, rotation: rot, duration: 0.4, ease: M.easeOut });
  }
  function hideCard(el, done, ctx) {
    gsap.killTweensOf(el);
    if (!ctx.to && parallax) parallax.setFactor(1);
    if (M.reduced) { done(); return; }
    gsap.set(el, { pointerEvents: 'none' });
    gsap.to(el, { opacity: 0, y: 14, duration: 0.2, ease: 'power1.in', onComplete: done });
  }

  ['new-homes', 'additions', 'renovations', 'zoning', 'work', 'about'].forEach(function (id) {
    D.register(id, { show: showCard, hide: hideCard, focus: '.card__close' });
  });
  D.register('contact', { show: showCard, hide: hideCard, focus: '#f-name' });

  /* remember what opened the first card, so focus has a home after one card hands over to another */
  var opener = null;
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-dialog-open]') : null;
    if (t && !t.closest('.card')) opener = t;
  }, true);

  /* service cards hand over to the form with the project type preset */
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-start]') : null;
    if (!b) return;
    e.preventDefault();
    if (F && form) F.setProjectType(form, b.getAttribute('data-start'));
    D.open('contact', opener && document.contains(opener) ? opener : null);
  });

  /* ---------- 6. nav: every item does something on this page (handoff table 6.5) ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-nav]') : null;
    if (!a) return;
    var what = a.getAttribute('data-nav');
    if (what === 'home') { e.preventDefault(); replay(); }
    else if (what === 'services') { e.preventDefault(); if (D.current()) D.closeNow(); pulseServices(); }
    /* work, zoning, about and contact carry data-dialog-open and are handled by the dialog manager */
  });
  $$('[data-replay]').forEach(function (b) { b.addEventListener('click', replay); });

  /* ---------- 7. the opening: 3.0s, once per page view. HOME and REPLAY run it again ---------- */
  var tl = null;
  var idleStarted = false;

  function settle() {
    /* the spent stages stop costing anything once the blueprint holds */
    gsap.set(photo, { '--flood': 130 });
    lines.style.visibility = 'hidden';
    dims.style.visibility = 'hidden';
    root.classList.remove('is-opening');
  }

  function setStart() {
    lines.style.visibility = '';
    dims.style.visibility = '';
    gsap.set(grid, { clipPath: 'circle(0% at 50% 45%)' });
    gsap.set(lines, { opacity: 1, '--wipe': 0 });
    gsap.set([dims, blue], { opacity: 0 });
    gsap.set(photo, { '--flood': 0 });
    gsap.set(lead, { opacity: 0, y: 24 });
    gsap.set(noteLinks, { opacity: 0, y: 14 });
    SERVICE_ORDER.forEach(function (id) { gsap.set(leaders[id].g, { opacity: 0 }); gsap.set(leaders[id].dot, { scale: 0 }); });
    gsap.set(arc, { opacity: 0 });
    gsap.set(circleEls, { scale: 0, opacity: 0 });
    gsap.set(circlesLabel, { opacity: 0 });
    gsap.set(tb, { autoAlpha: 0 });
    gsap.set(tbRulesH, { scaleX: 0 });
    gsap.set(tbRulesV, { scaleY: 0 });
    gsap.set(tbContent, { opacity: 0 });
  }

  function play() {
    if (tl) tl.kill();
    layoutInk();
    setStart();
    root.classList.add('is-ready', 'is-opening');
    root.removeAttribute('data-opening-ms');
    var t0 = window.performance.now();

    tl = gsap.timeline({ onComplete: function () { settle(); startIdle(); } });

    /* 0.0  paper and grid only. The grid draws outward from the center. */
    tl.to(grid, { clipPath: 'circle(125% at 50% 45%)', duration: 0.5, ease: 'power2.out' }, 0);
    /* 0.1 to 1.1  the line drawing, left to right, like a pencil pass */
    tl.to(lines, { '--wipe': 116, duration: 1, ease: 'none' }, 0.1);
    /* 0.9 to 1.5  dimension strings and FRONT VIEW arrive */
    tl.to(dims, { opacity: 1, duration: 0.6, ease: 'power1.inOut' }, 0.9);
    tl.to(lines, { opacity: 0, duration: 0.5, ease: 'power1.in' }, 1.0);
    /* 1.2 to 1.9  sky, trees and driveway fill in */
    tl.to(blue, { opacity: 1, duration: 0.7, ease: 'power1.inOut' }, 1.2);
    tl.to(dims, { opacity: 0, duration: 0.5, ease: 'power1.in' }, 1.4);
    /* 1.8 to 3.0  the built house floods in from the front door */
    tl.to(photo, {
      '--flood': 100, duration: 1.2, ease: 'power1.inOut',
      onComplete: function () { root.setAttribute('data-opening-ms', String(Math.round(window.performance.now() - t0))); }
    }, 1.8);
    /* 2.4 to 3.3  left column, notes, leaders, circles, title block */
    tl.to(lead, { opacity: 1, y: 0, duration: 0.6, ease: M.easeOut }, 2.4);
    SERVICE_ORDER.forEach(function (id, i) {
      var L = leaders[id], at = 2.45 + i * 0.12;
      tl.to($('.note__link', noteById[id]), { opacity: 1, y: 0, duration: 0.45, ease: M.easeOut }, at);
      if (mqDesk.matches) {
        tl.set(L.g, { opacity: 1 }, at);
        var d = M.drawPath(L.path, 0.32);
        if (d) tl.add(d, at);
        tl.to(L.dot, { scale: 1, duration: 0.22, ease: 'back.out(3)' }, at + 0.26);
      }
    });
    tl.to(circleEls, { scale: 1, opacity: 1, duration: 0.42, stagger: 0.08, ease: 'back.out(1.6)' }, 2.6);
    tl.to(arc, { opacity: 1, duration: 0.35, ease: 'none' }, 2.9);
    tl.to(circlesLabel, { opacity: 1, duration: 0.3, ease: 'none' }, 2.95);
    tl.to(tb, { autoAlpha: 1, duration: 0.2, ease: 'none' }, 2.5);
    tl.to(tbRulesH, { scaleX: 1, duration: 0.4, stagger: 0.05, ease: M.easeInOut }, 2.5);
    tl.to(tbRulesV, { scaleY: 1, duration: 0.4, stagger: 0.05, ease: M.easeInOut }, 2.55);
    tl.to(tbContent, { opacity: 1, duration: 0.3, ease: 'none' }, 2.95);
  }

  /* reduced motion, or layers that are not ready in time: the final frame, no opening */
  function skip(why) {
    root.classList.add('is-ready');
    root.setAttribute('data-opening', why);
    startIdle();
  }

  function replay() {
    if (D.current()) D.closeNow();
    if (window.pageYOffset > 4) window.scrollTo({ top: 0, behavior: M.reduced ? 'auto' : 'smooth' });
    if (M.reduced) return;
    root.setAttribute('data-opening', 'replayed');
    play();
  }

  (function gate() {
    if (M.reduced) { skip('reduced-motion'); return; }
    var decided = false;
    function ready(img) {
      function decoded() { return img.decode ? img.decode().catch(function () {}) : Promise.resolve(); }
      if (img.complete && img.naturalWidth > 0) return decoded();
      return new Promise(function (res) {
        img.addEventListener('load', function () { decoded().then(res); }, { once: true });
        img.addEventListener('error', res, { once: true });
      });
    }
    var mask = new window.Image();
    mask.crossOrigin = 'anonymous';                    /* CSS masks are fetched in CORS mode; match it so the file loads once */
    mask.src = '../_shared/img/otp-house-mask-alpha.png';
    var timer = window.setTimeout(function () {
      if (decided) return;
      decided = true;
      skip('layers-late');
    }, 2500);
    Promise.all([lines, dims, blue, photo, mask].map(ready)).then(function () {
      if (decided) return;
      decided = true;
      window.clearTimeout(timer);
      root.setAttribute('data-opening', 'played');
      play();
    });
  })();

  /* ---------- 8. idle motion (all paused while the tab is hidden) ---------- */
  function startIdle() {
    if (idleStarted || M.reduced) return;
    idleStarted = true;
    /* each orange dot pulses softly, staggered 4s loops */
    halos.forEach(function (h, i) {
      M.loop(gsap.fromTo(h, { scale: 1, opacity: 0.5 }, { scale: 2.8, opacity: 0, duration: 1.6, ease: 'power1.out', repeat: -1, repeatDelay: 2.4, delay: i }));
    });
    /* the dashed arc marches */
    M.loop(gsap.to(arc, { strokeDashoffset: -100, duration: 14, ease: 'none', repeat: -1 }));
    /* circles bob 4px on offset 5 to 6s loops */
    circleEls.forEach(function (c, i) {
      M.loop(gsap.to(c, { y: -4, duration: 2.5 + i * 0.25, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: i * 0.4 }));
    });
    /* every 12s one construction line sweeps the sheet, left to right, at 8% */
    M.loop(gsap.fromTo(sweep, { xPercent: -1, opacity: 0.08 }, { xPercent: 100, opacity: 0.08, duration: 2.6, ease: 'none', repeat: -1, repeatDelay: 9.4, delay: 6 }));
  }

  /* ---------- 9. depth ---------- */
  /* pointer parallax across the sheet: the house lifts off the paper as the pointer moves */
  if (mqDesk.matches) {
    parallax = M.pointerParallax(sheet, [
      { el: grid, depth: 4 },
      { el: [lines, dims, blue], depth: 10 },
      { el: color, depth: 16 },
      { el: $('.ink'), depth: 24 },
      { el: notes, depth: 24 },
      { el: circles, depth: 32 },
      { el: tb, depth: 20 },
      { el: lead, depth: 8 }
    ]);
  }

  /* drafting crosshair with a coordinate readout */
  (function crosshair() {
    var x = $('.xhair');
    if (!x || M.reduced || !M.fine || !mqDesk.matches) return;
    var h = $('.xhair__h', x), v = $('.xhair__v', x), read = $('.xhair__read', x);
    function two(n) { n = Math.max(0, Math.min(99, Math.floor(n))); return (n < 10 ? '0' : '') + n; }
    sheet.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = sheet.getBoundingClientRect();
      var px = e.clientX - r.left, py = e.clientY - r.top;
      h.style.translate = '0 ' + py.toFixed(1) + 'px';
      v.style.translate = px.toFixed(1) + 'px 0';
      var flipX = px > r.width - 120, flipY = py > r.height - 40;
      read.style.translate = (px + (flipX ? -96 : 12)).toFixed(1) + 'px ' + (py + (flipY ? -26 : 12)).toFixed(1) + 'px';
      read.textContent = 'X ' + two((px / r.width) * 100) + '  Y ' + two((py / r.height) * 100);
      /* the readout steps aside over anything you can press, so it never covers a label */
      x.classList.toggle('is-over-control', !!(e.target.closest && e.target.closest('a,button')));
      x.classList.add('is-on');
    }, { passive: true });
    sheet.addEventListener('pointerleave', function () { x.classList.remove('is-on'); });
  })();

  /* phones and tablets: no pointer effects. Depth comes from scroll. */
  if (!mqDesk.matches && !M.reduced && window.ScrollTrigger) {
    /* the color layer drifts at 0.92 against the blueprint */
    gsap.to(color, {
      y: function () { return draw.offsetHeight * 0.08; }, ease: 'none',
      scrollTrigger: { trigger: draw, start: 'top top+=60', end: 'bottom top+=60', scrub: true, invalidateOnRefresh: true }
    });
    /* each note's keynote circle draws as it enters */
    notes.forEach(function (note) {
      var ring = $('.key circle', note);
      if (!ring || !ring.getTotalLength) return;
      var len = ring.getTotalLength();
      gsap.set(ring, { strokeDasharray: len, strokeDashoffset: len });
      window.ScrollTrigger.create({
        trigger: note, start: 'top 92%', once: true,
        onEnter: function () { gsap.to(ring, { strokeDashoffset: 0, duration: 0.7, delay: 0.1, ease: M.easeInOut }); }
      });
    });
  }
  /* touch screens have no hover: the circles turn from sketch to photo when they come into view */
  if (!mqHover.matches) {
    if ('IntersectionObserver' in window) {
      var seen = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { circles.classList.add('is-seen'); seen.disconnect(); }
      }, { threshold: 0.8 });
      seen.observe(circles);
    } else {
      circles.classList.add('is-seen');
    }
  }

  /* open the card named in the URL, if any */
  D.start();
})();
