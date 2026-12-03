/* Demo 3 · BOARD READY
   Signature move: tiles open in place (GSAP Flip).
   Motion spec: handoff section 9.4. Shared helpers: ../_shared/js/motion.js, dialog.js, form.js.

   Modes
   - board: 1024px and up. 12 x 6 board, pointer depth, tiles open over columns 1 to 8.
   - stack: under 1024px. Tiles reveal on scroll, open tiles become full-screen sheets. */
(function () {
  'use strict';

  var root = document.documentElement;
  var gsap = window.gsap;
  var Flip = window.Flip;
  var M = window.NHAMotion;
  var D = window.NHADialog;
  var F = window.NHAForm;
  var NHA = window.NHA;

  function unveil() { root.classList.remove('is-loading'); }
  if (!gsap || !M || !D || !Flip) { unveil(); return; }

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  var board = $('#board');
  var hero = $('.tile--hero');
  var boardnav = $('.boardnav');
  var bar = $('#bar');
  var formTile = $('.tile--form');
  var form = $('form', formTile);
  var callbar = $('.callbar');
  var tiles = $$('.board > .tile');
  var mqBoard = window.matchMedia('(min-width:1024px)');
  var boardAtLoad = mqBoard.matches;

  var PANELS = ['new-homes', 'additions', 'renovations', 'zoning', 'work', 'about'];
  var NAV_FOR = { 'new-homes': 'services', additions: 'services', renovations: 'services', zoning: 'zoning', work: 'work', about: 'about' };
  var NAV_TARGET = { work: 'work', services: 'new-homes', zoning: 'zoning', about: 'about' };
  /* tiles that sit under an open panel in board mode (columns 1 to 8) */
  var COVERED = ['.tile--hero', '.tile--svc', '.tile--work'];
  var BOARD_INERT = COVERED;
  var STACK_INERT = ['.board > .tile', '.boardnav', '.site-footer'];
  var OPEN_DUR = 0.45;

  var opening = null;
  var tilts = [];
  var heroOff = false;

  /* ------------------------------------------------------------------
     nav: what each item does (handoff table 6.5)
     HOME closes any open tile. WORK, SERVICES, ZONING, ABOUT open their tile.
     CONTACT puts the cursor in the form.
  ------------------------------------------------------------------ */
  function setNavCurrent(key) {
    $$('.pill a, .bar__nav a').forEach(function (a) {
      if (a.getAttribute('data-nav') !== key) { a.removeAttribute('aria-current'); return; }
      a.setAttribute('aria-current', 'true');
      /* keep the current item in view inside its scroller without moving the page */
      var list = a.closest('ul');
      if (list && list.scrollWidth > list.clientWidth) {
        var ar = a.getBoundingClientRect(), lr = list.getBoundingClientRect();
        if (ar.left < lr.left || ar.right > lr.right) list.scrollLeft += ar.left - lr.left - (lr.width - ar.width) / 2;
      }
    });
  }

  function goToForm(type) {
    if (D.current()) D.closeNow();
    if (type) F.setProjectType(form, type);
    expandForm();
    var target = form.getAttribute('data-state') === 'sent' ? $('[data-form-status]', form) : $('[name="name"]', form);
    var r = formTile.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) {
      formTile.scrollIntoView({ block: 'center', behavior: M.reduced ? 'auto' : 'smooth' });
    }
    if (target) target.focus({ preventScroll: true });
    if (!M.reduced) {
      var orangeRgb = window.getComputedStyle(document.documentElement).getPropertyValue('--orange-rgb').trim() || '221,110,0';
      gsap.fromTo(formTile, { boxShadow: '0 0 0 0 rgba(' + orangeRgb + ',.9)' }, { boxShadow: '0 0 0 10px rgba(' + orangeRgb + ',0)', duration: 0.7, ease: 'power2.out', clearProps: 'boxShadow' });
    }
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-nav]') : null;
    if (a) {
      var key = a.getAttribute('data-nav');
      e.preventDefault();
      if (key === 'home') {
        if (D.current()) D.close();
        M.scrollTo(0);
      } else if (key === 'contact') {
        goToForm(null);
      } else if (NAV_TARGET[key]) {
        D.open(NAV_TARGET[key], a);
      }
      return;
    }
    var start = e.target.closest ? e.target.closest('[data-start]') : null;
    if (start) {
      e.preventDefault();
      goToForm(start.getAttribute('data-start') || null);
    }
  });

  /* ------------------------------------------------------------------
     form tile
  ------------------------------------------------------------------ */
  function expandForm() { formTile.classList.add('is-expanded'); }
  formTile.addEventListener('focusin', function (e) {
    /* the form stays usable while a tile is open: stepping into it puts the open tile away */
    if (D.current() && mqBoard.matches) D.closeNow();
    if (e.target.matches && e.target.matches('.field input, .field textarea')) expandForm();
  });

  /* ------------------------------------------------------------------
     slim sticky bar: slides down once the hero tile has left the screen,
     and stays up while a sheet is open in stack mode so the nav is always there
  ------------------------------------------------------------------ */
  function updateBar() {
    var on = heroOff || (!mqBoard.matches && !!D.current());
    bar.classList.toggle('is-visible', on);
    if (on) bar.removeAttribute('inert'); else bar.setAttribute('inert', '');
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      heroOff = !en[0].isIntersecting;
      updateBar();
    }, { threshold: 0 }).observe(hero);
  }

  /* ------------------------------------------------------------------
     tiles open in place
  ------------------------------------------------------------------ */
  function riseItems(el) { return $$('[data-rise]', el); }

  function pickOrigin(id, trigger) {
    var t = trigger && trigger.closest ? trigger.closest('.tile[data-flip-id]') : null;
    return t || $('.tile[data-origin="' + id + '"]', board);
  }

  function isCovered(tile) {
    if (!mqBoard.matches) return true;
    return COVERED.some(function (sel) { return tile.matches(sel); });
  }

  function setCovered(on, instant) {
    if (!mqBoard.matches && on) return;
    var els = $$(COVERED.join(','), board);
    gsap.killTweensOf(els, 'opacity,scale');
    if (instant) {
      if (on) gsap.set(els, { opacity: 0 });
      else gsap.set(els, { clearProps: 'opacity,scale' });
      return;
    }
    if (on) gsap.to(els, { opacity: 0, scale: 0.98, duration: 0.3, ease: 'power2.out' });
    else gsap.to(els, { opacity: 1, scale: 1, duration: 0.35, delay: 0.12, ease: 'power2.out', clearProps: 'opacity,scale' });
  }

  function resetPanel(el) {
    var items = riseItems(el);
    gsap.killTweensOf(el);
    gsap.killTweensOf(items);
    gsap.set(el, { clearProps: 'transform,opacity' });
    gsap.set(items, { clearProps: 'transform,opacity' });
  }

  function rise(el, delay) {
    gsap.fromTo(riseItems(el), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.06, delay: delay, ease: M.easeOut, clearProps: 'transform,opacity' });
  }

  function buildWorkGrid() {
    var grid = $('#workgrid');
    if (!grid || grid.childElementCount || !NHA) return;
    NHA.allPhotos.forEach(function (slug, i) {
      grid.appendChild(NHA.figure(slug, { sizes: i === 0 ? '(max-width: 767px) 100vw, 480px' : '(max-width: 767px) 50vw, 240px' }));
    });
  }

  var panelOpts = {};

  function showPanel(el, ctx) {
    var id = el.id;
    var boardMode = mqBoard.matches;
    panelOpts[id].inert = boardMode ? BOARD_INERT : STACK_INERT;
    if (opening && opening.progress() < 1) opening.progress(1);
    if (id === 'work') buildWorkGrid();

    /* anything left over from an interrupted close */
    PANELS.forEach(function (pid) {
      var p = document.getElementById(pid);
      if (p !== el && pid !== ctx.from && !p.hidden) { resetPanel(p); p.hidden = true; p.classList.remove('is-top'); }
    });

    var origin = pickOrigin(id, ctx.trigger);
    el._origin = origin;
    resetPanel(el);
    el.hidden = false;
    el.scrollTop = 0;
    $$('.panel.is-top', board).forEach(function (p) { p.classList.remove('is-top'); });
    el.classList.add('is-top');
    board.classList.add('is-open');
    setNavCurrent(NAV_FOR[id]);
    updateBar();
    if (boardMode && window.pageYOffset > 0) M.scrollTo(0);

    if (M.reduced) { setCovered(true, true); return; }

    /* replacing an open tile whose own tile is hidden under it: swap in place */
    if (ctx.from && isCovered(origin)) {
      gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.22, ease: 'power1.out', clearProps: 'opacity' });
      rise(el, 0.1);
      return;
    }

    tilts.forEach(function (t) { t.reset(); });
    var state = Flip.getState(origin);
    el.setAttribute('data-flip-id', origin.getAttribute('data-flip-id'));
    Flip.from(state, { targets: el, duration: OPEN_DUR, ease: 'power3.inOut', scale: true });
    gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.14, ease: 'none' });
    gsap.set(riseItems(el), { opacity: 0 });
    setCovered(true);
    rise(el, 0.25);
  }

  function hidePanel(el, done, ctx) {
    var items = riseItems(el);
    gsap.killTweensOf(el);
    gsap.killTweensOf(items);
    function finish() {
      done();
      gsap.set(el, { clearProps: 'transform,opacity' });
      gsap.set(items, { clearProps: 'transform,opacity' });
      el.classList.remove('is-top');
    }

    if (ctx.to) {
      /* another tile is taking over: stay underneath, then leave */
      el.classList.remove('is-top');
      if (M.reduced) { finish(); return; }
      gsap.to(el, { opacity: 0, duration: 0.2, delay: OPEN_DUR - 0.1, ease: 'none', onComplete: finish });
      return;
    }

    board.classList.remove('is-open');
    setNavCurrent('home');
    updateBar();
    if (M.reduced) { setCovered(false, true); finish(); return; }

    setCovered(false);
    gsap.to(items, { opacity: 0, duration: 0.12, ease: 'none' });
    var origin = el._origin || pickOrigin(el.id, null);
    tilts.forEach(function (t) { t.reset(); });
    Flip.fit(el, origin, { scale: true, duration: OPEN_DUR, ease: 'power3.inOut', onComplete: finish });
    gsap.to(el, { opacity: 0, duration: 0.14, delay: OPEN_DUR - 0.14, ease: 'none' });
  }

  PANELS.forEach(function (id) {
    panelOpts[id] = { show: showPanel, hide: hidePanel, inert: BOARD_INERT };
    D.register(id, panelOpts[id]);
  });

  /* ------------------------------------------------------------------
     service tiles: how far the name sits below the hidden one-liner
  ------------------------------------------------------------------ */
  function measureNames() {
    $$('.tile--svc').forEach(function (t) {
      var name = $('.svc__name', t);
      if (name) t.style.setProperty('--name-h', name.offsetHeight + 'px');
    });
  }
  measureNames();
  window.addEventListener('resize', measureNames);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureNames);

  /* ------------------------------------------------------------------
     work tiles: each cross fades through three photos with a diagonal wipe
  ------------------------------------------------------------------ */
  function setupCycle(tile, offset) {
    if (M.reduced || !NHA) return;
    var media = $('.tile__media', tile);
    var first = $('img', media);
    var slugs = (tile.getAttribute('data-cycle') || '').split(',');
    var label = $('.label--place', tile);
    var imgs = [first];
    slugs.slice(1).forEach(function (slug) {
      var p = NHA.photos[slug];
      if (!p) return;
      var img = document.createElement('img');
      img.src = p.srcMid;
      img.srcset = p.srcSmall + ' 400w, ' + p.srcMid + ' 800w';
      img.sizes = first.sizes;
      img.alt = '';
      img.width = p.w;
      img.height = p.h;
      img.decoding = 'async';
      img.setAttribute('aria-hidden', 'true');
      gsap.set(img, { autoAlpha: 0 });
      media.appendChild(img);
      imgs.push(img);
    });
    if (imgs.length < 2) return;

    var cur = 0;
    var proxy = { p: 0 };
    function wipeTo(next) {
      var img = imgs[next];
      var r = tile.getBoundingClientRect();
      var span = r.width + r.height + 4;
      imgs.forEach(function (im, i) { im.style.zIndex = i === next ? 2 : (i === cur ? 1 : 0); });
      gsap.set(img, { autoAlpha: 1 });
      proxy.p = 0;
      gsap.to(proxy, {
        p: 1, duration: 0.9, ease: M.easeInOut,
        onUpdate: function () {
          var d = (proxy.p * span).toFixed(1);
          img.style.clipPath = 'polygon(0 0, ' + d + 'px 0, 0 ' + d + 'px)';
        },
        onComplete: function () {
          img.style.clipPath = '';
          imgs.forEach(function (im, i) { if (i !== next) gsap.set(im, { autoAlpha: 0 }); });
          cur = next;
        }
      });
      if (label) {
        var on = slugs[next].indexOf('bergenfield') === 0;
        window.setTimeout(function () { label.classList.toggle('is-off', !on); }, 380);
      }
    }
    var tl = gsap.timeline({ repeat: -1, delay: offset });
    tl.to({}, { duration: 5 });
    tl.call(function () { wipeTo((cur + 1) % imgs.length); });
    M.loop(tl);
  }

  /* ------------------------------------------------------------------
     idle loops (all pause when the tab is hidden, none run under reduced motion)
  ------------------------------------------------------------------ */
  function startIdle() {
    if (M.reduced) return;
    M.loop(gsap.fromTo($('.hero__media img'), { scale: 1 }, { scale: 1.08, duration: 14, ease: 'sine.inOut', repeat: -1, yoyo: true }));

    var sheen = $('.sheen');
    if (sheen) {
      gsap.set(sheen, { opacity: 1, xPercent: -160 });
      M.loop(gsap.to(sheen, { xPercent: 420, duration: 1.3, ease: 'power1.inOut', repeat: -1, repeatDelay: 6.7, delay: 2.5 }));
    }

    var places = $$('.areas__list li');
    if (places.length) {
      gsap.set(places, { opacity: 0.7 });
      var tl = gsap.timeline({ repeat: -1 });
      places.forEach(function (li) {
        tl.to(li, { opacity: 1, duration: 0.45, ease: 'power1.out' })
          .to(li, { opacity: 0.7, duration: 0.45, ease: 'power1.in' }, '+=1.1');
      });
      M.loop(tl);
    }

    $$('.tile--work').forEach(function (t, i) { setupCycle(t, i * 2.5); });
  }

  /* ------------------------------------------------------------------
     pointer depth (board mode, fine pointers)
  ------------------------------------------------------------------ */
  function startPointer() {
    if (M.reduced || !M.fine || !boardAtLoad) return;
    tiles.forEach(function (t) {
      /* the form tile stays flat: a moving surface under text fields gets in the way of typing */
      if (t === formTile) return;
      tilts.push(M.tilt(t, t === hero ? 2 : 4, { lift: 4 }));
    });
    /* three depths in the hero: photo 8, small line 14, giant word 20.
       The two text layers measure the pointer against .hero__probe (see demo.css). */
    M.pointerParallax(hero, [{ el: '.hero__media', depth: -8 }]);
    M.pointerParallax($('.hero__probe'), [
      { el: '.hero__small', depth: 14 },
      { el: '.hero__giant', depth: 20 }
    ]);
    $$('.tile--work').forEach(function (t) {
      M.innerParallax(t, { mode: 'pointer', img: '.tile__media', scale: 1.12, shift: 12 });
    });
    M.pointerParallax($('.tile--noah'), [{ el: '.noah__cap', depth: 6 }]);

    function sync() { tilts.forEach(function (t) { t.enable(mqBoard.matches); if (!mqBoard.matches) t.reset(); }); }
    if (mqBoard.addEventListener) mqBoard.addEventListener('change', sync);
  }

  /* ------------------------------------------------------------------
     stack mode: tiles reveal on scroll, photos drift inside their frames
  ------------------------------------------------------------------ */
  function startScroll() {
    if (M.reduced || boardAtLoad || !window.ScrollTrigger) return;
    tiles.forEach(function (t) {
      if (t === hero) return;
      gsap.from(t, {
        y: 30, opacity: 0, duration: 0.6, ease: M.easeOut, clearProps: 'transform,opacity',
        scrollTrigger: { trigger: t, start: 'top 96%', once: true }
      });
    });
    $$('.tile--work').forEach(function (t) { M.innerParallax(t, { img: '.tile__media', scale: 1.15 }); });
    M.innerParallax(hero, { img: '.hero__media', scale: 1.1 });
  }

  /* ------------------------------------------------------------------
     opening, about 1.4s
  ------------------------------------------------------------------ */
  function afterOpening() {
    startIdle();
    startPointer();
    D.start();
  }

  function playOpening() {
    if (M.reduced || !M.once('board-opening')) {
      unveil();
      afterOpening();
      return;
    }
    var giant = $('.hero__giant');
    var dot = $('.hero__dot');
    var count = $('[data-count]');
    var deal;
    if (boardAtLoad) {
      /* reading order: top to bottom, then left to right */
      deal = tiles.slice().sort(function (a, b) {
        var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        return Math.abs(ra.top - rb.top) > 6 ? ra.top - rb.top : ra.left - rb.left;
      });
    } else {
      deal = [hero];
    }

    opening = gsap.timeline({ onComplete: afterOpening });
    opening.from(deal, { scale: 0.92, y: 24, opacity: 0, duration: 0.6, ease: M.easeOut, stagger: 0.06, clearProps: 'transform,opacity' }, 0);
    opening.from(boardnav, { y: -14, opacity: 0, duration: 0.5, ease: M.easeOut, clearProps: 'transform,opacity' }, 0.12);
    opening.from(giant, { yPercent: 108, duration: 0.7, ease: M.easeOut, clearProps: 'transform' }, 0.3);
    opening.from($('.hero__small'), { y: 16, opacity: 0, duration: 0.5, ease: M.easeOut, clearProps: 'transform,opacity' }, 0.5);
    /* the orange period drops in and lands with one small bounce */
    opening.fromTo(dot, { y: -60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.26, ease: 'power2.in' }, 0.88)
      .to(dot, { y: -9, duration: 0.11, ease: 'power1.out' }, 1.14)
      .to(dot, { y: 0, duration: 0.13, ease: 'power1.in', clearProps: 'transform,opacity' }, 1.25);
    if (count) {
      var target = parseInt(count.getAttribute('data-count'), 10) || 15;
      var c = { v: 0 };
      count.textContent = '0';
      opening.to(c, { v: target, duration: 0.9, ease: 'power1.out', onUpdate: function () { count.textContent = String(Math.round(c.v)); } }, 0.3);
    }
    if (!boardAtLoad && callbar) {
      gsap.from(callbar, { yPercent: 100, duration: 0.5, delay: 1, ease: M.easeOut, clearProps: 'transform' });
    }
    unveil();
    startScroll();
    window.__boardOpening = opening;   /* REVIEW SCAFFOLDING: read by the QA timing check, remove with the other data-demo-scaffold items */
  }

  playOpening();
})();
