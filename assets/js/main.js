/* History Time Travel — site scripts */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Loading screen ---------- */
  (function () {
    var loader = $('#loader');
    if (!loader) return;
    var icons = $$('.loader-icons svg', loader);
    var start = Date.now(), minTime = reduce ? 0 : 1500, i = 0, timer;
    function light() { if (i < icons.length) { icons[i++].classList.add('lit'); } }
    if (!reduce) { timer = setInterval(light, 230); } else { icons.forEach(function (s) { s.classList.add('lit'); }); }
    function finish() {
      clearInterval(timer);
      icons.forEach(function (s) { s.classList.add('lit'); });
      loader.classList.add('done');
      document.body.classList.remove('is-loading');
    }
    function whenReady() { setTimeout(finish, Math.max(0, minTime - (Date.now() - start))); }
    if (document.readyState === 'complete') whenReady(); else window.addEventListener('load', whenReady);
    setTimeout(finish, 6000); // never block the page for long
    loader.addEventListener('click', finish);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !loader.classList.contains('done')) finish(); });
  })();

  /* ---------- Header: solid on scroll, active section ---------- */
  var header = $('#header');
  function onScroll() { header.classList.toggle('scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var navLinks = $$('.main-nav a, .dock-panel a[href^="#"]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = '#' + en.target.id;
        navLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { io.observe(s); });
  }

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('#menuBtn'), mobileNav = $('#mobileNav');
  menuBtn.addEventListener('click', function () {
    var open = mobileNav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  $$('a', mobileNav).forEach(function (a) { a.addEventListener('click', function () { mobileNav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }); });

  /* ---------- Side dock ---------- */
  var dock = $('#dock'), dockTab = $('#dockTab');
  function setDock(open) { dock.classList.toggle('open', open); dockTab.setAttribute('aria-expanded', open); dockTab.setAttribute('aria-label', open ? 'Hide quick links' : 'Show quick links'); }
  setDock(window.innerWidth >= 1600);
  dockTab.addEventListener('click', function () { setDock(!dock.classList.contains('open')); });

  /* ---------- Hero: "Tap anywhere to start" ---------- */
  var heroArt = $('#heroArt');
  function start() { $('#game').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); }
  heroArt.addEventListener('click', start);
  heroArt.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start(); } });

  /* ---------- Swipe helper (touch) ---------- */
  function onSwipe(el, fn) {
    var x0 = null, y0 = 0;
    el.addEventListener('touchstart', function (e) { if (e.touches.length !== 1) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) fn(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  /* ---------- Carousel ---------- */
  (function () {
    var car = $('#carousel'); if (!car) return;
    var slides = $$('.car-slide', car), track = $('.car-track', car);
    slides.forEach(function (s) { var im = $('img', s), f = im.cloneNode(); f.className = 'fill'; f.alt = ''; f.setAttribute('aria-hidden', 'true'); s.insertBefore(f, im); });
    var dotsBox = $('.car-dots', car), pauseBtn = $('.car-pause', car), idx = 0, auto;
    var paused = reduce;   // user pressed pause (or prefers reduced motion)
    var held = false;      // pointer or keyboard focus is inside the carousel
    var dots = slides.map(function (s, n) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', 'Screen ' + (n + 1) + ' of ' + slides.length);
      b.addEventListener('click', function () { go(n); });
      dotsBox.appendChild(b); return b;
    });
    function go(n) {
      idx = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { var on = k === idx; s.classList.toggle('is-active', on); s.setAttribute('aria-hidden', on ? 'false' : 'true'); });
      dots.forEach(function (d, k) { if (k === idx) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      sync();
    }
    function sync() {
      clearInterval(auto);
      if (!paused && !held && !document.hidden) auto = setInterval(function () { go(idx + 1); }, 5000);
      // announce slide changes only when the user drives them, not the timer
      track.setAttribute('aria-live', paused ? 'polite' : 'off');
    }
    function setPaused(p) {
      paused = p;
      pauseBtn.setAttribute('aria-pressed', p ? 'true' : 'false');
      pauseBtn.setAttribute('aria-label', p ? 'Play slideshow' : 'Pause slideshow');
      sync();
    }
    pauseBtn.addEventListener('click', function () { setPaused(!paused); });
    $('.car-btn.prev', car).addEventListener('click', function () { go(idx - 1); });
    $('.car-btn.next', car).addEventListener('click', function () { go(idx + 1); });
    car.addEventListener('mouseenter', function () { held = true; sync(); });
    car.addEventListener('mouseleave', function () { held = car.contains(document.activeElement); sync(); });
    car.addEventListener('focusin', function () { held = true; sync(); });
    car.addEventListener('focusout', function (e) { if (!car.contains(e.relatedTarget)) { held = car.matches(':hover'); sync(); } });
    document.addEventListener('visibilitychange', sync);
    onSwipe(car, function (d) { go(idx + d); });
    setPaused(paused); go(0);
  })();

  /* ---------- Tabs: click + arrow keys (roving tabindex) ---------- */
  function setupTabs(tabs, onSelect) {
    function select(t, focus) {
      tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1; });
      if (focus) t.focus();
      onSelect(t);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t, false); });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = tabs.length - 1;
        if (n === null) return;
        e.preventDefault(); select(tabs[n], true);
      });
    });
  }

  /* ---------- Story / Play / Learn tabs ---------- */
  var infoTabs = $$('.info-tabs [role="tab"]');
  setupTabs(infoTabs, function (t) {
    infoTabs.forEach(function (x) { document.getElementById(x.getAttribute('aria-controls')).hidden = x !== t; });
  });

  /* ---------- Book strips ---------- */
  $$('.strip-head').forEach(function (h) {
    h.addEventListener('click', function () {
      var strip = h.parentNode, open = !strip.classList.contains('open');
      strip.classList.toggle('open', open);
      h.setAttribute('aria-expanded', open);
    });
  });

  /* ---------- Gallery filter + lightbox ---------- */
  var tabs = $$('.tabs .tab'), cards = $$('#grid .card');
  setupTabs(tabs, function (t) {
    var f = t.dataset.f;
    cards.forEach(function (c) { c.hidden = !(f === 'all' || c.dataset.c === f); });
  });
  var lb = $('#lb'), lbImg = $('img', lb), lbCap = $('.cap', lb), cur = 0, opener = null;
  var lbButtons = $$('button', lb);
  function visible() { return cards.filter(function (c) { return !c.hidden; }); }
  function show(k) {
    var v = visible(); cur = (k + v.length) % v.length;
    var c = v[cur], im = $('img', c);
    lbImg.src = im.src; lbImg.alt = im.alt; lbCap.innerHTML = $('.cap', c).innerHTML;
  }
  function openLb(c) {
    opener = c; show(visible().indexOf(c));
    lb.hidden = false; lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    $('.x', lb).focus();
  }
  function closeLb() {
    if (!lb.classList.contains('open')) return;
    lb.classList.remove('open'); lb.hidden = true;
    document.body.style.overflow = '';
    if (opener) opener.focus();
  }
  cards.forEach(function (c) { c.addEventListener('click', function () { openLb(c); }); });
  $('.x', lb).addEventListener('click', closeLb);
  $('.prev', lb).addEventListener('click', function () { show(cur - 1); });
  $('.next', lb).addEventListener('click', function () { show(cur + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  onSwipe(lb, function (d) { show(cur + d); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowLeft') show(cur - 1);
    else if (e.key === 'ArrowRight') show(cur + 1);
    else if (e.key === 'Tab') {
      // keep focus inside the viewer
      var i = lbButtons.indexOf(document.activeElement);
      var n = e.shiftKey ? (i <= 0 ? lbButtons.length - 1 : i - 1) : (i === -1 || i === lbButtons.length - 1 ? 0 : i + 1);
      e.preventDefault(); lbButtons[n].focus();
    }
  });
})();
