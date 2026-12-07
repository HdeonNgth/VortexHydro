/* ==========================================================================
   PLT Mikro-Hidro — Core Application
   Multi-Page SPA Router, Toolsbar & Calculator, 8-Point Diagram,
   Leader-Only "Tentang Kami" + Division Members Modal, Theme & Search
   ========================================================================== */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var H = document.documentElement;
  var isMobileLite = window.matchMedia && window.matchMedia('(max-width: 768px)').matches;
  var reducedMotion = isMobileLite || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- 1. Multi-Page SPA Hash Router ---------- */
  var PAGES = ['beranda', 'eksplorasi', 'tentang', 'dokumentasi', 'tentang-kami', 'dashboard'];
  var TITLES = {
    beranda: 'PLT Mikro-Hidro — Pembangkit Listrik Tenaga Mikro-Hidro',
    eksplorasi: 'Eksplorasi 3D | PLT Mikro-Hidro',
    tentang: 'Cara Kerja Sistem | PLT Mikro-Hidro',
    dokumentasi: 'Dokumentasi & Spesifikasi | PLT Mikro-Hidro',
    'tentang-kami': 'Tentang Kami | PLT Mikro-Hidro',
    dashboard: 'Dashboard | PLT Mikro-Hidro'
  };
  var hdr = $('hdr');
  var lgn = $('lgn'), lgnLens = $('lgn-lens'), prevLensRect = null, lensAnim = null;

  function emitWaterDrops(targetEl) {
    if (!lgn || !targetEl || reducedMotion || !targetEl.offsetWidth) return;
    var cx = targetEl.offsetLeft + targetEl.offsetWidth / 2;
    var cy = targetEl.offsetTop + targetEl.offsetHeight / 2;
    var ring = document.createElement('span');
    ring.className = 'lgn-ripple';
    ring.style.left = targetEl.offsetLeft + 'px';
    ring.style.top = targetEl.offsetTop + 'px';
    ring.style.width = targetEl.offsetWidth + 'px';
    ring.style.height = targetEl.offsetHeight + 'px';
    lgn.appendChild(ring);
    if (ring.animate) {
      ring.animate([
        { transform: 'scale(0.95)', opacity: 0.7 },
        { transform: 'scale(1.18, 1.42)', opacity: 0 }
      ], { duration: 560, easing: 'ease-out' }).onfinish = function () { ring.remove(); };
    } else {
      setTimeout(function () { ring.remove(); }, 560);
    }

    for (var i = 0; i < 6; i++) {
      var drop = document.createElement('span');
      drop.className = 'lgn-drop';
      var spreadX = (Math.random() - 0.5) * (targetEl.offsetWidth * 0.72);
      var liftY = -(12 + Math.random() * 18);
      var fallY = 18 + Math.random() * 12;
      var sz = 4 + Math.random() * 4;
      drop.style.width = sz.toFixed(1) + 'px';
      drop.style.height = (sz * 1.15).toFixed(1) + 'px';
      drop.style.left = (cx + spreadX * 0.35) + 'px';
      drop.style.top = (cy - 4) + 'px';
      lgn.appendChild(drop);
      if (drop.animate) {
        drop.animate([
          { transform: 'translate(0, 0) scale(0.2)', opacity: 0 },
          { transform: 'translate(' + spreadX.toFixed(1) + 'px, ' + liftY.toFixed(1) + 'px) scale(1.1)', opacity: 0.95, offset: 0.42 },
          { transform: 'translate(' + (spreadX * 1.3).toFixed(1) + 'px, ' + fallY.toFixed(1) + 'px) scale(0.55)', opacity: 0 }
        ], { duration: 560 + Math.random() * 200, easing: 'cubic-bezier(.25,.7,.45,1)', delay: i * 24 }).onfinish = (function (el) {
          return function () { el.remove(); };
        })(drop);
      } else {
        setTimeout((function (el) { return function () { el.remove(); }; })(drop), 650);
      }
    }
  }

  function placeNavLens(animate) {
    if (!lgn || !lgnLens) return;
    var active = lgn.querySelector('a[aria-current="page"]');
    if (!active || !active.offsetWidth) {
      lgnLens.classList.remove('is-ready');
      prevLensRect = null;
      return;
    }
    var r = { l: active.offsetLeft, t: active.offsetTop, w: active.offsetWidth, h: active.offsetHeight };
    if (lensAnim) { lensAnim.cancel(); lensAnim = null; }
    if (animate && prevLensRect && !reducedMotion && lgnLens.animate) {
      var uL = Math.min(prevLensRect.l, r.l);
      var uW = Math.max(prevLensRect.l + prevLensRect.w, r.l + r.w) - uL;
      lensAnim = lgnLens.animate([
        { left: prevLensRect.l + 'px', top: prevLensRect.t + 'px', width: prevLensRect.w + 'px', height: prevLensRect.h + 'px' },
        { left: uL + 'px', top: r.t + 'px', width: uW + 'px', height: r.h + 'px', offset: 0.44 },
        { left: r.l + 'px', top: r.t + 'px', width: r.w + 'px', height: r.h + 'px' }
      ], { duration: 480, easing: 'cubic-bezier(.22, 1.08, .36, 1)' });
      emitWaterDrops(active);
    }
    lgnLens.style.left = r.l + 'px';
    lgnLens.style.top = r.t + 'px';
    lgnLens.style.width = r.w + 'px';
    lgnLens.style.height = r.h + 'px';
    lgnLens.classList.add('is-ready');
    prevLensRect = r;
  }

  var navBurger = $('nav-burger');
  var navMobile = $('nav-mobile');
  function closeMobileNav() {
    if (navMobile) navMobile.hidden = true;
    if (navBurger) navBurger.setAttribute('aria-expanded', 'false');
  }
  if (navBurger && navMobile) {
    navBurger.addEventListener('click', function () {
      var willOpen = navMobile.hidden;
      navMobile.hidden = !willOpen;
      navBurger.setAttribute('aria-expanded', String(willOpen));
    });
    document.addEventListener('click', function (e) {
      if (!navMobile.hidden && hdr && !hdr.contains(e.target)) closeMobileNav();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !navMobile.hidden) closeMobileNav();
    });
  }

  function updateHeaderState(routeId) {
    if (!hdr) return;
    var solid = window.scrollY > 28;
    hdr.classList.toggle('is-scrolled', solid);
    hdr.classList.toggle('is-dark-page', routeId === 'tentang-kami');
  }

  var firstRoute = true;
  function route() {
    closeMobileNav();
    var raw = (location.hash || '#beranda').slice(1);
    var scrollFaq = false;
    var scrollKontak = false;
    if (raw === 'faq') { raw = 'tentang'; scrollFaq = true; }
    else if (raw === 'kontak') { raw = 'beranda'; scrollKontak = true; }
    else if (raw === 'struktur-tim' || raw === 'tim') { raw = 'tentang-kami'; }
    else if (raw === 'teknologi' || raw === 'cara-kerja' || raw === 'inovasi') { raw = 'tentang'; }
    else if (raw === '3d' || raw === 'eksplorasi-3d' || raw === 'model-3d') { raw = 'eksplorasi'; }

    var active = PAGES.indexOf(raw) >= 0 ? raw : 'beranda';
    PAGES.forEach(function (id) {
      var el = $(id);
      if (el) el.hidden = (id !== active);
    });

    var navActiveKey = scrollKontak ? 'kontak' : active;
    $$('[data-nav-link]').forEach(function (a) {
      var k = a.getAttribute('data-k');
      if (k === navActiveKey) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    var footer = document.querySelector('.footer');
    if (footer) footer.hidden = (active === 'dashboard' || active === 'eksplorasi');

    if (active !== 'eksplorasi') {
      document.body.classList.remove('vx3d-sheet-open');
    }

    document.title = TITLES[active] || TITLES.beranda;
    updateHeaderState(active);
    requestAnimationFrame(function () { placeNavLens(!firstRoute); firstRoute = false; });

    if (scrollFaq) {
      setTimeout(function () {
        var fq = $('faq-sec');
        if (fq) fq.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }, 40);
    } else if (scrollKontak) {
      setTimeout(function () {
        var kt = $('kontak');
        if (kt) kt.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo(0, 0);
    }
    var docVid = $('doc-recap-video');
    if (docVid) {
      if (active === 'dokumentasi') {
        docVid.muted = true;
        var p = docVid.play();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } else {
        docVid.pause();
      }
    }
    if (typeof window.__vxRefreshScroll === 'function') {
      requestAnimationFrame(window.__vxRefreshScroll);
    }
    if (active === 'beranda') {
      if (typeof window.__vxHeroResize === 'function') {
        requestAnimationFrame(window.__vxHeroResize);
        setTimeout(window.__vxHeroResize, 80);
      }
      if (!scrollKontak && typeof window.__vxReplayHero === 'function') {
        window.__vxReplayHero();
      }
    }
    if (active === 'eksplorasi' && typeof window.__vx3dResize === 'function') {
      requestAnimationFrame(window.__vx3dResize);
      setTimeout(window.__vx3dResize, 80);
    }
  }

  window.addEventListener('hashchange', route);
  window.addEventListener('resize', function () {
    if (window.innerWidth > 920) closeMobileNav();
    prevLensRect = null;
    placeNavLens(false);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { prevLensRect = null; placeNavLens(false); });
  window.addEventListener('scroll', function () {
    var cur = (location.hash || '#beranda').slice(1);
    updateHeaderState(PAGES.indexOf(cur) >= 0 ? cur : 'beranda');
  }, { passive: true });
  route();

  /* ---------- 2. Theme Toggle (Light / Dark) ---------- */
  var SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
  var MOON = '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>';

  function syncThemeIcons() {
    var dark = H.dataset.theme === 'dark';
    $$('[data-theme-toggle]').forEach(function (btn) {
      var svg = btn.querySelector('svg');
      if (svg) svg.innerHTML = dark ? SUN : MOON;
      btn.setAttribute('aria-pressed', String(dark));
      var lbl = dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap';
      btn.setAttribute('aria-label', lbl);
      btn.setAttribute('title', lbl);
    });
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-theme-toggle]');
    if (!btn) return;
    H.dataset.theme = H.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('vxt', H.dataset.theme); } catch (_) {}
    syncThemeIcons();
  });
  syncThemeIcons();

  /* ---------- 3. Scroll Animations Engine (Hero IN/OUT + Bi-Directional Desktop Scroll Reveals) ---------- */
  (function initScrollAnimations() {
    var progressBar = $('scroll-progress');
    var heroEl = document.querySelector('.hero');
    var heroImg = document.querySelector('.hero__media img');
    var heroRing = document.querySelector('.hero__vortex-ring');
    var heroTop = document.querySelector('.hero__top');
    var heroBottom = document.querySelector('.hero__bottom');
    var heroCue = document.querySelector('.hero__scroll-cue');
    var berandaEl = $('beranda');

    /* 3a. Bi-Directional Scroll Reveal Observer (Disabled on smartphones for lightweight rendering) */
    var revObs = null;
    if (!isMobileLite && 'IntersectionObserver' in window) {
      revObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-visible');
          } else {
            en.target.classList.remove('is-visible');
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    }
    function observeReveals() {
      $$('[data-reveal]').forEach(function (el) {
        if (revObs) {
          revObs.unobserve(el);
          revObs.observe(el);
        } else {
          el.classList.add('is-visible');
        }
      });
    }

    /* 3b. Scroll-Scrubbed Word-by-Word Text Illumination ([data-scroll-words]) */
    var wordBlocks = [];
    function wrapTextWords(node, bucket) {
      if (node.nodeType === 3) {
        var txt = node.nodeValue;
        if (!txt || !txt.trim()) return;
        var frag = document.createDocumentFragment();
        var parts = txt.split(/(\s+)/);
        parts.forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
          } else {
            var sp = document.createElement('span');
            sp.className = 'sw-word';
            sp.textContent = part;
            bucket.push(sp);
            frag.appendChild(sp);
          }
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === 1) {
        Array.prototype.slice.call(node.childNodes).forEach(function (child) {
          wrapTextWords(child, bucket);
        });
      }
    }
    if (!isMobileLite) {
      $$('[data-scroll-words]').forEach(function (el) {
        var bucket = [];
        wrapTextWords(el, bucket);
        if (bucket.length) wordBlocks.push({ el: el, words: bucket });
      });
    }

    /* Smooth scroll cue button inside Hero (does not hijack SPA hash) */
    if (heroCue) {
      heroCue.addEventListener('click', function (e) {
        e.preventDefault();
        var target = $('manifesto');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    /* 3c. Unified rAF Scroll Tick (Hero Scroll-OUT / Scroll-IN + Parallax + Word Illumination) */
    var ticking = false;
    function updateScrollFX() {
      ticking = false;
      var sy = window.scrollY || window.pageYOffset || 0;
      var vh = window.innerHeight || 800;
      var maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);

      /* Top Scroll Progress Hairline */
      if (progressBar) {
        var pct = Math.min(1, Math.max(0, sy / maxScroll));
        progressBar.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
      }

      /* Hero Scroll-OUT & Scroll-Back-IN Animation */
      if (heroEl && berandaEl && !berandaEl.hidden) {
        var heroH = heroEl.offsetHeight || vh;
        var outProg = Math.min(1, Math.max(0, sy / Math.max(260, heroH * 0.78)));

        if (heroImg && sy < heroH * 1.3) {
          var imgScale = 1.04 + outProg * 0.1;
          heroImg.style.transform = 'translate3d(0,' + (sy * 0.22).toFixed(1) + 'px,0) scale(' + imgScale.toFixed(3) + ')';
        }
        if (heroRing && sy < heroH * 1.3) {
          heroRing.style.opacity = (0.85 * (1 - outProg)).toFixed(3);
          heroRing.style.transform = 'translate(-50%, -50%) scale(' + (1 + outProg * 0.22).toFixed(3) + ')';
        }
        if (heroTop) {
          if (outProg <= 0.002) {
            heroTop.style.transform = '';
            heroTop.style.opacity = '';
            heroTop.style.filter = '';
          } else {
            var topOp = Math.max(0, 1 - outProg * 1.28);
            var topScale = 1 - outProg * 0.06;
            heroTop.style.transform = 'translate3d(0,' + (-outProg * 72).toFixed(1) + 'px,0) scale(' + topScale.toFixed(3) + ')';
            heroTop.style.opacity = topOp.toFixed(3);
            heroTop.style.filter = 'blur(' + (outProg * 5).toFixed(1) + 'px)';
          }
        }
        if (heroBottom) {
          if (outProg <= 0.002) {
            heroBottom.style.transform = '';
            heroBottom.style.opacity = '';
          } else {
            heroBottom.style.transform = 'translate3d(0,' + (-outProg * 48).toFixed(1) + 'px,0)';
            heroBottom.style.opacity = Math.max(0, 1 - outProg * 1.55).toFixed(3);
          }
        }
        if (heroCue) {
          if (outProg <= 0.002) {
            heroCue.style.transform = '';
            heroCue.style.opacity = '';
          } else {
            heroCue.style.transform = 'translate3d(0,' + (-outProg * 28).toFixed(1) + 'px,0)';
            heroCue.style.opacity = Math.max(0, 1 - outProg * 2.4).toFixed(3);
          }
        }
      }

      /* Scroll-Scrubbed Word Illumination */
      for (var i = 0; i < wordBlocks.length; i++) {
        var wb = wordBlocks[i];
        var page = wb.el.closest('.page');
        if (page && page.hidden) continue;
        var rect = wb.el.getBoundingClientRect();
        var start = vh * 0.92;
        var end = vh * 0.22;
        var prog = (start - rect.top) / Math.max(1, start - end + rect.height * 0.45);
        prog = Math.min(1, Math.max(0, prog));
        var n = wb.words.length;
        for (var w = 0; w < n; w++) {
          var threshold = w / n;
          var local = Math.min(1, Math.max(0, (prog - threshold) * (n * 0.32 + 2.4)));
          wb.words[w].style.opacity = (0.18 + local * 0.82).toFixed(2);
        }
      }
    }

    function requestTick() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScrollFX);
      }
    }

    window.addEventListener('scroll', requestTick, { passive: true });
    window.addEventListener('resize', requestTick, { passive: true });
    window.__vxRefreshScroll = function () {
      observeReveals();
      updateScrollFX();
    };
    observeReveals();
    updateScrollFX();
  })();

  /* ---------- 4. Restored Vortex Toolsbar, Palette Modes & Kalkulator Daya ---------- */
  (function initToolsbar() {
    var vxt = $('vxt'), vxb = $('vxb'), vxm = $('vxm'), vxp = $('vxp'), vxc = $('vxc');
    var vxpal = $('vxpal'), vxpc = $('vxpc'), palList = $('pal-list');
    if (!vxt || !vxb || !vxm) return;

    function closeAll() {
      vxm.hidden = true;
      if (vxp) vxp.hidden = true;
      if (vxpal) vxpal.hidden = true;
      vxt.classList.remove('is-open');
      vxb.setAttribute('aria-expanded', 'false');
    }

    vxb.addEventListener('click', function () {
      var willOpen = vxm.hidden;
      vxm.hidden = !willOpen;
      if (!willOpen) {
        if (vxp) vxp.hidden = true;
        if (vxpal) vxpal.hidden = true;
      }
      vxt.classList.toggle('is-open', willOpen);
      vxb.setAttribute('aria-expanded', String(willOpen));
    });

    if (vxc && vxp) vxc.addEventListener('click', function () { vxp.hidden = true; });
    if (vxpc && vxpal) vxpc.addEventListener('click', function () { vxpal.hidden = true; });

    /* Color Palette Switcher */
    function syncPalButtons() {
      var curPal = H.dataset.pal || 'vortex';
      $$('[data-pal-pick]').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-pal-pick') === curPal);
      });
    }
    if (palList) {
      palList.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-pal-pick]');
        if (!btn) return;
        var pal = btn.getAttribute('data-pal-pick');
        H.dataset.pal = pal;
        try { localStorage.setItem('vxpal', pal); } catch (_) {}
        syncPalButtons();
        window.dispatchEvent(new CustomEvent('vx:palettechange', { detail: { pal: pal } }));
      });
    }
    syncPalButtons();

    vxm.addEventListener('click', function (e) {
      var item = e.target.closest('[data-tool]');
      if (!item) {
        if (e.target.closest('[data-vx-admin-login]') || e.target.closest('[data-theme-toggle]') || e.target.closest('[data-language-toggle]')) closeAll();
        return;
      }
      var tool = item.getAttribute('data-tool');
      if (tool === 'calc' && vxp) {
        if (vxpal) vxpal.hidden = true;
        vxp.hidden = !vxp.hidden;
      } else if (tool === 'palette' && vxpal) {
        if (vxp) vxp.hidden = true;
        vxpal.hidden = !vxpal.hidden;
      }
    });

    document.addEventListener('click', function (e) {
      if (!vxt.contains(e.target) && (!vxm.hidden || (vxp && !vxp.hidden) || (vxpal && !vxpal.hidden))) closeAll();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAll();
    });

    /* Kalkulator Daya Mikro-hidro */
    function calcPower() {
      var q = Math.max(0, +($('vq') && $('vq').value) || 0);
      var h = Math.max(0, +($('vh') && $('vh').value) || 0);
      var eff = Math.min(100, Math.max(0, +($('ve') && $('ve').value) || 0)) / 100;
      var w = 9.81 * q * h * eff;
      if ($('vr')) $('vr').textContent = w >= 1000 ? (w / 1000).toFixed(2) + ' kW' : w.toFixed(1) + ' W';
    }
    ['vq', 'vh', 've'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', calcPower);
    });
    calcPower();
  })();

  /* ---------- 4b. Hero Ambient Water Stream Canvas & Component Carousel ---------- */
  (function initHeroWaterAndCarousel() {
    var canvas = $('hero-water');
    if (canvas && canvas.getContext && !reducedMotion) {
      var ctx = canvas.getContext('2d');
      var drops = [];
      for (var i = 0; i < 36; i++) {
        drops.push({
          x: Math.random(), y: 0.1 + Math.random() * 0.8,
          len: 28 + Math.random() * 64, spd: 0.04 + Math.random() * 0.08,
          a: 0.08 + Math.random() * 0.18
        });
      }
      var last = performance.now();
      function draw(now) {
        var dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        var beranda = $('beranda');
        if (beranda && !beranda.hidden) {
          var w = canvas.width, h = canvas.height;
          ctx.clearRect(0, 0, w, h);
          for (var j = 0; j < drops.length; j++) {
            var d = drops[j];
            d.x += dt * d.spd;
            if (d.x > 1.15) { d.x = -0.15; d.y = 0.12 + Math.random() * 0.78; }
            var px = d.x * w, py = d.y * h + Math.sin(d.x * 8 + now * 0.0014) * 14;
            var g = ctx.createLinearGradient(px - d.len, py, px + d.len, py);
            g.addColorStop(0, 'rgba(144,224,239,0)');
            g.addColorStop(0.5, 'rgba(144,224,239,' + d.a.toFixed(2) + ')');
            g.addColorStop(1, 'rgba(0,168,232,0)');
            ctx.strokeStyle = g;
            ctx.lineWidth = 1.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(px - d.len, py);
            ctx.lineTo(px + d.len, py);
            ctx.stroke();
          }
        }
        requestAnimationFrame(draw);
      }
      requestAnimationFrame(draw);
    }

    var track = $('comp-track'), prevB = $('comp-prev'), nextB = $('comp-next');
    if (track && prevB && nextB) {
      function stepSize() {
        var first = track.querySelector('.comp-tile');
        return first ? first.offsetWidth + 20 : 340;
      }
      function syncBtns() {
        prevB.disabled = track.scrollLeft <= 4;
        nextB.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 6;
      }
      prevB.addEventListener('click', function () { track.scrollBy({ left: -stepSize(), behavior: 'smooth' }); });
      nextB.addEventListener('click', function () { track.scrollBy({ left: stepSize(), behavior: 'smooth' }); });
      track.addEventListener('scroll', syncBtns, { passive: true });
      window.addEventListener('resize', syncBtns);
      syncBtns();
    }
  })();

  /* ---------- 5. Interactive Swipe Flow — How It Works (#tentang) ---------- */
  (function initHowItWorks() {
    var root = $('hiw-root');
    if (!root) return;

    /* 6 langkah sirkulasi air: urutan sama dengan rail */
    var STEPS = [
      { title: 'Air Masuk', desc: 'Air dari bak penenang atas mengalir stabil masuk ke saluran akrilik miring menuju turbin kincir.', chips: ['Saluran Akrilik', 'Debit Terukur'] },
      { title: 'Turbin', desc: 'Aliran air mendorong sudu turbin kincir air cetak 3D hingga berputar lancar pada poros stainless steel.', chips: ['Turbin Kincir Air', 'Poros Stainless'] },
      { title: 'Generator', desc: 'Putaran poros ditingkatkan melalui transmisi pulley & V-belt lalu diubah menjadi listrik DC oleh Generator DC XD-3240.', chips: ['Pulley & V-Belt', 'Generator DC XD-3240'] },
      { title: 'Air Jatuh ke Ember', desc: 'Setelah memutar turbin, air mengalir turun menuju tangki penampung di bagian bawah rangkaian.', chips: ['Penampung Bawah'] },
      { title: 'Pompa Bawah', desc: 'Pompa Air Shimizu PS-135 E menyedot air dari tangki penampung lalu mendorongnya naik kembali.', chips: ['Shimizu PS-135 E', 'Sirkulasi Kontinu'] },
      { title: 'Pipa Kembali ke Awal', desc: 'Air dialirkan kembali melalui pipa PVC ber-flow meter menuju bak atas sehingga siklus berulang tanpa henti.', chips: ['Pipa PVC & Flow Meter', 'Sirkulasi Tertutup'] }
    ];
    /* Tautan "Lihat Cara Kerja" di Beranda (data-go-hotspot) -> langkah yang sesuai */
    var HOTSPOT_STEP = { 2: 4, 3: 5, 6: 1, 8: 2 };

    var rail = $('hiw-rail');
    var railWrap = rail && rail.parentNode;
    var panel = $('hiw-panel');
    var tiles = $$('.hiw__tile', root);
    var visuals = $$('.hiw__vis', root);
    var card = root.querySelector('.hiw__card');
    var counterEl = $('hiw-counter');
    var iconEl = $('hiw-card-icon'), titleEl = $('hiw-card-title'),
        descEl = $('hiw-card-desc'), chipsEl = $('hiw-card-chips');
    var cardNext = $('hiw-next'), edgePrev = $('hiw-prev'), edgeNext = $('hiw-edge-next');
    if (!rail || !panel || !tiles.length) return;

    var activeIdx = 0;
    var swapTimer = null;

    function centerTile(idx, instant) {
      var tile = tiles[idx];
      if (!tile || !rail.clientWidth) return;
      var left = tile.offsetLeft - (rail.clientWidth - tile.offsetWidth) / 2;
      if (typeof rail.scrollTo === 'function') {
        rail.scrollTo({ left: left, behavior: (instant || reducedMotion) ? 'auto' : 'smooth' });
      } else {
        rail.scrollLeft = left;
      }
    }

    function syncOverflow() {
      if (!railWrap) return;
      railWrap.classList.toggle('has-overflow', rail.scrollWidth > rail.clientWidth + 2);
    }

    function activate(idx, instant) {
      idx = Math.max(0, Math.min(STEPS.length - 1, idx));
      activeIdx = idx;
      var st = STEPS[idx];

      tiles.forEach(function (tile, i) {
        var on = i === idx;
        tile.classList.toggle('is-active', on);
        tile.classList.toggle('is-passed', i < idx);
        tile.setAttribute('aria-selected', String(on));
        tile.tabIndex = on ? 0 : -1;
      });
      visuals.forEach(function (fig, i) {
        fig.setAttribute('data-pos', i === idx ? 'active' : (i < idx ? 'prev' : 'next'));
        fig.setAttribute('aria-hidden', String(i !== idx));
      });

      if (counterEl) counterEl.textContent = '0' + (idx + 1) + ' / 0' + STEPS.length;
      panel.setAttribute('aria-labelledby', 'hiw-tab-' + idx);
      if (edgePrev) edgePrev.disabled = idx === 0;
      if (edgeNext) edgeNext.disabled = idx === STEPS.length - 1;
      centerTile(idx, instant);

      function applyText() {
        var svg = tiles[idx].querySelector('.hiw__ico svg');
        if (iconEl) iconEl.innerHTML = svg ? svg.outerHTML : '';
        if (titleEl) titleEl.textContent = st.title;
        if (descEl) descEl.textContent = st.desc;
        if (chipsEl) {
          chipsEl.innerHTML = '';
          st.chips.forEach(function (label) {
            var li = document.createElement('li');
            li.textContent = label;
            chipsEl.appendChild(li);
          });
        }
        if (card) card.classList.remove('is-swap');
      }

      clearTimeout(swapTimer);
      if (instant || reducedMotion || !card) {
        applyText();
      } else {
        card.classList.add('is-swap');
        swapTimer = setTimeout(applyText, 130);
      }
    }

    /* Tile clicks + keyboard (roving tabindex) */
    tiles.forEach(function (tile, i) {
      tile.addEventListener('click', function () { activate(i, false); });
      tile.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = Math.min(i + 1, tiles.length - 1);
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = Math.max(i - 1, 0);
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tiles.length - 1;
        if (next === null) return;
        e.preventDefault();
        activate(next, false);
        tiles[next].focus({ preventScroll: true });
      });
    });

    if (cardNext) cardNext.addEventListener('click', function () { activate((activeIdx + 1) % STEPS.length, false); });
    if (edgePrev) edgePrev.addEventListener('click', function () { activate(activeIdx - 1, false); });
    if (edgeNext) edgeNext.addEventListener('click', function () { activate(activeIdx + 1, false); });

    /* Mouse drag-to-scroll on the rail (touch already scrolls natively) */
    var rd = { on: false, moved: false, x: 0, left: 0 };
    rail.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      rd.on = true;
      rd.moved = false;
      rd.x = e.clientX;
      rd.left = rail.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!rd.on) return;
      var dx = e.clientX - rd.x;
      if (!rd.moved && Math.abs(dx) > 5) {
        rd.moved = true;
        rail.classList.add('is-dragging');
      }
      if (rd.moved) rail.scrollLeft = rd.left - dx;
    });
    function endRailDrag() {
      if (!rd.on) return;
      rd.on = false;
      rail.classList.remove('is-dragging');
      setTimeout(function () { rd.moved = false; }, 0);
    }
    window.addEventListener('pointerup', endRailDrag);
    window.addEventListener('pointercancel', endRailDrag);
    rail.addEventListener('click', function (e) {
      if (rd.moved) { e.preventDefault(); e.stopPropagation(); }
    }, true);

    /* Swipe / drag on the visual to move between steps */
    var sw = { id: null, x: 0, y: 0, horizontal: false, dx: 0 };
    function resetSwipe() {
      sw.id = null;
      sw.horizontal = false;
      sw.dx = 0;
      panel.classList.remove('is-dragging');
      panel.style.removeProperty('--hiw-drag');
    }
    panel.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target.closest && e.target.closest('.hiw__card')) return;
      sw.id = e.pointerId;
      sw.x = e.clientX;
      sw.y = e.clientY;
      sw.horizontal = false;
      sw.dx = 0;
    });
    panel.addEventListener('pointermove', function (e) {
      if (sw.id !== e.pointerId) return;
      var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (!sw.horizontal) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
          sw.horizontal = true;
          panel.classList.add('is-dragging');
          if (e.pointerType === 'mouse' && panel.setPointerCapture) {
            try { panel.setPointerCapture(e.pointerId); } catch (err) {}
          }
        } else {
          return;
        }
      }
      sw.dx = dx;
      var pull = Math.max(-64, Math.min(64, dx * 0.4));
      panel.style.setProperty('--hiw-drag', pull.toFixed(1) + 'px');
    });
    function finishSwipe(e) {
      if (sw.id !== e.pointerId) return;
      var go = sw.horizontal && Math.abs(sw.dx) >= 48;
      var dir = sw.dx < 0 ? 1 : -1;
      resetSwipe();
      if (go) activate(activeIdx + dir, false);
    }
    panel.addEventListener('pointerup', finishSwipe);
    panel.addEventListener('pointercancel', function (e) { if (sw.id === e.pointerId) resetSwipe(); });
    panel.addEventListener('dragstart', function (e) { e.preventDefault(); });

    /* Keep edge arrows + centering correct when the page becomes visible / resized */
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () { syncOverflow(); centerTile(activeIdx, true); }).observe(rail);
    }
    window.addEventListener('resize', syncOverflow);

    /* Deep links from Beranda component cards -> matching step */
    document.addEventListener('click', function (e) {
      var link = e.target.closest && e.target.closest('[data-go-hotspot]');
      if (!link) return;
      var hs = +link.getAttribute('data-go-hotspot');
      var target = Object.prototype.hasOwnProperty.call(HOTSPOT_STEP, hs) ? HOTSPOT_STEP[hs] : 0;
      setTimeout(function () { activate(target, true); }, 60);
    });

    activate(0, true);
    syncOverflow();
  })();

  /* ---------- 6. Tentang Kami: ON.Energy Portrait Grid + Right Slide-Over Drawer ---------- */
  (function initTentangKami() {
    var grid = $('leader-grid'), ov = $('tmod-ov'), closeBtn = $('tmod-close');
    var prevBtn = $('tmod-prev'), nextBtn = $('tmod-next');
    var mPhoto = $('tmod-photo'), mName = $('tmod-name'), mRole = $('tmod-role'),
        mDesc = $('tmod-desc'), mBadge = $('tmod-badge'), mCnt = $('tmod-cnt'), mBody = $('tmod-body');
    if (!grid) return;

    var DIVISIONS = [
      {
        id: 'pengurus', badge: 'Pengurus Inti', division: 'Pengurus Inti',
        leader: 'Mochammad Ardiansyah Tri Wicaksono', leaderRole: 'Ketua Tim',
        desc: 'Memimpin koordinasi seluruh divisi, administrasi proyek kelas, serta pengelolaan jadwal dan anggaran prototipe PLT Mikro-Hidro.',
        members: [
          { name: "Mohammad Miftah Yusron Hana'i", role: 'Sekretaris Tim 1' },
          { name: 'Mohamad Supriyadi', role: 'Sekretaris Tim 2' },
          { name: 'Khalidatul Aliyah Safitri', role: 'Bendahara Tim 1' },
          { name: 'Loudy Firza Aulia', role: 'Bendahara Tim 2' },
          { name: 'Maritza Aprilia Putri', role: 'Bendahara Tim 3' }
        ]
      },
      {
        id: 'modeling', badge: 'Divisi Modeling', division: 'Modeling',
        leader: 'Kristoforus Rizkiano Tembang Langit', leaderRole: 'Ketua Divisi · Modeling',
        desc: 'Memimpin pemodelan geometri 3D saluran dan simulasi CFD perilaku aliran air untuk mengevaluasi rancangan turbin kincir air PLT Mikro-Hidro.',
        members: [
          { name: 'Muhammad Firdhie Andalas', role: 'Anggota Modeling' },
          { name: 'M. Rangga Satria Noorfando', role: 'Anggota Modeling' },
          { name: 'Rakha Aribawa Rahman', role: 'Anggota Modeling' },
          { name: 'Lutfi Ahmad Suriyana', role: 'Anggota Modeling' }
        ]
      },
      {
        id: 'mat-model', badge: 'Divisi Mat Model', division: 'Mat Model',
        leader: 'Muhammad Alfian Firmansyah', leaderRole: 'Ketua Divisi · Mat Model',
        desc: 'Memimpin pemodelan matematis hidrodinamika, perhitungan teoritis debit-head-daya, serta kajian pemilihan material komponen.',
        members: [
          { name: 'Muhammad Iqbal Maulana', role: 'Anggota Mat Model' },
          { name: 'Khalidatul Aliyah Safitri', role: 'Anggota Mat Model' },
          { name: 'Muhamad Ferly Farnando', role: 'Anggota Mat Model' }
        ]
      },
      {
        id: 'software', badge: 'Divisi Software', division: 'Software',
        leader: 'Fattar Davino Aulia Rahman', leaderRole: 'Ketua Divisi · Software',
        desc: 'Memimpin pengembangan website PLT Mikro-Hidro, antarmuka dashboard pemantauan telemetri, serta integrasi asisten HYDRA AI.',
        members: [
          { name: 'Muhamad Supriyadi', role: 'Anggota Software' },
          { name: 'Muhammad Aryaputra Manda', role: 'Anggota Software' },
          { name: 'M. Nauval Al-Ghafary Wardoyo', role: 'Anggota Software' },
          { name: "Haudh Al Maa'uun", role: 'Anggota Software' }
        ]
      },
      {
        id: 'electrical', badge: 'Divisi Electrical', division: 'Electrical',
        leader: 'Muhammad Nur Faizin', leaderRole: 'Ketua Divisi · Electrical',
        desc: 'Memimpin perancangan sistem pembangkitan Generator DC XD-3240, pengelolaan baterai dan sensor ESP32, serta beban Lampu LED Philips MyCare.',
        members: [
          { name: 'Muhammad Farrel Caesar', role: 'Anggota Electrical' },
          { name: 'Mokhamad Rayhan Faturahman', role: 'Anggota Electrical' },
          { name: 'Dava Maulana Yudha', role: 'Anggota Electrical' },
          { name: 'Iltizamul Haqqi', role: 'Anggota Electrical' },
          { name: 'Mexcelino Perwira Dirganesia', role: 'Anggota Electrical' },
          { name: 'Mochammad Ardiansyah Tri Wicaksono', role: 'Anggota Electrical' }
        ]
      },
      {
        id: 'mekanikal', badge: 'Divisi Mekanikal', division: 'Mekanikal',
        leader: 'M. Salman Alfarizi Ramadani', leaderRole: 'Ketua Divisi · Mekanikal',
        desc: 'Memimpin fabrikasi rangka dudukan, perakitan saluran akrilik dan turbin kincir air cetak 3D, poros stainless steel, serta transmisi pulley dan V-belt.',
        members: [
          { name: 'Mukhamad Nur Alfan', role: 'Anggota Mekanikal' },
          { name: "Mohammad Miftah Yusron Hana'i", role: 'Anggota Mekanikal' },
          { name: 'Febrian Patria Yoni', role: 'Anggota Mekanikal' },
          { name: 'Muhammad Fadil', role: 'Anggota Mekanikal' },
          { name: 'Mohamad Rizky Fadilah', role: 'Anggota Mekanikal' },
          { name: 'Mohammad Hisyam Rifai', role: 'Anggota Mekanikal' }
        ]
      },
      {
        id: 'perlengkapan', badge: 'Divisi Perlengkapan', division: 'Perlengkapan',
        leader: 'Handhika Hidayatullah', leaderRole: 'Ketua Divisi · Perlengkapan',
        desc: 'Mengelola pengadaan komponen teknis, kesiapan Pompa Air Shimizu PS-135 E dan pipa sirkulasi PVC, serta logistik pengujian laboratorium.',
        members: [
          { name: 'Loudy Firza Aulia', role: 'Anggota Perlengkapan' },
          { name: 'Keihan Daafa Parsya', role: 'Anggota Perlengkapan' },
          { name: 'Girendra Hangestubrata', role: 'Anggota Perlengkapan' },
          { name: 'Jalalludin Satriya Nayaka', role: 'Anggota Perlengkapan' }
        ]
      },
      {
        id: 'pdd', badge: 'Divisi PDD', division: 'PDD',
        leader: "Mohammad Miftah Yusron Hana'i", leaderRole: 'Ketua Divisi · PDD',
        desc: 'Mengelola publikasi media, desain visual proyek, serta dokumentasi foto dan video selama tahap perakitan hingga uji coba.',
        members: [
          { name: 'Legison Satria Manik Allo', role: 'Anggota PDD' },
          { name: 'Maritza Aprilia Putri', role: 'Anggota PDD' }
        ]
      }
    ];

    var PHOTOS = {
      'mexcelino-perwira-dirganesia': 'media/team/electrical/mexcelino-perwira-dirganesia.jpg',
      'mokhamad-rayhan-faturahman': 'media/team/electrical/mokhamad-rayhan-faturahman.jpg',
      'muhammad-farrel-caesar': 'media/team/electrical/muhammad-farrel-caesar.jpg',
      'muhammad-nur-faizin': 'media/team/electrical/muhammad-nur-faizin.jpg',
      'khalidatul-aliyah-safitri': 'media/team/mat-model/khalidatul-aliyah-safitri.jpg',
      'muhamad-ferly-farnando': 'media/team/mat-model/muhamad-ferly-farnando.jpg',
      'muhammad-alfian-firmansyah': 'media/team/mat-model/muhammad-alfian-firmansyah.jpg',
      'muhammad-iqbal-maulana': 'media/team/mat-model/muhammad-iqbal-maulana.jpg',
      'febrian-patria-yoni': 'media/team/mekanikal/febrian-patria-yoni.jpg',
      'm-salman-alfarizi-ramadani': 'media/team/mekanikal/m-salman-alfarizi-ramadani.jpg',
      'mohamad-rizky-fadilah': 'media/team/mekanikal/mohamad-rizky-fadilah.jpg',
      'mohammad-hisyam-rifai': 'media/team/mekanikal/mohammad-hisyam-rifai.jpg',
      'muhammad-fadil': 'media/team/mekanikal/muhammad-fadil.jpg',
      'mukhamad-nur-alfan': 'media/team/mekanikal/mukhamad-nur-alfan.jpg',
      'kristoforus-rizkiano-tembang-langit': 'media/team/modeling/kristoforus-rizkiano-tembang-langit.jpg',
      'lutfi-ahmad-suriyana': 'media/team/modeling/lutfi-ahmad-suriyana.jpg',
      'm-rangga-satria-noorfando': 'media/team/modeling/m-rangga-satria-noorfando.jpg',
      'muhammad-firdhie-andalas': 'media/team/modeling/muhammad-firdhie-andalas.jpg',
      'rakha-aribawa-rahman': 'media/team/modeling/rakha-aribawa-rahman.jpg',
      'legison-satria-manik-allo': 'media/team/pdd/legison-satria-manik-allo.jpg',
      'maritza-aprilia-putri': 'media/team/pdd/maritza-aprilia-putri.jpg',
      'mohammad-miftah-yusron-hana-i': 'media/team/pdd/mohammad-miftah-yusron-hana-i.jpg',
      'mochammad-ardiansyah-tri-wicaksono': 'media/team/pengurus/mochammad-ardiansyah-tri-wicaksono.jpg',
      'mohamad-supriyadi': 'media/team/pengurus/mohamad-supriyadi.jpg',
      'muhamad-supriyadi': 'media/team/pengurus/mohamad-supriyadi.jpg',
      'girendra-hangestubrata': 'media/team/perlengkapan/girendra-hangestubrata.jpg',
      'handhika-hidayatullah': 'media/team/perlengkapan/handhika-hidayatullah.jpg',
      'jalalludin-satriya-nayaka': 'media/team/perlengkapan/jalalludin-satriya-nayaka.jpg',
      'keihan-daafa-parsya': 'media/team/perlengkapan/keihan-daafa-parsya.jpg',
      'loudy-firza-aulia': 'media/team/perlengkapan/loudy-firza-aulia.jpg',
      'fattar-davino-aulia-rahman': 'media/team/software/fattar-davino-aulia-rahman.jpg',
      'haudh-al-maa-uun': 'media/team/software/haudh-al-maa-uun.jpg',
      'm-nauval-al-ghafary-wardoyo': 'media/team/software/m-nauval-al-ghafary-wardoyo.jpg',
      'muhammad-aryaputra-manda': 'media/team/software/muhammad-aryaputra-manda.jpg'
    };

    function slug(s) { return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function init(s) { var p = s.replace(/[^A-Za-z\s]/g, '').trim().split(/\s+/).filter(Boolean); return p.length > 1 ? (p[0][0] + p[p.length - 1][0]).toUpperCase() : (p[0] || 'VH').slice(0, 2).toUpperCase(); }

    function portraitHtml(name, role) {
      var src = PHOTOS[slug(name)];
      if (src) return '<img src="' + src + '" alt="' + esc(name) + '" loading="lazy" decoding="async">';
      return '<div class="on-monogram" aria-hidden="true">' +
        '<svg class="on-monogram__bg" viewBox="0 0 120 120" fill="none"><circle cx="60" cy="60" r="46" stroke="currentColor" stroke-opacity=".14" stroke-width="1.5"/><path d="M60 22a38 38 0 1 1-38 38 25 25 0 1 1 25 25 13 13 0 1 1 13-13" stroke="currentColor" stroke-opacity=".2" stroke-width="2" stroke-linecap="round"/></svg>' +
        '<span>' + esc(init(name)) + '</span>' +
        '<small>' + esc(role) + '</small>' +
      '</div>';
    }

    function memberAv(name) {
      var src = PHOTOS[slug(name)];
      return src
        ? '<span class="on-mav"><img src="' + src + '" alt="' + esc(name) + '" loading="lazy" decoding="async"></span>'
        : '<span class="on-mav is-init" aria-hidden="true">' + esc(init(name)) + '</span>';
    }

    var PLUS_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

    grid.innerHTML = DIVISIONS.map(function (d, idx) {
      return '<button type="button" class="on-card" data-idx="' + idx + '" data-reveal style="--d:' + (idx % 4 * 70) + 'ms" aria-label="Lihat anggota ' + esc(d.division) + ', diketuai ' + esc(d.leader) + '">' +
        '<div class="on-card__frame">' +
          portraitHtml(d.leader, d.division) +
          '<span class="on-card__plus" aria-hidden="true">' + PLUS_SVG + '</span>' +
        '</div>' +
        '<div class="on-card__meta">' +
          '<strong>' + esc(d.leader) + '</strong>' +
          '<span>' + esc(d.leaderRole) + '</span>' +
        '</div>' +
      '</button>';
    }).join('');
    if (typeof window.__vxRefreshScroll === 'function') window.__vxRefreshScroll();

    var curIdx = 0;
    function renderDrawer(idx) {
      curIdx = (idx + DIVISIONS.length) % DIVISIONS.length;
      var d = DIVISIONS[curIdx];
      if (!d || !ov) return;
      mPhoto.innerHTML = portraitHtml(d.leader, d.division);
      mName.textContent = d.leader;
      mRole.textContent = d.leaderRole;
      mDesc.textContent = d.desc;
      mBadge.textContent = 'Anggota · ' + d.badge;
      mCnt.textContent = d.members.length + ' anggota';
      mBody.innerHTML = d.members.map(function (m) {
        return '<div class="on-member">' + memberAv(m.name) +
          '<div><strong>' + esc(m.name) + '</strong><span>' + esc(m.role) + '</span></div></div>';
      }).join('');
      var sc = ov.querySelector('.on-drawer__scroll');
      if (sc) sc.scrollTop = 0;
    }

    function openDrawer(idx) {
      renderDrawer(idx);
      ov.hidden = false;
      requestAnimationFrame(function () { ov.classList.add('is-open'); });
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }
    window.__vxOpenDivision = function (divId) {
      for (var k = 0; k < DIVISIONS.length; k++) {
        if (DIVISIONS[k].id === divId) { openDrawer(k); return; }
      }
    };

    function closeDrawer() {
      if (!ov || ov.hidden) return;
      ov.classList.remove('is-open');
      document.body.style.overflow = '';
      setTimeout(function () { ov.hidden = true; }, reducedMotion ? 0 : 220);
    }

    grid.addEventListener('click', function (e) {
      var card = e.target.closest('.on-card');
      if (card) openDrawer(+card.dataset.idx);
    });
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    if (prevBtn) prevBtn.addEventListener('click', function () { renderDrawer(curIdx - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { renderDrawer(curIdx + 1); });
    if (ov) ov.addEventListener('mousedown', function (e) { if (e.target === ov) closeDrawer(); });
    document.addEventListener('keydown', function (e) {
      if (!ov || ov.hidden) return;
      if (e.key === 'Escape') closeDrawer();
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); renderDrawer(curIdx - 1); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); renderDrawer(curIdx + 1); }
    });
  })();

  /* ---------- 7. Site Search Modal (Ctrl+K / /) ---------- */
  (function initSearch() {
    var ov = $('vs-ov'), inp = $('vs-in'), ul = $('vs-res'), hint = $('vs-hint'), xBtn = $('vs-x');
    if (!ov || !inp || !ul) return;
    var idx = [], items = [], act = -1, back = null;

    function esc(t) { return t.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function build() {
      idx = [];
      var seen = {};
      $$('.page[id]').forEach(function (pg) {
        var pn = pg.getAttribute('data-title') || pg.id;
        $$('h1,h2,h3,p,li,summary,strong', pg).forEach(function (el) {
          var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
          if (t.length < 3 || seen[t]) return;
          seen[t] = 1;
          idx.push({ pg: pg.id, pn: pn, el: el, t: t, n: t.toLowerCase(), h: /^H/.test(el.tagName) });
        });
      });
    }
    function render() {
      var q = inp.value.trim();
      var tok = q.toLowerCase().split(/\s+/).filter(Boolean);
      if (q.length < 2) { items = []; ul.innerHTML = ''; hint.textContent = 'Ketik minimal 2 huruf. Pintasan: Ctrl+K atau tombol /.'; return; }
      items = idx.filter(function (e) { return tok.every(function (k) { return e.n.indexOf(k) >= 0; }); })
        .sort(function (a, b) { return (b.h ? 3 : 0) - (a.h ? 3 : 0); }).slice(0, 10);
      act = items.length ? 0 : -1;
      if (!items.length) { ul.innerHTML = ''; hint.textContent = 'Tidak ada hasil untuk “' + q + '”.'; return; }
      hint.textContent = items.length + ' hasil ditemukan. Tekan Enter untuk membuka.';
      ul.innerHTML = items.map(function (e, i) {
        var sn = esc(e.t.slice(0, 120) + (e.t.length > 120 ? '…' : ''));
        return '<li role="option" data-i="' + i + '" aria-selected="' + (i === act) + '"><small>' + esc(e.pn) + '</small><span>' + sn + '</span></li>';
      }).join('');
    }
    function open() { back = document.activeElement; build(); ov.hidden = false; inp.value = ''; render(); inp.focus(); }
    function close() { ov.hidden = true; if (back && back.focus) back.focus(); }
    function go(item) {
      close();
      location.hash = '#' + item.pg;
      setTimeout(function () {
        item.el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
        item.el.classList.add('vs-flash');
        setTimeout(function () { item.el.classList.remove('vs-flash'); }, 1800);
      }, 80);
    }

    $$('[data-vs-open]').forEach(function (b) { b.addEventListener('click', open); });
    if (xBtn) xBtn.addEventListener('click', close);
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    inp.addEventListener('input', render);
    ul.addEventListener('click', function (e) { var li = e.target.closest('li'); if (li) go(items[+li.dataset.i]); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); act = (act + 1) % items.length; $$('li', ul).forEach(function (l, i) { l.setAttribute('aria-selected', i === act); }); }
      else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); act = (act - 1 + items.length) % items.length; $$('li', ul).forEach(function (l, i) { l.setAttribute('aria-selected', i === act); }); }
      else if (e.key === 'Enter' && items[act]) { e.preventDefault(); go(items[act]); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !ov.hidden) { close(); return; }
      var t = e.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
      if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ov.hidden ? open() : close(); }
      else if (e.key === '/' && !typing && ov.hidden) { e.preventDefault(); open(); }
    });
  })();

  /* ---------- 8. Documentary & Division Archive Lightbox (#dokumentasi) ---------- */
  (function initDocArchive() {
    var ov = $('doc-mod-ov'), closeBtn = $('doc-mod-close');
    var media = $('doc-mod-media'), thumbsEl = $('doc-mod-thumbs'), tagEl = $('doc-mod-tag'),
        titleEl = $('doc-mod-title'), descEl = $('doc-mod-desc'), chipsEl = $('doc-mod-chips'), actEl = $('doc-mod-actions');
    if (!ov) return;

    var ARCHIVE = {
      journey: {
        tag: '01 / REKAP DOKUMENTASI · 16:9',
        title: 'Perjalanan Kami — Dokumenter PLT Mikro-Hidro',
        badge: 'REKAP DOKUMENTER · PROYEK LAB',
        photos: [
          'media/images/documentation/experiments/exp-uji-putaran-pulley.jpg',
          { type: 'video', src: 'media/images/documentation/experiments/uji-transmisi-generator.mp4', poster: 'media/images/documentation/experiments/exp-uji-putaran-pulley.jpg', label: 'Uji Transmisi Pulley & Generator DC' },
          { type: 'video', src: 'media/images/documentation/experiments/uji-putaran-turbin.mp4', poster: 'media/images/components/comp-wheel.jpg?v=3', label: 'Uji Putaran Turbin Kincir Air' }
        ],
        desc: 'Rekaman perjalanan tim Fakultas Vokasi Universitas Negeri Malang dalam merancang, memfabrikasi, dan menguji prototipe pembangkit listrik tenaga mikro-hidro sirkulasi tertutup skala laboratorium.',
        chips: ['Turbin Kincir Air', 'Saluran Akrilik', 'Transmisi Pulley', 'Generator DC XD-3240'],
        goHref: '#tentang',
        goLabel: 'Lihat Cara Kerja Sistem →'
      },
      process: {
        tag: '02 / DI BALIK PROSES · VIDEO & FOTO UJI COBA',
        title: 'Di Balik Setiap Karya — Film Proses Prototipe',
        badge: 'DOKUMENTASI PENGUJIAN NYATA',
        photos: [
          { type: 'video', src: 'media/images/documentation/experiments/uji-transmisi-generator.mp4', poster: 'media/images/documentation/experiments/exp-uji-putaran-pulley.jpg', label: 'Uji Transmisi Pulley, V-Belt & Generator DC' },
          { type: 'video', src: 'media/images/documentation/experiments/uji-putaran-turbin.mp4', poster: 'media/images/components/comp-wheel.jpg?v=3', label: 'Uji Putaran Turbin di Saluran Akrilik' },
          { type: 'video', src: 'media/images/documentation/experiments/uji-aliran-kincir.mp4', poster: 'media/images/documentation/experiments/exp-evaluasi-saluran.jpg', label: 'Penyetelan Aliran Masuk & Tumbukan Air' },
          { type: 'video', src: 'media/images/documentation/experiments/perakitan-bearing-poros.mp4', poster: 'media/images/documentation/experiments/exp-penyetelan-bearing.jpg', label: 'Perakitan Bantalan Bearing & Poros Utama' },
          { type: 'video', src: 'media/images/documentation/experiments/perakitan-sudu-turbin.mp4', poster: 'media/images/documentation/experiments/exp-kalibrasi-sumbu.jpg', label: 'Perakitan Sudu Turbin Cetak 3D' },
          { type: 'video', src: 'media/images/documentation/experiments/pengeboran-akrilik.mp4', poster: 'media/images/documentation/experiments/exp-bor-akrilik.jpg', label: 'Pengeboran Presisi Dinding Akrilik' },
          'media/images/documentation/experiments/exp-uji-putaran-pulley.jpg',
          'media/images/documentation/experiments/exp-penyetelan-bearing.jpg',
          'media/images/documentation/experiments/exp-kalibrasi-sumbu.jpg',
          'media/images/documentation/experiments/exp-bor-akrilik.jpg',
          'media/images/documentation/experiments/exp-evaluasi-saluran.jpg',
          'media/images/team-group.jpg'
        ],
        desc: 'Kumpulan rekaman asli dan foto di balik proses fabrikasi hingga uji coba prototipe PLT Mikro-Hidro: mulai dari pemotongan rangka besi hollow, pengeboran saluran akrilik, perakitan bantalan poros, hingga pengujian putaran kincir yang menggerakkan transmisi pulley dan generator DC.',
        chips: ['6 Video Uji Coba', '6 Foto Proses', 'Fabrikasi Rangka', 'Uji Transmisi & Turbin'],
        goHref: '#tentang-kami',
        goLabel: 'Kenali Tim Kepemimpinan →'
      },
      pengurus: {
        tag: '01 / ARSIP DIVISI',
        title: 'Pengurus Inti',
        badge: 'KOORDINASI & MANAJEMEN PROYEK',
        photos: [
          'media/images/documentation/Pengurus%20inti/Badan%20Pengurus.jpg',
          'media/images/documentation/Pengurus%20inti/IMG-20261104-WA0079.jpg',
          'media/images/documentation/Pengurus%20inti/IMG-20261104-WA0081.jpg',
          'media/images/documentation/Pengurus%20inti/IMG-20261104-WA0087.jpg',
          'media/images/documentation/Pengurus%20inti/IMG-20261104-WA0106.jpg'
        ],
        desc: 'Menyelaraskan jadwal kerja seluruh divisi teknis, administrasi proyek kelas Mekanika Fluida, serta pengelolaan anggaran dan kesiapan presentasi prototipe PLT Mikro-Hidro.',
        chips: ['Koordinasi Lintas Divisi', 'Administrasi', 'Anggaran & Jadwal'],
        divId: 'pengurus'
      },
      'math-modelling': {
        tag: '02 / ARSIP DIVISI',
        title: 'Divisi Math & Modelling',
        badge: 'CAD 3D · CFD · HIDRODINAMIKA',
        photos: [
          'media/images/documentation/Math%20%26%20modelling/Desain.jpg',
          'media/images/documentation/Math%20%26%20modelling/IMG-20261104-WA0201.jpg',
          'media/images/documentation/Math%20%26%20modelling/IMG-20261110-WA0059.jpg',
          'media/images/documentation/Math%20%26%20modelling/IMG-20261110-WA0099.jpg',
          'media/images/documentation/Math%20%26%20modelling/IMG-20261110-WA0178.jpg'
        ],
        desc: 'Menggabungkan pemodelan geometri 3D rangka dan saluran akrilik (AutoCAD & ANSYS Fluent CFD) dengan perhitungan matematis aliran fluida, head rendah, serta kajian pemilihan material tahan air di MATLAB.',
        chips: ['AutoCAD 3D', 'ANSYS Fluent CFD', 'MATLAB', 'Kajian Material'],
        divId: 'modeling'
      },
      software: {
        tag: '03 / ARSIP DIVISI',
        title: 'Divisi Software',
        badge: 'WEBSITE, 3D INTERAKTIF & AI',
        photos: [
          'media/images/documentation/Software/Software.jpg',
          'media/images/documentation/Software/IMG-20261117-WA0024.jpg',
          'media/images/documentation/Software/IMG-20261117-WA0033.jpg',
          'media/images/documentation/Software/IMG-20261117-WA0052.jpg',
          'media/images/documentation/Software/IMG_5705.png'
        ],
        desc: 'Merancang antarmuka website interaktif PLT Mikro-Hidro, visualisasi eksplorasi 3D, diagram cara kerja interaktif, Dashboard Admin telemetri ESP32, serta integrasi asisten cerdas AI.',
        chips: ['VS Code', 'Eksplorasi 3D WebGL', 'Dashboard Telemetri', 'Asisten AI'],
        divId: 'software'
      },
      electrical: {
        tag: '04 / ARSIP DIVISI',
        title: 'Divisi Electrical',
        badge: 'PEMBANGKITAN DC & BEBAN LED',
        photos: [
          'media/images/documentation/Electrical/Elektrikal.jpg',
          { type: 'video', src: 'media/images/documentation/experiments/uji-transmisi-generator.mp4', poster: 'media/images/documentation/experiments/exp-uji-putaran-pulley.jpg', label: 'Uji Transmisi & Generator DC XD-3240' },
          'media/images/documentation/experiments/exp-uji-putaran-pulley.jpg',
          'media/images/documentation/Electrical/IMG-20261105-WA0176.jpg',
          'media/images/documentation/Electrical/IMG-20261109-WA0212.jpg',
          'media/images/documentation/Electrical/IMG-20261113-WA0247(1).jpg',
          'media/images/documentation/Electrical/IMG-20261113-WA0339.jpg'
        ],
        desc: 'Merakit dan menguji sistem kelistrikan pada zona kering: Generator DC XD-3240, pengontrol pengisian baterai, rangkaian beban Lampu LED Philips MyCare, serta pengujian tegangan keluaran secara langsung.',
        chips: ['Generator DC XD-3240', 'Pengontrol Baterai', 'Lampu LED Philips MyCare'],
        divId: 'electrical'
      },
      mekanikal: {
        tag: '05 / ARSIP DIVISI',
        title: 'Divisi Mekanikal',
        badge: 'FABRIKASI & UJI PUTARAN TURBIN',
        photos: [
          'media/images/documentation/Mekanikal/Mekanikal.jpg',
          { type: 'video', src: 'media/images/documentation/experiments/uji-putaran-turbin.mp4', poster: 'media/images/components/comp-wheel.jpg?v=3', label: 'Uji Putaran Turbin Kincir Air' },
          { type: 'video', src: 'media/images/documentation/experiments/perakitan-bearing-poros.mp4', poster: 'media/images/documentation/experiments/exp-penyetelan-bearing.jpg', label: 'Perakitan Bearing & Poros Utama' },
          { type: 'video', src: 'media/images/documentation/experiments/perakitan-sudu-turbin.mp4', poster: 'media/images/documentation/experiments/exp-kalibrasi-sumbu.jpg', label: 'Perakitan Sudu Turbin 3D-Print' },
          'media/images/documentation/experiments/exp-penyetelan-bearing.jpg',
          'media/images/documentation/experiments/exp-kalibrasi-sumbu.jpg',
          'media/images/documentation/experiments/exp-bor-akrilik.jpg',
          'media/images/documentation/experiments/exp-fabrikasi-hollow.jpg',
          'media/images/documentation/experiments/exp-fabrikasi-alas.jpg',
          'media/images/documentation/Mekanikal/IMG-20261027-WA0315.jpg',
          'media/images/documentation/Mekanikal/IMG-20261027-WA0359.jpg',
          'media/images/documentation/Mekanikal/IMG-20261106-WA0156.jpg',
          'media/images/documentation/Mekanikal/IMG-20261116-WA0122.jpg'
        ],
        desc: 'Mengerjakan fabrikasi rangka dudukan besi hollow, pengeboran presisi saluran akrilik, perakitan turbin kincir air cetak 3D pada poros stainless steel dan bantalan pillow-block, serta transmisi pulley dan V-belt.',
        chips: ['Turbin Kincir Air', 'Saluran Akrilik', 'Transmisi Pulley & V-Belt'],
        divId: 'mekanikal'
      },
      perlengkapan: {
        tag: '06 / ARSIP DIVISI',
        title: 'Divisi Perlengkapan',
        badge: 'SIRKULASI POMPA & LOGISTIK',
        photos: [
          'media/images/documentation/Perlengkapan/Perlengkapan.jpg',
          { type: 'video', src: 'media/images/documentation/experiments/uji-aliran-kincir.mp4', poster: 'media/images/documentation/experiments/exp-evaluasi-saluran.jpg', label: 'Uji Aliran Masuk & Pipa Sirkulasi' },
          'media/images/documentation/experiments/exp-evaluasi-saluran.jpg',
          'media/images/documentation/Perlengkapan/IMG-20261101-WA0077.jpg',
          'media/images/documentation/Perlengkapan/IMG-20261109-WA0051.jpg',
          'media/images/documentation/Perlengkapan/IMG-20261116-WA0126.jpg',
          'media/images/documentation/Perlengkapan/motion_photo_2897976322469664644.jpg'
        ],
        desc: 'Mengelola pengadaan komponen teknis dan kesiapan sirkulasi hidrolik: Pompa Air Shimizu PS-135 E, tangki penampung air, pipa sirkulasi PVC dengan flow meter, serta logistik uji prototipe.',
        chips: ['Pompa Shimizu PS-135 E', 'Pipa Sirkulasi PVC', 'Logistik Uji Lab'],
        divId: 'perlengkapan'
      },
      pdd: {
        tag: '07 / ARSIP DIVISI',
        title: 'Divisi PDD',
        badge: 'MEDIA, VISUAL & DOKUMENTASI',
        photos: [
          'media/images/documentation/Pdd/PDD.jpg',
          'media/images/documentation/Pdd/IMG-20261027-WA0187.jpg',
          'media/images/documentation/Pdd/IMG-20261103-WA0142.jpg',
          'media/images/documentation/Pdd/IMG_5708.png',
          'media/images/documentation/Pdd/IMG_5709.png'
        ],
        desc: 'Mendokumentasikan seluruh momen perakitan hingga pengujian prototipe dalam bentuk foto, video dokumenter, identitas visual, dan publikasi media sosial @Vortexa.Team.',
        chips: ['Dokumentasi Foto/Video', 'Desain Visual', 'Publikasi @Vortexa.Team'],
        divId: 'pdd'
      }
    };

    var curItem = null, curPhotoIdx = 0;

    function normMedia(entry) {
      if (typeof entry === 'string') return { type: 'image', src: entry, poster: entry, label: '' };
      return {
        type: entry.type || 'image',
        src: entry.src,
        poster: entry.poster || entry.src,
        label: entry.label || ''
      };
    }

    function stopModalVideo() {
      var v = media && media.querySelector('video');
      if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} }
    }

    function renderDocPhoto(idx) {
      if (!curItem || !curItem.photos || !curItem.photos.length) return;
      stopModalVideo();
      var total = curItem.photos.length;
      curPhotoIdx = ((idx % total) + total) % total;
      var m = normMedia(curItem.photos[curPhotoIdx]);
      var badgeText = m.label ? m.label.toUpperCase() : curItem.badge;
      var isVid = m.type === 'video';
      media.classList.toggle('is-video', isVid);
      var html = isVid
        ? '<video src="' + m.src + '" poster="' + m.poster + '" controls autoplay playsinline preload="metadata" aria-label="' + (m.label || curItem.title) + '"></video>'
        : '<img src="' + m.src + '" alt="' + curItem.title + ' (' + (curPhotoIdx + 1) + '/' + total + ')">';
      html += '<span class="doc-mod__badge">' + (isVid ? '▶ ' : '') + badgeText + '</span>';
      if (total > 1) {
        html += '<span class="doc-mod__count">' + (curPhotoIdx + 1) + ' / ' + total + '</span>'
          + '<button type="button" class="doc-mod__nav doc-mod__nav--prev" data-doc-step="-1" aria-label="Media sebelumnya">‹</button>'
          + '<button type="button" class="doc-mod__nav doc-mod__nav--next" data-doc-step="1" aria-label="Media berikutnya">›</button>';
      }
      media.innerHTML = html;

      if (thumbsEl) {
        if (total > 1) {
          thumbsEl.hidden = false;
          thumbsEl.innerHTML = curItem.photos.map(function (p, i) {
            var item = normMedia(p);
            var vidThumb = item.type === 'video';
            return '<button type="button" class="doc-mod__thumb' + (vidThumb ? ' doc-mod__thumb--vid' : '') + (i === curPhotoIdx ? ' is-active' : '') + '" data-doc-idx="' + i + '" aria-label="Lihat ' + (vidThumb ? 'video ' : 'foto ') + (i + 1) + (item.label ? ': ' + item.label : '') + '">'
              + '<img src="' + item.poster + '" alt="" loading="lazy" decoding="async">'
              + (vidThumb ? '<span class="doc-mod__thumb-play" aria-hidden="true">▶</span>' : '')
              + '</button>';
          }).join('');
        } else {
          thumbsEl.hidden = true;
          thumbsEl.innerHTML = '';
        }
      }
    }

    function closeDoc() {
      if (ov.hidden) return;
      stopModalVideo();
      ov.hidden = true;
      curItem = null;
      document.body.style.overflow = '';
    }

    function openDoc(key) {
      var item = ARCHIVE[key];
      if (!item) return;
      curItem = item;
      renderDocPhoto(0);
      tagEl.textContent = item.tag;
      titleEl.textContent = item.title;
      descEl.textContent = item.desc;
      chipsEl.innerHTML = item.chips.map(function (c) { return '<li>' + c + '</li>'; }).join('');
      actEl.innerHTML = '';
      if (item.divId) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'c-btn c-btn--navy';
        b.textContent = 'Lihat Anggota Divisi di Tentang Kami →';
        b.addEventListener('click', function () {
          closeDoc();
          location.hash = '#tentang-kami';
          setTimeout(function () {
            if (typeof window.__vxOpenDivision === 'function') window.__vxOpenDivision(item.divId);
          }, 120);
        });
        actEl.appendChild(b);
      } else if (item.goHref) {
        var a = document.createElement('a');
        a.className = 'c-btn c-btn--navy';
        a.href = item.goHref;
        a.textContent = item.goLabel;
        a.addEventListener('click', closeDoc);
        actEl.appendChild(a);
      }
      ov.hidden = false;
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    media.addEventListener('click', function (e) {
      var stepBtn = e.target.closest && e.target.closest('[data-doc-step]');
      if (stepBtn) renderDocPhoto(curPhotoIdx + (+stepBtn.getAttribute('data-doc-step') || 0));
    });
    if (thumbsEl) {
      thumbsEl.addEventListener('click', function (e) {
        var tBtn = e.target.closest && e.target.closest('[data-doc-idx]');
        if (tBtn) renderDocPhoto(+tBtn.getAttribute('data-doc-idx') || 0);
      });
    }

    document.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('[data-doc-open]');
      if (btn) openDoc(btn.getAttribute('data-doc-open'));
    });
    if (closeBtn) closeBtn.addEventListener('click', closeDoc);
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) closeDoc(); });
    document.addEventListener('keydown', function (e) {
      if (ov.hidden) return;
      if (e.key === 'Escape') closeDoc();
      else if (e.key === 'ArrowLeft') renderDocPhoto(curPhotoIdx - 1);
      else if (e.key === 'ArrowRight') renderDocPhoto(curPhotoIdx + 1);
    });
  })();

  /* ---------- 8b. Highlight Slide Card — Foto Lembar Penilaian Dosen & Juri (#penilaian-dosen) ---------- */
  (function initEvalPhotoSlider() {
    var track = $('eval-track'), dotsEl = $('eval-dots'), countEl = $('eval-slide-count');
    var prevBtn = $('eval-prev'), nextBtn = $('eval-next'), stage = $('eval-stage');
    var upToggle = $('eval-upload-toggle'), upForm = $('eval-up-form'), upCancel = $('eval-up-cancel');
    var upTitle = $('eval-up-title'), upWho = $('eval-up-who'), upFile = $('eval-up-file'), upMsg = $('eval-up-msg'), upSub = $('eval-up-submit');
    if (!track) return;

    var SUPA_URL = 'https://gzzwjmcedymcdazckgbc.supabase.co';
    var SUPA_KEY = (window.VX_AI_CONFIG && window.VX_AI_CONFIG.publishableKey) || 'sb_publishable_7jdLcpH7rK8GX1uxN8dSxw_9utM-GG9';

    var PLACEHOLDER_SLIDES = [
      {
        id: 'ph-1', placeholder: true,
        tag: 'SLOT 01 · DOSEN PENGAMPU',
        title: 'Lembar Penilaian Dosen Pengampu',
        evaluator: 'Mekanika Fluida · Fakultas Vokasi UM',
        desc: 'Slot ini akan menampilkan foto lembar penilaian fisik dari dosen pengampu setelah sesi presentasi dan pengujian prototipe selesai.'
      },
      {
        id: 'ph-2', placeholder: true,
        tag: 'SLOT 02 · JURI TEKNIS',
        title: 'Lembar Penilaian Juri Teknis',
        evaluator: 'Evaluasi Prototipe & Kelistrikan',
        desc: 'Dokumentasi hasil penilaian kertas fisik dari juri teknis terkait kinerja mekanikal, saluran akrilik, turbin kincir, dan generator.'
      },
      {
        id: 'ph-3', placeholder: true,
        tag: 'SLOT 03 · EVALUASI AKHIR',
        title: 'Lembar Rekap & Catatan Juri',
        evaluator: 'Penilaian Akhir Proyek PLT Mikro-Hidro',
        desc: 'Foto lembar catatan akhir dan tanda tangan pengesahan penilaian proyek PLT Mikro-Hidro oleh tim penilai.'
      }
    ];

    var slides = PLACEHOLDER_SLIDES.slice();
    var idx = 0;

    function escH(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    function getAdminJwt() {
      try {
        var raw = sessionStorage.getItem('vx_admin_monitor_session');
        if (raw) {
          var s = JSON.parse(raw);
          if (s && s.access_token) return s.access_token;
        }
      } catch (e) {}
      return '';
    }

    function isAdminNow() {
      return document.body.classList.contains('is-admin') && !!getAdminJwt();
    }

    function goSlide(n) {
      if (!slides.length) return;
      idx = ((n % slides.length) + slides.length) % slides.length;
      track.style.transform = 'translate3d(-' + (idx * 100) + '%,0,0)';
      if (countEl) {
        var cur = (idx + 1 < 10 ? '0' : '') + (idx + 1);
        var tot = (slides.length < 10 ? '0' : '') + slides.length;
        countEl.textContent = 'HIGHLIGHT · ' + cur + ' / ' + tot;
      }
      if (dotsEl) {
        $$('.eval-dot', dotsEl).forEach(function (d, i) {
          d.classList.toggle('is-active', i === idx);
          d.setAttribute('aria-selected', String(i === idx));
        });
      }
    }

    function renderSlides() {
      var admin = isAdminNow();
      track.innerHTML = slides.map(function (s, i) {
        var noStr = (i + 1 < 10 ? '0' : '') + (i + 1);
        var mediaHtml = s.placeholder
          ? '<div class="eval-slide__ph">' +
              '<span class="eval-slide__ph-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg></span>' +
              '<strong>Menunggu Foto Lembar Penilaian</strong>' +
              '<span>Setelah juri menilai di kertas fisik, foto lembar penilaian akan diunggah dan ditampilkan langsung di sini.</span>' +
            '</div>'
          : '<img src="' + s.image_data + '" alt="' + escH(s.title) + '" data-eval-zoom="' + i + '" loading="lazy" decoding="async">';
        var delHtml = (!s.placeholder && admin)
          ? '<button type="button" class="kd-btn-sm kd-btn-sm--danger" data-eval-del="' + escH(s.id) + '">Hapus Foto</button>'
          : '';
        var zoomHtml = !s.placeholder
          ? '<button type="button" class="kd-btn-sm" data-eval-zoom="' + i + '">Perbesar Foto ↗</button>'
          : '';
        return '<article class="eval-slide">' +
          '<div class="eval-slide__media">' +
            mediaHtml +
            '<span class="eval-slide__badge">' + escH(s.placeholder ? 'SIAP DIISI' : 'TERVERIFIKASI') + '</span>' +
          '</div>' +
          '<div class="eval-slide__body">' +
            '<span class="eval-slide__no">' + escH(s.tag || ('LEMBAR ' + noStr + ' · PENILAIAN FISIK')) + '</span>' +
            '<h3>' + escH(s.title) + '</h3>' +
            '<p>' + escH(s.desc || ('Dokumentasi lembar penilaian fisik oleh ' + (s.evaluator || 'Dosen / Juri PLT Mikro-Hidro') + '.')) + '</p>' +
            '<div class="eval-slide__meta">' +
              '<span>' + escH(s.evaluator || 'Dosen / Juri') + '</span>' +
              '<span>' + escH(s.date || 'PLT Mikro-Hidro') + '</span>' +
            '</div>' +
            (zoomHtml || delHtml ? '<div class="eval-slide__acts">' + zoomHtml + delHtml + '</div>' : '') +
          '</div>' +
        '</article>';
      }).join('');

      if (dotsEl) {
        dotsEl.innerHTML = slides.map(function (_, i) {
          return '<button type="button" class="eval-dot' + (i === idx ? ' is-active' : '') + '" data-eval-dot="' + i + '" role="tab" aria-selected="' + (i === idx) + '" aria-label="Slide penilaian ' + (i + 1) + '"></button>';
        }).join('');
      }
      goSlide(idx);
    }

    function loadEvalPhotos() {
      fetch(SUPA_URL + '/rest/v1/evaluation_photos?select=id,title,evaluator,image_data,created_at&order=created_at.desc&limit=20', {
        headers: { apikey: SUPA_KEY, Accept: 'application/json' },
        cache: 'no-store'
      })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (rows) {
          if (Array.isArray(rows) && rows.length) {
            slides = rows.map(function (r, i) {
              var dt = r.created_at ? new Date(r.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
              return {
                id: r.id,
                placeholder: false,
                tag: 'LEMBAR ' + (i + 1 < 10 ? '0' : '') + (i + 1) + ' · PENILAIAN RESMI',
                title: r.title || 'Lembar Penilaian Dosen',
                evaluator: r.evaluator || 'Dosen / Juri Penilai',
                date: dt || 'PLT Mikro-Hidro',
                image_data: r.image_data
              };
            });
          } else {
            slides = PLACEHOLDER_SLIDES.slice();
          }
          idx = 0;
          renderSlides();
        })
        .catch(function () { renderSlides(); });
    }

    function compressImageFile(file) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onerror = function () { reject(new Error('Gagal membaca file')); };
        reader.onload = function () {
          var img = new Image();
          img.onerror = function () { reject(new Error('Format gambar tidak didukung')); };
          img.onload = function () {
            var maxSide = 1280;
            var w = img.width, h = img.height;
            if (w > maxSide || h > maxSide) {
              if (w >= h) { h = Math.round(h * (maxSide / w)); w = maxSide; }
              else { w = Math.round(w * (maxSide / h)); h = maxSide; }
            }
            var c = document.createElement('canvas');
            c.width = w; c.height = h;
            var g = c.getContext('2d');
            g.fillStyle = '#FFFFFF';
            g.fillRect(0, 0, w, h);
            g.drawImage(img, 0, 0, w, h);
            resolve(c.toDataURL('image/jpeg', 0.82));
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      });
    }

    if (prevBtn) prevBtn.addEventListener('click', function () { goSlide(idx - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goSlide(idx + 1); });
    if (dotsEl) {
      dotsEl.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-eval-dot]');
        if (b) goSlide(+b.getAttribute('data-eval-dot') || 0);
      });
    }

    /* Touch swipe support on the slide stage */
    if (stage) {
      var sx = 0, sy = 0, swiping = false;
      stage.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; swiping = true; });
      stage.addEventListener('pointerup', function (e) {
        if (!swiping) return;
        swiping = false;
        var dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) goSlide(idx + (dx < 0 ? 1 : -1));
      });
    }

    /* Zoom photo in modal & Admin delete */
    track.addEventListener('click', function (e) {
      var delBtn = e.target.closest && e.target.closest('[data-eval-del]');
      if (delBtn) {
        var delId = delBtn.getAttribute('data-eval-del');
        var jwt = getAdminJwt();
        if (!jwt) return;
        if (!confirm('Hapus foto lembar penilaian ini?')) return;
        fetch(SUPA_URL + '/rest/v1/evaluation_photos?id=eq.' + encodeURIComponent(delId), {
          method: 'DELETE',
          headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + jwt }
        }).then(function () { loadEvalPhotos(); });
        return;
      }
      var zm = e.target.closest && e.target.closest('[data-eval-zoom]');
      if (zm) {
        var s = slides[+zm.getAttribute('data-eval-zoom')];
        if (!s || s.placeholder) return;
        var w = window.open('', '_blank', 'noopener');
        if (w) {
          w.document.write('<title>' + escH(s.title) + '</title><body style="margin:0;background:#041326;display:grid;place-items:center;min-height:100vh"><img src="' + s.image_data + '" style="max-width:100%;max-height:100vh;object-fit:contain"></body>');
        }
      }
    });

    if (upToggle && upForm) {
      upToggle.addEventListener('click', function () {
        if (!isAdminNow()) return;
        upForm.hidden = !upForm.hidden;
      });
    }
    if (upCancel && upForm) {
      upCancel.addEventListener('click', function () { upForm.hidden = true; });
    }
    if (upForm) {
      upForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var jwt = getAdminJwt();
        if (!isAdminNow() || !jwt) {
          if (upMsg) { upMsg.textContent = 'Akses ditolak. Hanya Admin yang dapat mengunggah foto penilaian.'; upMsg.className = 'eval-up__msg is-err'; }
          return;
        }
        var file = upFile && upFile.files && upFile.files[0];
        if (!file) {
          if (upMsg) { upMsg.textContent = 'Pilih file foto lembar penilaian terlebih dahulu.'; upMsg.className = 'eval-up__msg is-err'; }
          return;
        }
        if (upSub) upSub.disabled = true;
        if (upMsg) { upMsg.textContent = 'Mengompres & mengunggah foto…'; upMsg.className = 'eval-up__msg'; }
        compressImageFile(file)
          .then(function (dataUrl) {
            return fetch(SUPA_URL + '/rest/v1/evaluation_photos', {
              method: 'POST',
              headers: {
                apikey: SUPA_KEY,
                Authorization: 'Bearer ' + jwt,
                'Content-Type': 'application/json',
                Prefer: 'return=minimal'
              },
              body: JSON.stringify({
                title: (upTitle && upTitle.value.trim()) || 'Lembar Penilaian Dosen',
                evaluator: (upWho && upWho.value.trim()) || 'Dosen / Juri Penilai',
                image_data: dataUrl
              })
            });
          })
          .then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            if (upMsg) { upMsg.textContent = 'Foto lembar penilaian berhasil diunggah!'; upMsg.className = 'eval-up__msg is-ok'; }
            upForm.reset();
            setTimeout(function () { upForm.hidden = true; if (upMsg) upMsg.textContent = ''; }, 1200);
            loadEvalPhotos();
          })
          .catch(function () {
            if (upMsg) { upMsg.textContent = 'Gagal mengunggah foto. Pastikan Anda login sebagai Admin.'; upMsg.className = 'eval-up__msg is-err'; }
          })
          .finally(function () { if (upSub) upSub.disabled = false; });
      });
    }

    window.addEventListener('vx:authchange', function () {
      if (!isAdminNow() && upForm) upForm.hidden = true;
      renderSlides();
    });

    renderSlides();
    loadEvalPhotos();
  })();

  /* ---------- 9. Tentang Kami Top Photo Slideshow (Auto 5s) ---------- */
  (function initAboutSlider() {
    var slider = $('about-slider'), track = $('about-slider-track');
    if (!slider || !track) return;
    var slides = $$('.about-slider__slide', track);
    var dots = $$('.about-slider__dot', slider);
    if (slides.length < 2) return;
    var idx = 0, timer = null;

    function go(next) {
      idx = (next + slides.length) % slides.length;
      track.style.transform = 'translateX(-' + (idx * 100) + '%)';
      dots.forEach(function (d, i) {
        var on = i === idx;
        d.classList.toggle('is-active', on);
        d.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    }
    function start() {
      stop();
      timer = setInterval(function () { go(idx + 1); }, 5000);
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    dots.forEach(function (d) {
      d.addEventListener('click', function () {
        go(+d.getAttribute('data-slide') || 0);
        start();
      });
    });
    slider.addEventListener('mouseenter', stop);
    slider.addEventListener('mouseleave', start);
    start();
  })();

  /* ---------- 10. Minimalist Interactive 3D Exploration Stage (Three.js WebGL · Desktop + Mobile Touch) ---------- */
  (function initVortexThreeSimulator() {
    var root = $('vx3d-root');
    var viewport = $('vx3d-viewport');
    var canvas = $('vx3d-canvas');
    if (!root || !viewport || !canvas) return;

    var loadingEl = $('vx3d-loading');
    var errorEl = $('vx3d-error');
    function show3dError() {
      if (loadingEl) loadingEl.hidden = true;
      if (errorEl) errorEl.hidden = false;
    }
    if (typeof window.THREE === 'undefined') {
      show3dError();
      return;
    }
    var THREE = window.THREE;

    /* 6 Pure Prototype Objects — Matching Official CAD Blueprint (Designed by Lutfi, 17/11/2026) */
    var OBJECT_DATA = {
      chute: {
        short: 'Saluran Akrilik',
        tag: 'KOMPONEN 01 · SALURAN UTAMA',
        title: 'Saluran Akrilik Miring & Bak Penenang',
        img: 'media/images/components/cad-prototype.png',
        desc: 'Saluran terbuka berbahan akrilik bening di atas rangka meja besi hollow, dilengkapi bak penenang hulu, sekat peredam, bidang luncur miring, dan bukaan keluar hilir.',
        func: 'Menenangkan aliran masuk dari pipa dorong di bagian hulu lalu meluncurkannya secara terarah menuju sudu turbin kincir air.',
        extra: [
          '<strong>Material:</strong> Lembaran akrilik transparan agar visualisasi aliran terlihat jelas',
          '<strong>Penopang:</strong> Dudukan besi hollow bertingkat yang menopang bagian hulu dan bidang miring'
        ],
        anchor: [-4.4, 3.65, 0.9],
        view: { theta: 0.52, phi: 1.05, radius: 19.5, target: [-1.5, 1.4, 0.0] }
      },
      wheel: {
        short: 'Turbin Kincir Air',
        tag: 'KOMPONEN 02 · TURBIN UTAMA',
        title: 'Turbin Kincir Air & Bantalan Pillow-Block',
        img: 'media/images/components/comp-wheel.jpg?v=3',
        desc: 'Turbin kincir air 6 sudu melengkung cetak presisi yang terpasang pada poros stainless steel dan ditopang sepasang bantalan pillow-block di sisi luar saluran.',
        func: 'Menangkap energi kinetik aliran air di saluran miring dan mengubahnya menjadi gerak putar torsi stabil pada poros utama.',
        extra: [
          '<strong>Konstruksi Sudu:</strong> 6 bilah sudu melengkung cetak 3D penangkap arus',
          '<strong>Tumpuan Poros:</strong> Poros stainless steel dengan sepasang pillow-block bearing'
        ],
        anchor: [3.8, 2.25, 1.35],
        view: { theta: 0.48, phi: 1.04, radius: 12.2, target: [3.8, 1.9, 0.0] }
      },
      pulley: {
        short: 'Pulley & V-Belt',
        tag: 'KOMPONEN 03 · TRANSMISI PUTARAN',
        title: 'Transmisi Pulley 4-Jari & V-Belt',
        img: 'media/images/components/comp-pulley.jpg?v=2',
        desc: 'Roda pulley penggerak berjari empat di sisi luar saluran yang dihubungkan sabuk V-belt menuju pulley kecil pada poros generator di zona kering.',
        func: 'Meningkatkan kecepatan putaran poros kincir sehingga generator DC bekerja optimal pada rentang putaran efektifnya.',
        extra: [
          '<strong>Sistem Transmisi:</strong> Pulley peningkat putaran dengan sabuk V-belt tahan slip',
          '<strong>Keunggulan:</strong> Memisahkan komponen kelistrikan secara aman dari percikan air'
        ],
        anchor: [5.4, 2.55, -2.38],
        view: { theta: 2.38, phi: 1.08, radius: 13.0, target: [6.0, 1.6, -2.0] }
      },
      generator: {
        short: 'Generator DC',
        tag: 'KOMPONEN 04 · PEMBANGKIT LISTRIK',
        title: 'Generator DC XD-3240',
        img: 'media/images/components/comp-generator.jpg?v=2',
        desc: 'Unit generator magnet permanen arus searah (DC) yang terpasang kokoh pada dudukan zona kering di ujung hilir rangka meja utama.',
        func: 'Mengubah putaran mekanis dari transmisi pulley menjadi listrik arus searah (DC) untuk pengisian baterai dan Lampu LED Philips MyCare.',
        extra: [
          '<strong>Tipe Unit:</strong> Permanent Magnet Generator DC XD-3240',
          '<strong>Penempatan:</strong> Zona kering pada dek atas rangka besi di ujung hilir'
        ],
        anchor: [9.0, 1.35, -1.45],
        view: { theta: 1.92, phi: 1.08, radius: 11.2, target: [8.6, 0.9, -1.4] }
      },
      tank: {
        short: 'Tangki Bawah',
        tag: 'KOMPONEN 05 · PENAMPUNG SIRKULASI',
        title: 'Tangki Penampung Air Bawah',
        img: 'media/images/documentation/experiments/exp-evaluasi-saluran.jpg',
        desc: 'Tangki silinder penampung air yang diletakkan di dek bawah rangka besi tepat di bawah bukaan keluar saluran akrilik.',
        func: 'Menampung seluruh air yang jatuh dari hilir saluran agar siap disedot kembali oleh pompa dalam siklus tertutup.',
        extra: [
          '<strong>Posisi:</strong> Dek bawah sisi hilir, tepat di bawah bukaan keluar saluran',
          '<strong>Sistem:</strong> Sirkulasi air tertutup tanpa membuang air saat pengujian'
        ],
        anchor: [7.65, -2.85, 1.85],
        view: { theta: 0.65, phi: 1.16, radius: 15.0, target: [7.2, -2.8, 0.0] }
      },
      pump: {
        short: 'Pompa & Pipa',
        tag: 'KOMPONEN 06 · SIRKULASI HIDROLIK',
        title: 'Pompa Shimizu PS-135 E & Pipa Sirkulasi PVC',
        img: 'media/images/components/comp-pump.jpg?v=2',
        desc: 'Pompa sirkulasi di dek bawah lengkap dengan pipa hisap dari tangki, pipa dorong sepanjang rangka bawah, pipa naik vertikal ber-flow meter, hingga nosel masuk di bak hulu.',
        func: 'Menyedot air dari tangki bawah lalu mendorongnya naik kembali ke bak penenang atas sehingga aliran air mengalir kontinu selama simulasi.',
        extra: [
          '<strong>Unit Pompa:</strong> Pompa Air Shimizu PS-135 E di dek bawah rangka',
          '<strong>Jalur Perpipaan:</strong> Pipa PVC sirkulasi tertutup lengkap dengan sensor flow meter'
        ],
        anchor: [3.45, -4.35, 1.15],
        view: { theta: 0.56, phi: 1.18, radius: 16.5, target: [-1.2, -2.5, 0.0] }
      }
    };

    var DEFAULT_VIEW = { theta: 0.62, phi: 1.08, radius: 26.5, target: [0.6, -1.1, 0.0] };
    var PAN_MIN = new THREE.Vector3(-11.0, -6.5, -6.0);
    var PAN_MAX = new THREE.Vector3(11.5, 6.0, 6.0);

    /* UI Elements */
    var panel = $('vx3d-panel');
    var pTag = $('vx3d-p-tag');
    var pTitle = $('vx3d-p-title');
    var pImg = $('vx3d-p-img');
    var pDesc = $('vx3d-p-desc');
    var pFunc = $('vx3d-p-func');
    var pExtra = $('vx3d-p-extra');
    var pClose = $('vx3d-p-close');
    var tooltip = $('vx3d-tooltip');
    var hintEl = $('vx3d-hint');
    var hotspotsWrap = $('vx3d-hotspots');
    var spotBtns = {};
    if (hotspotsWrap) {
      $$('[data-spot]', hotspotsWrap).forEach(function (b) {
        spotBtns[b.getAttribute('data-spot')] = b;
      });
    }

    /* Three.js Scene & Renderer with WebGL Error Guard */
    var scene = new THREE.Scene();
    scene.background = null;
    var camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 180);
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch (_) {
      show3dError();
      return;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));

    /* Studio 3-Point CAD Lighting (Crisp Metallic Highlights in Light & Dark Mode) */
    scene.add(new THREE.HemisphereLight(0xf4faff, 0x1e293b, 1.15));

    var keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
    keyLight.position.set(14, 24, 18);
    scene.add(keyLight);

    var fillLight = new THREE.DirectionalLight(0xbae6fd, 0.55);
    fillLight.position.set(-16, 12, 12);
    scene.add(fillLight);

    var backRimLight = new THREE.DirectionalLight(0x38bdf8, 0.78);
    backRimLight.position.set(-12, 10, -16);
    scene.add(backRimLight);

    /* Registry for Raycasting & Emissive Highlighting */
    var interactiveMeshes = [];
    var originalEmissives = new Map();

    function registerMesh(mesh, key) {
      mesh.userData.objKey = key;
      if (mesh.material && mesh.material.emissive) {
        originalEmissives.set(mesh.uuid, {
          hex: mesh.material.emissive.getHex(),
          intensity: mesh.material.emissiveIntensity || 0
        });
      }
      interactiveMeshes.push(mesh);
    }

    function createGroup(key) {
      var g = new THREE.Group();
      g.userData.objKey = key;
      scene.add(g);
      return g;
    }

    function addEdges(mesh, color, opacity) {
      var edges = new THREE.EdgesGeometry(mesh.geometry, 18);
      var lineMat = new THREE.LineBasicMaterial({
        color: color || 0x0284c7,
        transparent: true,
        opacity: opacity == null ? 0.65 : opacity
      });
      mesh.add(new THREE.LineSegments(edges, lineMat));
    }

    function addBox(group, key, w, h, d, x, y, z, mat, rx, ry, rz) {
      var geom = new THREE.BoxGeometry(w, h, d);
      var m = mat.clone ? mat.clone() : mat;
      var mesh = new THREE.Mesh(geom, m);
      mesh.position.set(x, y, z);
      if (rx) mesh.rotation.x = rx;
      if (ry) mesh.rotation.y = ry;
      if (rz) mesh.rotation.z = rz;
      group.add(mesh);
      if (key) registerMesh(mesh, key);
      return mesh;
    }

    function addPipeSegment(group, key, p1, p2, r, mat) {
      var v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
      var v2 = new THREE.Vector3(p2[0], p2[1], p2[2]);
      var dir = new THREE.Vector3().subVectors(v2, v1);
      var len = dir.length();
      if (len < 0.001) return null;
      var mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 16), mat.clone());
      mesh.position.copy(v1).add(v2).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      group.add(mesh);
      if (key) registerMesh(mesh, key);
      return mesh;
    }

    function addPipeElbow(group, key, pt, r, mat) {
      var mesh = new THREE.Mesh(new THREE.SphereGeometry(r * 1.18, 14, 14), mat.clone());
      mesh.position.set(pt[0], pt[1], pt[2]);
      group.add(mesh);
      if (key) registerMesh(mesh, key);
      return mesh;
    }

    /* Engineering Materials (Faithful to Lutfi's CAD Blueprint + Real Hardware) */
    var matFrameSteel = new THREE.MeshStandardMaterial({ color: 0x3b424c, metalness: 0.62, roughness: 0.38 });
    var matDeckPlate  = new THREE.MeshStandardMaterial({ color: 0x525b66, metalness: 0.50, roughness: 0.46 });
    var matFootPad    = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.20, roughness: 0.80 });
    var matBearing    = new THREE.MeshStandardMaterial({ color: 0x15803d, metalness: 0.42, roughness: 0.36 });
    var matAcrylic = new THREE.MeshPhysicalMaterial({
      color: 0xdaf4ff,
      transparent: true,
      opacity: 0.30,
      roughness: 0.08,
      metalness: 0.04,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    var matAcrylicFloor = new THREE.MeshPhysicalMaterial({
      color: 0xb5e8fb,
      transparent: true,
      opacity: 0.42,
      roughness: 0.12,
      metalness: 0.05,
      side: THREE.DoubleSide
    });
    var matWater = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.72,
      roughness: 0.16,
      metalness: 0.08,
      emissive: 0x0369a1,
      emissiveIntensity: 0.28
    });
    var matBlade = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      metalness: 0.22,
      roughness: 0.26,
      emissive: 0x025d8a,
      emissiveIntensity: 0.24
    });
    var matBladeDark = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.26,
      roughness: 0.32
    });
    var matShaft   = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.18 });
    var matPulley  = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.64, roughness: 0.24 });
    var matBelt    = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.15, roughness: 0.78 });
    var matGenBody = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.74, roughness: 0.26 });
    var matGenCap  = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.58, roughness: 0.36 });
    var matTankMetal = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.52,
      roughness: 0.28,
      side: THREE.DoubleSide
    });
    var matTankRim = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.62, roughness: 0.26 });
    var matPumpGreen = new THREE.MeshStandardMaterial({ color: 0x4ade80, metalness: 0.28, roughness: 0.36 });
    var matPumpDark  = new THREE.MeshStandardMaterial({ color: 0x166534, metalness: 0.35, roughness: 0.42 });
    var matPipePVC   = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.18, roughness: 0.34 });
    var matPipeJoint = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.30, roughness: 0.36 });
    var matFlowMeter = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.35, roughness: 0.30 });

    /* =====================================================================
       STRUCTURAL BASE: 3-TIER HOLLOW STEEL TABLE FRAME (Matches CAD Blueprint)
       - Footprint: X [-8.80 .. +10.20] (19.00u), Z [-3.40 .. +3.40] (6.80u)
       - Top Deck Y = 0.00 | Mid Rail Y = -2.90 | Bottom Shelf Y = -5.45 | Floor Y = -6.20
       ===================================================================== */
    var gFrame = new THREE.Group();
    scene.add(gFrame);

    var fXMin = -8.80, fXMax = 10.20, fLen = fXMax - fXMin, fXMid = (fXMin + fXMax) * 0.5;
    var fZMin = -3.40, fZMax = 3.40, fWid = fZMax - fZMin;
    var fTube = 0.34;
    var yTop = -0.17, yMid = -2.90, yBot = -5.45, yFloor = -6.20;
    var legH = -yFloor;

    /* 4 Corner Hollow-Steel Legs + Rubber Leveling Pads */
    [
      [fXMin + fTube * 0.5, fZMin + fTube * 0.5],
      [fXMin + fTube * 0.5, fZMax - fTube * 0.5],
      [fXMax - fTube * 0.5, fZMin + fTube * 0.5],
      [fXMax - fTube * 0.5, fZMax - fTube * 0.5]
    ].forEach(function (pos) {
      var leg = addBox(gFrame, null, fTube, legH, fTube, pos[0], yFloor * 0.5, pos[1], matFrameSteel);
      addEdges(leg, 0x1e293b, 0.55);
      addBox(gFrame, null, fTube * 1.25, 0.12, fTube * 1.25, pos[0], yFloor - 0.06, pos[1], matFootPad);
    });

    /* Horizontal Perimeter Rails at Top, Mid, and Bottom Levels */
    [yTop, yMid, yBot].forEach(function (yLvl, idx) {
      var th = idx === 1 ? 0.26 : fTube;
      var rFront = addBox(gFrame, null, fLen, th, th, fXMid, yLvl, fZMax - th * 0.5, matFrameSteel);
      var rBack  = addBox(gFrame, null, fLen, th, th, fXMid, yLvl, fZMin + th * 0.5, matFrameSteel);
      var rLeft  = addBox(gFrame, null, th, th, fWid - th * 2, fXMin + th * 0.5, yLvl, 0, matFrameSteel);
      var rRight = addBox(gFrame, null, th, th, fWid - th * 2, fXMax - th * 0.5, yLvl, 0, matFrameSteel);
      addEdges(rFront, 0x1e293b, 0.5);
      addEdges(rBack, 0x1e293b, 0.5);
      addEdges(rLeft, 0x1e293b, 0.5);
      addEdges(rRight, 0x1e293b, 0.5);
    });

    /* Top Deck Crossbars + Left Solid Deck Plate (Open Cutout on Right Above Cylindrical Tank) */
    [-3.50, 3.80, 5.55].forEach(function (cx) {
      var cb = addBox(gFrame, null, 0.28, 0.28, fWid - fTube * 2, cx, yTop, 0, matFrameSteel);
      addEdges(cb, 0x1e293b, 0.45);
    });
    var topPlateW = 5.55 - (fXMin + fTube);
    var topPlate = addBox(gFrame, null, topPlateW, 0.10, fWid - fTube * 2, (fXMin + fTube + 5.55) * 0.5, -0.05, 0, matDeckPlate);
    addEdges(topPlate, 0x334155, 0.4);

    /* Right-side narrow generator mounting ledge along back rail */
    var genLedge = addBox(gFrame, null, 4.30, 0.12, 1.45, 7.80, -0.06, -2.35, matDeckPlate);
    addEdges(genLedge, 0x334155, 0.45);

    /* Bottom Deck Solid Metal Shelf (Supports Silver Tank + Green Shimizu Pump) */
    var botShelf = addBox(gFrame, null, fLen - fTube * 2, 0.12, fWid - fTube * 2, fXMid, yBot + 0.14, 0, matDeckPlate);
    addEdges(botShelf, 0x334155, 0.4);

    /* Elevated Pedestal Struts Supporting the Raised Acrylic Headbox (Side View Detail!) */
    [-8.25, -3.70].forEach(function (sx) {
      [-1.85, 1.85].forEach(function (sz) {
        var strut = addBox(gFrame, null, 0.22, 2.35, 0.22, sx, 1.175, sz, matFrameSteel);
        addEdges(strut, 0x1e293b, 0.55);
      });
      var topBrace = addBox(gFrame, null, 0.22, 0.18, 3.92, sx, 2.26, 0, matFrameSteel);
      addEdges(topBrace, 0x1e293b, 0.5);
    });

    /* Subtle Grounded Studio Floor Ring */
    var floorDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14.5, 48),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.07, depthWrite: false })
    );
    floorDisc.rotation.x = -Math.PI / 2;
    floorDisc.position.set(0.6, yFloor - 0.13, 0);
    scene.add(floorDisc);

    /* =====================================================================
       OBJECT 01: SALURAN AKRILIK MIRING (1:100 True Millimetric Scale from PDF)
       - Total Length: 1700.00 mm -> 17.00 units (X: -8.50 to +8.50)
       - Width: 400.00 mm -> 4.00 units (Z: -2.00 to +2.00)
       ===================================================================== */
    var gChute = createGroup('chute');

    var wallShape = new THREE.Shape();
    wallShape.moveTo(-8.50, 2.35);
    wallShape.lineTo(-3.50, 2.35);
    wallShape.lineTo(6.50, 0.50);
    wallShape.lineTo(6.50, 0.00);
    wallShape.lineTo(8.50, 0.00);
    wallShape.lineTo(8.50, 2.85);
    wallShape.lineTo(6.50, 2.85);
    wallShape.lineTo(-3.50, 4.70);
    wallShape.lineTo(-8.50, 4.70);
    wallShape.closePath();

    var wallGeom = new THREE.ExtrudeGeometry(wallShape, { depth: 0.08, bevelEnabled: false });

    var sideWallFront = new THREE.Mesh(wallGeom, matAcrylic.clone());
    sideWallFront.position.z = 1.92;
    addEdges(sideWallFront, 0x0284c7, 0.72);
    gChute.add(sideWallFront);
    registerMesh(sideWallFront, 'chute');

    var sideWallBack = new THREE.Mesh(wallGeom, matAcrylic.clone());
    sideWallBack.position.z = -2.00;
    addEdges(sideWallBack, 0x0284c7, 0.72);
    gChute.add(sideWallBack);
    registerMesh(sideWallBack, 'chute');

    var floorUpper = addBox(gChute, 'chute', 5.00, 0.08, 3.84, -6.00, 2.39, 0, matAcrylicFloor);
    addEdges(floorUpper, 0x0284c7, 0.6);

    var slopeAngle = -Math.atan2(1.85, 10.00);
    var floorSlope = addBox(gChute, 'chute', 10.1697, 0.08, 3.84, 1.50, 1.465, 0, matAcrylicFloor, 0, 0, slopeAngle);
    addEdges(floorSlope, 0x0284c7, 0.6);

    var endWallBack = addBox(gChute, 'chute', 0.08, 2.35, 3.84, -8.46, 3.525, 0, matAcrylic);
    addEdges(endWallBack, 0x0284c7, 0.7);

    var endWallFront = addBox(gChute, 'chute', 0.08, 2.85, 3.84, 8.46, 1.425, 0, matAcrylic);
    addEdges(endWallFront, 0x0284c7, 0.7);

    var dropStepWall = addBox(gChute, 'chute', 0.08, 0.50, 3.84, 6.50, 0.25, 0, matAcrylic);
    addEdges(dropStepWall, 0x0284c7, 0.6);

    /* Internal Stilling Baffle Weir Inside Headbox */
    var weirBaffle = addBox(gChute, 'chute', 0.10, 1.45, 3.82, -7.20, 3.70, 0, matAcrylicFloor);
    addEdges(weirBaffle, 0x0284c7, 0.75);

    /* Flowing Blue Water Volume Inside Headbox, Chute & Outlet Waterfall */
    addBox(gChute, 'chute', 4.92, 0.34, 3.80, -6.00, 2.60, 0, matWater);
    addBox(gChute, 'chute', 10.10, 0.22, 3.80, 1.50, 1.60, 0, matWater, 0, 0, slopeAngle);
    var waterfallCol = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.75, 2.65, 18), matWater.clone());
    waterfallCol.position.set(7.45, -0.70, 0);
    gChute.add(waterfallCol);
    registerMesh(waterfallCol, 'chute');

    /* =====================================================================
       OBJECT 02: TURBIN KINCIR AIR 6 SUDU + POROS + PILLOW-BLOCK BEARINGS
       ===================================================================== */
    var gWheel = createGroup('wheel');
    var rotorPivot = new THREE.Group();
    rotorPivot.position.set(3.80, 2.18, 0.0);
    gWheel.add(rotorPivot);

    /* Main Stainless Steel Shaft Spanning Through Both Acrylic Walls & Pulley */
    var mainShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5.45, 20), matShaft.clone());
    mainShaft.rotation.x = Math.PI / 2;
    mainShaft.position.z = -0.10;
    rotorPivot.add(mainShaft);
    registerMesh(mainShaft, 'wheel');

    var rotorHub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 3.66, 20), matBladeDark.clone());
    rotorHub.rotation.x = Math.PI / 2;
    rotorPivot.add(rotorHub);
    registerMesh(rotorHub, 'wheel');

    var bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.30, -0.04);
    bladeShape.quadraticCurveTo(0.72, -0.02, 1.06, 0.27);
    bladeShape.lineTo(1.01, 0.35);
    bladeShape.quadraticCurveTo(0.68, 0.08, 0.30, 0.05);
    bladeShape.closePath();

    /* Two-Tone Real Prototype 3D-Printed Blades (Left Half Cyan-Blue, Right Half Matte Charcoal) */
    var bladeGeomBlue = new THREE.ExtrudeGeometry(bladeShape, { depth: 1.82, bevelEnabled: false });
    bladeGeomBlue.translate(0, 0, 0);
    var bladeGeomDark = new THREE.ExtrudeGeometry(bladeShape, { depth: 1.82, bevelEnabled: false });
    bladeGeomDark.translate(0, 0, -1.82);

    for (var bi = 0; bi < 6; bi++) {
      var ang = (bi * Math.PI) / 3;
      var bmBlue = new THREE.Mesh(bladeGeomBlue, matBlade.clone());
      bmBlue.rotation.z = ang;
      addEdges(bmBlue, 0x38bdf8, 0.65);
      rotorPivot.add(bmBlue);
      registerMesh(bmBlue, 'wheel');

      var bmDark = new THREE.Mesh(bladeGeomDark, matBladeDark.clone());
      bmDark.rotation.z = ang;
      addEdges(bmDark, 0x475569, 0.55);
      rotorPivot.add(bmDark);
      registerMesh(bmDark, 'wheel');
    }

    /* Bearing Support Stands + Green Cast-Iron Pillow-Block Bearings on Both Sides */
    [-2.18, 2.18].forEach(function (bz) {
      var bStand = addBox(gWheel, 'wheel', 0.56, 1.88, 0.34, 3.80, 0.94, bz, matFrameSteel);
      addEdges(bStand, 0x1e293b, 0.5);
      var bBase = addBox(gWheel, 'wheel', 0.86, 0.16, 0.36, 3.80, 1.94, bz, matBearing);
      addEdges(bBase, 0x052e16, 0.6);
      var bHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.34, 18), matBearing.clone());
      bHousing.rotation.x = Math.PI / 2;
      bHousing.position.set(3.80, 2.18, bz);
      gWheel.add(bHousing);
      registerMesh(bHousing, 'wheel');
    });

    /* =====================================================================
       OBJECT 03: TRANSMISI PULLEY 4-JARI & V-BELT (Matches Side & Iso Views)
       ===================================================================== */
    var gPulley = createGroup('pulley');
    var pulleyZ = -2.52;

    var pulley1Pivot = new THREE.Group();
    pulley1Pivot.position.set(3.80, 2.18, pulleyZ);
    gPulley.add(pulley1Pivot);

    var p1Ring = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.085, 14, 36), matPulley.clone());
    pulley1Pivot.add(p1Ring);
    registerMesh(p1Ring, 'pulley');

    var p1Boss = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 18), matPulley.clone());
    p1Boss.rotation.x = Math.PI / 2;
    pulley1Pivot.add(p1Boss);
    registerMesh(p1Boss, 'pulley');

    var spokeH = addBox(pulley1Pivot, 'pulley', 2.52, 0.13, 0.09, 0, 0, 0, matPulley);
    var spokeV = addBox(pulley1Pivot, 'pulley', 0.13, 2.52, 0.09, 0, 0, 0, matPulley);
    addEdges(spokeH, 0x334155, 0.55);
    addEdges(spokeV, 0x334155, 0.55);

    /* Generator Driven Pulley Mounted Cleanly Over Top Steel Deck Rail */
    var p2X = 9.05, p2Y = 0.88, p2R = 0.34, p1R = 1.32;
    var pulley2Pivot = new THREE.Group();
    pulley2Pivot.position.set(p2X, p2Y, pulleyZ);
    gPulley.add(pulley2Pivot);

    var p2Wheel = new THREE.Mesh(new THREE.CylinderGeometry(p2R, p2R, 0.18, 20), matPulley.clone());
    p2Wheel.rotation.x = Math.PI / 2;
    pulley2Pivot.add(p2Wheel);
    registerMesh(p2Wheel, 'pulley');

    var dxP = p2X - 3.80;
    var dyP = p2Y - 2.18;
    var distP = Math.hypot(dxP, dyP);
    var baseAng = Math.atan2(dyP, dxP);
    var spreadAng = Math.asin((p1R - p2R) / distP);

    var nTopAngle = baseAng + Math.PI / 2 - spreadAng;
    var t1TopX = 3.80 + Math.cos(nTopAngle) * p1R;
    var t1TopY = 2.18 + Math.sin(nTopAngle) * p1R;
    var t2TopX = p2X + Math.cos(nTopAngle) * p2R;
    var t2TopY = p2Y + Math.sin(nTopAngle) * p2R;
    var lenTop = Math.hypot(t2TopX - t1TopX, t2TopY - t1TopY);
    var angTop = Math.atan2(t2TopY - t1TopY, t2TopX - t1TopX);
    addBox(gPulley, 'pulley', lenTop, 0.075, 0.11, (t1TopX + t2TopX) * 0.5, (t1TopY + t2TopY) * 0.5, pulleyZ, matBelt, 0, 0, angTop);

    var nBotAngle = baseAng - Math.PI / 2 + spreadAng;
    var t1BotX = 3.80 + Math.cos(nBotAngle) * p1R;
    var t1BotY = 2.18 + Math.sin(nBotAngle) * p1R;
    var t2BotX = p2X + Math.cos(nBotAngle) * p2R;
    var t2BotY = p2Y + Math.sin(nBotAngle) * p2R;
    var lenBot = Math.hypot(t2BotX - t1BotX, t2BotY - t1BotY);
    var angBot = Math.atan2(t2BotY - t1BotY, t2BotX - t1BotX);
    addBox(gPulley, 'pulley', lenBot, 0.075, 0.11, (t1BotX + t2BotX) * 0.5, (t1BotY + t2BotY) * 0.5, pulleyZ, matBelt, 0, 0, angBot);

    /* =====================================================================
       OBJECT 04: GENERATOR DC XD-3240 ON DRY-ZONE CRADLE MOUNT
       ===================================================================== */
    var gGen = createGroup('generator');
    /* Solid Mounting Cradle Bolted to Top Steel Deck (Y = 0.00 -> 0.52) */
    var genMount = addBox(gGen, 'generator', 0.96, 0.50, 1.32, p2X, 0.25, -1.62, matFrameSteel);
    addEdges(genMount, 0x0f172a, 0.6);

    var genBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.24, 24), matGenBody.clone());
    genBody.rotation.x = Math.PI / 2;
    genBody.position.set(p2X, p2Y, -1.62);
    addEdges(genBody, 0x334155, 0.5);
    gGen.add(genBody);
    registerMesh(genBody, 'generator');

    var genCap1 = addBox(gGen, 'generator', 0.88, 0.88, 0.12, p2X, p2Y, -2.20, matGenCap);
    var genCap2 = addBox(gGen, 'generator', 0.88, 0.88, 0.12, p2X, p2Y, -1.04, matGenCap);
    addEdges(genCap1, 0x0f172a, 0.65);
    addEdges(genCap2, 0x0f172a, 0.65);

    var genShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.50, 14), matShaft.clone());
    genShaft.rotation.x = Math.PI / 2;
    genShaft.position.set(p2X, p2Y, -2.36);
    gGen.add(genShaft);
    registerMesh(genShaft, 'generator');

    /* =====================================================================
       OBJECT 05: TANGKI PENAMPUNG AIR BAWAH (Brushed Silver Cylinder on Bottom Shelf)
       ===================================================================== */
    var gTank = createGroup('tank');
    var tankX = 7.65, tankZ = 0.0;
    var tankR = 1.82, tankH = 4.28;
    var tankBottomY = yBot + 0.22;
    var tankCenterY = tankBottomY + tankH * 0.5;

    var waterH = 3.10;
    var tankWater = new THREE.Mesh(
      new THREE.CylinderGeometry(tankR - 0.10, tankR - 0.10, waterH, 36),
      matWater.clone()
    );
    tankWater.position.set(tankX, tankBottomY + waterH * 0.5 + 0.06, tankZ);
    gTank.add(tankWater);
    registerMesh(tankWater, 'tank');

    var tankShell = new THREE.Mesh(
      new THREE.CylinderGeometry(tankR, tankR, tankH, 40, 1, true),
      matTankMetal.clone()
    );
    tankShell.position.set(tankX, tankCenterY, tankZ);
    addEdges(tankShell, 0x64748b, 0.45);
    gTank.add(tankShell);
    registerMesh(tankShell, 'tank');

    var tankBottom = new THREE.Mesh(
      new THREE.CylinderGeometry(tankR, tankR, 0.10, 40),
      matTankRim.clone()
    );
    tankBottom.position.set(tankX, tankBottomY, tankZ);
    gTank.add(tankBottom);
    registerMesh(tankBottom, 'tank');

    var tankRim = new THREE.Mesh(new THREE.TorusGeometry(tankR + 0.02, 0.07, 12, 40), matTankRim.clone());
    tankRim.rotation.x = Math.PI / 2;
    tankRim.position.set(tankX, tankBottomY + tankH, tankZ);
    gTank.add(tankRim);
    registerMesh(tankRim, 'tank');

    /* =====================================================================
       OBJECT 06: POMPA SHIMIZU PS-135 E (GREEN) & FULL CLOSED-LOOP PVC PIPING
       (Matches Lutfi's CAD Side & Isometric Views 100%)
       ===================================================================== */
    var gPump = createGroup('pump');
    var pumpY = yBot + 0.22;

    /* Green Pump Main Body & Motor Housing on Bottom Shelf Left of Tank */
    var pumpBase = addBox(gPump, 'pump', 2.05, 0.18, 1.38, 3.45, pumpY + 0.09, 0.0, matPumpDark);
    addEdges(pumpBase, 0x052e16, 0.55);
    var pumpCase = addBox(gPump, 'pump', 1.75, 1.12, 1.18, 3.35, pumpY + 0.74, 0.0, matPumpGreen);
    addEdges(pumpCase, 0x14532d, 0.65);
    var pumpHead = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.52, 20), matPumpDark.clone());
    pumpHead.rotation.z = Math.PI / 2;
    pumpHead.position.set(4.45, pumpY + 0.72, 0.0);
    gPump.add(pumpHead);
    registerMesh(pumpHead, 'pump');
    var pumpCap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.34, 16), matPumpGreen.clone());
    pumpCap.position.set(4.42, pumpY + 1.24, 0.0);
    gPump.add(pumpCap);
    registerMesh(pumpCap, 'pump');

    /* Closed-Loop PVC Piping: Tank -> Suction -> Green Pump -> Bottom Deck -> Left Riser -> Flow Meter -> Headbox Inlet */
    var pipeR = 0.14;
    var pipePts = [
      [6.45, tankBottomY + 1.10, 0.0],
      [6.45, tankBottomY + tankH + 0.34, 0.0],
      [4.42, tankBottomY + tankH + 0.34, 0.0],
      [4.42, pumpY + 1.38, 0.0]
    ];
    for (var s1 = 0; s1 < pipePts.length - 1; s1++) {
      addPipeSegment(gPump, 'pump', pipePts[s1], pipePts[s1 + 1], pipeR, matPipePVC);
      if (s1 > 0) addPipeElbow(gPump, 'pump', pipePts[s1], pipeR, matPipeJoint);
    }

    var returnPts = [
      [2.48, pumpY + 0.44, 0.0],
      [-9.35, pumpY + 0.44, 0.0],
      [-9.35, 3.85, 0.0],
      [-8.35, 3.85, 0.0]
    ];
    for (var s2 = 0; s2 < returnPts.length - 1; s2++) {
      addPipeSegment(gPump, 'pump', returnPts[s2], returnPts[s2 + 1], pipeR, matPipePVC);
      if (s2 > 0) addPipeElbow(gPump, 'pump', returnPts[s2], pipeR, matPipeJoint);
    }

    /* Inlet Flange Ring at Left Headbox Wall & Inline Digital Flow Meter on Left Vertical Riser */
    var inletFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 18), matPipeJoint.clone());
    inletFlange.rotation.z = Math.PI / 2;
    inletFlange.position.set(-8.50, 3.85, 0.0);
    gPump.add(inletFlange);
    registerMesh(inletFlange, 'pump');

    var flowMeterBody = addBox(gPump, 'pump', 0.46, 0.78, 0.46, -9.35, 1.10, 0.0, matFlowMeter);
    addEdges(flowMeterBody, 0xbae6fd, 0.7);

    /* =====================================================================
       CLOSED-LOOP 3D WATER STREAM PARTICLES (Inlet -> Chute -> Wheel -> Tank -> Pump -> Riser)
       ===================================================================== */
    var PARTICLE_COUNT = 110;
    var pGeom = new THREE.BufferGeometry();
    var pPositions = new Float32Array(PARTICLE_COUNT * 3);
    var pPhases = new Float32Array(PARTICLE_COUNT);
    var pLanes = new Float32Array(PARTICLE_COUNT);
    for (var pi = 0; pi < PARTICLE_COUNT; pi++) {
      pPhases[pi] = pi / PARTICLE_COUNT;
      pLanes[pi] = (Math.random() - 0.5) * 2.1;
    }
    pGeom.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    var pMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.17,
      transparent: true,
      opacity: 0.92
    });
    var waterParticles = new THREE.Points(pGeom, pMat);
    scene.add(waterParticles);

    function updateWaterParticles(time) {
      var posArr = pGeom.attributes.position.array;
      for (var i = 0; i < PARTICLE_COUNT; i++) {
        var t = (pPhases[i] + time * 0.18) % 1;
        var lane = pLanes[i];
        var x = 0, y = 0, z = lane;
        if (t < 0.16) {
          var u1 = t / 0.16;
          x = -8.25 + u1 * 4.75;
          y = 2.74;
        } else if (t < 0.54) {
          var u2 = (t - 0.16) / 0.38;
          x = -3.50 + u2 * 10.0;
          y = 2.74 - u2 * 1.88;
        } else if (t < 0.68) {
          var u3 = (t - 0.54) / 0.14;
          x = 7.15 + (i % 4) * 0.22;
          y = 0.60 - u3 * 2.70;
          z = lane * 0.35;
        } else if (t < 0.84) {
          /* Return along lower discharge pipe from pump to far-left */
          var u4 = (t - 0.68) / 0.16;
          x = 2.48 - u4 * 11.83;
          y = pumpY + 0.44;
          z = 0;
        } else {
          /* Rise up left vertical pipe back into headbox */
          var u5 = (t - 0.84) / 0.16;
          x = -9.35;
          y = (pumpY + 0.44) + u5 * (3.85 - (pumpY + 0.44));
          z = 0;
        }
        posArr[i * 3] = x;
        posArr[i * 3 + 1] = y;
        posArr[i * 3 + 2] = z;
      }
      pGeom.attributes.position.needsUpdate = true;
    }

    /* =====================================================================
       CAMERA ORBIT / ZOOM / PAN (Mouse + Touch), RAYCASTING, INFO PANEL
       ===================================================================== */
    var selectedKey = null;
    var hoveredKey = null;
    var MIN_R = 6.5, MAX_R = 40;
    var MIN_PHI = 0.30, MAX_PHI = 1.50;

    function isMobileLayout() { return window.innerWidth <= 768; }

    /* Portrait screens need the camera slightly further away to fit the 17-unit wide model cleanly */
    function fitFactor(isFocus) {
      var aspect = camera.aspect || 1.6;
      var f = Math.min(2.25, Math.max(1, 1.48 / aspect));
      return isFocus ? Math.sqrt(f) : f;
    }

    var cam = {
      theta: DEFAULT_VIEW.theta, phi: DEFAULT_VIEW.phi, radius: DEFAULT_VIEW.radius,
      target: new THREE.Vector3().fromArray(DEFAULT_VIEW.target)
    };
    var goal = {
      theta: DEFAULT_VIEW.theta, phi: DEFAULT_VIEW.phi, radius: DEFAULT_VIEW.radius,
      target: new THREE.Vector3().fromArray(DEFAULT_VIEW.target)
    };
    /* Screen-space offset so the 3D model stays visible beside the desktop panel / above the mobile bottom sheet */
    var viewShift = { x: 0, y: 0 }, viewShiftGoal = { x: 0, y: 0 };

    function setGoalView(v, isFocus) {
      goal.theta = v.theta;
      goal.phi = v.phi;
      goal.radius = v.radius * fitFactor(isFocus);
      goal.target.fromArray(v.target);
    }

    function applyCamera() {
      var sinPhi = Math.sin(cam.phi);
      camera.position.set(
        cam.target.x + cam.radius * sinPhi * Math.sin(cam.theta),
        cam.target.y + cam.radius * Math.cos(cam.phi),
        cam.target.z + cam.radius * sinPhi * Math.cos(cam.theta)
      );
      camera.lookAt(cam.target);
      if (Math.abs(viewShift.x) > 0.5 || Math.abs(viewShift.y) > 0.5) {
        camera.setViewOffset(vw, vh, viewShift.x, viewShift.y, vw, vh);
      } else if (camera.view && camera.view.enabled) {
        camera.clearViewOffset();
      }
      camera.updateMatrixWorld();
    }

    function updatePanelShift() {
      if (!selectedKey || !panel || panel.hidden) {
        viewShiftGoal.x = 0;
        viewShiftGoal.y = 0;
        return;
      }
      if (isMobileLayout()) {
        var stageRect = viewport.getBoundingClientRect();
        var sheetRect = panel.getBoundingClientRect();
        var covered = Math.max(0, stageRect.bottom - sheetRect.top);
        viewShiftGoal.x = 0;
        viewShiftGoal.y = Math.min(vh * 0.30, covered * 0.52);
      } else {
        viewShiftGoal.x = Math.min(vw * 0.22, (panel.offsetWidth + 32) * 0.5);
        viewShiftGoal.y = 0;
      }
    }

    function dismissHint() {
      if (hintEl && !hintEl.classList.contains('is-dismissed')) {
        hintEl.classList.add('is-dismissed');
      }
    }

    function applyHighlightState() {
      interactiveMeshes.forEach(function (m) {
        if (!m.material || !m.material.emissive) return;
        var orig = originalEmissives.get(m.uuid) || { hex: 0x000000, intensity: 0 };
        var k = m.userData.objKey;
        if (k === selectedKey) {
          m.material.emissive.setHex(0xff7a2f);
          m.material.emissiveIntensity = 0.42;
        } else if (k === hoveredKey) {
          m.material.emissive.setHex(0xffa25c);
          m.material.emissiveIntensity = 0.26;
        } else {
          m.material.emissive.setHex(orig.hex);
          m.material.emissiveIntensity = orig.intensity;
        }
      });

      Object.keys(spotBtns).forEach(function (k) {
        var b = spotBtns[k];
        if (!b) return;
        b.classList.toggle('is-active', k === selectedKey);
        b.classList.toggle('is-hover', k === hoveredKey && k !== selectedKey);
        b.setAttribute('aria-pressed', String(k === selectedKey));
      });
    }

    function closePanel() {
      selectedKey = null;
      if (panel) panel.hidden = true;
      document.body.classList.remove('vx3d-sheet-open');
      setGoalView(DEFAULT_VIEW, false);
      updatePanelShift();
      applyHighlightState();
    }

    function selectObject(key) {
      dismissHint();
      if (!key || !OBJECT_DATA[key]) {
        closePanel();
        return;
      }
      selectedKey = key;
      var d = OBJECT_DATA[key];
      if (pTag) pTag.textContent = d.tag;
      if (pTitle) pTitle.textContent = d.title;
      if (pImg) { pImg.src = d.img; pImg.alt = d.title; }
      if (pDesc) pDesc.textContent = d.desc;
      if (pFunc) pFunc.textContent = d.func;
      if (pExtra) {
        pExtra.innerHTML = d.extra.map(function (item) { return '<li>' + item + '</li>'; }).join('');
      }
      if (panel) {
        panel.hidden = false;
        panel.scrollTop = 0;
      }
      document.body.classList.toggle('vx3d-sheet-open', isMobileLayout());
      setGoalView(d.view, true);
      requestAnimationFrame(updatePanelShift);
      applyHighlightState();
    }

    /* ---------- Pointer Handling: 1 pointer = orbit (or pan with right-click / Shift), 2 pointers = pinch zoom + pan ---------- */
    var raycaster = new THREE.Raycaster();
    var pointerNDC = new THREE.Vector2();
    var pointers = new Map();
    var dragMoved = 0, dragMode = 'orbit', lastPinchDist = 0, lastMid = null;

    function pickAt(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      var hits = raycaster.intersectObjects(interactiveMeshes, false);
      return hits.length ? hits[0].object.userData.objKey : null;
    }

    function panBy(dx, dy) {
      var scale = cam.radius * 0.0019;
      var forward = new THREE.Vector3();
      camera.getWorldDirection(forward);
      var right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
      var up = new THREE.Vector3().crossVectors(right, forward).normalize();
      goal.target.addScaledVector(right, -dx * scale);
      goal.target.addScaledVector(up, dy * scale);
      goal.target.clamp(PAN_MIN, PAN_MAX);
    }

    function pinchState() {
      var pts = Array.from(pointers.values());
      var dx = pts[0].x - pts[1].x, dy = pts[0].y - pts[1].y;
      return { dist: Math.hypot(dx, dy), mid: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 } };
    }

    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    canvas.addEventListener('pointerdown', function (e) {
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      dragMoved = 0;
      dragMode = (e.button === 2 || e.shiftKey) ? 'pan' : 'orbit';
      if (pointers.size === 2) {
        var ps = pinchState();
        lastPinchDist = ps.dist;
        lastMid = ps.mid;
      }
      if (tooltip) tooltip.hidden = true;
    });

    canvas.addEventListener('pointermove', function (e) {
      var p = pointers.get(e.pointerId);
      if (p) {
        var dx = e.clientX - p.x, dy = e.clientY - p.y;
        p.x = e.clientX;
        p.y = e.clientY;
        dragMoved += Math.abs(dx) + Math.abs(dy);
        if (dragMoved > 6) dismissHint();

        if (pointers.size >= 2) {
          var ps = pinchState();
          if (lastPinchDist > 0) {
            goal.radius = Math.max(MIN_R, Math.min(MAX_R, goal.radius * (lastPinchDist / Math.max(1, ps.dist))));
          }
          if (lastMid) panBy(ps.mid.x - lastMid.x, ps.mid.y - lastMid.y);
          lastPinchDist = ps.dist;
          lastMid = ps.mid;
          dragMoved += 10;
        } else if (dragMode === 'pan') {
          panBy(dx, dy);
        } else {
          goal.theta -= dx * 0.0068;
          goal.phi = Math.max(MIN_PHI, Math.min(MAX_PHI, goal.phi - dy * 0.0058));
        }
        if (dragMoved > 6) canvas.classList.add('is-dragging');
        return;
      }

      /* Hover highlight (desktop mouse only) */
      if (e.pointerType !== 'mouse') return;
      var hitKey = pickAt(e.clientX, e.clientY);
      if (hitKey !== hoveredKey) {
        hoveredKey = hitKey;
        canvas.classList.toggle('is-hovering', !!hoveredKey);
        applyHighlightState();
      }
      if (tooltip) {
        if (hoveredKey && OBJECT_DATA[hoveredKey]) {
          var rect = canvas.getBoundingClientRect();
          tooltip.textContent = OBJECT_DATA[hoveredKey].short;
          tooltip.style.left = (e.clientX - rect.left) + 'px';
          tooltip.style.top = (e.clientY - rect.top) + 'px';
          tooltip.hidden = false;
        } else {
          tooltip.hidden = true;
        }
      }
    });

    function endPointer(e) {
      var wasTap = pointers.size === 1 && dragMoved < 7 && (e.pointerType !== 'mouse' || e.button === 0);
      pointers.delete(e.pointerId);
      if (pointers.size < 2) { lastPinchDist = 0; lastMid = null; }
      if (pointers.size === 0) canvas.classList.remove('is-dragging');
      if (wasTap && e.type === 'pointerup') {
        var key = pickAt(e.clientX, e.clientY);
        if (key) selectObject(key);
        else if (selectedKey) closePanel();
      }
    }
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);

    canvas.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (hoveredKey) {
        hoveredKey = null;
        canvas.classList.remove('is-hovering');
        applyHighlightState();
      }
      if (tooltip) tooltip.hidden = true;
    });

    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      dismissHint();
      var factor = Math.exp(e.deltaY * 0.0012);
      goal.radius = Math.max(MIN_R, Math.min(MAX_R, goal.radius * factor));
    }, { passive: false });

    /* ---------- Hotspots, Panel Close & Camera Controls ---------- */
    Object.keys(spotBtns).forEach(function (k) {
      spotBtns[k].addEventListener('click', function (e) {
        e.stopPropagation();
        if (selectedKey === k) closePanel();
        else selectObject(k);
      });
    });

    if (pClose) pClose.addEventListener('click', closePanel);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && selectedKey) closePanel();
    });

    var btnZoomIn = $('vx3d-zoom-in'), btnZoomOut = $('vx3d-zoom-out');
    var btnReset = $('vx3d-reset'), btnFs = $('vx3d-fullscreen');
    if (btnZoomIn) btnZoomIn.addEventListener('click', function () { dismissHint(); goal.radius = Math.max(MIN_R, goal.radius * 0.8); });
    if (btnZoomOut) btnZoomOut.addEventListener('click', function () { dismissHint(); goal.radius = Math.min(MAX_R, goal.radius * 1.25); });
    if (btnReset) btnReset.addEventListener('click', function () {
      if (selectedKey) closePanel();
      else setGoalView(DEFAULT_VIEW, false);
    });

    var canFullscreen = !!(root.requestFullscreen || root.webkitRequestFullscreen);
    if (btnFs) {
      if (!canFullscreen) {
        btnFs.hidden = true;
      } else {
        btnFs.addEventListener('click', function () {
          var fsEl = document.fullscreenElement || document.webkitFullscreenElement;
          if (!fsEl) {
            var req = root.requestFullscreen || root.webkitRequestFullscreen;
            var r = req.call(root);
            if (r && typeof r.catch === 'function') r.catch(function () {});
          } else {
            var ex = document.exitFullscreen || document.webkitExitFullscreen;
            if (ex) ex.call(document);
          }
        });
        var syncFs = function () {
          var on = !!(document.fullscreenElement || document.webkitFullscreenElement);
          root.classList.toggle('is-fullscreen', on);
          btnFs.setAttribute('aria-label', on ? 'Keluar layar penuh' : 'Layar penuh');
          btnFs.setAttribute('title', on ? 'Keluar layar penuh' : 'Layar penuh');
          setTimeout(handleResize, 80);
        };
        document.addEventListener('fullscreenchange', syncFs);
        document.addEventListener('webkitfullscreenchange', syncFs);
      }
    }

    /* ---------- Live Camera-Tracking Hotspot Projection ---------- */
    var vw = 1000, vh = 650;
    var projVec = new THREE.Vector3();
    var camDir = new THREE.Vector3();
    var toAnchor = new THREE.Vector3();

    function updateHotspots() {
      camera.getWorldDirection(camDir);
      Object.keys(OBJECT_DATA).forEach(function (k) {
        var btn = spotBtns[k];
        if (!btn) return;
        var a = OBJECT_DATA[k].anchor;
        projVec.set(a[0], a[1], a[2]);
        toAnchor.subVectors(projVec, camera.position).normalize();
        projVec.project(camera);
        var offscreen = projVec.z > 1 || Math.abs(projVec.x) > 1.04 || Math.abs(projVec.y) > 1.04;
        if (offscreen || toAnchor.dot(camDir) < 0.2) {
          btn.classList.add('is-off');
          return;
        }
        btn.classList.remove('is-off');
        var halfW = (btn.offsetWidth || 116) * 0.5 + 8;
        var sx = Math.max(halfW, Math.min(vw - halfW, (projVec.x * 0.5 + 0.5) * vw));
        var sy = Math.max(76, Math.min(vh - 36, (-projVec.y * 0.5 + 0.5) * vh));
        btn.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0) translate(-50%,-50%)';
      });
    }

    var isInView = true;
    var hasRendered = false;
    function handleResize() {
      var r = viewport.getBoundingClientRect();
      if (!r.width || !r.height) return;
      isInView = true;
      vw = r.width;
      vh = r.height;
      var mobile = isMobileLayout();
      renderer.setPixelRatio(Math.min(mobile ? 1.5 : 1.75, window.devicePixelRatio || 1));
      renderer.setSize(vw, vh, false);
      camera.aspect = vw / vh;
      camera.updateProjectionMatrix();
      if (selectedKey) setGoalView(OBJECT_DATA[selectedKey].view, true);
      else setGoalView(DEFAULT_VIEW, false);
      if (!hasRendered) {
        cam.theta = goal.theta;
        cam.phi = goal.phi;
        cam.radius = goal.radius;
        cam.target.copy(goal.target);
      }
      document.body.classList.toggle('vx3d-sheet-open', !!selectedKey && mobile);
      updatePanelShift();
    }
    window.__vx3dResize = handleResize;
    window.addEventListener('resize', handleResize);

    /* Pause WebGL Rendering When Scrolled Off-Screen to Save GPU/CPU */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) { isInView = entry.isIntersecting; });
      }, { threshold: 0.02 }).observe(root);
    }

    /* ---------- Main Render Loop (Desktop + Mobile Touch on #eksplorasi) ---------- */
    var simClock = 0, lastT = 0;
    function animate(t) {
      requestAnimationFrame(animate);
      var page = $('eksplorasi');
      if (!isInView || (page && page.hidden) || document.hidden) { lastT = t; return; }
      var dt = Math.min(0.05, Math.max(0.001, ((t - lastT) || 16) / 1000));
      lastT = t;

      var k = 1 - Math.pow(0.0009, dt); /* frame-rate independent smooth damping */
      cam.theta += (goal.theta - cam.theta) * k;
      cam.phi += (goal.phi - cam.phi) * k;
      cam.radius += (goal.radius - cam.radius) * k;
      cam.target.lerp(goal.target, k);
      viewShift.x += (viewShiftGoal.x - viewShift.x) * k;
      viewShift.y += (viewShiftGoal.y - viewShift.y) * k;

      simClock += dt;
      rotorPivot.rotation.z -= 2.4 * dt;
      pulley1Pivot.rotation.z -= 2.4 * dt;
      pulley2Pivot.rotation.z -= 9.6 * dt; /* 1:4 step-up ratio */
      updateWaterParticles(simClock);

      applyCamera();
      renderer.render(scene, camera);
      updateHotspots();

      if (!hasRendered) {
        hasRendered = true;
        root.classList.add('is-ready');
        if (loadingEl) loadingEl.hidden = true;
      }
    }

    handleResize();
    requestAnimationFrame(animate);
  })();
})();
