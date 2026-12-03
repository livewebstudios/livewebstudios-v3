/* Demo 1, CURB APPEAL. Handoff sections 8.1 and 9.2.
   Signature move: the 45 degree orange diagonal from the logo wipes in the next house.
   Uses the shared kit: NHA (copy), NHAMotion, NHADialog, NHAForm. */
(function () {
  'use strict';

  var gsap = window.gsap;
  var M = window.NHAMotion;
  var D = window.NHADialog;
  var F = window.NHAForm;
  var NHA = window.NHA;
  var root = document.documentElement;
  var state = window.__d1 = { openingMs: null, slide: 0, wipes: 0 };

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  if (!gsap || !M || !D) { root.classList.remove('is-preopen'); return; }

  var reduced = M.reduced;
  var easeOut = M.easeOut;
  var easeInOut = M.easeInOut;

  var nav = $('#nav');
  var page = $('.page');
  var hero = $('.hero');
  var panel = $('.hero__panel');
  var stage = $('.hero__stage');
  var photoLayer = $('.layer--photos');
  var cutLayer = $('.layer--cutouts');
  var wipeLine = $('.wipe');
  var fillClip = $('.fillclip');
  var fillSvg = $('.giant--fill');
  var lineSvg = $('.giant--line');
  var lineText = $('text', lineSvg);
  var lead = $('.lead');
  var h1 = $('#hero-title');
  var proof = $('.proof');
  var proofCards = $$('.proof__card');
  var svcCards = $$('.svc');
  var ticks = $$('.tick');
  var scrim = $('.scrim');
  var form = $('.cta__form');
  var lenis = null;

  /* ------------------------------------------------------------------
     Hero slides. Slide 1 is in the HTML. Slides 2 to 4 are built here and
     their images are requested after the opening, so the first load stays light.
     Slides 3 and 4 have no clean cutout: outline letters only for those.
  ------------------------------------------------------------------ */
  var SLIDES = [
    { slug: 'white-modern', cutout: 'white-modern-cutout-1600.webp' },
    { slug: 'gambrel', cutout: 'gambrel-cutout-1600.webp' },
    { slug: 'farmhouse-snow', cutout: null },
    { slug: 'colonial-autumn', cutout: null }
  ];
  var IMG = '../_shared/img/';
  var photoClips = [$('.clip', photoLayer)];
  var cutClips = [$('.clip', cutLayer)];
  var ready = [true, false, false, false];
  var cur = 0;
  var busy = false;

  function makeClip(layer, i, alt, w, h, cls) {
    var clip = document.createElement('div');
    clip.className = 'clip';
    clip.setAttribute('data-slide', String(i));
    clip.setAttribute('aria-hidden', 'true');
    var par = document.createElement('div');
    par.className = 'par ' + cls;
    var img = document.createElement('img');
    img.className = 'hero__img';
    img.alt = alt;
    img.width = w;
    img.height = h;
    img.decoding = 'async';
    par.appendChild(img);
    clip.appendChild(par);
    layer.appendChild(clip);
    return clip;
  }

  function buildSlides() {
    if (!NHA) return;
    SLIDES.forEach(function (s, i) {
      if (i === 0) return;
      var p = NHA.photos[s.slug];
      photoClips[i] = makeClip(photoLayer, i, p.alt, p.w, p.h, 'par--photo');
      cutClips[i] = s.cutout ? makeClip(cutLayer, i, '', p.w, p.h, 'par--cutout') : null;
    });
  }

  function loadSlides() {
    if (!NHA) return;
    SLIDES.forEach(function (s, i) {
      if (i === 0 || ready[i] || !photoClips[i]) return;
      var p = NHA.photos[s.slug];
      var pending = s.cutout ? 2 : 1;
      function done() { pending -= 1; if (pending <= 0) ready[i] = true; }
      var img = $('img', photoClips[i]);
      img.addEventListener('load', done, { once: true });
      img.sizes = '100vw';
      img.srcset = p.srcset;
      img.src = p.src;
      if (s.cutout) {
        var cut = $('img', cutClips[i]);
        cut.addEventListener('load', done, { once: true });
        cut.src = IMG + s.cutout;
      }
    });
  }

  /* ------------------------------------------------------------------
     The diagonal wipe.
     d is distance travelled. First the line shoots in from the top left corner
     along its own 45 degree axis (d from 0 to H). Then it sweeps across the panel
     (c = d - H) and the incoming house is revealed on its trailing side.
  ------------------------------------------------------------------ */
  var BIG = 6000;
  function fwdPoly(d, H) {
    if (d <= H) return 'polygon(0px 0px,' + d + 'px ' + d + 'px,0px ' + d + 'px)';
    var c = d - H;
    return 'polygon(0px 0px,' + c + 'px 0px,' + (c + H) + 'px ' + H + 'px,0px ' + H + 'px)';
  }
  function invPoly(d, H) {
    if (d <= H) return 'polygon(0px 0px,' + BIG + 'px 0px,' + BIG + 'px ' + H + 'px,0px ' + H + 'px,0px ' + d + 'px,' + d + 'px ' + d + 'px)';
    var c = d - H;
    return 'polygon(' + c + 'px 0px,' + BIG + 'px 0px,' + BIG + 'px ' + H + 'px,' + (c + H) + 'px ' + H + 'px)';
  }
  function placeLine(d, W, H) {
    var m = 40;
    var len = (H + 2 * m) * Math.SQRT2;
    var c = d <= H ? 0 : d - H;
    var k = d <= H ? (d + m) / (H + 2 * m) : 1;
    wipeLine.style.width = len.toFixed(1) + 'px';
    wipeLine.style.transform = 'translate3d(' + (c - m).toFixed(1) + 'px,' + (-m) + 'px,0) rotate(45deg) scaleX(' + k.toFixed(4) + ')';
    var total = H + W + m;
    var o = Math.min(1, d / 60, (total - d) / 80);
    wipeLine.style.opacity = String(Math.max(0, o));
  }

  function setCurrent(i) {
    photoClips.forEach(function (c, n) {
      if (!c) return;
      c.classList.toggle('is-current', n === i);
      c.classList.remove('is-incoming');
      c.style.clipPath = '';
      c.style.opacity = '';
      c.setAttribute('aria-hidden', n === i ? 'false' : 'true');
    });
    cutClips.forEach(function (c, n) {
      if (!c) return;
      c.classList.toggle('is-current', n === i);
      c.classList.remove('is-incoming');
      c.style.clipPath = '';
      c.style.opacity = '';
    });
    fillClip.style.clipPath = '';
    fillClip.style.opacity = '';
    fillClip.classList.toggle('is-off', !SLIDES[i].cutout);
    wipeLine.style.opacity = '0';
    cur = i;
    state.slide = i;
  }

  function setTicks(i) {
    ticks.forEach(function (t, n) {
      t.classList.toggle('is-on', n === i);
      t.setAttribute('aria-pressed', n === i ? 'true' : 'false');
      var fill = $('.tick__fill', t);
      /* the running rotation fills the current tick itself. Without rotation the current tick is simply full. */
      if (fill) fill.style.transform = n === i && (reduced || !rotation) ? 'scaleX(1)' : 'scaleX(0)';
    });
  }

  /* returns a tween. opts.opening: nothing is outgoing, the panel starts navy. */
  function wipeTo(next, opts) {
    opts = opts || {};
    var from = opts.opening ? -1 : cur;
    if (busy || next === from) return null;
    busy = true;
    var W = stage.offsetWidth;
    var H = stage.offsetHeight;
    var inPhoto = photoClips[next];
    var inCut = cutClips[next];
    var hadFill = from > -1 && !!SLIDES[from].cutout;
    var hasFill = !!SLIDES[next].cutout;
    /* the filled letters only show on slides that have a cutout to sit behind */
    var fillMode = opts.opening ? 'own' : (hadFill && hasFill ? 'keep' : (hasFill ? 'in' : (hadFill ? 'out' : 'none')));

    inPhoto.classList.add('is-incoming');
    if (inCut) inCut.classList.add('is-incoming');
    if (fillMode === 'in') fillClip.classList.remove('is-off');

    function finish() {
      setCurrent(next);
      busy = false;
      state.wipes += 1;
    }

    if (reduced) {
      /* reduced motion: a 200ms cross fade, no line */
      var fadeIn = [inPhoto];
      if (inCut) fadeIn.push(inCut);
      if (fillMode === 'in') fadeIn.push(fillClip);
      gsap.set(fadeIn, { opacity: 0 });
      if (fillMode === 'out') gsap.to(fillClip, { opacity: 0, duration: 0.2, ease: 'none' });
      return gsap.to(fadeIn, { opacity: 1, duration: 0.2, ease: 'none', onComplete: finish });
    }

    var total = H + W + 40;
    var proxy = { d: 0 };
    function apply() {
      var d = Math.round(proxy.d * 10) / 10;
      var f = fwdPoly(d, H);
      inPhoto.style.clipPath = f;
      if (inCut) inCut.style.clipPath = f;
      if (fillMode === 'in') fillClip.style.clipPath = f;
      else if (fillMode === 'out') fillClip.style.clipPath = invPoly(d, H);
      placeLine(d, W, H);
    }
    apply();
    return gsap.to(proxy, {
      d: total, duration: opts.duration || 0.9, ease: easeInOut,
      onUpdate: apply, onComplete: finish
    });
  }

  /* ------------------------------------------------------------------
     Rotation: every 6s the diagonal sweeps again. Ticks fill over the 6s.
     Pauses on hover, on focus inside the hero, when the hero is off screen,
     while a dialog is open and (through NHAMotion.loop) when the tab is hidden.
  ------------------------------------------------------------------ */
  var rotation = null;
  var holds = {};
  function hold(reason, on) {
    holds[reason] = !!on;
    if (!rotation) return;
    var any = Object.keys(holds).some(function (k) { return holds[k]; });
    M.hold(rotation, any);
  }

  function goTo(next, restart) {
    if (next === cur || busy) return;
    if (!ready[next]) { loadSlides(); return; }
    setTicks(next);
    wipeTo(next);
    if (rotation && restart) rotation.restart();
  }

  function startRotation() {
    if (reduced) { setTicks(cur); return; }
    var tw = gsap.to({}, {
      duration: 6, ease: 'none', repeat: -1,
      onUpdate: function () {
        var fill = $('.tick.is-on .tick__fill');
        if (fill) fill.style.transform = 'scaleX(' + this.progress().toFixed(4) + ')';
      },
      onRepeat: function () {
        var next = (cur + 1) % SLIDES.length;
        if (busy) return;
        if (!ready[next]) { loadSlides(); return; }
        setTicks(next);
        wipeTo(next);
      }
    });
    rotation = M.loop(tw);
    setTicks(cur);
    hold('none', false);
  }

  hero.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') hold('hover', true); });
  hero.addEventListener('pointerleave', function () { hold('hover', false); });
  hero.addEventListener('focusin', function () { hold('focus', true); });
  hero.addEventListener('focusout', function (e) { if (!hero.contains(e.relatedTarget)) hold('focus', false); });
  if ('IntersectionObserver' in window) {
    /* this page is under two screens, so the hero never fully leaves: under half visible counts as off screen */
    new IntersectionObserver(function (en) { hold('offscreen', en[0].intersectionRatio < 0.5); }, { threshold: [0, 0.5, 1] }).observe(panel);
  }
  document.addEventListener('nha:dialog-open', function () { hold('dialog', true); });
  document.addEventListener('nha:dialog-close', function (e) { if (!e.detail.to) hold('dialog', false); });

  ticks.forEach(function (t) {
    t.addEventListener('click', function () { goTo(parseInt(t.getAttribute('data-tick'), 10), true); });
  });

  /* ------------------------------------------------------------------
     Parallax. Pointer depths and scroll travel from the handoff, section 9.2.
     One change: on scroll the cutout travels with the photo (+12, not +4),
     otherwise the house shows twice. The letters still pull away from it.
  ------------------------------------------------------------------ */
  function initParallax() {
    if (reduced) return;
    M.pointerParallax(hero, [
      { el: '.par--photo', depth: 10 },
      { el: '.giant--fill', depth: 24 },
      { el: '.par--cutout', depth: 6 },
      { el: '.giant--line', depth: 30 },
      { el: '.proof__card', depth: 12 },
      { el: '.lead', depth: 8 }
    ]);
    if (M.fine && window.matchMedia('(min-width: 768px)').matches) {
      proofCards.forEach(function (c) { M.tilt(c, 4); });
    }
    if (!window.ScrollTrigger) return;
    var st = {
      start: 0,
      end: function () { return panel.offsetHeight + panel.getBoundingClientRect().top + window.pageYOffset; },
      scrub: true,
      invalidateOnRefresh: true
    };
    function travel(target, yp) {
      gsap.to(target, { yPercent: yp, ease: 'none', scrollTrigger: Object.assign({}, st) });
    }
    travel('.par--photo', 12);
    travel('.par--cutout', 12);
    travel(fillSvg, -18);
    travel(lineSvg, -26);
    travel(lead, -10);
    var mm = gsap.matchMedia();
    mm.add('(min-width: 768px)', function () { travel(proof, -6); });
  }

  /* ------------------------------------------------------------------
     Below the hero
  ------------------------------------------------------------------ */
  function initBelow() {
    if (reduced || !window.ScrollTrigger) return;
    var ST = window.ScrollTrigger;

    /* service cards that are not in the first screen rise in on enter */
    svcCards.forEach(function (c) {
      if (c._inOpening) return;
      gsap.set(c, { autoAlpha: 0, y: 30 });
      ST.create({ trigger: c, start: 'top 96%', once: true, onEnter: function () { gsap.to(c, { autoAlpha: 1, y: 0, duration: 0.6, ease: easeOut }); } });
    });

    var workTitle = $('#work-title');
    ST.create({ trigger: workTitle, start: 'top 96%', once: true, onEnter: function () { M.revealLines(workTitle); } });

    var frames = $$('.work__row .frame');
    var desktop = window.matchMedia('(min-width: 768px)').matches;
    gsap.set(frames, { clipPath: 'inset(0% 100% 0% 0% round 16px)' });
    ST.create({
      trigger: '.work__row', start: 'top 97%', once: true,
      onEnter: function () {
        gsap.to(frames, { clipPath: 'inset(0% 0% 0% 0% round 16px)', duration: 0.8, stagger: 0.1, ease: easeInOut, clearProps: 'clipPath' });
      }
    });
    if (desktop) frames.forEach(function (f) { M.innerParallax(f); });

    var diag = $('.cta__diag');
    var fields = $$('.cta__form .field:not([hidden]), .cta__form .send');
    gsap.set(diag, { scaleX: 0, rotation: 45, transformOrigin: '0 50%' });
    gsap.set(fields, { autoAlpha: 0, y: 16 });
    ST.create({
      trigger: '#contact', start: 'top 97%', once: true,
      onEnter: function () {
        gsap.to(diag, { scaleX: 1, duration: 1.1, ease: easeInOut });
        gsap.to(fields, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.08, ease: easeOut, clearProps: 'transform,opacity,visibility' });
      }
    });
  }

  /* the optional textarea appears after the first field gets focus */
  if (form) {
    form.addEventListener('focusin', function once() {
      form.removeEventListener('focusin', once);
      var more = $('.field--more', form);
      if (!more || !more.hidden) return;
      more.hidden = false;
      if (!reduced) gsap.from(more, { autoAlpha: 0, y: 10, duration: 0.4, ease: easeOut, clearProps: 'transform,opacity,visibility' });
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });
  }

  /* ------------------------------------------------------------------
     Nav: detaches into a fixed glass bar after 80px. Scroll spy for the pill.
  ------------------------------------------------------------------ */
  var stuck = false;
  var spyLockUntil = 0;
  var spyLinks = $$('.nav__pill a[data-nav]');
  var spySections = ['home', 'services', 'work', 'contact'].map(function (id) { return document.getElementById(id); });
  function onScroll() {
    var y = window.pageYOffset;
    var want = y > 80;
    if (want !== stuck) {
      stuck = want;
      nav.classList.toggle('is-stuck', stuck);
      if (!reduced) gsap.fromTo(nav, { y: stuck ? -70 : -14, opacity: stuck ? 1 : 0 }, { y: 0, opacity: 1, duration: stuck ? 0.4 : 0.3, ease: easeOut, overwrite: true });
    }
    if (Date.now() < spyLockUntil) return;
    var active = 'home';
    var atEnd = y > 80 && window.innerHeight + y >= document.documentElement.scrollHeight - 4;
    spySections.forEach(function (s) {
      if (s && s.getBoundingClientRect().top <= window.innerHeight * 0.55) active = s.id;
    });
    if (atEnd) active = 'contact';
    setActive(active);
  }
  function setActive(active) {
    spyLinks.forEach(function (a) {
      var on = a.getAttribute('data-nav') === active;
      a.classList.toggle('is-on', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ------------------------------------------------------------------
     Nav actions, table 6.5: HOME top, WORK / SERVICES / CONTACT scroll,
     ZONING and ABOUT open drawers (handled by data-dialog-open).
  ------------------------------------------------------------------ */
  function scrollToSection(id, focusEl) {
    var target = id === 'home' ? 0 : '#' + id;
    M.scrollTo(target, id === 'home' ? 0 : -76);
    var el = focusEl || (id === 'home' ? null : document.getElementById(id));
    if (el) window.setTimeout(function () { el.focus({ preventScroll: true }); }, reduced ? 0 : 700);
  }
  function go(name) {
    if (D.current()) D.closeNow();
    /* the page is short, so a section can be on screen without reaching the top: mark the pill right away */
    setActive(name);
    spyLockUntil = Date.now() + 1400;
    if (name === 'contact') scrollToSection('contact', $('#f-name'));
    else scrollToSection(name);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-nav]') : null;
    if (t) {
      e.preventDefault();
      go(t.getAttribute('data-nav'));
      return;
    }
    var s = e.target.closest ? e.target.closest('[data-start]') : null;
    if (s) {
      e.preventDefault();
      var type = s.getAttribute('data-start');
      if (D.current()) D.closeNow();
      if (type && F) F.setProjectType(form, type);
      scrollToSection('contact', $('#f-name'));
    }
  });

  /* ------------------------------------------------------------------
     Drawers. NHADialog owns focus, Esc, hash and Back. This file owns the motion:
     slide in from the right 0.45s while the page dims and scales to 0.985.
  ------------------------------------------------------------------ */
  var gridBuilt = false;
  function buildGrid() {
    if (gridBuilt || !NHA) return;
    gridBuilt = true;
    var grid = $('[data-all-projects]');
    NHA.allPhotos.forEach(function (slug) {
      grid.appendChild(NHA.figure(slug, { sizes: '(max-width: 767px) 50vw, 300px' }));
    });
  }
  function showDrawer(el, ctx) {
    if (el.id === 'all-projects') buildGrid();
    gsap.killTweensOf(el);
    el.hidden = false;
    el.scrollTop = 0;
    scrim.hidden = false;
    if (lenis) lenis.stop();
    var dur = reduced ? 0 : 0.45;
    gsap.fromTo(el, { xPercent: 100 }, { xPercent: 0, duration: dur, ease: easeOut });
    if (!ctx.from) {
      gsap.killTweensOf([scrim, page]);
      gsap.to(scrim, { opacity: 1, duration: dur, ease: 'none' });
      gsap.to(page, { scale: 0.985, duration: dur, ease: easeOut });
    }
  }
  function hideDrawer(el, done, ctx) {
    gsap.killTweensOf(el);
    var dur = reduced ? 0 : 0.35;
    gsap.to(el, { xPercent: 100, duration: dur, ease: easeInOut, onComplete: done });
    if (!ctx.to) {
      if (lenis) lenis.start();
      gsap.killTweensOf([scrim, page]);
      gsap.to(scrim, { opacity: 0, duration: dur, ease: 'none', onComplete: function () { scrim.hidden = true; } });
      gsap.to(page, { scale: 1, duration: dur, ease: easeOut, clearProps: 'transform' });
    }
  }
  ['new-homes', 'additions', 'renovations', 'zoning', 'about', 'all-projects', 'menu'].forEach(function (id) {
    D.register(id, { show: showDrawer, hide: hideDrawer, inert: ['.page', '.nav'] });
  });
  scrim.addEventListener('click', function () { D.close(); });

  /* ------------------------------------------------------------------
     Opening, about 1.8s.
  ------------------------------------------------------------------ */
  var DASH = 2600;
  function whenReady(cb) {
    var done = false;
    function fire() { if (!done) { done = true; cb(); } }
    var waits = [];
    $$('.clip[data-slide="0"] img').forEach(function (img) {
      if (img.complete && img.naturalWidth) return;
      waits.push(new Promise(function (res) { img.addEventListener('load', res, { once: true }); img.addEventListener('error', res, { once: true }); }));
    });
    if (document.fonts && document.fonts.ready) waits.push(document.fonts.ready);
    Promise.all(waits).then(fire);
    window.setTimeout(fire, 1500);
  }

  function opening() {
    var svcIn = svcCards.filter(function (c) { return c.getBoundingClientRect().top < window.innerHeight; });
    svcIn.forEach(function (c) { c._inOpening = true; });
    var eyebrow = $('.eyebrow', lead);
    var sub = $('.lead__sub', lead);
    var btns = $('.lead__btns', lead);
    var cut0 = $('.par--cutout', cutClips[0]);
    var ticksBox = $('.ticks');

    /* starting frame: navy panel */
    var hide0 = 'polygon(0px 0px,0px 0px,0px 0px)';
    photoClips[0].style.clipPath = hide0;
    cutClips[0].style.clipPath = hide0;
    gsap.set(fillSvg, { autoAlpha: 0, y: 40 });
    gsap.set(lineText, { strokeDasharray: DASH, strokeDashoffset: DASH });
    gsap.set(nav, { autoAlpha: 0, y: -20 });
    gsap.set([eyebrow, sub, btns], { autoAlpha: 0, y: 16 });
    gsap.set(proofCards, { autoAlpha: 0, x: 40 });
    gsap.set(svcIn, { autoAlpha: 0, y: 30 });
    gsap.set(ticksBox, { autoAlpha: 0 });
    var split = M.revealLines(h1, { play: false });
    gsap.set(split.lines, { yPercent: 110 });
    root.classList.remove('is-preopen');

    var t0 = window.performance.now();
    var tl = gsap.timeline({
      onComplete: function () {
        state.openingMs = Math.round(window.performance.now() - t0);
        gsap.set(lineText, { clearProps: 'strokeDasharray,strokeDashoffset' });
        gsap.set([nav, eyebrow, sub, btns, ticksBox].concat(proofCards, svcIn), { clearProps: 'transform,opacity,visibility' });
        afterOpening();
      }
    });
    tl.add(wipeTo(0, { opening: true, duration: 0.9 }), 0);
    tl.to(fillSvg, { autoAlpha: 1, y: 0, duration: 0.7, ease: easeOut }, 0.4);
    tl.from(cut0, { scale: 1.06, duration: 1.1, ease: easeOut }, 0.4);
    tl.to(lineText, { strokeDashoffset: 0, duration: 0.8, ease: easeInOut }, 0.4);
    tl.to(nav, { autoAlpha: 1, y: 0, duration: 0.5, ease: easeOut }, 0.8);
    tl.to(eyebrow, { autoAlpha: 1, y: 0, duration: 0.5, ease: easeOut }, 0.8);
    if (split.lines.length) tl.to(split.lines, { yPercent: 0, duration: 0.9, stagger: 0.09, ease: easeOut, onComplete: split.revert }, 0.8);
    tl.to([sub, btns], { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08, ease: easeOut }, 1.0);
    tl.to(proofCards, { autoAlpha: 1, x: 0, duration: 0.6, stagger: 0.08, ease: easeOut }, 1.0);
    if (svcIn.length) tl.to(svcIn, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08, ease: easeOut }, 1.0);
    tl.to(ticksBox, { autoAlpha: 1, duration: 0.4, ease: 'none' }, 1.2);
  }

  function afterOpening() {
    loadSlides();
    startRotation();
  }

  /* ------------------------------------------------------------------
     Init
  ------------------------------------------------------------------ */
  buildSlides();
  lenis = M.smoothScroll();
  onScroll();

  if (reduced) {
    /* final frame, no motion: everything is already in place */
    root.classList.remove('is-preopen');
    setCurrent(0);
    setTicks(0);
    state.openingMs = 0;
    /* the other three homes are still requested after the first load, to keep it light */
    if (document.readyState === 'complete') loadSlides();
    else window.addEventListener('load', function () { window.setTimeout(loadSlides, 200); });
    D.start();
  } else {
    initParallax();
    whenReady(function () {
      if (M.once('d1-opening')) opening();
      initBelow();
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    });
    D.start();
  }
})();
