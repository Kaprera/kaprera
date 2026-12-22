/* kaprera cookie consent — lightweight, bilingual (en/ar), theme-aware */
(function () {
  var KEY = 'cookie-consent';
  if (localStorage.getItem(KEY)) return;

  var T = {
    en: {
      msg: 'We use cookies to improve the site and analyse traffic. See our',
      policy: 'privacy policy',
      tail: '.',
      accept: 'Accept all',
      decline: 'Necessary only'
    },
    ar: {
      msg: 'نستخدم ملفات تعريف الارتباط لتحسين الموقع وتحليل الزيارات. اطّلع على',
      policy: 'سياسة الخصوصية',
      tail: '.',
      accept: 'قبول الكل',
      decline: 'الضرورية فقط'
    }
  };

  /* a slim bar along the bottom edge. The page gets the same height of padding
     while it is up, so it never hides the end of the page */
  var css =
    '.ck-bar{position:fixed;z-index:80;inset-inline:0;bottom:0;background:var(--white,#fff);color:var(--ink,#0b1220);' +
    'border-top:1px solid var(--hair,#dfe7ec);padding:6px 24px;display:flex;align-items:center;justify-content:center;gap:6px 24px;' +
    'font-family:Inter,system-ui,sans-serif;transform:translateY(100%);transition:transform .4s cubic-bezier(.22,1,.36,1),visibility .4s}' +
    '.ck-bar.ck-show{transform:none}' +
    '.ck-bar.ck-hide{transform:translateY(100%)}' +
    /* phones: steps aside while the short form is on screen */
    '@media(max-width:719px){.ck-bar{flex-direction:column;align-items:stretch;padding:10px 16px 6px}' +
    '.ck-bar.ck-away{transform:translateY(100%);visibility:hidden}}' +
    '.ck-text{margin:0;font-size:14px;line-height:1.45;color:var(--muted,#58595b)}' +
    '.ck-link{color:var(--blue-text,#0079a8);font-weight:600;text-decoration:underline;text-underline-offset:3px}' +
    '.ck-actions{display:flex;gap:8px;flex:none}' +
    /* both choices carry the same weight, so neither is the "default" */
    '.ck-btn{font:inherit;font-weight:600;font-size:14px;padding:0 16px;min-height:44px;border-radius:999px;cursor:pointer;' +
    'background:transparent;color:var(--blue-text,#0079a8);border:0;transition:background .2s}' +
    '.ck-btn:hover{background:var(--bg-soft,#f3f9fc)}' +
    '.ck-btn:focus-visible{outline:2px solid var(--blue,#008cc1);outline-offset:-2px}' +
    '@media(max-width:719px){.ck-btn{flex:1}}' +
    'html[lang="ar"] .ck-bar{font-family:Cairo,system-ui,sans-serif}' +
    '@media(prefers-reduced-motion:reduce){.ck-bar{transition:none}}';

  function init() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    var bar = document.createElement('div');
    bar.className = 'ck-bar';
    // a dialog is not a live region; announcing it both ways makes screen
    // readers read the banner twice
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'cookie consent');
    bar.innerHTML =
      '<p class="ck-text"></p>' +
      '<div class="ck-actions">' +
      '<button type="button" class="ck-btn ck-decline"></button>' +
      '<button type="button" class="ck-btn ck-accept"></button>' +
      '</div>';
    document.body.appendChild(bar);

    var textEl = bar.querySelector('.ck-text');
    var acceptEl = bar.querySelector('.ck-accept');
    var declineEl = bar.querySelector('.ck-decline');

    function render() {
      var ar = document.documentElement.lang === 'ar';
      var t = ar ? T.ar : T.en;
      textEl.innerHTML =
        t.msg + ' <a class="ck-link" href="/privacy-policy">' + t.policy + '</a>' + t.tail;
      acceptEl.textContent = t.accept;
      declineEl.textContent = t.decline;
    }
    render();

    // keep the banner in sync with the site's language toggle
    new MutationObserver(render).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang']
    });

    var form = document.getElementById('review');
    if (form && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        bar.classList.toggle('ck-away', es[es.length - 1].isIntersecting);
      }, { rootMargin: '0px 0px -100px 0px' }).observe(form);
    }

    function dismiss(value) {
      try { localStorage.setItem(KEY, value); } catch (e) {}
      // let analytics/SEO scripts react without a page reload
      document.dispatchEvent(new CustomEvent('cookieconsent', { detail: value }));
      document.body.style.paddingBottom = '';
      bar.classList.remove('ck-show');
      bar.classList.add('ck-hide');
      setTimeout(function () { bar.remove(); style.remove(); }, 500);
    }
    // 'all' = analytics/marketing allowed · 'necessary' = strictly necessary only
    acceptEl.addEventListener('click', function () { dismiss('all'); });
    declineEl.addEventListener('click', function () { dismiss('necessary'); });

    document.body.style.paddingBottom = bar.offsetHeight + 'px';
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { bar.classList.add('ck-show'); });
    });
  }

  // wait for the intro overlay to finish before adding a fourth thing to look at
  function whenSettled() {
    if (!document.getElementById('preloader')) { init(); return; }
    var started = false;
    var go = function () { if (!started) { started = true; init(); } };
    document.addEventListener('kaprera:loaded', go, { once: true });
    setTimeout(go, 3000);   // safety net if the event never fires
  }

  if (document.body) whenSettled();
  else document.addEventListener('DOMContentLoaded', whenSettled);
})();
