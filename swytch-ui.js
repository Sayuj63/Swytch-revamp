/* Swytch shared UI. Linked with defer on every page. No dependencies.
   Attributes: data-su-count, data-su-lines, data-su-view, data-su-quick, data-su-clip, data-su-magnetic.
   data-su-quick cards are wrapped in a .su-qwrap element (the wrapper becomes the grid item). */
(function () {
  'use strict';
  if (window.__suReady) return;
  window.__suReady = true;

  var doc = document, root = doc.documentElement, body = doc.body;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var fine = matchMedia('(hover: hover) and (pointer: fine)');
  var embedded = window.self !== window.top;
  var hasIO = 'IntersectionObserver' in window;
  var EASE = 'cubic-bezier(.22,1,.36,1)';
  var CONTACT = /\/swytch-contact-typeform(\.html)?\/?$/;
  var WHATSAPP = 'https://api.whatsapp.com/send/?phone=%2B919821817273';
  var X = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg>';
  var ARROW = '<svg viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 7h10M7.5 3l4.5 4-4.5 4"/></svg>';
  var onContact = CONTACT.test(location.pathname);

  function run(fn) { try { fn(); } catch (e) { if (window.console) console.warn('swytch-ui:', e); } }
  function $$(sel, from) { return Array.prototype.slice.call((from || doc).querySelectorAll(sel)); }
  function make(tag, cls, html) { var e = doc.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
  function belowFold(el) { var r = el.getBoundingClientRect(); return r.top >= innerHeight; }
  function frame(fn) { requestAnimationFrame(function () { requestAnimationFrame(fn); }); }

  /* ---------- Scroll lock ---------- */
  var locks = 0;
  function lock() {
    if (locks++) return;
    root.style.setProperty('--su-sbw', Math.max(0, innerWidth - root.clientWidth) + 'px');
    root.classList.add('su-lock');
  }
  function unlock() {
    if (!locks || --locks) return;
    root.classList.remove('su-lock');
    root.style.removeProperty('--su-sbw');
  }

  /* ---------- Count up ---------- */
  var counting = new Map();
  function countParts(el) {
    var walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, m;
    while ((n = walker.nextNode())) {
      m = /\d[\d,]*(\.\d+)?/.exec(n.nodeValue);
      if (!m) continue;
      var before = n.nodeValue.slice(0, m.index), after = n.nodeValue.slice(m.index + m[0].length);
      /* "B2B", "D2C" and "1st" are words, not figures */
      if (/[A-Za-z]$/.test(before) || /^(st|nd|rd|th)\b/i.test(after)) return null;
      var raw = m[0].replace(/,+$/, ''), val = parseFloat(raw.replace(/,/g, ''));
      if (!(val > 0)) return null;
      return {
        node: n, text: n.nodeValue, before: before, raw: raw, after: n.nodeValue.slice(m.index + raw.length), val: val,
        dec: (raw.split('.')[1] || '').length, group: raw.indexOf(',') < 0 ? '' : (/\d,\d\d,\d{3}/.test(raw) ? 'en-IN' : 'en-US')
      };
    }
    return null;
  }
  function countFinish(el) {
    var c = counting.get(el);
    if (!c) return;
    counting.delete(el);
    cancelAnimationFrame(c.raf);
    c.restore();
  }
  function countPrime(el) {
    if (counting.has(el)) return;
    var p = countParts(el);
    if (!p) return;
    /* The figure runs inside a fixed-width span so nothing around it moves */
    var c = { p: p, raf: 0 }, w = el.offsetWidth, h = el.offsetHeight, ws = el.style.whiteSpace, scale = w ? el.getBoundingClientRect().width / w : 1;
    var span = make('span', 'su-cnt'), a = doc.createTextNode(p.before), b = doc.createTextNode(p.after), put = function (t) { span.textContent = t; };
    function moved() { return Math.abs(el.offsetWidth - w) > 1 || Math.abs(el.offsetHeight - h) > 1; }
    c.restore = function () {
      if (span.parentNode) { a.remove(); b.remove(); span.replaceWith(p.node); }
      p.node.nodeValue = p.text;
      el.style.whiteSpace = ws;
    };
    span.style.textAlign = p.after || !p.before ? 'right' : 'left';
    put(p.raw);
    p.node.replaceWith(a, span, b);
    span.style.width = Math.ceil(span.getBoundingClientRect().width / (scale || 1) * 100) / 100 + 'px';
    if (moved()) el.style.whiteSpace = 'nowrap';
    if (moved()) { c.restore(); put = function (t) { p.node.nodeValue = p.before + t + p.after; }; }
    c.show = function (v) {
      put(p.group ? v.toLocaleString(p.group, { minimumFractionDigits: p.dec, maximumFractionDigits: p.dec }) : v.toFixed(p.dec));
    };
    c.show(0);
    counting.set(el, c);
    /* never leave a half-visible figure sitting at zero */
    setTimeout(function () { countStart(el); }, 700);
  }
  function countStart(el) {
    var c = counting.get(el), t0;
    if (!c || c.raf) return;
    (function tick(t) {
      if (!counting.has(el)) return;
      if (t && !t0) t0 = t;
      var k = t ? Math.min(1, (t - t0) / 1400) : 0;
      if (k >= 1) return countFinish(el);
      c.show(c.p.val * (1 - Math.pow(1 - k, 3)));
      c.raf = requestAnimationFrame(tick);
    })();
  }
  function initCount() {
    var els = $$('[data-su-count]');
    if (!els.length || !hasIO || reduce.matches) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        countPrime(e.target);
        if (e.intersectionRatio >= .5 || e.intersectionRect.height > innerHeight * .4) { io.unobserve(e.target); countStart(e.target); }
      });
    }, { threshold: [0, .5] });
    els.forEach(function (el) { io.observe(el); });
    addEventListener('beforeprint', function () { counting.forEach(function (c, el) { countFinish(el); }); });
  }

  /* ---------- Heading line reveal ---------- */
  function drawKeys(el) {
    $$('.su-key.su-undrawn', el).forEach(function (k) {
      k.classList.add('su-draw');
      frame(function () { k.classList.remove('su-undrawn'); });
    });
  }
  function splitWords(node, out) {
    Array.prototype.slice.call(node.childNodes).forEach(function (c) {
      if (c.nodeType === 1) { if (c.tagName !== 'BR' && c.tagName !== 'svg') splitWords(c, out); return; }
      if (c.nodeType !== 3 || !c.nodeValue.trim()) return;
      var f = doc.createDocumentFragment();
      c.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { f.appendChild(doc.createTextNode(part)); return; }
        (part.match(/[^-–—]*[-–—]+|[^-–—]+/g) || [part]).forEach(function (w) {
          var o = make('span', 'su-w'), i = make('span');
          i.textContent = w; o.appendChild(i); f.appendChild(o); out.push(o);
        });
      });
      c.replaceWith(f);
    });
  }
  function playLines(el) {
    var orig = Array.prototype.slice.call(el.childNodes), h = el.offsetHeight, words = [], done = false;
    var copy = orig.map(function (n) { return n.cloneNode(true); });
    el.replaceChildren.apply(el, copy);
    splitWords(el, words);
    function finish() {
      if (done) return;
      done = true;
      removeEventListener('resize', finish);
      el.replaceChildren.apply(el, orig);
      drawKeys(el);
    }
    el.classList.remove('su-armed');
    if (!words.length || !el.animate) return finish();
    if (Math.abs(el.offsetHeight - h) > 2) { /* the split would re-wrap the text: rise as one block instead */
      finish();
      el.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE });
      return;
    }
    var line = -1, top = null, anims = words.map(function (w) {
      var t = w.getBoundingClientRect().top;
      if (top === null || t - top > w.offsetHeight * .5) { line++; top = t; }
      return w.firstChild.animate([{ transform: 'translateY(125%)' }, { transform: 'none' }], { duration: 600, delay: line * 90, easing: EASE, fill: 'backwards' }).finished;
    });
    addEventListener('resize', finish);
    Promise.all(anims).then(finish, finish);
    setTimeout(finish, 1200 + line * 90);
  }
  function initLines() {
    var els = $$('[data-su-lines]');
    if (!els.length || !hasIO || reduce.matches) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        if (e.target.classList.contains('su-armed')) playLines(e.target); else drawKeys(e.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: .15 });
    els.forEach(function (el) {
      /* Only text that starts below the first screen is hidden, so the first paint is never delayed */
      if (belowFold(el)) el.classList.add('su-armed');
      $$('.su-key', el).forEach(function (k) { k.classList.add('su-undrawn'); });
      io.observe(el);
    });
  }

  /* ---------- Image clip reveal ---------- */
  function initClip() {
    var els = $$('[data-su-clip],.article-banner:not([data-su-clip])>img,.art-cover:not([data-su-clip])>img');
    if (!els.length || !hasIO || reduce.matches || !body.animate) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        io.unobserve(el);
        el.classList.remove('su-clip-armed');
        /* ends outside the box so shadows are not cut */
        el.animate([{ clipPath: 'inset(12% 8% 12% 8% round 28px)' }, { clipPath: 'inset(-4% -4% -4% -4% round 28px)' }], { duration: 600, easing: EASE });
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .1 });
    els.forEach(function (el) {
      if (!belowFold(el)) return;
      el.classList.add('su-clip-armed');
      io.observe(el);
    });
  }

  /* ---------- "View" cursor bubble ---------- */
  function initView() {
    if (!fine.matches || reduce.matches || !doc.querySelector('[data-su-view]')) return;
    var b = make('div', 'su-view', '<span>View</span>'), x = 0, y = 0, tx = 0, ty = 0, raf = 0, cur = null;
    b.setAttribute('aria-hidden', 'true');
    body.appendChild(b);
    function tick() {
      x += (tx - x) * .22; y += (ty - y) * .22;
      b.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      raf = (cur || Math.abs(tx - x) + Math.abs(ty - y) > .5) ? requestAnimationFrame(tick) : 0;
    }
    function set(card) { cur = card; b.classList.toggle('su-in', !!card); if (card && !raf) raf = requestAnimationFrame(tick); }
    doc.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var card = e.target.closest ? e.target.closest('[data-su-view]') : null;
      tx = e.clientX; ty = e.clientY;
      if (card && !cur) { x = tx; y = ty; }
      if (card !== cur) set(card);
    }, { passive: true });
    addEventListener('scroll', function () {
      if (cur && !cur.contains(doc.elementFromPoint(tx, ty))) set(null);
    }, { passive: true });
    root.addEventListener('pointerleave', function () { set(null); });
  }

  /* ---------- Magnetic buttons ---------- */
  function initMagnetic() {
    if (!fine.matches || reduce.matches) return;
    $$('[data-su-magnetic]').forEach(function (el) {
      var x = 0, y = 0, tx = 0, ty = 0, raf = 0;
      function tick() {
        x += (tx - x) * .18; y += (ty - y) * .18;
        var rest = !tx && !ty && Math.abs(x) + Math.abs(y) < .1;
        el.style.translate = rest ? '' : x.toFixed(2) + 'px ' + y.toFixed(2) + 'px';
        raf = rest ? 0 : requestAnimationFrame(tick);
        if (rest) x = y = 0;
      }
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = el.getBoundingClientRect(), dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2);
        var len = Math.max(1, Math.hypot(dx, dy));
        tx = 6 * dx / len; ty = 6 * dy / len;
        if (!raf) raf = requestAnimationFrame(tick);
      });
      el.addEventListener('pointerleave', function () { tx = ty = 0; if (!raf) raf = requestAnimationFrame(tick); });
    });
  }

  /* ---------- Nav, progress line, nudge trigger ---------- */
  var nudgeCheck = null;
  function initScroll() {
    var nav = doc.querySelector('#site-nav,#nav,.topbar'), line = null, last = scrollY, turn = last, queued = false;
    if (!embedded && !onContact && !doc.getElementById('progress-bar')) {
      line = make('div', 'su-progress');
      line.setAttribute('aria-hidden', 'true');
      body.appendChild(line);
    }
    function update() {
      queued = false;
      var y = Math.max(0, scrollY), max = root.scrollHeight - innerHeight;
      if (line) line.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
      if (locks) { last = turn = y; return; }
      if (nav) {
        /* small direction changes are ignored so the bar does not flicker */
        if ((y > last) !== (last > turn)) turn = last;
        if (y < 120 || y < turn - 6 || (nav.contains(doc.activeElement) && doc.activeElement.matches(':focus-visible'))) root.classList.remove('su-nav-hidden');
        else if (y > turn + 12 && y < max - 1) root.classList.add('su-nav-hidden');
      }
      last = y;
      if (nudgeCheck) nudgeCheck(y, max);
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    addEventListener('load', queue);
    if (nav) nav.addEventListener('focusin', function () { root.classList.remove('su-nav-hidden'); });
    update();
  }

  /* ---------- WhatsApp button ---------- */
  function initWhatsApp() {
    if (embedded) return;
    var a = make('a', 'su-wa', '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.87 11.87 0 0 0 12.06 0C5.5 0 .17 5.34.17 11.9c0 2.1.55 4.14 1.6 5.94L0 24l6.32-1.66a11.86 11.86 0 0 0 5.73 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.44-8.42zM12.06 21.8h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.75.98 1-3.66-.24-.38a9.85 9.85 0 0 1-1.51-5.25c0-5.45 4.44-9.88 9.9-9.88 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.9 7c-.01 5.45-4.44 9.88-9.9 9.88zm5.42-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48a9 9 0 0 1-1.66-2.07c-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51l-.57-.01c-.2 0-.52.07-.79.37-.27.3-1.04 1.01-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.27.49 1.7.63.71.23 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.13-.27-.2-.57-.35z"/></svg><span class="su-wa-tip" aria-hidden="true">Chat with us</span>');
    a.href = WHATSAPP; a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('aria-label', 'Chat with us on WhatsApp');
    body.appendChild(a);
  }

  /* ---------- Drawer shell ---------- */
  var openDlg = null;
  function makeDrawer(id, titleId) {
    var d = make('dialog', 'su-dlg', '<div class="su-scrim"></div><div class="su-panel" tabindex="-1"></div>');
    d.id = id;
    d.setAttribute('aria-labelledby', titleId);
    d.panel = d.lastChild;
    d.firstChild.addEventListener('click', function () { closeDrawer(d); });
    d.addEventListener('click', function (e) { if (e.target.closest('[data-su-close]')) closeDrawer(d); });
    d.addEventListener('cancel', function (e) { e.preventDefault(); closeDrawer(d); });
    d.addEventListener('close', function () {
      if (openDlg !== d) return;
      openDlg = null;
      clearTimeout(d.timer);
      d.timer = 0;
      d.classList.remove('su-in');
      unlock();
      if (d.onclosed) d.onclosed();
      var back = d.opener;
      if (!back || !back.isConnected || !back.getClientRects().length || getComputedStyle(back).visibility === 'hidden') back = doc.querySelector('#site-nav .sn-burger');
      if (back) back.focus({ preventScroll: true });
    });
    d.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = $$('a[href],button,input,textarea', d).filter(function (n) { return n.getClientRects().length && !n.disabled; });
      if (!f.length) return;
      var first = f[0], end = f[f.length - 1], at = doc.activeElement;
      /* an unchecked radio group is one tab stop */
      if (e.shiftKey && (at === first || at === d.panel)) { e.preventDefault(); end.focus(); }
      else if (!e.shiftKey && at === end) { e.preventDefault(); first.focus(); }
    });
    body.appendChild(d);
    return d;
  }
  function openDrawer(d, opener, focusEl) {
    if (openDlg) return;
    openDlg = d;
    d.opener = opener;
    lock();
    d.showModal();
    d.panel.scrollTop = 0;
    (focusEl || d.panel).focus({ preventScroll: true });
    frame(function () { if (openDlg === d) d.classList.add('su-in'); });
  }
  function closeDrawer(d) {
    if (openDlg !== d || d.timer) return;
    d.classList.remove('su-in');
    d.timer = setTimeout(function () { d.timer = 0; d.close(); }, reduce.matches ? 0 : 360);
  }
  addEventListener('pagehide', function () { if (openDlg) openDlg.close(); });

  /* ---------- Contact drawer ---------- */
  /* Endpoints and payloads match swytch-contact-typeform.html. Change both together. */
  var EMAIL_ENDPOINT = 'https://formsubmit.co/ajax/rajshah@swytch.studio';
  var SHEET_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzzntMzch840xgzorlSnNzEdGmHVsh54b6c_MaTwsZN1CN2Iq03wBXO6n-at_eOxiF3/exec';
  var NEEDS = [['Performance marketing'], ['AI content and video', 'AI content &amp; video'], ['Website or product build'], ['Brand strategy'], ['Not sure yet']];
  var BUDGETS = [['Under ₹50k'], ['₹50k to ₹2L'], ['₹2L to ₹5L'], ['₹5L+'], ['Not decided yet']];
  var contact = null;

  function chips(type, name, list) {
    return '<div class="su-chips">' + list.map(function (v) {
      return '<label class="su-chip"><input type="' + type + '" name="' + name + '" value="' + v[0] + '" aria-describedby="su-e-' + name + '"><span>' + (v[1] || v[0]) + '</span></label>';
    }).join('') + '</div>';
  }
  function field(name, label, attrs) {
    return '<div class="su-field"><label class="su-label" for="su-f-' + name + '">' + label + '</label><input class="su-input" id="su-f-' + name + '" name="' + name + '" aria-describedby="su-e-' + name + '" aria-required="true" ' + attrs + '><p class="su-err" id="su-e-' + name + '"></p></div>';
  }
  function buildContact() {
    var d = makeDrawer('su-contact', 'su-contact-t');
    d.panel.innerHTML =
      '<div class="su-head"><div><h2 class="su-title" id="su-contact-t" tabindex="-1">Get in touch</h2>' +
      '<p class="su-sub">Tell us about your brand. Someone from Swytch will get back to you within a day.</p></div>' +
      '<button type="button" class="su-x" data-su-close aria-label="Close">' + X + '</button></div>' +
      '<form class="su-form" novalidate>' +
      '<div class="su-row">' + field('name', 'Your name', 'type="text" autocomplete="name"') + field('brand', 'Brand or company', 'type="text" autocomplete="organization"') + '</div>' +
      '<fieldset class="su-field"><legend class="su-label">What are you looking for help with? Pick as many as apply.</legend>' + chips('checkbox', 'need', NEEDS) + '<p class="su-err" id="su-e-need"></p></fieldset>' +
      '<fieldset class="su-field"><legend class="su-label">Roughly what\'s the monthly budget?</legend>' + chips('radio', 'budget', BUDGETS) + '<p class="su-err" id="su-e-budget"></p></fieldset>' +
      '<div class="su-field"><label class="su-label" for="su-f-details">What do you need?</label><textarea class="su-input" id="su-f-details" name="details" rows="3" placeholder="What are you trying to build, launch or fix?" aria-describedby="su-e-details" aria-required="true"></textarea><p class="su-err" id="su-e-details"></p></div>' +
      '<div class="su-row">' + field('email', 'Email address', 'type="email" autocomplete="email" autocapitalize="off" spellcheck="false"') + field('phone', 'Phone number', 'type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="10 digits"') + '</div>' +
      '<div class="su-fail" role="alert"></div>' +
      '<button type="submit" class="su-btn"><span class="su-btn-t">Send</span>' + ARROW + '</button></form>' +
      '<div class="su-done" hidden><div class="su-done-mark"><svg viewBox="0 0 24 24" fill="none" stroke="#FF6B1A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></div>' +
      '<h2 class="su-title" tabindex="-1">Got it, thank you.</h2><p class="su-sub">Someone from Swytch will get back to you within a day. If it\'s urgent, <a class="su-link" href="' + WHATSAPP + '" target="_blank" rel="noopener">WhatsApp</a> us instead.</p>' +
      '<p style="margin:24px 0 0"><button type="button" class="su-btn" data-su-close>Close</button></p></div>';

    var form = d.querySelector('form'), done = d.querySelector('.su-done'), sub = d.querySelector('.su-head .su-sub'), title = d.querySelector('#su-contact-t');
    var fail = d.querySelector('.su-fail'), btn = form.querySelector('.su-btn'), btnText = form.querySelector('.su-btn-t');
    var need = [], sending = false, sheetSent = '';
    function val(n) { return form.elements[n].value.trim(); }
    function err(n, msg) {
      var p = d.querySelector('#su-e-' + n), i = form.elements[n];
      p.textContent = msg || '';
      p.classList.toggle('su-on', !!msg);
      if (i.setAttribute) { if (msg) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); }
      return msg ? (i.setAttribute ? i : i[0]) : null;
    }
    function check() {
      var email = val('email');
      return [
        err('name', val('name').length < 2 && 'Please enter your name.'),
        err('brand', val('brand').length < 2 && 'Please enter your brand or company name.'),
        err('need', !need.length && 'Pick at least one option.'),
        err('budget', !form.elements.budget.value && 'Pick a budget range.'),
        err('details', val('details').length < 10 && 'Please share a couple of lines (at least 10 characters).'),
        err('email', !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && 'Please enter a valid email address.'),
        err('phone', val('phone').replace(/\D/g, '').length !== 10 && 'Please enter a valid 10-digit phone number.')
      ].filter(Boolean)[0];
    }
    function busy(on) {
      sending = on;
      btn.setAttribute('aria-disabled', on ? 'true' : 'false');
      btnText.textContent = on ? 'Sending' : 'Send';
    }
    function setFail(html) { fail.innerHTML = html; fail.classList.toggle('su-on', !!html); }

    form.addEventListener('input', function (e) { if (e.target.name) err(e.target.name, ''); });
    form.addEventListener('change', function (e) {
      if (e.target.name !== 'need') return;
      need = need.filter(function (v) { return v !== e.target.value; });
      if (e.target.checked) need.push(e.target.value);
    });
    form.elements.phone.addEventListener('input', function () {
      var v = this.value.replace(/\D/g, '');
      if (v.length === 12 && v.slice(0, 2) === '91') v = v.slice(2);
      else if (v.length === 11 && v[0] === '0') v = v.slice(1);
      v = v.slice(0, 10);
      if (v !== this.value) this.value = v;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      var bad = check();
      if (bad) { bad.focus(); return; }
      var lead = { name: val('name'), brand: val('brand'), need: need.join(', '), budget: form.elements.budget.value, details: val('details'), email: val('email'), phone: val('phone') };
      var leadText = JSON.stringify(lead);
      busy(true);
      setFail('');
      /* Sheet row: fire and forget, and only once for the same details when someone retries */
      if (sheetSent !== leadText) {
        sheetSent = leadText;
        fetch(SHEET_ENDPOINT, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: leadText })
          .catch(function () { if (sheetSent === leadText) sheetSent = ''; });
      }
      var ctl = new AbortController(), timer = setTimeout(function () { ctl.abort(); }, 25000);
      fetch(EMAIL_ENDPOINT, {
        method: 'POST', signal: ctl.signal,
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(Object.assign({}, lead, { _subject: 'New Swytch lead — ' + (lead.brand || lead.name), _replyto: lead.email, _template: 'box', _captcha: 'false' }))
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (j) {
        if (String(j && j.success) !== 'true') throw new Error('not accepted');
        form.reset(); need = []; sheetSent = '';
        form.hidden = sub.hidden = title.hidden = true;
        done.hidden = false;
        d.panel.scrollTop = 0;
        if (openDlg === d) done.querySelector('.su-title').focus({ preventScroll: true });
      }).catch(function () {
        setFail('Sorry, that did not go through. Everything you typed is still here. Please try again, or reach us on <a class="su-link" href="' + WHATSAPP + '" target="_blank" rel="noopener">WhatsApp</a> or at <a class="su-link" href="mailto:hello@swytch.studio">hello@swytch.studio</a>.');
        fail.scrollIntoView({ block: 'nearest' });
      }).then(function () { clearTimeout(timer); busy(false); });
    });
    d.onclosed = function () {
      if (done.hidden) return;
      done.hidden = true;
      form.hidden = sub.hidden = title.hidden = false;
    };
    return d;
  }
  function openContact(opener) {
    if (!contact) contact = buildContact();
    closeNudge();
    var name = contact.querySelector('#su-f-name'), done = !contact.querySelector('.su-done').hidden;
    /* do not pop up the phone keyboard over the panel */
    openDrawer(contact, opener, fine.matches && !done ? name : contact.querySelector(done ? '.su-done .su-title' : '#su-contact-t'));
  }
  function isContactLink(a) {
    return CONTACT.test(a.pathname) && (a.host === location.host || /^(www\.)?swytch\.studio$/.test(a.hostname));
  }
  function initContact() {
    if (onContact || embedded || !window.HTMLDialogElement || !window.AbortController) return;
    $$('a[href*="swytch-contact-typeform"]').forEach(function (a) { if (isContactLink(a)) a.setAttribute('aria-haspopup', 'dialog'); });
    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || !isContactLink(a) || a.hasAttribute('download')) return;
      try { closeMenu(); openContact(a); e.preventDefault(); } catch (x) { /* the link opens the contact page */ }
    });
  }

  /* ---------- Case study quick view ---------- */
  function text(el) {
    if (!el) return '';
    return el.textContent.replace(/\s+/g, ' ').trim();
  }
  function readCard(card) {
    $$('[data-su-count]', card).forEach(countFinish);
    var nums = [];
    function add(n, l) { if (n && !nums.some(function (x) { return x[0] === n && x[1].toLowerCase() === l.toLowerCase(); })) nums.push([n, l]); }
    $$('.ccm,.cs-m', card).forEach(function (m) {
      var l = m.querySelector('span,.cs-m-lbl'), n = m.cloneNode(true), s = n.querySelector('span,.cs-m-lbl');
      if (s) s.remove();
      add(text(n), text(l));
    });
    if (!nums.length) add(text(card.querySelector('.r-metric,.cv-metric-num,.cs-mb-num')), text(card.querySelector('.r-scope,.cv-metric-lbl,.cs-mb-lbl')));
    return {
      name: text(card.querySelector('.r-brand,.cs-card-name,.cs-name')),
      tag: text(card.querySelector('.cs-card-tag,.cs-tag')),
      body: text(card.querySelector('.r-outcome,.cs-card-scope,.cs-scope')),
      nums: nums
    };
  }
  function initQuick() {
    var cards = $$('a[data-su-quick]');
    if (!cards.length || !window.HTMLDialogElement) return;
    var d = null;
    var io = hasIO ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('su-seen'); } });
    }, { threshold: .25 }) : null;
    cards.forEach(function (card) {
      var w = make('div', 'su-qwrap'), b = make('button', 'su-qbtn');
      var name = text(card.querySelector('.r-brand,.cs-card-name,.cs-name'));
      b.type = 'button';
      b.textContent = 'Quick view';
      b.setAttribute('aria-haspopup', 'dialog');
      if (name) b.setAttribute('aria-label', 'Quick view: ' + name);
      card.replaceWith(w);
      w.append(card, b);
      if (io) io.observe(w); else w.classList.add('su-seen');
      b.addEventListener('click', function () {
        if (!d) d = makeDrawer('su-quick', 'su-quick-t');
        var c = readCard(card), study = /case-study/.test(card.pathname), p = d.panel;
        p.innerHTML = '<div class="su-head"><div><p class="su-qtag"></p><h2 class="su-title" id="su-quick-t"></h2></div><button type="button" class="su-x" data-su-close aria-label="Close">' + X + '</button></div><ul class="su-nums"></ul><p class="su-qtext"></p><a class="su-btn">' + (study ? 'Read the full case study' : 'See all case studies') + ARROW + '</a>';
        p.querySelector('.su-qtag').textContent = c.tag;
        p.querySelector('.su-title').textContent = c.name || 'Case study';
        p.querySelector('.su-qtext').textContent = c.body;
        p.querySelector('.su-btn').href = card.href;
        c.nums.forEach(function (n) {
          var li = make('li', '', '<b></b><span></span>');
          li.firstChild.textContent = n[0]; li.lastChild.textContent = n[1];
          p.querySelector('.su-nums').appendChild(li);
        });
        closeNudge();
        openDrawer(d, b, p.querySelector('.su-x'));
      });
    });
  }

  /* ---------- Mobile menu: scroll lock, Esc, inert background, CTA ---------- */
  var closeMenu = function () {};
  function initMenu() {
    var nav = doc.getElementById('site-nav'), ul = nav && nav.querySelector('ul'), b = nav && nav.querySelector('.sn-burger');
    if (!ul || !b) return;
    var cta = nav.querySelector('.sn-cta'), wide = matchMedia('(min-width: 769px)'), open = false, held = [];
    if (cta) {
      var li = make('li', 'su-menu-cta'), a = make('a');
      a.href = cta.getAttribute('href');
      a.textContent = cta.textContent.trim();
      li.appendChild(a);
      ul.appendChild(li);
    }
    $$('li', ul).forEach(function (l, i) { l.style.setProperty('--su-i', i); });
    closeMenu = function () {
      if (!ul.classList.contains('open')) return;
      b.classList.remove('open'); ul.classList.remove('open'); b.setAttribute('aria-expanded', 'false');
      sync();
    };
    function sync() {
      var now = ul.classList.contains('open');
      if (now === open) return;
      open = now;
      root.classList.toggle('su-menu-open', open);
      if (open) {
        lock();
        root.classList.remove('su-nav-hidden');
        held = Array.prototype.filter.call(body.children, function (n) { return n !== nav && !n.contains(nav) && !n.inert && !/^(SCRIPT|STYLE)$/.test(n.tagName); });
        held.forEach(function (n) { n.inert = true; });
      } else {
        held.forEach(function (n) { n.inert = false; });
        held = [];
        unlock();
      }
    }
    new MutationObserver(sync).observe(ul, { attributes: true, attributeFilter: ['class'] });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) { closeMenu(); b.focus(); } });
    wide.addEventListener('change', function () { if (wide.matches) closeMenu(); });
    addEventListener('pagehide', closeMenu);
  }

  /* ---------- Nudge card ---------- */
  var nudge = null, formsInView = new Set();
  function seen(set) {
    try { if (set) sessionStorage.setItem('su-nudge', '1'); return sessionStorage.getItem('su-nudge') === '1'; } catch (e) { return !!set; }
  }
  function closeNudge() {
    seen(true);
    nudgeCheck = null;
    if (!nudge) return;
    var n = nudge;
    nudge = null;
    if (n.contains(doc.activeElement)) doc.activeElement.blur();
    n.classList.remove('su-in');
    setTimeout(function () { n.remove(); }, 600);
  }
  function initNudge() {
    if (embedded || onContact || /\/(privacy-policy|terms-of-use)(\.html)?\/?$/.test(location.pathname) || seen()) return;
    /* Stay out of the way of any contact form or closing call to action already on the page */
    if (hasIO) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) formsInView.add(e.target); else formsInView.delete(e.target); });
        if (nudge) nudge.classList.toggle('su-in', !formsInView.size);
        else if (nudgeCheck && !formsInView.size) nudgeCheck(scrollY, root.scrollHeight - innerHeight);
      });
      $$('#contact,#cta,.contact-form-card,.cta-section,.cases-cta,form').forEach(function (n) { io.observe(n); });
    }
    nudgeCheck = function (y, max) {
      if (y < innerHeight || y < max * .4 || openDlg || locks || formsInView.size) return;
      nudgeCheck = null;
      seen(true);
      nudge = make('aside', 'su-nudge', '<button type="button" class="su-x" aria-label="Dismiss">' + X + '</button><p class="su-nudge-t">Book a 20 minute call</p><p class="su-nudge-p">Tell us what you are working on.</p><a class="su-btn" href="/swytch-contact-typeform" aria-haspopup="dialog">Book a call' + ARROW + '</a>');
      nudge.setAttribute('aria-label', 'Book a 20 minute call');
      nudge.firstChild.addEventListener('click', closeNudge);
      nudge.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNudge(); });
      body.appendChild(nudge);
      frame(function () { if (nudge && !formsInView.size) nudge.classList.add('su-in'); });
    };
  }

  [initMenu, initContact, initQuick, initCount, initLines, initClip, initView, initMagnetic, initWhatsApp, initNudge, initScroll].forEach(run);
})();
