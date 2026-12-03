/* NHA three demos: landing page motion. Handoff section 7.3.
   Reduced motion: everything is visible at once, no tilt, no drift. */
(function () {
  'use strict';
  var M = window.NHAMotion;
  var gsap = window.gsap;
  var root = document.documentElement;

  function ready() { root.classList.add('is-ready'); }
  if (!M || !gsap || M.reduced) { ready(); return; }

  function start() {
    var h1 = document.querySelector('.intro h1');
    var cards = gsap.utils.toArray('.opt');
    ready();

    M.smoothScroll();

    /* intro: the diagonal draws once, the H1 lines rise out of a mask */
    var split = M.revealLines(h1, { play: false });
    var tl = gsap.timeline();
    tl.fromTo('.intro__diag', { scaleX: 0 }, { scaleX: 1, duration: 1.1, ease: M.easeInOut }, 0);
    if (split.lines.length) {
      tl.from(split.lines, { yPercent: 110, duration: 0.9, stagger: 0.09, ease: M.easeOut, onComplete: split.revert }, 0.1);
    }
    tl.from('.intro__lede, .intro__note', { y: 24, opacity: 0, duration: 0.7, stagger: 0.09, ease: M.easeOut }, 0.45);

    /* cards rise 40px and fade in as they enter */
    gsap.set(cards, { y: 40, opacity: 0 });
    window.ScrollTrigger.batch(cards, {
      start: 'top 90%',
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, { y: 0, opacity: 1, duration: 0.8, stagger: 0.1, ease: M.easeOut, overwrite: true });
      }
    });

    cards.forEach(function (card) {
      var frame = card.querySelector('.opt__shot');
      var img = frame.querySelector('img');
      /* the preview is scaled past its frame and drifts slower than the page */
      gsap.fromTo(img, { yPercent: -1 }, {
        yPercent: 1, ease: 'none',
        scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true }
      });
      /* pointer: the card tilts toward the cursor, the preview shifts the other way */
      M.tilt(card, 4);
      M.pointerParallax(card, [{ el: img, depth: -10, depthY: -4 }]);
    });

    /* the ask */
    gsap.from('.ask__inner > *', {
      y: 24, opacity: 0, duration: 0.7, stagger: 0.1, ease: M.easeOut,
      scrollTrigger: { trigger: '.ask', start: 'top 88%', once: true }
    });
  }

  /* measure the H1 lines with the real font when it arrives quickly, never wait long */
  var started = false;
  function go() { if (!started) { started = true; start(); } }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(go);
    window.setTimeout(go, 500);
  } else {
    go();
  }
})();
