/* ── kaprera · case-study + work pages · shared behaviour ──────────────
   Theme toggle (light/dark) and language toggle (en / ar rtl). The pre-paint
   inline <head> script has already applied the saved/system theme + language
   attributes before first paint; this file wires the toggles and swaps the
   visible text between the data-en / data-ar copies. */
(function () {
  var root = document.documentElement;

  /* ── theme ── */
  var themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    var syncTheme = function () {
      themeToggle.setAttribute('aria-checked', String(root.getAttribute('data-theme') === 'dark'));
    };
    syncTheme();
    themeToggle.addEventListener('click', function () {
      var dark = root.getAttribute('data-theme') === 'dark';
      root.setAttribute('data-theme', dark ? 'light' : 'dark');
      try { localStorage.setItem('theme', dark ? 'light' : 'dark'); } catch (e) {}
      syncTheme();
    });
  }

  /* ── language ── */
  var langToggle = document.getElementById('langToggle');
  var currentLang = root.lang === 'ar' ? 'ar' : 'en';

  var applyLang = function (lang) {
    var ar = lang === 'ar';
    if (ar && window.loadArabicFont) window.loadArabicFont();
    currentLang = lang;
    root.lang = lang;
    root.dir = ar ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-en]').forEach(function (el) {
      var t = el.getAttribute(ar ? 'data-ar' : 'data-en');
      if (t != null) el.textContent = t;
    });
    if (langToggle) langToggle.setAttribute('aria-checked', String(ar));
    try { localStorage.setItem('lang', lang); } catch (e) {}
  };

  /* the pre-paint script set lang/dir; make the visible copy match on load */
  if (currentLang === 'ar') applyLang('ar');

  if (langToggle) {
    langToggle.addEventListener('click', function () {
      applyLang(currentLang === 'ar' ? 'en' : 'ar');
    });
  }

  /* ── nav: scroll condense (mirrors the landing) ── */
  var nav = document.querySelector('header.nav');
  if (nav) {
    var onScroll = function () { nav.classList.toggle('scrolled', window.scrollY > 20); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ── mobile menu (hamburger → centered card) ── */
  var menuBtn = document.getElementById('menuBtn');
  var navLinks = document.getElementById('navLinks');
  if (menuBtn && navLinks) {
    var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    var trapTab = function (container, e) {
      if (e.key !== 'Tab') return;
      var items = [].slice.call(container.querySelectorAll(FOCUSABLE)).filter(function (el) {
        return el.offsetWidth || el.offsetHeight || el.getClientRects().length;
      });
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!container.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    };
    var toggleMenu = function (force) {
      var open = force == null ? !navLinks.classList.contains('open') : force;
      navLinks.classList.toggle('open', open);
      menuBtn.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('no-scroll', open);   // lock page scroll behind the card
      if (open) {
        var firstLink = navLinks.querySelector('a, button');
        if (firstLink) requestAnimationFrame(function () { firstLink.focus(); });
      } else if (document.activeElement && navLinks.contains(document.activeElement)) {
        menuBtn.focus();   // hand focus back to the trigger, never to <body>
      }
    };
    menuBtn.addEventListener('click', function () { toggleMenu(); });
    navLinks.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { toggleMenu(false); });
    });
    /* tap the dimmed backdrop (outside the card) to close */
    navLinks.addEventListener('click', function (e) { if (e.target === navLinks) toggleMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) { toggleMenu(false); menuBtn.focus(); }
    });
    /* Tab stays inside the open menu */
    navLinks.addEventListener('keydown', function (e) {
      if (navLinks.classList.contains('open')) trapTab(navLinks, e);
    });
  }

  /* ── demo videos: play while on screen, never under reduced motion ── */
  document.querySelectorAll('.shot-video').forEach(function (fig) {
    var video = fig.querySelector('video');
    var btn = fig.querySelector('.demo-toggle');
    if (!video || !btn) return;
    video.removeAttribute('controls');
    btn.hidden = false;
    var label = btn.querySelector('span');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var userPaused = reduce;
    var sync = function () {
      var paused = video.paused;
      btn.classList.toggle('is-paused', paused);
      btn.setAttribute('aria-pressed', String(paused));
      var ar = root.lang === 'ar';
      label.setAttribute('data-en', paused ? 'Play demo' : 'Pause demo');
      label.setAttribute('data-ar', paused ? 'تشغيل العرض' : 'إيقاف العرض');
      label.textContent = label.getAttribute(ar ? 'data-ar' : 'data-en');
    };
    var play = function () { var pr = video.play(); if (pr && pr.catch) pr.catch(function () { sync(); }); };
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    btn.addEventListener('click', function () {
      if (video.paused) { userPaused = false; play(); } else { userPaused = true; video.pause(); }
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting && !userPaused) play();
          else if (!e.isIntersecting && !video.paused) video.pause();
        });
      }, { threshold: 0.25 }).observe(video);
    } else if (!userPaused) play();
    sync();
  });
})();
