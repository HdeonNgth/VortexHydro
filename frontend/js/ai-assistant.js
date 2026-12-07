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

  /* Glossy Hydro-Swirl Orb Avatar for HYDRA (FAB, Header & Assistant Bubbles) */
  var HYDRA_MINI =
    '<svg viewBox="0 0 36 36" aria-hidden="true" focusable="false" fill="none">' +
      '<defs>' +
        '<radialGradient id="hydraOrb" cx="35%" cy="28%" r="72%">' +
          '<stop offset="0%" stop-color="#7DD3FC"/>' +
          '<stop offset="48%" stop-color="#0EA5E9"/>' +
          '<stop offset="100%" stop-color="#13387A"/>' +
        '</radialGradient>' +
      '</defs>' +
      '<circle cx="18" cy="18" r="16" fill="url(#hydraOrb)" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="1.2"/>' +
      '<path d="M18 6.5C11.8 6.5 7 11.2 7 17.2C7 20.8 9.1 24 12.2 25.4C10.4 23 10.2 19.6 11.8 16.9C13.4 14.1 16.5 12.6 19.8 12.8C19.3 9.7 18.8 7.5 18 6.5Z" fill="#E0F7FF"/>' +
      '<path d="M28.8 18.4C28.8 12.4 24.4 7.7 18.7 7.2C21.2 9.4 22.3 12.8 21.4 16.1C20.5 19.4 17.8 21.7 14.4 22.4C16.8 26.2 21.6 28.4 26 25.8C27.8 24.1 28.8 21.4 28.8 18.4Z" fill="#38BDF8" fill-opacity="0.9"/>' +
      '<path d="M10.2 23.2C12.8 27.6 18.6 29.2 23.4 26.8C19.6 27.1 15.8 25.5 14 22.2C12.5 22.7 11.3 23 10.2 23.2Z" fill="#FFFFFF" fill-opacity="0.88"/>' +
      '<circle cx="18" cy="18" r="3.1" fill="#FFFFFF"/>' +
      '<circle cx="18" cy="18" r="1.4" fill="#0B5ED7"/>' +
    '</svg>';

  /* Interactive 3-Headed Water-Dragon Mascot ("HYDRA") Perched on Chat Panel Roof */
  var HYDRA_PET =
    '<svg class="vxpet__svg" viewBox="0 0 156 72" fill="none" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="hydraBody" x1="36" y1="14" x2="120" y2="66" gradientUnits="userSpaceOnUse">' +
          '<stop offset="0%" stop-color="#2563C7"/>' +
          '<stop offset="100%" stop-color="#132E66"/>' +
        '</linearGradient>' +
        '<linearGradient id="hydraCrest" x1="34" y1="8" x2="122" y2="48" gradientUnits="userSpaceOnUse">' +
          '<stop offset="0%" stop-color="#F4FBFF"/>' +
          '<stop offset="65%" stop-color="#BAE6FD"/>' +
          '<stop offset="100%" stop-color="#38BDF8"/>' +
        '</linearGradient>' +
        '<linearGradient id="hydraBelly" x1="78" y1="30" x2="78" y2="66" gradientUnits="userSpaceOnUse">' +
          '<stop offset="0%" stop-color="#F2FAFF"/>' +
          '<stop offset="100%" stop-color="#BAE6FD"/>' +
        '</linearGradient>' +
      '</defs>' +
      /* Water splash wisps (pop brightly when Excited / Happy) */
      '<g class="hydra__splash">' +
        '<path d="M18 62C12 58 10 51 15 47C15 52 18 55 24 57" stroke="#38BDF8" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M138 61C144 57 146 49 141 44C140 50 137 54 132 56" stroke="#38BDF8" stroke-width="2.2" stroke-linecap="round"/>' +
        '<circle cx="22" cy="36" r="2.2" fill="#38BDF8"/>' +
        '<circle cx="134" cy="34" r="2.4" fill="#38BDF8"/>' +
        '<path d="M31 20L35 28M26 24L32 29" stroke="#1D63B8" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M124 19L120 27M129 23L123 28" stroke="#1D63B8" stroke-width="2.2" stroke-linecap="round"/>' +
      '</g>' +
      /* Swishing water-dragon tail on the right */
      '<path class="vxpet__tail" d="M112 59C124 61 135 55 139 46C136 53 128 57 120 55C128 51 131 45 129 40C126 47 119 52 110 53Z" fill="url(#hydraBody)" stroke="#0D224D" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<g class="vxpet__body">' +
        /* Rounded compact water-dragon torso resting on roof */
        '<path d="M40 60C40 46 56 39 78 39C100 39 116 46 116 60C116 64 111 66 104 66H52C45 66 40 64 40 60Z" fill="url(#hydraBody)" stroke="#0D224D" stroke-width="1.7"/>' +
        '<ellipse cx="78" cy="56" rx="16" ry="9" fill="url(#hydraBelly)"/>' +

        /* LEFT DRAGON HEAD */
        '<g class="hydra__h hydra__h--l">' +
          '<path d="M45 55C40 46 39 36 45 31C50 27 59 29 63 36C65 41 64 49 60 56Z" fill="url(#hydraBody)" stroke="#0D224D" stroke-width="1.6" stroke-linejoin="round"/>' +
          '<path d="M45 31L36 24L44 26L41 18L50 25L53 17L57 27C53 27 48 28 45 31Z" fill="url(#hydraCrest)" stroke="#0D224D" stroke-width="1.4" stroke-linejoin="round"/>' +
          '<path d="M39 39C39 33 45 29 52 30C58 31 61 36 60 41C58 46 51 48 44 47C40 46 39 43 39 39Z" fill="#F4FBFF" stroke="#0D224D" stroke-width="1.6"/>' +
          /* Left head expressions */
          '<g class="vxpet__face vxpet__face--sleep"><path d="M43 39C45 41 48 41 50 39" stroke="#0D224D" stroke-width="1.7" stroke-linecap="round"/></g>' +
          '<g class="vxpet__face vxpet__face--awake"><ellipse cx="46.5" cy="38.2" rx="2.6" ry="2.9" fill="#0D224D"/><circle cx="46.5" cy="38.2" r="1.7" fill="#38BDF8"/><circle cx="47.2" cy="37.3" r="0.7" fill="#FFFFFF"/><path d="M42.5 43.2C44 44.3 46.2 44.3 47.6 43.2" stroke="#0D224D" stroke-width="1.3" stroke-linecap="round"/></g>' +
          '<g class="vxpet__face vxpet__face--happy"><path d="M43.5 39C45 36.8 48 36.8 49.5 39" stroke="#0D224D" stroke-width="1.8" stroke-linecap="round"/><path d="M42.5 42.5C44.5 44.6 47.5 44.6 49 42.5" stroke="#0D224D" stroke-width="1.4" stroke-linecap="round"/></g>' +
          '<g class="vxpet__face vxpet__face--peek"><ellipse cx="46.5" cy="39.5" rx="2.5" ry="2.7" fill="#0D224D"/><circle cx="46.5" cy="39.5" r="1.6" fill="#38BDF8"/><circle cx="47.1" cy="38.8" r="0.65" fill="#FFFFFF"/></g>' +
          '<g class="vxpet__face vxpet__face--think"><ellipse cx="47.2" cy="37.6" rx="2.4" ry="2.6" fill="#0D224D"/><circle cx="47.2" cy="37.6" r="1.5" fill="#38BDF8"/><path d="M43.5 43H47" stroke="#0D224D" stroke-width="1.3" stroke-linecap="round"/></g>' +
        '</g>' +

        /* RIGHT DRAGON HEAD */
        '<g class="hydra__h hydra__h--r">' +
          '<path d="M111 55C116 46 117 36 111 31C106 27 97 29 93 36C91 41 92 49 96 56Z" fill="url(#hydraBody)" stroke="#0D224D" stroke-width="1.6" stroke-linejoin="round"/>' +
          '<path d="M111 31L120 24L112 26L115 18L106 25L103 17L99 27C103 27 108 28 111 31Z" fill="url(#hydraCrest)" stroke="#0D224D" stroke-width="1.4" stroke-linejoin="round"/>' +
          '<path d="M117 39C117 33 111 29 104 30C98 31 95 36 96 41C98 46 105 48 112 47C116 46 117 43 117 39Z" fill="#F4FBFF" stroke="#0D224D" stroke-width="1.6"/>' +
          /* Right head expressions */
          '<g class="vxpet__face vxpet__face--sleep"><path d="M106 39C108 41 111 41 113 39" stroke="#0D224D" stroke-width="1.7" stroke-linecap="round"/></g>' +
          '<g class="vxpet__face vxpet__face--awake"><ellipse cx="109.5" cy="38.2" rx="2.6" ry="2.9" fill="#0D224D"/><circle cx="109.5" cy="38.2" r="1.7" fill="#38BDF8"/><circle cx="110.2" cy="37.3" r="0.7" fill="#FFFFFF"/><path d="M108.4 43.2C109.8 44.3 112 44.3 113.5 43.2" stroke="#0D224D" stroke-width="1.3" stroke-linecap="round"/></g>' +
          '<g class="vxpet__face vxpet__face--happy"><path d="M106.5 39C108 36.8 111 36.8 112.5 39" stroke="#0D224D" stroke-width="1.8" stroke-linecap="round"/><path d="M107 42.5C108.5 44.6 111.5 44.6 113.5 42.5" stroke="#0D224D" stroke-width="1.4" stroke-linecap="round"/></g>' +
          '<g class="vxpet__face vxpet__face--peek"><ellipse cx="109.5" cy="39.5" rx="2.5" ry="2.7" fill="#0D224D"/><circle cx="109.5" cy="39.5" r="1.6" fill="#38BDF8"/><circle cx="110.1" cy="38.8" r="0.65" fill="#FFFFFF"/></g>' +
          '<g class="vxpet__face vxpet__face--think"><ellipse cx="108.8" cy="37.6" rx="2.4" ry="2.6" fill="#0D224D"/><circle cx="108.8" cy="37.6" r="1.5" fill="#38BDF8"/><path d="M109 43H112.5" stroke="#0D224D" stroke-width="1.3" stroke-linecap="round"/></g>' +
        '</g>' +

        /* CENTER MAIN DRAGON HEAD (Rises proudly when Happy / Excited) */
        '<g class="hydra__h hydra__h--c">' +
          /* Neck */
          '<path d="M68 50C67 38 69 27 78 27C87 27 89 38 88 50Z" fill="url(#hydraBody)" stroke="#0D224D" stroke-width="1.6"/>' +
          '<path d="M73 48C73 40 75 34 78 34C81 34 83 40 83 48Z" fill="url(#hydraBelly)"/>' +
          /* Spiky ice-white dragon crest */
          '<path d="M65 24L59 11L70 17L74 6L80 16L88 8L88 18L97 12L91 25Z" fill="url(#hydraCrest)" stroke="#0D224D" stroke-width="1.5" stroke-linejoin="round"/>' +
          /* Main dragon head oval */
          '<path d="M62 30C62 21 69 16 78 16C87 16 94 21 94 30C94 37.5 87 42 78 42C69 42 62 37.5 62 30Z" fill="#F6FCFF" stroke="#0D224D" stroke-width="1.7"/>' +
          /* Forehead hydro-blue marking */
          '<path d="M72 17.2C75 21 81 21 84 17.2C81.5 16.3 74.5 16.3 72 17.2Z" fill="#2563C7"/>' +
          /* Cheeks */
          '<ellipse class="vxpet__cheek" cx="66.5" cy="34.2" rx="2.8" ry="1.6" fill="#7DD3FC"/>' +
          '<ellipse class="vxpet__cheek" cx="89.5" cy="34.2" rx="2.8" ry="1.6" fill="#7DD3FC"/>' +
          /* Center head expressions */
          '<g class="vxpet__face vxpet__face--sleep">' +
            '<path d="M68.5 30.2C70 32.3 73 32.3 74.5 30.2" stroke="#0D224D" stroke-width="1.9" stroke-linecap="round"/>' +
            '<path d="M81.5 30.2C83 32.3 86 32.3 87.5 30.2" stroke="#0D224D" stroke-width="1.9" stroke-linecap="round"/>' +
            '<path d="M76 35.4C77.2 36.6 78.8 36.6 80 35.4" stroke="#0D224D" stroke-width="1.5" stroke-linecap="round"/>' +
          '</g>' +
          '<g class="vxpet__face vxpet__face--awake">' +
            '<ellipse cx="71.2" cy="29.6" rx="3.1" ry="3.4" fill="#0D224D"/><circle cx="71.2" cy="29.6" r="2.1" fill="#22D3EE"/><circle cx="72.1" cy="28.5" r="0.9" fill="#FFFFFF"/>' +
            '<ellipse cx="84.8" cy="29.6" rx="3.1" ry="3.4" fill="#0D224D"/><circle cx="84.8" cy="29.6" r="2.1" fill="#22D3EE"/><circle cx="85.7" cy="28.5" r="0.9" fill="#FFFFFF"/>' +
            '<path d="M75.2 35C76.8 36.9 79.2 36.9 80.8 35" stroke="#0D224D" stroke-width="1.6" stroke-linecap="round"/>' +
          '</g>' +
          '<g class="vxpet__face vxpet__face--happy">' +
            '<path d="M68.5 30C70 27.2 73 27.2 74.5 30" stroke="#0D224D" stroke-width="2" stroke-linecap="round"/>' +
            '<path d="M81.5 30C83 27.2 86 27.2 87.5 30" stroke="#0D224D" stroke-width="2" stroke-linecap="round"/>' +
            '<path d="M74.2 33.8C75.5 38.4 80.5 38.4 81.8 33.8Z" fill="#0D224D"/>' +
            '<path d="M75.6 36.2C77 37.5 79 37.5 80.4 36.2" stroke="#38BDF8" stroke-width="1.3" stroke-linecap="round"/>' +
          '</g>' +
          '<g class="vxpet__face vxpet__face--peek">' +
            '<ellipse cx="71.2" cy="31.2" rx="3" ry="3.2" fill="#0D224D"/><circle cx="71.2" cy="31.2" r="2" fill="#22D3EE"/><circle cx="72" cy="30.2" r="0.85" fill="#FFFFFF"/>' +
            '<ellipse cx="84.8" cy="31.2" rx="3" ry="3.2" fill="#0D224D"/><circle cx="84.8" cy="31.2" r="2" fill="#22D3EE"/><circle cx="85.6" cy="30.2" r="0.85" fill="#FFFFFF"/>' +
            '<circle cx="78" cy="36.2" r="1.4" fill="#0D224D"/>' +
          '</g>' +
          '<g class="vxpet__face vxpet__face--think">' +
            '<ellipse cx="72.4" cy="28.6" rx="2.9" ry="3.1" fill="#0D224D"/><circle cx="72.4" cy="28.6" r="1.9" fill="#22D3EE"/><circle cx="73.2" cy="27.7" r="0.8" fill="#FFFFFF"/>' +
            '<ellipse cx="85.8" cy="28.6" rx="2.9" ry="3.1" fill="#0D224D"/><circle cx="85.8" cy="28.6" r="1.9" fill="#22D3EE"/><circle cx="86.6" cy="27.7" r="0.8" fill="#FFFFFF"/>' +
            '<path d="M75.8 35.4H80.2" stroke="#0D224D" stroke-width="1.6" stroke-linecap="round"/>' +
          '</g>' +
        '</g>' +
      '</g>' +
      /* Cute white dragon paws gripping the top border of the chat card */
      '<ellipse class="vxpet__paw vxpet__paw--l" cx="59" cy="65.5" rx="7.5" ry="4.4" fill="#F4FBFF" stroke="#0D224D" stroke-width="1.5"/>' +
      '<ellipse class="vxpet__paw vxpet__paw--r" cx="97" cy="65.5" rx="7.5" ry="4.4" fill="#F4FBFF" stroke="#0D224D" stroke-width="1.5"/>' +
      '<path d="M56.5 64.5V67.5M60 64.5V67.5M94.5 64.5V67.5M98 64.5V67.5" stroke="#0D224D" stroke-width="1.1" stroke-linecap="round"/>' +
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
