/* NHA three demos: shared motion helpers, window.NHAMotion. Handoff section 9.1.
   Needs gsap. ScrollTrigger and Lenis are optional and used when present.

   Design choice that matters for the demos:
   the pointer helpers write the CSS individual transform properties
   (translate, rotate, scale), never `transform`. GSAP owns `transform`.
   The two compose, so a layer can be in a GSAP timeline and follow the pointer at once.

   Reduced motion: every helper is a no-op that leaves the final state in place. */
(function () {
  'use strict';

  var gsap = window.gsap;
  var mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mqFine = window.matchMedia('(hover:hover) and (pointer:fine)');
  var LERP = 0.12;

  if (gsap && window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
  if (gsap && window.Flip) gsap.registerPlugin(window.Flip);

  /* ---------- cubic-bezier eases that match tokens.css ---------- */
  function bezier(x1, y1, x2, y2) {
    function a(a1, a2) { return 1 - 3 * a2 + 3 * a1; }
    function b(a1, a2) { return 3 * a2 - 6 * a1; }
    function c(a1) { return 3 * a1; }
    function calc(t, a1, a2) { return ((a(a1, a2) * t + b(a1, a2)) * t + c(a1)) * t; }
    function slope(t, a1, a2) { return 3 * a(a1, a2) * t * t + 2 * b(a1, a2) * t + c(a1); }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var t = x, i, s, d;
      for (i = 0; i < 8; i++) {
        s = slope(t, x1, x2);
        if (s === 0) break;
        d = calc(t, x1, x2) - x;
        t -= d / s;
      }
      return calc(t, y1, y2);
    };
  }
  var easeOut = bezier(0.22, 1, 0.36, 1);      /* --ease-out */
  var easeInOut = bezier(0.65, 0, 0.35, 1);    /* --ease-inout */

  /* ---------- one shared rAF loop for the pointer helpers ---------- */
  var followers = [];
  var rafId = 0;
  function tick() {
    rafId = 0;
    var alive = false, i;
    for (i = 0; i < followers.length; i++) {
      if (followers[i].step()) alive = true;
    }
    if (alive && !document.hidden) rafId = window.requestAnimationFrame(tick);
  }
  function wake() {
    if (!rafId && !document.hidden) rafId = window.requestAnimationFrame(tick);
  }
  function addFollower(f) { followers.push(f); wake(); }
  function removeFollower(f) {
    var i = followers.indexOf(f);
    if (i > -1) followers.splice(i, 1);
  }

  /* ---------- idle loops pause when the tab is hidden ---------- */
  var loops = [];
  document.addEventListener('visibilitychange', function () {
    var i;
    for (i = 0; i < loops.length; i++) {
      if (document.hidden) loops[i].pause();
      else if (!loops[i]._nhaHeld) loops[i].resume();
    }
    if (!document.hidden) wake();
  });

  function toArray(x) {
    if (!x) return [];
    if (typeof x === 'string') return Array.prototype.slice.call(document.querySelectorAll(x));
    if (x.nodeType) return [x];
    return Array.prototype.slice.call(x);
  }

  var api = {
    easeOut: easeOut,
    easeInOut: easeInOut,
    bezier: bezier,

    /* live flags */
    get reduced() { return mqReduced.matches; },
    get fine() { return mqFine.matches; },

    /* pointerParallax(root, layers, opts)
       layers: [{ el: Element|selector, depth: px at the root's edges, depthY: optional, vertical depth if different }]
       Positive depth moves with the pointer, negative against it.
       Runs only on fine pointers, only while root is on screen.
       Returns { setFactor(f), kill() }. setFactor(0.5) halves the depth (used behind open cards). */
    pointerParallax: function (root, layers, opts) {
      opts = opts || {};
      var noop = { setFactor: function () {}, kill: function () {}, active: false };
      root = typeof root === 'string' ? document.querySelector(root) : root;
      if (!root || mqReduced.matches || !mqFine.matches) return noop;

      var items = [];
      layers.forEach(function (l) {
        toArray(l.el).forEach(function (el) { items.push({ el: el, depth: l.depth, depthY: l.depthY === undefined ? l.depth : l.depthY }); });
      });
      var tx = 0, ty = 0, cx = 0, cy = 0, factor = 1, cf = 1, onScreen = true, dead = false;

      function onMove(e) {
        var r = root.getBoundingClientRect();
        if (!r.width || !r.height) return;
        tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
        ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
        wake();
      }
      function onLeave() { tx = 0; ty = 0; wake(); }
      var target = opts.listenOn || window;
      target.addEventListener('pointermove', onMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);

      var io = null;
      if ('IntersectionObserver' in window) {
        io = new IntersectionObserver(function (en) {
          onScreen = en[0].isIntersecting;
          if (onScreen) wake();
        });
        io.observe(root);
      }

      var follower = {
        step: function () {
          if (dead || !onScreen) return false;
          cx += (tx - cx) * LERP;
          cy += (ty - cy) * LERP;
          cf += (factor - cf) * LERP;
          var i, it;
          for (i = 0; i < items.length; i++) {
            it = items[i];
            it.el.style.translate = (cx * it.depth * cf).toFixed(2) + 'px ' + (cy * it.depthY * cf).toFixed(2) + 'px';
          }
          return Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001 || Math.abs(factor - cf) > 0.001;
        }
      };
      addFollower(follower);

      return {
        active: true,
        setFactor: function (f) { factor = f; wake(); },
        kill: function () {
          dead = true;
          removeFollower(follower);
          target.removeEventListener('pointermove', onMove);
          document.documentElement.removeEventListener('pointerleave', onLeave);
          if (io) io.disconnect();
          items.forEach(function (it) { it.el.style.translate = ''; });
        }
      };
    },

    /* tilt(el, maxDeg, opts)
       3D tilt toward the pointer with a glare that follows.
       The parent needs `perspective` in CSS. The element needs position:relative (or absolute) for the glare.
       opts.lift: px the element rises while hovered (default 0).
       opts.glare: false to skip the glare.
       Returns { reset(), kill(), enable(bool) }. */
    tilt: function (el, maxDeg, opts) {
      opts = opts || {};
      var noop = { reset: function () {}, kill: function () {}, enable: function () {} };
      el = typeof el === 'string' ? document.querySelector(el) : el;
      if (!el || mqReduced.matches || !mqFine.matches) return noop;
      maxDeg = maxDeg || 4;
      var lift = opts.lift || 0;
      var tx = 0, ty = 0, cx = 0, cy = 0, tl = 0, cl = 0, enabled = true, dead = false;
      var glare = null;
      if (opts.glare !== false) {
        glare = document.createElement('span');
        glare.className = 'tilt-glare';
        glare.setAttribute('aria-hidden', 'true');
        el.appendChild(glare);
      }
      el.style.transformStyle = 'preserve-3d';

      function onMove(e) {
        if (!enabled) return;
        var r = el.getBoundingClientRect();
        tx = ((e.clientX - r.left) / r.width) * 2 - 1;
        ty = ((e.clientY - r.top) / r.height) * 2 - 1;
        tl = lift;
        el.classList.add('is-tilting');
        if (glare) {
          el.style.setProperty('--gx', (((tx + 1) / 2) * 100).toFixed(1) + '%');
          el.style.setProperty('--gy', (((ty + 1) / 2) * 100).toFixed(1) + '%');
        }
        wake();
      }
      function onLeave() { tx = 0; ty = 0; tl = 0; el.classList.remove('is-tilting'); wake(); }
      el.addEventListener('pointermove', onMove, { passive: true });
      el.addEventListener('pointerleave', onLeave);

      var follower = {
        step: function () {
          if (dead) return false;
          cx += (tx - cx) * LERP;
          cy += (ty - cy) * LERP;
          cl += (tl - cl) * LERP;
          var mag = Math.sqrt(cx * cx + cy * cy);
          var moving = Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001 || Math.abs(tl - cl) > 0.01;
          if (mag < 0.002 && !moving) {
            el.style.rotate = '';
            if (lift) el.style.translate = '';
            return false;
          }
          /* axis-angle: rotateX(-y) + rotateY(x) for small angles */
          el.style.rotate = (-cy).toFixed(4) + ' ' + cx.toFixed(4) + ' 0 ' + (Math.min(1, mag) * maxDeg).toFixed(3) + 'deg';
          if (lift) el.style.translate = '0 ' + (-cl).toFixed(2) + 'px';
          return moving;
        }
      };
      addFollower(follower);

      return {
        reset: function () { tx = 0; ty = 0; cx = 0; cy = 0; tl = 0; cl = 0; el.style.rotate = ''; if (lift) el.style.translate = ''; el.classList.remove('is-tilting'); },
        enable: function (on) { enabled = on !== false; if (!enabled) onLeave(); },
        kill: function () {
          dead = true;
          removeFollower(follower);
          el.removeEventListener('pointermove', onMove);
          el.removeEventListener('pointerleave', onLeave);
          el.style.rotate = '';
          if (lift) el.style.translate = '';
          if (glare && glare.parentNode) glare.parentNode.removeChild(glare);
        }
      };
    },

    /* innerParallax(frame, opts)
       The image inside a frame is scaled up and drifts.
       opts.mode: 'scroll' (ScrollTrigger scrub, default) or 'pointer'.
       opts.scale: default 1.15. opts.shift: px of travel in pointer mode (default 12).
       opts.img: selector inside the frame (default 'img').
       The frame needs overflow:hidden in CSS. Returns { kill() }. */
    innerParallax: function (frame, opts) {
      opts = opts || {};
      var noop = { kill: function () {} };
      frame = typeof frame === 'string' ? document.querySelector(frame) : frame;
      if (!frame || mqReduced.matches || !gsap) return noop;
      var img = frame.querySelector(opts.img || 'img');
      if (!img) return noop;
      var scale = opts.scale || 1.15;

      if (opts.mode === 'pointer') {
        if (!mqFine.matches) return noop;
        var shift = opts.shift || 12;
        img.style.scale = String(scale);
        var c = api.pointerParallax(opts.root || frame, [{ el: img, depth: -shift }], { listenOn: opts.listenOn });
        return { kill: function () { c.kill(); img.style.scale = ''; } };
      }

      if (!window.ScrollTrigger) return noop;
      var travel = ((scale - 1) / 2) * 100 * 0.9;
      var tw = gsap.fromTo(img, { yPercent: -travel, scale: scale }, {
        yPercent: travel, scale: scale, ease: 'none',
        scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true }
      });
      return { kill: function () { if (tw.scrollTrigger) tw.scrollTrigger.kill(); tw.kill(); gsap.set(img, { clearProps: 'transform' }); } };
    },

    /* revealLines(el, opts)
       Splits a heading into its rendered lines and raises each from a mask.
       opts.play === false returns the line elements without animating, for use in your own timeline.
       opts.duration (0.9), opts.stagger (0.09), opts.delay (0).
       The original markup is restored when the tween completes, so the text reflows normally on resize.
       Returns { lines: [el...], tween, revert() }. Screen readers get the sentence via aria-label. */
    revealLines: function (el, opts) {
      opts = opts || {};
      el = typeof el === 'string' ? document.querySelector(el) : el;
      var empty = { lines: [], tween: null, revert: function () {} };
      if (!el || mqReduced.matches || !gsap) return empty;

      var original = el.innerHTML;
      var text = el.textContent.replace(/\s+/g, ' ').trim();
      var hadLabel = el.hasAttribute('aria-label');
      var words = text.split(' ');
      el.innerHTML = '';
      var spans = words.map(function (w, i) {
        var s = document.createElement('span');
        s.style.display = 'inline-block';
        s.textContent = w;
        el.appendChild(s);
        if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
        return s;
      });
      var rows = [], lastTop = null;
      spans.forEach(function (s) {
        var top = Math.round(s.getBoundingClientRect().top);
        if (lastTop === null || Math.abs(top - lastTop) > 4) { rows.push([]); lastTop = top; }
        rows[rows.length - 1].push(s.textContent);
      });
      el.innerHTML = '';
      if (!hadLabel) el.setAttribute('aria-label', text);
      var lines = rows.map(function (r) {
        var mask = document.createElement('span');
        mask.className = 'line-mask';
        mask.setAttribute('aria-hidden', 'true');
        var line = document.createElement('span');
        line.className = 'line';
        line.textContent = r.join(' ');
        mask.appendChild(line);
        el.appendChild(mask);
        return line;
      });
      var reverted = false;
      function revert() {
        if (reverted) return;
        reverted = true;
        el.innerHTML = original;
        if (!hadLabel) el.removeAttribute('aria-label');
      }
      var tween = null;
      if (opts.play !== false) {
        tween = gsap.from(lines, {
          yPercent: 110, duration: opts.duration || 0.9, stagger: opts.stagger || 0.09,
          delay: opts.delay || 0, ease: easeOut, onComplete: revert
        });
      }
      return { lines: lines, tween: tween, revert: revert };
    },

    /* drawPath(path, duration, opts)
       stroke-dashoffset draw for a solid SVG path, line, polyline or circle.
       Returns the tween (or null under reduced motion, where the path just shows). */
    drawPath: function (path, duration, opts) {
      opts = opts || {};
      path = typeof path === 'string' ? document.querySelector(path) : path;
      if (!path || !gsap || !path.getTotalLength) return null;
      if (mqReduced.matches) return null;
      var len = path.getTotalLength();
      gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
      return gsap.to(path, {
        strokeDashoffset: 0, duration: duration || 0.8, delay: opts.delay || 0,
        ease: opts.ease || easeInOut,
        onComplete: function () { if (opts.keepDash !== true) gsap.set(path, { clearProps: 'strokeDasharray,strokeDashoffset' }); }
      });
    },

    /* once(key): true the first time it is asked for a key in this page view, then false. Memory only. */
    once: (function () {
      var seen = {};
      return function (key) {
        if (seen[key]) return false;
        seen[key] = true;
        return true;
      };
    })(),

    /* loop(tweenOrTimeline): register an idle loop so it pauses while the tab is hidden.
       Under reduced motion the loop is killed and null is returned. */
    loop: function (tl) {
      if (!tl) return null;
      if (mqReduced.matches) { tl.kill(); return null; }
      loops.push(tl);
      if (document.hidden) tl.pause();
      return tl;
    },
    /* hold(tl, true) pauses a registered loop for your own reasons (hover, off screen) and keeps it paused across tab switches. */
    hold: function (tl, held) {
      if (!tl) return;
      tl._nhaHeld = !!held;
      if (held) tl.pause();
      else if (!document.hidden) tl.resume();
    },

    /* smoothScroll(): Lenis, wired to ScrollTrigger. Demo 1 and the landing page only. Returns the Lenis instance or null. */
    smoothScroll: function (opts) {
      if (mqReduced.matches || !window.Lenis || !gsap) return null;
      var lenis = new window.Lenis(Object.assign({ lerp: 0.1, anchors: false }, opts || {}));
      if (window.ScrollTrigger) lenis.on('scroll', window.ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
      api.lenis = lenis;
      return lenis;
    },

    /* scrollTo(target): smooth when Lenis is running, instant under reduced motion, native smooth otherwise. */
    scrollTo: function (target, offset) {
      var el = typeof target === 'string' ? document.querySelector(target) : target;
      if (target !== 0 && !el) return;
      if (api.lenis) { api.lenis.scrollTo(target === 0 ? 0 : el, { offset: offset || 0 }); return; }
      var y = target === 0 ? 0 : el.getBoundingClientRect().top + window.pageYOffset + (offset || 0);
      window.scrollTo({ top: y, behavior: mqReduced.matches ? 'auto' : 'smooth' });
    },

    lenis: null
  };

  window.NHAMotion = api;
})();
