/* ── kaprera · shared motion layer ───────────────────────────────────────
   Scroll reveals (single + staggered), parallax, a reading-progress bar,
   the home page's process rail, count-up metrics, magnetic buttons and
   card tilt. Pages opt in with data attributes; pages without them get
   sensible defaults from AUTO below, so the case studies and legal pages
   need no markup of their own.

   Nothing is hidden until html.motion is set here, and it is never set
   under prefers-reduced-motion, so the page is complete without this file. */
(function () {
  var root = document.documentElement;

  /* current page in the primary nav; a state, so it applies under reduced motion too */
  [].slice.call(document.querySelectorAll('.nav-links a.link')).forEach(function (a) {
    if (!a.hash && a.pathname === location.pathname) a.setAttribute('aria-current', 'page');
  });

  /* ── the nav's theme switch is a second handle on the footer one: each
     page wires #themeToggle itself (state, storage), so a nav click is
     passed on to it, and the nav switch's aria-checked follows the theme ── */
  document.addEventListener('click', function (e) {
    var nav = e.target.closest && e.target.closest('.nav-theme');
    var main = document.getElementById('themeToggle');
    if (nav && main && nav !== main) main.click();
  });
  var syncNavTheme = function () {
    var dark = String(root.getAttribute('data-theme') === 'dark');
    [].forEach.call(document.querySelectorAll('.nav-theme'), function (b) { b.setAttribute('aria-checked', dark); });
  };
  new MutationObserver(syncNavTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncNavTheme);
  else syncNavTheme();

  /* iOS Safari only applies :active once something listens for touches */
  document.addEventListener('touchstart', function () {}, { passive: true });

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches || !('IntersectionObserver' in window)) return;
  root.classList.add('motion');

  /* ── theme + language switches run inside a view transition: dark/light
     spreads as a circle from the toggle, EN/AR blurs across. Every page
     wires its own toggle handlers, so rather than touch each one the click
     is caught here, held, and replayed as the transition's update. The
     handlers are synchronous, so the DOM is final when the replay returns.
     /ar/'s language toggle navigates away instead, and the page-to-page
     transition in motion.css covers that. */
  if (document.startViewTransition && !/^\/ar\//.test(location.pathname)) {
    var replaying = false;
    document.addEventListener('click', function (e) {
      var el = e.target.closest && e.target.closest('.theme-toggle, .lang-toggle');
      if (!el || replaying || el.disabled) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      var theme = el.classList.contains('theme-toggle');
      var r = el.getBoundingClientRect();
      var x = r.left + r.width / 2, y = r.top + r.height / 2;
      root.style.setProperty('--m-vt-x', x + 'px');
      root.style.setProperty('--m-vt-y', y + 'px');
      root.style.setProperty('--m-vt-r', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 'px');
      /* m-switching stops colour transitions, so the new snapshot is
         taken in the finished theme rather than a third of the way there */
      root.classList.add('m-switching', theme ? 'm-vt-theme' : 'm-vt-lang');
      var vt = document.startViewTransition(function () {
        replaying = true;
        try { el.click(); } finally { replaying = false; }
        /* give a just-requested Arabic font a moment so the snapshot isn't fallback type */
        if (!theme && document.fonts) {
          return Promise.race([document.fonts.ready, new Promise(function (ok) { setTimeout(ok, 300); })]);
        }
      });
      vt.finished.finally(function () { root.classList.remove('m-switching', 'm-vt-theme', 'm-vt-lang'); });
    }, true);
  }

  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $$ = function (sel, ctx) { return [].slice.call((ctx || document).querySelectorAll(sel)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ── defaults for pages that don't mark themselves up ──
     [selector, attribute, variant]. Skipped when the element already
     animates some other way (.reveal on the home page, .rev on /work/). */
  var AUTO = [
    /* containers first, so the leaf rules below can see what's taken */
    ['main > .hero', 'data-m-stagger', 'up'],
    ['.blk .two', 'data-m-stagger', 'up'],
    ['.blk .stats', 'data-m-stagger', 'up'],
    ['.blk .mgrid', 'data-m-stagger', 'up'],
    ['.blk .specs', 'data-m-stagger', 'up'],
    ['.blk .hl', 'data-m-stagger', 'start'],
    ['.blk .more', 'data-m-stagger', 'up'],
    ['.legal-hero .wrap', 'data-m-stagger', 'up'],
    ['.roles-grid', 'data-m-stagger', 'scale'],
    ['.faq-list', 'data-m-stagger', 'up'],
    /* single elements */
    ['main .shot', 'data-m', 'scale'],
    ['.blk h2', 'data-m', 'mask'],
    ['.blk > .label', 'data-m', 'fade'],
    ['.blk .mgroup-h', 'data-m', 'start'],
    ['.blk > .lede, .blk > .note', 'data-m', 'up'],
    ['.legal .inner > section', 'data-m', 'up']
  ];
  var TAKEN = '.reveal, .rev, [data-m], [data-m-stagger], #contact, footer';

  AUTO.forEach(function (rule) {
    $$(rule[0]).forEach(function (el) {
      /* a stagger over a lone wrapper staggers the wrapper's children */
      while (rule[1] === 'data-m-stagger' && el.children.length === 1) el = el.children[0];
      if (el.closest(TAKEN) || el.querySelector(TAKEN)) return;
      el.setAttribute(rule[1], rule[2]);
    });
  });

  /* case-study hero shot drifts inside its frame; motion.css oversizes it.
     The .shots grid stays still: oversizing would trim a screenshot's edges */
  $$('main .shot img').forEach(function (img) { if (!img.closest('.shots')) img.setAttribute('data-m-parallax', '-0.06'); });

  /* links inside running copy get a drawn underline */
  $$('.legal .inner p a, .blk p a, .faq-a a').forEach(function (a) { a.classList.add('m-link'); });

  /* ── in-page links glide ── the browser's own smooth scroll rushes long
     distances and stops dead when focus moves, so this one takes its time
     with the distance, follows the target if the page shifts, and lets go
     the moment the visitor scrolls. */
  var glideId = 0;
  var glide = function (el, center, done) {
    var id = ++glideId, from = window.scrollY, t0 = null;
    var goal = function () {
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      var y = r.top + window.scrollY - (center && r.height < vh - 104 ? (vh - r.height) / 2 : 104);
      return clamp(y, 0, root.scrollHeight - vh);
    };
    var dur = clamp(500 + Math.abs(goal() - from) * 0.16, 600, 1600);
    var stop = function () { if (id === glideId) glideId++; };
    var EV = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    EV.forEach(function (n) { window.addEventListener(n, stop, { passive: true }); });
    var end = function () { EV.forEach(function (n) { window.removeEventListener(n, stop); }); };
    requestAnimationFrame(function step(t) {
      if (id !== glideId) { end(); return; }
      if (t0 === null) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      var e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      window.scrollTo({ top: from + (goal() - from) * e, behavior: 'instant' });
      if (p < 1) requestAnimationFrame(step); else { end(); if (done) done(); }
    });
  };
  window.kapreraGlide = glide;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var h = a.getAttribute('href'), el = h.length > 1 && document.getElementById(h.slice(1));
    if (!el || h === '#review') return;
    e.preventDefault();
    if (location.hash !== h) history.pushState(null, '', h);
    glide(el, false, function () {
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      el.style.outline = 'none';
      el.focus({ preventScroll: true });
    });
  });

  /* ── reveals ── */
  var settle = function (el, ms) {
    setTimeout(function () {
      el.classList.add('m-done');
      if (el.hasAttribute('data-m-stagger')) $$(':scope > *', el).forEach(function (c) { c.classList.add('m-done'); });
    }, ms);
  };
  var DUR = 1000, STEP = 80;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      io.unobserve(el);
      el.classList.add('m-in');
      var kids = el.hasAttribute('data-m-stagger') ? el.children.length : 1;
      if (el.hasAttribute('data-m-stagger')) $$(':scope > *', el).forEach(function (c) { c.classList.add('m-in'); });
      settle(el, DUR + 250 + (kids - 1) * STEP + (parseInt(el.style.getPropertyValue('--m-d'), 10) || 0));
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

  $$('[data-m-stagger]').forEach(function (el) {
    $$(':scope > *', el).forEach(function (c, i) { c.style.setProperty('--m-i', Math.min(i, 10)); });
    io.observe(el);
  });
  $$('[data-m]').forEach(function (el) { io.observe(el); });

  /* ── count-up: plain numbers in metric cards tick up from zero ── */
  var COUNT = '.m-v, .stat .big, [data-m-count]';
  var cio = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      var node = e.target.__mNode, to = e.target.__mTo, dp = e.target.__mDp;
      var t0 = null, dur = 1100;
      var tick = function (t) {
        if (t0 === null) t0 = t;
        var p = clamp((t - t0) / dur, 0, 1);
        var v = to * (1 - Math.pow(1 - p, 3));
        node.nodeValue = e.target.__mPre + v.toFixed(dp) + e.target.__mPost;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  $$(COUNT).forEach(function (el) {
    var node = el.firstChild;
    if (!node || node.nodeType !== 3) return;
    var m = node.nodeValue.match(/^(\s*)(\d+(?:\.\d+)?)(\s*)$/);
    if (!m || parseFloat(m[2]) === 0) return;
    el.__mNode = node; el.__mPre = m[1]; el.__mPost = m[3];
    el.__mTo = parseFloat(m[2]);
    el.__mDp = (m[2].split('.')[1] || '').length;
    node.nodeValue = m[1] + (0).toFixed(el.__mDp) + m[3];
    cio.observe(el);
  });

  /* ── scroll-linked: parallax, reading progress, process rail ── */
  var parallax = $$('[data-m-parallax]');
  var rail = document.querySelector('.steps');
  var railSteps = rail ? $$('.step', rail) : [];
  var progress = null;
  if (document.querySelector('.crumb, .legal')) {
    progress = document.createElement('div');
    progress.className = 'm-progress';
    progress.setAttribute('aria-hidden', 'true');
    document.body.appendChild(progress);
  }

  var ticking = false;
  var update = function () {
    ticking = false;
    var vh = window.innerHeight;

    /* measure everything before writing anything, so layout runs once */
    var rects = parallax.map(function (el) { return el.getBoundingClientRect(); });
    var max = progress ? document.documentElement.scrollHeight - vh : 0;
    var rr = railSteps.length > 1 ? rail.getBoundingClientRect() : null;

    parallax.forEach(function (el, i) {
      var r = rects[i];
      if (r.bottom < -200 || r.top > vh + 200) return;
      var f = parseFloat(el.getAttribute('data-m-parallax')) || 0.12;
      var off = (r.top + r.height / 2 - vh / 2) * f;
      /* an image drifting inside a frame stops before it would show an edge */
      if (el.tagName === 'IMG') off = clamp(off, -r.height * 0.035, r.height * 0.035);
      el.style.translate = '0 ' + off.toFixed(1) + 'px';
    });

    if (progress) {
      progress.style.setProperty('--m-p', max > 0 ? clamp(window.scrollY / max, 0, 1).toFixed(4) : 0);
    }

    if (rr) {
      /* the rail fills between 75% and 40% of the viewport height, split
         evenly across the segments between the step nodes */
      var p = clamp((vh * 0.75 - rr.top) / (rr.height + vh * 0.35), 0, 1);
      var segs = railSteps.length - 1;
      railSteps.forEach(function (s, i) {
        s.style.setProperty('--m-rail', clamp(p * segs - i, 0, 1).toFixed(3));
      });
    }
  };
  var onScroll = function () {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  };
  if (parallax.length || progress || railSteps.length) {
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    /* the first measure waits for layout rather than forcing one mid-load */
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(root);
    else update();
  }

  /* each effect eases toward a target in rAF rather than through a CSS
     transition, so the element's own transition list is left untouched */
  var spring = function (el, prop, fmt) {
    var cur = [0, 0], to = [0, 0], raf = 0;
    var loop = function () {
      cur[0] += (to[0] - cur[0]) * 0.16; cur[1] += (to[1] - cur[1]) * 0.16;
      var settled = Math.abs(to[0] - cur[0]) < 0.02 && Math.abs(to[1] - cur[1]) < 0.02;
      if (settled && !to[0] && !to[1]) { el.style[prop] = ''; raf = 0; return; }
      el.style[prop] = fmt(cur[0], cur[1]);
      raf = settled ? 0 : requestAnimationFrame(loop);
    };
    return function (x, y) { to[0] = x; to[1] = y; if (!raf) raf = requestAnimationFrame(loop); };
  };
  /* ── pressed: anything clickable sinks slightly under the pointer and
     springs back on release. Delegated, so late-built controls (slider
     dots, form steps) get it too; deeper for small controls, shallower
     for big cards so they don't look like they're collapsing ── */
  /* [selector, depth in %]; the nearest pressable ancestor wins, so a
     button inside a card presses the button, not the card */
  var PRESS = [
    ['.case-shot, .more-card, .role-card, .case-row, .contact-card, .svc-panel', 1.5],
    ['.btn, .nav-cta, .svc-cta, .fbtn, .step-opt, summary', 3.5],
    ['button, [role="button"], .theme-toggle, .lang-toggle, .menu-btn, .social-link, .brand', 7]
  ];
  var presses = new WeakMap(), held = null;
  var pressTarget = function (node) {
    for (var el = node; el && el.nodeType === 1; el = el.parentElement) {
      for (var i = 0; i < PRESS.length; i++) {
        if (!el.matches(PRESS[i][0])) continue;
        return el.disabled || el.getAttribute('aria-disabled') === 'true' ? null : [el, PRESS[i][1]];
      }
    }
    return null;
  };
  var release = function () {
    if (held) presses.get(held)(0, 0);
    held = null;
  };
  document.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    var hit = pressTarget(e.target);
    if (!hit) return;
    var el = hit[0];
    if (!presses.has(el)) presses.set(el, spring(el, 'scale', function (x) { return (1 - x / 100).toFixed(4); }));
    held = el;
    presses.get(el)(hit[1], 0);
  }, { passive: true });
  ['pointerup', 'pointercancel', 'dragstart', 'blur'].forEach(function (t) {
    (t === 'blur' ? window : document).addEventListener(t, release, { passive: true });
  });
  document.addEventListener('pointerout', function (e) {
    if (held && e.target === held && !held.contains(e.relatedTarget)) release();
  }, { passive: true });

  /* ── pointer effects: mouse and trackpad only ── */
  /* a page can opt out of the leaning buttons and tilting cards */
  if (!finePointer || document.querySelector('[data-m-still]')) return;

  var track = function (el, set, k) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      set(((e.clientX - r.left) / r.width - 0.5) * k[0], ((e.clientY - r.top) / r.height - 0.5) * k[1]);
    });
    el.addEventListener('pointerleave', function () { set(0, 0); });
  };

  /* magnetic: buttons lean a few px toward the cursor */
  $$('.btn-primary, .nav-cta, [data-m-magnet]').forEach(function (el) {
    track(el, spring(el, 'translate', function (x, y) { return x.toFixed(2) + 'px ' + y.toFixed(2) + 'px'; }), [10, 8]);
  });

  /* tilt: cards turn slightly toward the cursor. rotateX + rotateY folded
     into one axis-angle `rotate`, which is exact enough at a few degrees */
  $$('.case-shot, .more-card, .role-card, .c-shot, [data-m-tilt]').forEach(function (el) {
    if (el.parentElement) el.parentElement.style.perspective = '1000px';
    var max = el.classList.contains('case-shot') ? 10 : 8;
    track(el, spring(el, 'rotate', function (x, y) {
      var ax = -y, ay = x, mag = Math.sqrt(ax * ax + ay * ay);
      if (mag < 0.001) return 'none';
      return (ax / mag).toFixed(3) + ' ' + (ay / mag).toFixed(3) + ' 0 ' + mag.toFixed(2) + 'deg';
    }), [max, max]);
  });
})();
