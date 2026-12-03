/* NHA three demos: Formspree send with inline states, window.NHAForm. Handoff section 5.9.
   Sends with fetch and stays on the page. No alert boxes.

   Markup the script expects:
     <form data-nha-form novalidate>
       <label for="x-name">Name</label>           (visible or .visually-hidden)
       <input id="x-name" name="name" required autocomplete="name">
       <input name="contact" required>             "Phone or email"
       <select name="project_type"> ... </select>  or radio inputs named project_type
       <textarea name="message"></textarea>        optional "Anything else?"
       <input type="text" name="_gotcha" class="hp-field" tabindex="-1" autocomplete="off" aria-hidden="true">
       <button type="submit">SEND TO NOAH</button>
       <p class="form-status" data-form-status role="status" aria-live="polite"></p>
     </form>

   States, set on the form as data-state: idle | sending | sent | error
   - sending: the button reads SENDING
   - sent:    the form swaps to "Sent. Noah has it." (base.css hides the fields)
   - error, or while the endpoint is still the placeholder: "That did not go through. Call (201) 494-4224."
*/
(function () {
  'use strict';

  /* The one place the endpoint lives. Same placeholder as the existing contact page. */
  var ENDPOINT = 'https://formspree.io/f/REPLACE_WITH_NOAH_ID';

  var COPY = {
    send: 'SEND TO NOAH',
    sending: 'SENDING',
    success: 'Sent. Noah has it.',
    failure: 'That did not go through. Call (201) 494-4224.',
    missing: 'Add your name and a phone number or email.'
  };

  function isPlaceholder() { return ENDPOINT.indexOf('REPLACE_WITH') !== -1; }

  function statusEl(form) { return form.querySelector('[data-form-status]'); }

  function setStatus(form, state, text, withCall) {
    var el = statusEl(form);
    form.setAttribute('data-state', state);
    if (!el) return;
    el.textContent = '';
    if (!text) return;
    if (withCall) {
      /* "That did not go through. Call (201) 494-4224." with the number as a real tel link */
      var parts = text.split('(201) 494-4224');
      el.appendChild(document.createTextNode(parts[0]));
      var a = document.createElement('a');
      a.href = 'tel:+12014944224';
      a.textContent = '(201) 494-4224';
      el.appendChild(a);
      el.appendChild(document.createTextNode(parts[1] || ''));
    } else {
      el.textContent = text;
    }
  }

  function setButton(form, sending) {
    var btn = form.querySelector('button[type="submit"]');
    if (!btn) return;
    var label = btn.querySelector('[data-label]') || btn;
    if (!btn.hasAttribute('data-idle-label')) btn.setAttribute('data-idle-label', label.textContent.trim() || COPY.send);
    label.textContent = sending ? COPY.sending : btn.getAttribute('data-idle-label');
    btn.disabled = !!sending;
    btn.setAttribute('aria-busy', sending ? 'true' : 'false');
  }

  function fail(form) {
    setButton(form, false);
    setStatus(form, 'error', COPY.failure, true);
  }

  function onSubmit(e) {
    e.preventDefault();
    var form = e.currentTarget;
    if (form.getAttribute('data-state') === 'sending') return;

    /* required fields: mark and focus the first empty one, inline, no browser bubbles */
    var firstBad = null;
    Array.prototype.forEach.call(form.querySelectorAll('[required]'), function (f) {
      var bad = !String(f.value || '').trim();
      f.setAttribute('aria-invalid', bad ? 'true' : 'false');
      if (bad && !firstBad) firstBad = f;
    });
    if (firstBad) {
      setStatus(form, 'idle', COPY.missing);
      firstBad.focus();
      return;
    }

    /* honeypot: a filled trap gets the success message and nothing is sent */
    var trap = form.querySelector('[name="_gotcha"]');
    if (trap && trap.value) { setStatus(form, 'sent', COPY.success); return; }

    setButton(form, true);
    setStatus(form, 'sending', '');

    if (isPlaceholder()) {
      /* no network call while the endpoint is a placeholder: show the failure state with the phone number */
      window.setTimeout(function () { fail(form); }, 350);
      return;
    }

    window.fetch(ENDPOINT, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new window.FormData(form)
    }).then(function (res) {
      if (!res.ok) throw new Error('send failed');
      setButton(form, false);
      setStatus(form, 'sent', COPY.success);
      var el = statusEl(form);
      if (el) { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
      form.dispatchEvent(new CustomEvent('nha:form-sent', { bubbles: true }));
    }).catch(function () {
      fail(form);
    });
  }

  var api = {
    endpoint: ENDPOINT,
    copy: COPY,

    init: function (form) {
      form = typeof form === 'string' ? document.querySelector(form) : form;
      if (!form || form._nhaForm) return form;
      form._nhaForm = true;
      form.setAttribute('novalidate', '');
      form.setAttribute('data-state', 'idle');
      form.addEventListener('submit', onSubmit);
      form.addEventListener('input', function (e) {
        if (e.target.getAttribute && e.target.getAttribute('aria-invalid') === 'true' && String(e.target.value || '').trim()) {
          e.target.setAttribute('aria-invalid', 'false');
        }
      });
      return form;
    },

    initAll: function () {
      Array.prototype.forEach.call(document.querySelectorAll('form[data-nha-form]'), api.init);
    },

    /* preset the project type. Works for a <select> or for radio chips, both named project_type. */
    setProjectType: function (form, value) {
      form = typeof form === 'string' ? document.querySelector(form) : form;
      if (!form) return;
      var select = form.querySelector('select[name="project_type"]');
      if (select) {
        select.value = value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        return;
      }
      Array.prototype.forEach.call(form.querySelectorAll('input[name="project_type"]'), function (r) {
        var on = r.value === value;
        if (r.checked !== on) {
          r.checked = on;
          if (on) r.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    }
  };

  window.NHAForm = api;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', api.initAll);
  else api.initAll();
})();
