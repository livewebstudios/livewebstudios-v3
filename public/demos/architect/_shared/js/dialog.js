/* NHA three demos: dialog manager, window.NHADialog. Handoff section 6.5.
   Every open state (drawer, card, tile) is a real dialog:
   role="dialog", labelled, focus moves in, focus is trapped, Esc closes,
   focus returns to the trigger, and each one has a hash so it can be linked
   and the Back button closes it.

   This file owns behavior only. Each demo owns how its dialogs look and move,
   through the show and hide hooks.

   Markup the manager expects:
     <div id="zoning" role="dialog" aria-modal="true" aria-labelledby="zoning-title" hidden> ... </div>
   Triggers anywhere on the page:
     <a href="#zoning" data-dialog-open="zoning">...</a>   or   NHADialog.open('zoning', triggerEl)
   Close buttons inside a dialog:
     <button type="button" data-dialog-close>...</button>

   NHADialog.register(id, {
     show: function (el, ctx) {},        // ctx = { trigger, from }  from = id of the dialog being replaced, or null. Unhide and animate in.
     hide: function (el, done, ctx) {},  // ctx = { to }  to = id of the dialog replacing it, or null. Animate out, then call done().
     focus: 'selector',                  // first element to focus. Default: the dialog itself.
     inert: [elements or selectors]      // made inert while this dialog is open
   });
   NHADialog.start();                    // call once after registering: opens the dialog named in the URL hash, if any
*/
(function () {
  'use strict';

  var registry = {};
  var current = null;      // id
  var lastTrigger = null;
  var inerted = [];
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

  function hashId() {
    return decodeURIComponent((window.location.hash || '').replace(/^#/, ''));
  }

  function focusables(el) {
    return Array.prototype.filter.call(el.querySelectorAll(FOCUSABLE), function (n) {
      if (n.closest('[hidden]') || n.closest('[inert]')) return false;
      return n.getClientRects().length > 0;
    });
  }

  function setInert(list, on) {
    if (on) {
      (list || []).forEach(function (item) {
        var els = typeof item === 'string' ? document.querySelectorAll(item) : [item];
        Array.prototype.forEach.call(els, function (el) {
          if (el && !el.hasAttribute('inert')) { el.setAttribute('inert', ''); inerted.push(el); }
        });
      });
    } else {
      inerted.forEach(function (el) { el.removeAttribute('inert'); });
      inerted = [];
    }
  }

  function reveal(id, trigger, from) {
    var entry = registry[id];
    var el = entry.el;
    current = id;
    if (trigger) lastTrigger = trigger;
    else if (!from) lastTrigger = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    document.documentElement.classList.add('has-dialog');
    document.documentElement.setAttribute('data-dialog', id);
    if (entry.opts.show) entry.opts.show(el, { trigger: trigger || null, from: from || null });
    else el.hidden = false;
    setInert(null, false);
    setInert(entry.opts.inert, true);
    var target = entry.opts.focus ? el.querySelector(entry.opts.focus) : null;
    (target || el).focus({ preventScroll: true });
    document.dispatchEvent(new CustomEvent('nha:dialog-open', { detail: { id: id, from: from || null } }));
  }

  function conceal(to, restoreFocus) {
    if (!current) return;
    var id = current;
    var entry = registry[id];
    var el = entry.el;
    current = null;
    function done() { el.hidden = true; }
    if (entry.opts.hide) entry.opts.hide(el, done, { to: to || null });
    else done();
    if (!to) {
      setInert(null, false);
      document.documentElement.classList.remove('has-dialog');
      document.documentElement.removeAttribute('data-dialog');
      if (restoreFocus !== false && lastTrigger && document.contains(lastTrigger)) {
        lastTrigger.focus({ preventScroll: true });
      }
      lastTrigger = null;
    }
    document.dispatchEvent(new CustomEvent('nha:dialog-close', { detail: { id: id, to: to || null } }));
  }

  /* bring the UI in line with the URL hash */
  function sync() {
    var id = hashId();
    if (registry[id]) {
      if (current === id) return;
      var from = current;
      if (from) conceal(id);
      reveal(id, null, from);
    } else if (current) {
      conceal(null);
    }
  }

  var api = {
    register: function (id, opts) {
      var el = document.getElementById(id);
      if (!el) return null;
      registry[id] = { el: el, opts: opts || {} };
      if (!el.getAttribute('role')) el.setAttribute('role', 'dialog');
      return el;
    },

    open: function (id, trigger) {
      if (!registry[id]) return;
      if (current === id) return;
      var from = current;
      var url = '#' + encodeURIComponent(id);
      if (from) {
        /* swapping one dialog for another: one history entry, so Back still closes in one step */
        window.history.replaceState({ nhaDialog: true }, '', url);
        conceal(id);
      } else {
        window.history.pushState({ nhaDialog: true }, '', url);
      }
      reveal(id, trigger || null, from);
    },

    close: function () {
      if (!current) return;
      if (window.history.state && window.history.state.nhaDialog) {
        window.history.back();              /* popstate runs sync() */
      } else {
        /* arrived by a direct link: nothing of ours to go back to */
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        conceal(null);
      }
    },

    /* close without touching focus or waiting for popstate. For "close, then act on the page" flows. */
    closeNow: function () {
      if (!current) return;
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      conceal(null, false);
    },

    current: function () { return current; },
    isRegistered: function (id) { return !!registry[id]; },

    start: function () {
      if (registry[hashId()]) sync();
    }
  };

  window.addEventListener('popstate', sync);
  window.addEventListener('hashchange', sync);

  document.addEventListener('click', function (e) {
    var opener = e.target.closest ? e.target.closest('[data-dialog-open]') : null;
    if (opener) {
      var id = opener.getAttribute('data-dialog-open');
      if (registry[id]) { e.preventDefault(); api.open(id, opener); }
      return;
    }
    var closer = e.target.closest ? e.target.closest('[data-dialog-close]') : null;
    if (closer && current) { e.preventDefault(); api.close(); }
  });

  document.addEventListener('keydown', function (e) {
    if (!current) return;
    var el = registry[current].el;
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      api.close();
      return;
    }
    if (e.key !== 'Tab') return;
    var list = focusables(el);
    if (!list.length) { e.preventDefault(); el.focus({ preventScroll: true }); return; }
    var first = list[0], last = list[list.length - 1];
    var active = document.activeElement;
    if (!el.contains(active)) { e.preventDefault(); first.focus({ preventScroll: true }); return; }
    if (e.shiftKey && (active === first || active === el)) { e.preventDefault(); last.focus({ preventScroll: true }); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus({ preventScroll: true }); }
  });

  /* focus must not leave an open dialog by other means (clicks on the page behind it are handled by each demo's scrim) */
  document.addEventListener('focusin', function (e) {
    if (!current) return;
    var el = registry[current].el;
    if (el.contains(e.target)) return;
    if (e.target.closest && e.target.closest('[data-dialog-allow-focus]')) return;
    var list = focusables(el);
    (list[0] || el).focus({ preventScroll: true });
  });

  window.NHADialog = api;
})();
