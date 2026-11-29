/* ============================================================
   OFFICIAL XANDY — main.js
   Vanilla JS · no dependencies · privacy-first
   ============================================================ */
(function () {
  'use strict';
  var doc = document;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Current year ---------- */
  doc.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Scroll progress bar ---------- */
  var bar = doc.querySelector('.scroll-progress__bar');
  var backTop = doc.querySelector('.backtop');
  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      var docEl = doc.documentElement;
      var max = docEl.scrollHeight - docEl.clientHeight;
      if (bar) bar.style.width = (max > 0 ? (docEl.scrollTop / max) * 100 : 0) + '%';
      if (backTop) backTop.classList.toggle('is-visible', docEl.scrollTop > 480);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Back to top ---------- */
  if (backTop) {
    backTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Mobile navigation ---------- */
  var toggle = doc.querySelector('.nav__toggle');
  var menu = doc.getElementById('mobile-menu');
  if (toggle && menu) {
    var closeMenu = function () {
      menu.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
    };
    var openMenu = function () {
      menu.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Close menu');
      var first = menu.querySelector('a');
      if (first) first.focus();
    };
    toggle.addEventListener('click', function () {
      if (menu.hidden) openMenu(); else closeMenu();
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) {
        closeMenu();
        toggle.focus();
      }
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });
    doc.addEventListener('click', function (e) {
      if (!menu.hidden && !e.target.closest('.nav') && !e.target.closest('.mobile-menu')) closeMenu();
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = doc.querySelectorAll('.reveal');
  if (revealEls.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      revealEls.forEach(function (el) { io.observe(el); });
    }
  }

  /* ---------- Contact form ---------- */
  var form = doc.getElementById('contact-form');
  if (form) {
    var statusBox = form.querySelector('.form-status');
    var submitBtn = form.querySelector('[type="submit"]');
    var msgField = form.querySelector('#message');
    var counter = form.querySelector('[data-count]');

    if (msgField && counter) {
      var updateCount = function () { counter.textContent = msgField.value.length + ' / 2000'; };
      msgField.addEventListener('input', updateCount);
      updateCount();
    }

    var setStatus = function (kind, message) {
      if (!statusBox) return;
      statusBox.className = 'form-status form-status--' + kind;
      statusBox.textContent = message;
      statusBox.setAttribute('role', kind === 'ok' ? 'status' : 'alert');
    };

    var setInvalid = function (field, invalid) {
      var group = field.closest('.form-group');
      if (group) group.classList.toggle('is-invalid', invalid);
      field.setAttribute('aria-invalid', invalid ? 'true' : 'false');
    };

    var validate = function () {
      var valid = true;
      var name = form.querySelector('#name');
      var email = form.querySelector('#email');
      var message = form.querySelector('#message');

      if (name) {
        var okName = name.value.trim().length >= 2;
        setInvalid(name, !okName);
        if (!okName) valid = false;
      }
      if (email) {
        var okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
        setInvalid(email, !okEmail);
        if (!okEmail) valid = false;
      }
      if (message) {
        var okMsg = message.value.trim().length >= 20;
        setInvalid(message, !okMsg);
        if (!okMsg) valid = false;
      }
      return valid;
    };

    ['#name', '#email', '#message'].forEach(function (sel) {
      var field = form.querySelector(sel);
      if (field) field.addEventListener('input', function () { setInvalid(field, false); });
    });

    form.addEventListener('submit', function (event) {
      /* Honeypot filled? Silently pretend success and drop the submission. */
      var honey = form.querySelector('#_honey');
      if (honey && honey.value) {
        event.preventDefault();
        setStatus('ok', 'Thank you — your message has been received.');
        form.reset();
        return;
      }

      if (!validate()) {
        event.preventDefault();
        var firstInvalid = form.querySelector('.form-group.is-invalid input, .form-group.is-invalid textarea');
        if (firstInvalid) firstInvalid.focus();
        setStatus('err', 'Please fix the highlighted fields and try again.');
        return;
      }

      /* Enhanced path: submit via fetch so visitors stay on the site. */
      event.preventDefault();
      var originalLabel = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending…';
      }
      if (statusBox) { statusBox.className = 'form-status'; statusBox.textContent = ''; }

      var payload = {
        name: form.querySelector('#name').value.trim(),
        email: form.querySelector('#email').value.trim(),
        message: form.querySelector('#message').value.trim(),
        _subject: 'New enquiry from officialxandy.github.io',
        _template: 'table',
        _captcha: 'false'
      };

      fetch('https://formsubmit.co/ajax/francischinonso2009@gmail.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          if (!res.ok) throw new Error('Form service responded with ' + res.status);
          return res.json().catch(function () { return {}; });
        })
        .then(function () {
          setStatus('ok', 'Message sent. Thank you — I will get back to you as soon as possible.');
          form.reset();
          if (counter) counter.textContent = '0 / 2000';
        })
        .catch(function () {
          setStatus('err', 'Something went wrong while sending. You can also email francischinonso2009@gmail.com directly.');
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalLabel;
          }
        });
    });
  }
})();
