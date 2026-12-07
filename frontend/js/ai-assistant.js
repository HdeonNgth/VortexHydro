/* ==========================================================================
   PLT Mikro-Hidro Public Private AI Assistant (HYDRA) — No-Login Signed Anonymous Sessions
   Zero login required for visitors. Strict server-issued HMAC-signed sessions.
   Gemini API key stays strictly server-side in Supabase Secrets.
   ========================================================================== */
window.VX_AI_CONFIG = {
  endpoint: 'https://gzzwjmcedymcdazckgbc.supabase.co/functions/v1/chat-with-ai',
  publishableKey: 'sb_publishable_7jdLcpH7rK8GX1uxN8dSxw_9utM-GG9'
};

(function () {
  'use strict';
  var cfg = window.VX_AI_CONFIG;
  if (!cfg || !cfg.endpoint) return;

  var SESS_KEY = 'vx_anon_session_v1';
  var CONV_KEY = 'vx_anon_conv_v1';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Session-scoped storage: clears cleanly when browser closes & never piles up across reloads */
  var store = (function () {
    var mem = {};
    return {
      get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return mem[k] || null; } },
      set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) { mem[k] = v; } },
      del: function (k) { try { sessionStorage.removeItem(k); } catch (e) { delete mem[k]; } }
    };
  })();

  // Clean up any legacy localStorage keys & always reset active conversation on every browser refresh
  try {
    localStorage.removeItem('vxai_token');
    localStorage.removeItem('vxai_conv');
    localStorage.removeItem(SESS_KEY);
    localStorage.removeItem(CONV_KEY);
  } catch (e) {}
  store.del(CONV_KEY);
  // Also rotate anonymous session on every fresh browser reload so chats never pile up
  store.del(SESS_KEY);

  var initPromise = null;
  function getSessionToken(forceNew) {
    if (!forceNew) {
      var existing = store.get(SESS_KEY);
      if (existing && /^vxs1\.[0-9a-f-]{36}\.[0-9a-f]{64}\.[0-9a-f]{64}$/i.test(existing)) {
        return Promise.resolve(existing);
      }
    }
    if (initPromise && !forceNew) return initPromise;
    initPromise = fetch(cfg.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': cfg.publishableKey || '' },
      body: JSON.stringify({ action: 'init_session' })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || !d.session_token) throw new Error(d.error || 'session_init_failed');
        store.set(SESS_KEY, d.session_token);
        if (forceNew) store.del(CONV_KEY);
        return d.session_token;
      });
    }).finally(function () { initPromise = null; });
    return initPromise;
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function inline(s) {
    var codes = [];
    s = s.replace(/`([^`\n]+)`/g, '$1');
    s = s.replace(/\$\$?([^$\n]+?)\$\$?/g, function (_, c) {
      var clean = c.replace(/\\rightarrow/g, '→').replace(/\\times/g, '×').replace(/\\cdot/g, '·')
        .replace(/\^(\{[^}]+\}|[\w+-]+)/g, function (_, x) { return '<sup>' + x.replace(/^\{|\}$/g, '') + '</sup>'; })
        .replace(/_(\{[^}]+\}|\w+)/g, function (_, x) { return '<sub>' + x.replace(/^\{|\}$/g, '') + '</sub>'; });
      codes.push('<span class="vai-math">' + clean + '</span>');
      return '\u0000' + (codes.length - 1) + '\u0000';
    });
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
         .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
         .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    return s.replace(/\u0000(\d+)\u0000/g, function (_, i) { return codes[+i]; });
  }
  function md(src) {
    var text = esc(String(src).replace(/\r\n/g, '\n'));
    text = text.replace(/```[\s\S]*?```/g, 'Maaf ya, aku tidak bisa memberikan kode pemrograman 😅😊');
    var lines = text.split('\n'), out = [], i = 0;
    function isRow(l) { return /^\s*\|.*\|\s*$/.test(l); }
    function isHr(l) { return /^\s*(?:---+|___+|\*\*\*+)\s*$/.test(l); }
    while (i < lines.length) {
      var l = lines[i], m;
      if (!l.trim()) { i++; continue; }
      if (isHr(l)) { out.push('<hr class="vai-hr">'); i++; continue; }
      if ((m = l.match(/^(#{1,4})\s+(.*)$/))) { var h = Math.min(m[1].length + 2, 6); out.push('<h' + h + '>' + inline(m[2]) + '</h' + h + '>'); i++; continue; }
      if (isRow(l) && lines[i + 1] && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        var cells = function (r) { return r.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return inline(c.trim()); }); };
        var html = '<div class="vai-tw"><table><thead><tr>' + cells(l).map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>';
        i += 2;
        while (i < lines.length && isRow(lines[i])) { html += '<tr>' + cells(lines[i]).map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; i++; }
        out.push(html + '</tbody></table></div>'); continue;
      }
      if (/^\s*[-*]\s+/.test(l)) { var ul = '<ul>'; while (i < lines.length && /^\s*[-*]\s+/.test(lines[i]) && !isHr(lines[i])) { ul += '<li>' + inline(lines[i].replace(/^\s*[-*]\s+/, '')) + '</li>'; i++; } out.push(ul + '</ul>'); continue; }
      if (/^\s*\d+[.)]\s+/.test(l)) { var ol = '<ol>'; while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { ol += '<li>' + inline(lines[i].replace(/^\s*\d+[.)]\s+/, '')) + '</li>'; i++; } out.push(ol + '</ol>'); continue; }
      var p = [];
      while (i < lines.length && lines[i].trim() && !isHr(lines[i]) && !/^(#{1,4}\s|\s*[-*]\s|\s*\d+[.)]\s|\u0001)/.test(lines[i]) && !isRow(lines[i])) { p.push(lines[i]); i++; }
      if (!p.length) { p.push(lines[i]); i++; }
      out.push('<p>' + inline(p.join('<br>')) + '</p>');
    }
    return out.join('');
  }

  /* Official PLT Mikro-Hidro Swirl Emblem for HYDRA AI (FAB, Header & Assistant Bubbles) */
  var HYDRA_MINI =
    '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" fill="none">' +
      '<circle cx="50" cy="50" r="48" fill="#FFFFFF"/>' +
      '<path d="M52 12C29 13 16 32 20 54C23 66 31 74 42 78C32 68 29 56 31 44C34 31 44 22 57 19C55 15 54 13 52 12Z" fill="#3FA9C7"/>' +
      '<path d="M18 47C17 67 31 82 51 84C41 78 35 68 36 58C27 57 22 53 18 47Z" fill="#63CEE3"/>' +
      '<path d="M48 18C66 18 81 32 82 51C83 68 71 82 53 86C63 77 68 65 66 51C64 37 56 27 42 24C44 20 46 18 48 18Z" fill="#154E8F"/>' +
      '<path d="M37 30C49 24 67 28 75 43C78 51 78 60 74 69C73 56 67 45 56 39C47 35 41 35 34 39C34 35 35 32 37 30Z" fill="#3298D4"/>' +
      '<path d="M26 73C39 84 59 86 73 74C61 77 46 76 37 68C32 64 29 60 27 55C24 62 24 67 26 73Z" fill="#0F3A70"/>' +
      '<path d="M22 29C19 23 21 18 25 20C27 21 27 27 22 29Z" fill="#63CEE3"/>' +
      '<path d="M30 19C29 14 32 11 35 13C36 15 34 18 30 19Z" fill="#3FA9C7"/>' +
      '<path d="M82 56C86 60 86 66 81 68C78 67 79 61 82 56Z" fill="#3FA9C7"/>' +
      '<path d="M77 71C80 75 78 80 73 80C72 77 74 73 77 71Z" fill="#3298D4"/>' +
    '</svg>';

  /* Minimalist Water-Swirl Dragon Spirit Mascot — Harmonized with the Official Emblem (Clean, Calm & Refined) */
  var HYDRA_PET =
    '<svg class="vxpet__svg" viewBox="0 0 132 58" fill="none" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="hydraFlow" x1="24" y1="12" x2="108" y2="54" gradientUnits="userSpaceOnUse">' +
          '<stop offset="0%" stop-color="#63CEE3"/>' +
          '<stop offset="52%" stop-color="#2D8EC8"/>' +
          '<stop offset="100%" stop-color="#154E8F"/>' +
        '</linearGradient>' +
        '<linearGradient id="hydraFin" x1="48" y1="6" x2="96" y2="34" gradientUnits="userSpaceOnUse">' +
          '<stop offset="0%" stop-color="#8EE3F5"/>' +
          '<stop offset="100%" stop-color="#2D8EC8"/>' +
        '</linearGradient>' +
      '</defs>' +
      /* Subtle flowing dragon-wave tail mirroring the emblem droplets */
      '<g class="vxpet__tail">' +
        '<path d="M30 46C18 47 12 39 16 31C18.5 26 23.5 27.5 23.5 32.5C23.5 36.5 21 40 28 41.5Z" fill="#3FA9C7"/>' +
        '<path d="M12 25C9.5 21 11 17 14 18.5C15.8 19.5 15.2 23.5 12 25Z" fill="#63CEE3"/>' +
      '</g>' +
      /* Gentle water-dragon spirit silhouette (no harsh cartoon outlines) */
      '<g class="vxpet__body">' +
        /* Sleek swept-back twin dragon-fin crests inspired by the logo arcs */
        '<path class="hydra__crest hydra__crest--l" d="M58 24C52 16 46 13 40 15C45 19 48 23 51 28Z" fill="url(#hydraFin)"/>' +
        '<path class="hydra__crest hydra__crest--r" d="M68 20C64 11 58 7 51 8.5C56 13 59 17 61 23Z" fill="#154E8F" fill-opacity="0.88"/>' +
        '<path class="hydra__crest hydra__crest--t" d="M84 21C87 13 93 10 99 12C95 16 92 20 89 24Z" fill="url(#hydraFin)"/>' +
        /* Smooth lounging hydro body with layered emblem swirl accents */
        '<path d="M27 46C27 31 40 21 60 21H78C96 21 108 30 108 45C108 50.5 103 53 95 53H39C31 53 27 50.5 27 46Z" fill="url(#hydraFlow)"/>' +
        /* Emblem swirl wave across the body */
        '<path d="M33 43C38 30 51 24 66 25C54 27 46 34 45 45C39 45.5 35 45 33 43Z" fill="#63CEE3" fill-opacity="0.72"/>' +
        '<path d="M40 49C50 52 63 51 73 46C62 49 51 48 44 43C41 45 40 47 40 49Z" fill="#0F3A70" fill-opacity="0.55"/>' +
        /* Clean soft light face zone */
        '<ellipse cx="81" cy="36.5" rx="20.5" ry="13" fill="#F8FDFF" fill-opacity="0.96"/>' +
        /* Delicate aqua cheeks */
        '<ellipse class="vxpet__cheek" cx="66.5" cy="40" rx="3.1" ry="1.7" fill="#63CEE3"/>' +
        '<ellipse class="vxpet__cheek" cx="95.5" cy="40" rx="3.1" ry="1.7" fill="#63CEE3"/>' +
        /* FACE: SLEEP (calm peaceful closed eyes) */
        '<g class="vxpet__face vxpet__face--sleep">' +
          '<path d="M70.5 36.2C72 38.2 75 38.2 76.5 36.2" stroke="#154E8F" stroke-width="1.9" stroke-linecap="round"/>' +
          '<path d="M85.5 36.2C87 38.2 90 38.2 91.5 36.2" stroke="#154E8F" stroke-width="1.9" stroke-linecap="round"/>' +
          '<path d="M79.2 40.6C80.2 41.6 81.8 41.6 82.8 40.6" stroke="#154E8F" stroke-width="1.5" stroke-linecap="round"/>' +
        '</g>' +
        /* FACE: AWAKE (refined calm dragon-spirit eyes) */
        '<g class="vxpet__face vxpet__face--awake">' +
          '<circle cx="73.5" cy="35.8" r="2.7" fill="#0F3A70"/><circle cx="74.3" cy="34.9" r="0.95" fill="#FFFFFF"/>' +
          '<circle cx="88.5" cy="35.8" r="2.7" fill="#0F3A70"/><circle cx="89.3" cy="34.9" r="0.95" fill="#FFFFFF"/>' +
          '<path d="M78.5 40.2C79.8 41.8 82.2 41.8 83.5 40.2" stroke="#154E8F" stroke-width="1.6" stroke-linecap="round"/>' +
        '</g>' +
        /* FACE: HAPPY (warm gentle smile) */
        '<g class="vxpet__face vxpet__face--happy">' +
          '<path d="M70.5 36.6C72 34 75 34 76.5 36.6" stroke="#154E8F" stroke-width="2" stroke-linecap="round"/>' +
          '<path d="M85.5 36.6C87 34 90 34 91.5 36.6" stroke="#154E8F" stroke-width="2" stroke-linecap="round"/>' +
          '<path d="M77.8 39.8C79.4 42.2 82.6 42.2 84.2 39.8" stroke="#154E8F" stroke-width="1.7" stroke-linecap="round"/>' +
        '</g>' +
        /* FACE: PEEK (looking softly down at input) */
        '<g class="vxpet__face vxpet__face--peek">' +
          '<circle cx="73.5" cy="37.4" r="2.5" fill="#0F3A70"/><circle cx="74.2" cy="36.6" r="0.85" fill="#FFFFFF"/>' +
          '<circle cx="88.5" cy="37.4" r="2.5" fill="#0F3A70"/><circle cx="89.2" cy="36.6" r="0.85" fill="#FFFFFF"/>' +
          '<circle cx="81" cy="41.4" r="1.2" fill="#154E8F"/>' +
        '</g>' +
        /* FACE: THINK (focused upward glance) */
        '<g class="vxpet__face vxpet__face--think">' +
          '<circle cx="74.6" cy="34.6" r="2.4" fill="#0F3A70"/><circle cx="75.3" cy="33.8" r="0.8" fill="#FFFFFF"/>' +
          '<circle cx="89.6" cy="34.6" r="2.4" fill="#0F3A70"/><circle cx="90.3" cy="33.8" r="0.8" fill="#FFFFFF"/>' +
          '<path d="M79 40.8H83" stroke="#154E8F" stroke-width="1.6" stroke-linecap="round"/>' +
        '</g>' +
      '</g>' +
      /* Subtle emblem water droplet accent floating near right edge */
      '<path class="hydra__drop" d="M115 36C118 39 118 44 114 45.5C111.5 44.5 112 39.5 115 36Z" fill="#3FA9C7"/>' +
      /* Neat minimal paws resting gently on the chat roof */
      '<ellipse class="vxpet__paw vxpet__paw--l" cx="67" cy="52.5" rx="6.8" ry="4" fill="#F8FDFF" stroke="#2D8EC8" stroke-width="1.35"/>' +
      '<ellipse class="vxpet__paw vxpet__paw--r" cx="95" cy="52.5" rx="6.8" ry="4" fill="#F8FDFF" stroke="#2D8EC8" stroke-width="1.35"/>' +
    '</svg>';

  var LOCK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  var EDIT_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  var CLOSE_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var CLOSE_ICON_SM = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  var root = document.createElement('div');
  root.className = 'vai';
  root.innerHTML =
    '<button type="button" class="vai__fab" id="vaiFab" aria-label="Tanya HYDRA" aria-expanded="false" aria-controls="vaiPanel">' +
      '<span class="vai__fab-ic">' + HYDRA_MINI + '</span><span class="vai__fab-lbl">Tanya HYDRA</span>' +
    '</button>' +
    '<section class="vai__panel" id="vaiPanel" role="dialog" aria-label="HYDRA AI Assistant" hidden>' +
      /* Interactive Lounging Pet Mascot Perched Peacefully on Top of the Chat Roof */
      '<div class="vxpet-dock">' +
        '<button type="button" class="vxpet" id="vxPet" data-mood="sleep" aria-label="Sentuh atau elus HYDRA" title="Sentuh atau elus HYDRA~">' +
          '<span class="vxpet__zzz" aria-hidden="true"><i>z</i><i>z</i></span>' +
          '<span class="vxpet__think" aria-hidden="true">?</span>' +
          '<span class="vxpet__fx" id="vxPetFx" aria-hidden="true"></span>' +
          HYDRA_PET +
        '</button>' +
        '<span class="vxpet__say" id="vxPetSay" aria-live="polite" hidden></span>' +
      '</div>' +
      '<div class="vai__box">' +
        '<header class="vai__head">' +
          '<span class="vai__logo">' + HYDRA_MINI + '</span>' +
          '<div class="vai__id"><b>HYDRA</b><small><i class="vai__dot" id="vaiDot"></i><span id="vaiStatus">Online</span></small></div>' +
          '<button type="button" class="vai__ib" id="vaiHist" aria-label="Riwayat percakapan" title="Riwayat sesi ini"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v5l3 2M3.5 12a8.5 8.5 0 1 0 2.6-6.1M3.5 4v4h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
          '<button type="button" class="vai__ib" id="vaiNew" aria-label="Percakapan baru" title="Percakapan baru"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>' +
          '<button type="button" class="vai__ib vai__ib--close" id="vaiClose" aria-label="Tutup panel" title="Tutup">' + CLOSE_ICON + '</button>' +
        '</header>' +
        '<div class="vai__priv" title="Percakapan bersifat privat dan otomatis direset setiap kali halaman dimuat ulang agar tidak menumpuk.">' +
          '<span class="vai__priv-ic" aria-hidden="true">' + LOCK_ICON + '</span>' +
          '<span class="vai__priv-txt">Percakapan privat · Reset otomatis saat dimuat ulang.</span>' +
        '</div>' +
        '<div class="vai__body"><div class="vai__log" id="vaiLog" role="log" aria-live="polite"></div>' +
          '<aside class="vai__drawer" id="vaiDrawer" hidden>' +
            '<div class="vai__dh"><b>Riwayat HYDRA</b><button type="button" class="vai__ib vai__ib--close" id="vaiDrawerClose" aria-label="Tutup riwayat">' + CLOSE_ICON + '</button></div>' +
            '<ul id="vaiList"></ul>' +
            '<div class="vai__df"><button type="button" class="vai__delall" id="vaiDelAll">Hapus Semua Riwayat</button></div>' +
          '</aside></div>' +
        '<form class="vai__form" id="vaiForm">' +
          '<div class="vai__input-pill">' +
            '<label class="vai__sr" for="vaiInput">Pesan</label>' +
            '<textarea id="vaiInput" rows="1" maxlength="2000" placeholder="Ngobrol dengan HYDRA…" autocomplete="off"></textarea>' +
            '<button type="submit" class="vai__send" id="vaiSend" aria-label="Kirim"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2.5-6.5L4 12z" fill="currentColor"/></svg></button>' +
          '</div>' +
        '</form>' +
        '<p class="vai__note">HYDRA · Asisten PLT Mikro-Hidro · Didukung Gemini</p>' +
      '</div>' +
    '</section>';
  document.body.appendChild(root);

  var $ = function (id) { return document.getElementById(id); };
  var fab = $('vaiFab'), panel = $('vaiPanel'), log = $('vaiLog'), input = $('vaiInput'), send = $('vaiSend'),
      drawer = $('vaiDrawer'), list = $('vaiList'), dot = $('vaiDot'), statusEl = $('vaiStatus'), delAllBtn = $('vaiDelAll'),
      petEl = $('vxPet'), petFx = $('vxPetFx'), petSay = $('vxPetSay');
  /* Always start clean on every browser page load / refresh */
  var state = { conv: null, busy: false, loaded: false };

  /* ---------- Interactive Pet ("HYDRA") Touch, Petting & Mood Engine ---------- */
  var petState = { mood: 'sleep', pets: 0, sleepTimer: null, sayTimer: null, lastRub: 0 };
  var PET_LINES = [
    'Zzz… eh halo! 😊',
    'Hehe geli~ 😄',
    'Makasih elusannya! 🥰',
    'Lagi santai nih~',
    'Yuk ngobrol sama HYDRA!',
    'Siap bantu kamu! 😎'
  ];

  function setPetMood(mood, autoSleepMs) {
    if (!petEl) return;
    petState.mood = mood;
    petEl.setAttribute('data-mood', mood);
    clearTimeout(petState.sleepTimer);
    if (autoSleepMs && !state.busy) {
      petState.sleepTimer = setTimeout(function () {
        if (!state.busy && document.activeElement !== input) {
          petState.mood = 'sleep';
          petEl.setAttribute('data-mood', 'sleep');
        }
      }, autoSleepMs);
    }
  }

  function spawnPetSpark(symbol) {
    if (!petFx) return;
    var sp = document.createElement('i');
    sp.className = 'vxpet__spark';
    sp.textContent = symbol || '♡';
    sp.style.left = (38 + Math.random() * 44) + '%';
    petFx.appendChild(sp);
    setTimeout(function () { sp.remove(); }, 950);
  }

  function sayPet(msg) {
    if (!petSay) return;
    petSay.textContent = msg;
    petSay.hidden = false;
    petSay.classList.remove('is-show');
    void petSay.offsetWidth;
    petSay.classList.add('is-show');
    clearTimeout(petState.sayTimer);
    petState.sayTimer = setTimeout(function () {
      petSay.classList.remove('is-show');
      setTimeout(function () { if (!petSay.classList.contains('is-show')) petSay.hidden = true; }, 220);
    }, 2300);
  }

  function petHydra(isRub) {
    if (!petEl) return;
    var now = Date.now();
    if (isRub && now - petState.lastRub < 700) return;
    petState.lastRub = now;
    petState.pets++;
    var nextMood = (petState.mood === 'sleep' && !isRub) ? 'awake' : 'happy';
    setPetMood(nextMood, 8500);
    petEl.classList.remove('is-boop');
    void petEl.offsetWidth;
    petEl.classList.add('is-boop');
    spawnPetSpark(nextMood === 'happy' ? '♡' : '✦');
    if (petState.pets % 2 === 0 || !isRub) {
      var line = PET_LINES[(petState.pets - 1) % PET_LINES.length];
      sayPet(line);
    }
  }

  if (petEl) {
    petEl.addEventListener('click', function () { petHydra(false); });
    petEl.addEventListener('pointermove', function (e) {
      if (e.buttons === 1 || e.pointerType === 'touch') petHydra(true);
    });
  }

  var ERR = {
    invalid_session: 'Sesi diperbarui secara otomatis. Silakan kirim ulang pesan Anda.',
    rate_limited: 'Terlalu banyak permintaan. Mohon tunggu sebentar lalu coba lagi.',
    ai_busy: 'Asisten AI sedang sibuk. Silakan coba lagi dalam beberapa detik.',
    ai_failed: 'Asisten AI belum dapat menjawab saat ini. Silakan coba lagi.',
    not_configured: 'Asisten belum dikonfigurasi oleh pengelola situs.',
    message_too_long: 'Pesan terlalu panjang (maksimal 2.000 karakter).',
    not_found: 'Percakapan tidak ditemukan pada sesi Anda.',
    server_error: 'Terjadi gangguan pada server. Silakan coba lagi nanti.',
    network: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.'
  };

  function api(body, allowReinit) {
    if (allowReinit === undefined) allowReinit = true;
    return getSessionToken(false).then(function (sessTok) {
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 40000);
      return fetch(cfg.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': cfg.publishableKey || '',
          'X-Session-Token': sessTok
        },
        body: JSON.stringify(body),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (r.status === 401 && allowReinit) {
            state.conv = null;
            store.del(CONV_KEY);
            return getSessionToken(true).then(function () {
              var retryBody = Object.assign({}, body, { conversation_id: null });
              return api(retryBody, false);
            });
          }
          if (!r.ok) {
            var e = new Error(d.error || 'server_error');
            e.code = d.error || 'server_error';
            e.conv = d.conversation_id;
            e.detail = d.detail;
            throw e;
          }
          return d;
        });
      }, function () {
        var e = new Error('network'); e.code = 'network'; throw e;
      }).finally(function () { clearTimeout(timer); });
    });
  }

  function setStatus(s) {
    dot.className = 'vai__dot' + (s === 'busy' ? ' is-busy' : s === 'off' ? ' is-off' : '');
    statusEl.textContent = s === 'busy' ? 'Sedang berpikir…' : s === 'off' ? 'Tidak tersambung' : 'Online';
  }
  function scroll() { log.scrollTop = log.scrollHeight; }

  function welcome() {
    log.innerHTML = '<div class="vai__empty"><span class="vai__badge">' + HYDRA_MINI + '</span><h3>Halo! Aku HYDRA 😊</h3>' +
      '<p>Asisten pintar untuk proyek PLT Mikro-Hidro UM 😄 Tanyakan apa saja soal cara kerja, komponen, atau alirannya! <span class="vai__pet-hint">Psst, sentuh HYDRA yang lagi tiduran di atas~</span></p>' +
      '<div class="vai__sug"></div></div>';
    var box = log.querySelector('.vai__sug');
    [
      '😊 Bagaimana alur kerja PLT Mikro-Hidro secara singkat?',
      '🤔 Apa fungsi transmisi pulley di zona kering?',
      '😮 Mengapa PLT Mikro-Hidro cocok untuk aliran rendah?',
      '😄 Apa saja komponen utama prototipe PLT Mikro-Hidro?'
    ].forEach(function (q) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = q;
      b.addEventListener('click', function () { submit(q); }); box.appendChild(b);
    });
  }

  function addMsg(role, content) {
    var empty = log.querySelector('.vai__empty'); if (empty) log.innerHTML = '';
    var w = document.createElement('div'); w.className = 'vai__m vai__m--' + role;
    if (role === 'assistant') {
      w.innerHTML = '<span class="vai__av">' + HYDRA_MINI + '</span><div class="vai__bub"><div class="vai__txt"></div><button type="button" class="vai__copy" aria-label="Salin jawaban">Salin</button></div>';
      w.querySelector('.vai__txt').innerHTML = md(content);
      rebindCopy(w, content);
    } else {
      w.innerHTML = '<div class="vai__bub"><div class="vai__txt"></div></div>';
      w.querySelector('.vai__txt').textContent = content;
    }
    log.appendChild(w); scroll(); return w;
  }

  function rebindCopy(w, content) {
    var b = w.querySelector('.vai__copy'); if (!b) return;
    var n = b.cloneNode(true); b.replaceWith(n);
    n.addEventListener('click', function () {
      var done = function () { n.textContent = 'Tersalin'; setTimeout(function () { n.textContent = 'Salin'; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(content).then(done, function () { n.textContent = 'Gagal'; });
    });
  }

  function typing() {
    var w = document.createElement('div'); w.className = 'vai__m vai__m--assistant';
    w.innerHTML = '<span class="vai__av">' + HYDRA_MINI + '</span><div class="vai__bub"><div class="vai__dots" aria-label="HYDRA sedang mengetik"><i></i><i></i><i></i></div></div>';
    log.appendChild(w); scroll(); return w;
  }

  function showError(code, retryPayload, detail) {
    var w = document.createElement('div'); w.className = 'vai__err'; w.setAttribute('role', 'alert');
    w.innerHTML = '<span></span><button type="button">Coba lagi</button>';
    w.firstChild.textContent = (ERR[code] || ERR.server_error) + (detail ? ' (' + detail + ')' : '');
    w.querySelector('button').addEventListener('click', function () { w.remove(); if (retryPayload && retryPayload.text) submit(retryPayload.text, true); });
    log.appendChild(w); scroll();
  }

  function setBusy(b) {
    state.busy = b; send.disabled = b; panel.classList.toggle('is-busy', b); setStatus(b ? 'busy' : 'ok');
    if (b) setPetMood('think');
    else setPetMood('awake', 7000);
  }

  function submit(text, retry) {
    text = (text || '').trim();
    if (!text || state.busy) return;
    if (!retry) addMsg('user', text);
    setBusy(true);
    var tp = typing();
    api({ action: 'send', conversation_id: state.conv, message: text, retry: !!retry, context: { page: (location.hash || '#beranda').slice(1) } }).then(function (d) {
      state.conv = d.conversation_id; store.set(CONV_KEY, state.conv);
      tp.remove();
      addMsg('assistant', d.message.content);
      spawnPetSpark('✦');
    }).catch(function (e) {
      tp.remove();
      if (e.conv) { state.conv = e.conv; store.set(CONV_KEY, state.conv); }
      if (e.code === 'not_found') { state.conv = null; store.del(CONV_KEY); }
      setStatus(e.code === 'network' ? 'off' : 'ok');
      showError(e.code, { text: text }, e.detail);
    }).finally(function () { setBusy(false); if (!panel.hidden) input.focus(); });
  }

  function loadConversation(id) {
    log.innerHTML = '<div class="vai__load">Memuat percakapan…</div>';
    return api({ action: 'history', conversation_id: id }).then(function (d) {
      state.conv = id; store.set(CONV_KEY, id);
      log.innerHTML = '';
      if (!d.messages || !d.messages.length) return welcome();
      d.messages.forEach(function (m) { addMsg(m.role, m.content); });
    }).catch(function (e) {
      if (e.code === 'not_found' || e.code === 'invalid_session') {
        state.conv = null; store.del(CONV_KEY); welcome();
      } else {
        log.innerHTML = ''; showError(e.code, { text: '' });
      }
    });
  }

  function openDrawer() {
    drawer.hidden = false; list.innerHTML = '<li class="vai__muted">Memuat…</li>';
    api({ action: 'list' }).then(function (d) {
      list.innerHTML = '';
      var convs = d.conversations || [];
      delAllBtn.disabled = convs.length === 0;
      if (!convs.length) { list.innerHTML = '<li class="vai__muted">Belum ada percakapan di sesi ini.</li>'; return; }
      convs.forEach(function (c) {
        var li = document.createElement('li'); if (c.id === state.conv) li.className = 'is-on';
        var open = document.createElement('button'); open.type = 'button'; open.className = 'vai__open'; open.textContent = c.title;
        open.addEventListener('click', function () { if (state.busy) return; drawer.hidden = true; loadConversation(c.id); });
        var rn = document.createElement('button'); rn.type = 'button'; rn.className = 'vai__mini'; rn.setAttribute('aria-label', 'Ganti judul'); rn.innerHTML = EDIT_ICON;
        rn.addEventListener('click', function () {
          var t = prompt('Judul baru', c.title); if (t === null || !t.trim()) return;
          api({ action: 'rename', conversation_id: c.id, title: t.trim() }).then(function (r) { c.title = r.title; open.textContent = r.title; });
        });
        var del = document.createElement('button'); del.type = 'button'; del.className = 'vai__mini vai__mini--del'; del.setAttribute('aria-label', 'Hapus percakapan'); del.innerHTML = CLOSE_ICON_SM;
        del.addEventListener('click', function () {
          if (!confirm('Hapus percakapan ini secara permanen?')) return;
          api({ action: 'delete', conversation_id: c.id }).then(function () {
            li.remove();
            if (c.id === state.conv) { state.conv = null; store.del(CONV_KEY); welcome(); }
            if (!list.children.length) { list.innerHTML = '<li class="vai__muted">Belum ada percakapan di sesi ini.</li>'; delAllBtn.disabled = true; }
          });
        });
        li.appendChild(open); li.appendChild(rn); li.appendChild(del); list.appendChild(li);
      });
    }).catch(function (e) { list.innerHTML = '<li class="vai__muted">' + (ERR[e.code] || ERR.server_error) + '</li>'; });
  }

  function openPanel() {
    panel.hidden = false; root.classList.add('is-open'); fab.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(function () { panel.classList.add('is-in'); });
    if (!state.loaded) {
      state.loaded = true;
      state.conv = null;
      store.del(CONV_KEY);
      welcome();
      getSessionToken(false).catch(function () {});
    }
    setTimeout(function () { input.focus(); }, 60);
  }
  /* Also reset chat cleanly if restored from browser back-forward cache */
  window.addEventListener('pageshow', function (ev) {
    if (ev.persisted) {
      state.conv = null;
      state.loaded = false;
      store.del(CONV_KEY);
      store.del(SESS_KEY);
      drawer.hidden = true;
      welcome();
    }
  });
  function closePanel() {
    panel.classList.remove('is-in'); root.classList.remove('is-open'); fab.setAttribute('aria-expanded', 'false');
    setTimeout(function () { panel.hidden = true; }, reduce ? 0 : 180); fab.focus();
  }

  fab.addEventListener('click', function () { panel.hidden ? openPanel() : closePanel(); });
  $('vaiClose').addEventListener('click', closePanel);
  $('vaiNew').addEventListener('click', function () { if (state.busy) return; state.conv = null; store.del(CONV_KEY); drawer.hidden = true; welcome(); input.focus(); });
  $('vaiHist').addEventListener('click', function () { drawer.hidden ? openDrawer() : (drawer.hidden = true); });
  $('vaiDrawerClose').addEventListener('click', function () { drawer.hidden = true; });
  delAllBtn.addEventListener('click', function () {
    if (state.busy) return;
    if (!confirm('Hapus seluruh riwayat percakapan pada sesi ini?')) return;
    delAllBtn.disabled = true;
    api({ action: 'delete_all' }).then(function () {
      state.conv = null; store.del(CONV_KEY);
      list.innerHTML = '<li class="vai__muted">Belum ada percakapan di sesi ini.</li>';
      drawer.hidden = true; welcome();
    }).catch(function (e) { delAllBtn.disabled = false; alert(ERR[e.code] || ERR.server_error); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { if (!drawer.hidden) drawer.hidden = true; else closePanel(); } });
  $('vaiForm').addEventListener('submit', function (e) { e.preventDefault(); var t = input.value; if (!t.trim() || state.busy) return; input.value = ''; input.style.height = 'auto'; submit(t); });
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('vaiForm').requestSubmit(); } });
  input.addEventListener('input', function () {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
    if (!state.busy && input.value.trim()) setPetMood('peek', 6500);
  });
  input.addEventListener('blur', function () {
    if (!state.busy && petState.mood === 'peek') setPetMood('sleep');
  });
})();
