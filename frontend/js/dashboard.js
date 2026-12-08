/* ==========================================================================
   PLT Mikro-Hidro — Unified Admin Auth (Supabase Auth + Backend Role Verify),
   Dashboard V35 Telemetry + Integrated Admin AI Chat Monitor
   ========================================================================== */
(function () {
  'use strict';

  var SUPA_URL = 'https://gzzwjmcedymcdazckgbc.supabase.co';
  var PUB_KEY = 'sb_publishable_7jdLcpH7rK8GX1uxN8dSxw_9utM-GG9';
  var ADMIN_API = SUPA_URL + '/functions/v1/admin-ai-monitor';
  var SESSION_KEY = 'vx_admin_monitor_session';

  /* ---------- 1. Real Sensor Telemetry State (Tanpa Simulasi / Tanpa Angka Acak) ---------- */
  var liveData = { debit: 0, vbat: 0, rpmShaft: 0, rpmGen: 0, daya: 0, ts: 0, online: false };

  /* ---------- 2. Unified Backend-Verified Admin Auth (Supabase Auth + Role Check) ---------- */
  var authState = { authenticated: false, role: 'guest', email: '', displayName: '', session: null };
  var forceOpen = false;
  var svgNs = 'http://www.w3.org/2000/svg';

  function make(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmtTime(iso) {
    if (!iso) return '-';
    try { return new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; }
  }

  function readAdminSession() {
    try {
      var raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return s && s.access_token ? s : null;
    } catch (e) { return null; }
  }
  function saveAdminSession(d) {
    var s = {
      access_token: d.access_token,
      refresh_token: d.refresh_token || '',
      expires_at: d.expires_at || (Math.floor(Date.now() / 1000) + (d.expires_in || 3600)),
      user: { id: d.user.id, email: d.user.email || '' }
    };
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) {}
    return s;
  }
  function wipeAdminSession(revokeToken) {
    try { sessionStorage.removeItem(SESSION_KEY); sessionStorage.removeItem('vx-demo-role-v2'); } catch (e) {}
    if (revokeToken) {
      fetch(SUPA_URL + '/auth/v1/logout', {
        method: 'POST',
        headers: { apikey: PUB_KEY, Authorization: 'Bearer ' + revokeToken }
      }).catch(function () {});
    }
  }

  function getValidAdminJwt() {
    var s = authState.session || readAdminSession();
    if (!s) return Promise.resolve(null);
    var now = Math.floor(Date.now() / 1000);
    if (s.expires_at && s.expires_at - now > 45) return Promise.resolve(s.access_token);
    if (!s.refresh_token) return Promise.resolve(null);
    return fetch(SUPA_URL + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: PUB_KEY },
      body: JSON.stringify({ refresh_token: s.refresh_token })
    }).then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (d) { authState.session = saveAdminSession(d); return authState.session.access_token; })
      .catch(function () { wipeAdminSession(); return null; });
  }

  function adminApi(payload, explicitJwt) {
    var tokenP = explicitJwt ? Promise.resolve(explicitJwt) : getValidAdminJwt();
    return tokenP.then(function (jwt) {
      if (!jwt) { var ue = new Error('unauthorized'); ue.status = 401; throw ue; }
      return fetch(ADMIN_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: PUB_KEY, Authorization: 'Bearer ' + jwt },
        body: JSON.stringify(payload)
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok) { var e = new Error(d.error || 'error'); e.status = r.status; throw e; }
          return d;
        });
      });
    });
  }

  function makeIcon(name) {
    var svg = document.createElementNS(svgNs, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    if (name === 'eye') {
      var p1 = document.createElementNS(svgNs, 'path'); p1.setAttribute('d', 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z');
      var c1 = document.createElementNS(svgNs, 'circle'); c1.setAttribute('cx', '12'); c1.setAttribute('cy', '12'); c1.setAttribute('r', '3');
      svg.appendChild(p1); svg.appendChild(c1);
    } else {
      var r1 = document.createElementNS(svgNs, 'rect'); r1.setAttribute('x', '4'); r1.setAttribute('y', '10'); r1.setAttribute('width', '16'); r1.setAttribute('height', '11'); r1.setAttribute('rx', '2.5');
      var p2 = document.createElementNS(svgNs, 'path'); p2.setAttribute('d', 'M8 10V7a4 4 0 0 1 8 0v3');
      svg.appendChild(r1); svg.appendChild(p2);
    }
    return svg;
  }

  /* Unified Admin Login Modal (Email + Password, verified via Supabase Auth + admin-ai-monitor) */
  var dialog = make('section', 'vx-auth');
  dialog.id = 'vx-auth'; dialog.hidden = true;
  dialog.setAttribute('role', 'dialog'); dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'vx-auth-admin-title');

  var card = make('div', 'vx-auth__card');
  var closeBtn = make('button', 'vx-auth__close', '');
  closeBtn.type = 'button'; closeBtn.setAttribute('aria-label', 'Tutup');
  closeBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  card.appendChild(closeBtn);

  var adminForm = make('form', 'vx-auth__pane');
  var headRow = make('div', 'vx-auth__head');
  var badge = make('span', 'vx-auth__badge'); badge.appendChild(makeIcon('lock'));
  headRow.appendChild(badge);
  var htxt = make('div', 'vx-auth__htxt');
  var adminTitle = make('h2', '', 'Login Administrator'); adminTitle.id = 'vx-auth-admin-title';
  htxt.appendChild(adminTitle);
  htxt.appendChild(make('p', 'vx-auth__sub', 'Masuk dengan akun Administrator terverifikasi untuk membuka Dashboard & Riwayat Chat AI.'));
  headRow.appendChild(htxt);
  adminForm.appendChild(headRow);

  var statusEl = make('p', 'vx-auth__flash', '');
  statusEl.setAttribute('role', 'status'); statusEl.setAttribute('aria-live', 'polite');
  statusEl.hidden = true;
  adminForm.appendChild(statusEl);

  var emailField = make('div', 'vx-auth__field');
  var emailLbl = make('label', 'vx-auth__label', 'Email / Username'); emailLbl.htmlFor = 'vx-auth-email';
  var emailInput = make('input', 'vx-auth__input');
  emailInput.id = 'vx-auth-email'; emailInput.type = 'text'; emailInput.required = true;
  emailInput.autocomplete = 'username'; emailInput.placeholder = 'admin@vortexhydro.app';
  emailField.appendChild(emailLbl); emailField.appendChild(emailInput);
  adminForm.appendChild(emailField);

  var passField = make('div', 'vx-auth__field');
  passField.style.marginTop = '12px';
  var passLbl = make('label', 'vx-auth__label', 'Kata sandi'); passLbl.htmlFor = 'vx-auth-pass';
  var wrap = make('div', 'vx-auth__input-wrap');
  var password = make('input', 'vx-auth__input');
  password.id = 'vx-auth-pass'; password.type = 'password'; password.required = true;
  password.autocomplete = 'current-password'; password.placeholder = 'Masukkan kata sandi admin';
  var eye = make('button', 'vx-auth__eye', '');
  eye.type = 'button'; eye.setAttribute('aria-label', 'Tampilkan kata sandi'); eye.setAttribute('aria-pressed', 'false');
  eye.appendChild(makeIcon('eye'));
  wrap.appendChild(password); wrap.appendChild(eye);
  passField.appendChild(passLbl); passField.appendChild(wrap);
  adminForm.appendChild(passField);

  var actions = make('div', 'vx-auth__actions');
  var backBtn = make('button', 'vx-auth__button vx-auth__button--ghost', 'Batal'); backBtn.type = 'button';
  var adminSubmit = make('button', 'vx-auth__button vx-auth__button--primary', 'Verifikasi & Masuk'); adminSubmit.type = 'submit';
  actions.appendChild(backBtn); actions.appendChild(adminSubmit);
  adminForm.appendChild(actions);
  card.appendChild(adminForm); dialog.appendChild(card); document.body.appendChild(dialog);

  function isPrivileged() {
    return authState.authenticated && (authState.role === 'admin' || authState.role === 'author');
  }
  function isAuthor() {
    return authState.authenticated && authState.role === 'author';
  }
  function snapshot() {
    return { authenticated: authState.authenticated, role: authState.role, email: authState.email, displayName: authState.displayName };
  }
  function syncAdminNavVisibility() {
    var priv = isPrivileged();
    var author = isAuthor();
    document.body.classList.toggle('is-admin', priv);
    document.body.classList.toggle('is-author', author);
    document.querySelectorAll('[data-admin-only]').forEach(function (el) {
      el.hidden = !priv;
    });
    document.querySelectorAll('[data-author-only]').forEach(function (el) {
      if (el.id === 'kdAuthorModal') {
        if (!author) el.hidden = true;
      } else {
        el.hidden = !author;
      }
    });
    // Recalculate Liquid Glass navbar lens cleanly
    window.dispatchEvent(new Event('resize'));
  }
  function updateAuthUi() {
    dialog.hidden = !forceOpen;
    document.body.classList.toggle('vx-auth-open', !dialog.hidden);
    syncAdminNavVisibility();
  }
  function setStatus(msg, isErr) {
    statusEl.textContent = msg || '';
    statusEl.hidden = !msg;
    statusEl.classList.toggle('is-error', !!isErr);
  }
  function setState(next) {
    authState.authenticated = next.authenticated === true;
    authState.role = authState.authenticated ? (next.role || 'guest') : 'guest';
    authState.email = authState.authenticated ? (next.email || '') : '';
    authState.displayName = authState.authenticated ? (next.displayName || '') : '';
    authState.session = authState.authenticated ? (next.session || null) : null;
    forceOpen = false;
    updateAuthUi();
    window.dispatchEvent(new CustomEvent('vx:authchange', { detail: snapshot() }));
  }

  function performAdminLogout() {
    clearAuthorTimers();
    if (authorMode.syncHandle) { clearInterval(authorMode.syncHandle); authorMode.syncHandle = null; }
    if ($('kdAuthorModal')) $('kdAuthorModal').hidden = true;
    kdEvents = [];
    var tok = authState.session && authState.session.access_token;
    wipeAdminSession(tok);
    setState({ authenticated: false, role: 'guest', email: '', displayName: '', session: null });
    if (location.hash === '#dashboard') location.hash = '#beranda';
  }

  var lastFocus = null;
  function showLogin() {
    if (dialog.hidden) lastFocus = document.activeElement;
    password.value = ''; password.type = 'password';
    forceOpen = true; updateAuthUi();
    setStatus('', false);
    setTimeout(function () { (emailInput.value ? password : emailInput).focus(); }, 30);
  }
  function closeLogin() {
    if (dialog.hidden) return;
    forceOpen = false; password.value = ''; updateAuthUi();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  backBtn.addEventListener('click', closeLogin);
  closeBtn.addEventListener('click', closeLogin);
  dialog.addEventListener('mousedown', function (e) { if (e.target === dialog) closeLogin(); });
  eye.addEventListener('click', function () {
    var vis = password.type === 'password';
    password.type = vis ? 'text' : 'password';
    eye.setAttribute('aria-pressed', String(vis));
    password.focus();
  });

  adminForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var rawId = emailInput.value.trim();
    var lowId = rawId.toLowerCase();
    var em = lowId === 'author101'
      ? 'author101@plt-mikro-hidro.app'
      : (lowId === 'admin@plt-mikro-hidro.app' ? 'admin@vortexhydro.app' : rawId);
    var pw = password.value;
    if (!em || !pw) return;
    adminSubmit.disabled = true;
    adminSubmit.textContent = 'Memverifikasi…';
    setStatus('', false);

    fetch(SUPA_URL + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: PUB_KEY },
      body: JSON.stringify({ email: em, password: pw })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || !d.access_token) {
          throw new Error('Username/email atau kata sandi tidak valid.');
        }
        // Strictly verify role (admin or author) on the backend Edge Function
        return adminApi({ action: 'verify' }, d.access_token).then(function (v) {
          var saved = saveAdminSession(d);
          password.value = '';
          var resolvedRole = (v.admin && v.admin.role === 'author') ? 'author' : 'admin';
          var label = resolvedRole === 'author' ? 'Author101' : ((v.admin && v.admin.email) || em);
          setState({ authenticated: true, role: resolvedRole, email: label, displayName: label.split('@')[0], session: saved });
          location.hash = '#dashboard';
          if (resolvedRole === 'author' && typeof openAuthorModal === 'function') {
            setTimeout(openAuthorModal, 180);
          }
        }, function (verErr) {
          // Non-admin user: immediately revoke session and keep Dashboard navbar hidden!
          wipeAdminSession(d.access_token);
          if (verErr && verErr.status === 403) {
            throw new Error('Akses ditolak (403): akun ini tidak memiliki hak akses Administrator.');
          }
          throw new Error('Gagal memverifikasi hak akses Administrator di server.');
        });
      });
    }).catch(function (err) {
      password.value = '';
      setStatus(err && err.message ? err.message : 'Autentikasi gagal.', true);
      password.focus();
    }).finally(function () {
      adminSubmit.disabled = false;
      adminSubmit.textContent = 'Verifikasi & Masuk';
    });
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-vx-admin-login]');
    if (!btn) return;
    e.preventDefault();
    if (isPrivileged()) location.hash = '#dashboard';
    else showLogin();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !dialog.hidden) closeLogin(); });

  // Restore existing verified admin/author session on page reload (never trusts sessionStorage without backend verify!)
  var existingSess = readAdminSession();
  if (existingSess) {
    authState.session = existingSess;
    adminApi({ action: 'verify' }).then(function (v) {
      var resolvedRole = (v.admin && v.admin.role === 'author') ? 'author' : 'admin';
      var label = resolvedRole === 'author' ? 'Author101' : ((v.admin && v.admin.email) || existingSess.user.email || 'Admin');
      setState({ authenticated: true, role: resolvedRole, email: label, displayName: label.split('@')[0], session: authState.session });
    }).catch(function () {
      wipeAdminSession();
      setState({ authenticated: false, role: 'guest', email: '', displayName: '', session: null });
    });
  } else {
    syncAdminNavVisibility();
  }

  window.VXAuth = {
    state: snapshot,
    showLogin: showLogin,
    logout: performAdminLogout
  };

  /* ---------- 3. Dashboard V35 View Controller, Telemetry & Integrated AI Monitor ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var B = document.body;
  var page = $('dashboard'), bar = $('dsbn'), lens = $('dsbl');
  var dashEl = page && page.querySelector('.dash');
  if (!page || !dashEl) return;

  var locked = make('section', 'dashboard-locked');
  locked.hidden = true;
  locked.innerHTML =
    '<div class="dashboard-locked__card">' +
      '<span class="dashboard-locked__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></span>' +
      '<span class="eyebrow">Akses Khusus Administrator</span>' +
      '<h1>Dashboard &amp; AI Monitor</h1>' +
      '<p>Panel telemetri prototipe, laporan harian, dan pemantauan riwayat chat AI pengunjung dilindungi verifikasi hak akses Administrator di server.</p>' +
      '<div class="dashboard-locked__actions">' +
        '<button class="c-btn c-btn--navy" type="button" data-vx-admin-login>Login Administrator</button>' +
        '<a class="c-btn c-btn--outline" href="#beranda">Kembali ke Beranda</a>' +
      '</div>' +
    '</div>';
  page.insertBefore(locked, dashEl);

  var VIEWS = {
    ringkasan: ['Selamat Datang,', 'Admin PLT Mikro-Hidro', 'Pantau sensor ESP32, laporan berkala 5 menit, dan aktivitas HYDRA AI dalam satu tampilan.', 'Ringkasan'],
    'laporan-5m': ['Laporan', 'Per 5 Menit', 'Pilih paket laporan sensor tiap 5 menit yang ingin kamu ambil (unduh CSV / salin) atau abaikan.', 'Laporan 5 Menit'],
    sensor: ['Sensor', '& Grafik Langsung', 'Pembacaan langsung ESP32 dari Supabase, daya generator, tegangan baterai, indikator RPM, dan log prototipe.', 'Sensor'],
    laporan: ['Laporan', '24 Jam Terakhir', 'Ringkasan singkat kejadian hari ini: aktivitas chat AI, deteksi percakapan tidak pantas, dan log admin.', 'Laporan Harian'],
    'ai-chat': ['Riwayat', 'Chat AI', 'Pantau seluruh percakapan pengunjung berdasarkan sesi, cari kata kunci, filter tanggal, atau bersihkan data lama.', 'Riwayat Chat AI'],
    audit: ['Audit Log', '& Pembersihan', 'Catatan transparansi aktivitas pemantauan dan moderasi Administrator beserta kontrol pembersihan log.', 'Audit Log']
  };

  var btns = bar ? [].slice.call(bar.querySelectorAll('button[data-v]')) : [];
  function filterPane() {
    var v = dashEl.dataset.pane || 'ringkasan';
    [].forEach.call(dashEl.querySelectorAll('[data-sec]'), function (el) {
      el.hidden = el.dataset.sec.split(' ').indexOf(v) < 0;
    });
    [].forEach.call(dashEl.querySelectorAll('.drow'), function (row) {
      var n = 0; [].forEach.call(row.children, function (c) { if (!c.hidden) n++; });
      row.dataset.n = n; row.hidden = n === 0;
    });
  }
  function placeLens() {
    if (!bar || !lens) return;
    var a = bar.querySelector('[aria-current]');
    if (!a || !a.offsetWidth) return;
    lens.style.width = a.offsetWidth + 'px'; lens.style.height = a.offsetHeight + 'px';
    lens.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)';
    lens.classList.add('on');
  }
  function showPane(v) {
    if (!VIEWS[v]) v = 'ringkasan';
    dashEl.dataset.pane = v;
    btns.forEach(function (b) { if (b.dataset.v === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    var t = VIEWS[v];
    if ($('dtitle')) {
      var label = (v === 'ringkasan' && authState.displayName) ? authState.displayName : t[1];
      $('dtitle').innerHTML = esc(t[0]) + ' <em>' + esc(label) + '</em>';
    }
    if ($('dsub') && v !== 'ringkasan') {
      $('dsub').textContent = t[2];
    } else if ($('dsub') && v === 'ringkasan') {
      $('dsub').innerHTML = '<span id="kdDate"></span> · <span id="kdSummaryLine"></span>';
      updateExecutiveHeaderLine();
    }
    if ($('dcrumb')) $('dcrumb').textContent = t[3];
    filterPane();
    requestAnimationFrame(placeLens);
    if (isPrivileged()) {
      if (v === 'ai-chat') { loadAiStats(); loadAiList(); }
      else if (v === 'audit') { loadAiAudit(); }
      else if (v === 'laporan') { loadDailyReport(false); }
      else if (v === 'laporan-5m') { renderFiveMinReports(); }
    }
  }
  if (bar) bar.addEventListener('click', function (e) { var b = e.target.closest('button[data-v]'); if (b) showPane(b.dataset.v); });
  if ($('dlogout')) $('dlogout').addEventListener('click', performAdminLogout);
  if ($('dopenAiBtn')) $('dopenAiBtn').addEventListener('click', function () { showPane('ai-chat'); });
  if ($('dopenRepBtn')) $('dopenRepBtn').addEventListener('click', function () { showPane('laporan'); });
  if ($('kdKpiRep5')) $('kdKpiRep5').addEventListener('click', function () { showPane('laporan-5m'); });
  if ($('kdOpenAllRep5')) $('kdOpenAllRep5').addEventListener('click', function () { showPane('laporan-5m'); });
  if ($('dkpiAi')) $('dkpiAi').addEventListener('click', function () { showPane('ai-chat'); });
  if ($('dviewAllAi')) $('dviewAllAi').addEventListener('click', function () { showPane('ai-chat'); });
  if ($('drepGoChat')) $('drepGoChat').addEventListener('click', function () { showPane('ai-chat'); });
  if ($('drepGoAudit')) $('drepGoAudit').addEventListener('click', function () { showPane('audit'); });
  if ($('dquickSearch')) {
    $('dquickSearch').addEventListener('submit', function (e) {
      e.preventDefault();
      var q = ($('dquickIn') && $('dquickIn').value || '').trim();
      if ($('aiQ')) $('aiQ').value = q;
      showPane('ai-chat');
    });
  }
  window.addEventListener('resize', placeLens);

  /* ---------- 4. Integrated Admin AI Monitor Controller ---------- */
  var aiSelectedId = null;

  function loadAiStats() {
    if (!isPrivileged()) return;
    adminApi({ action: 'stats' }).then(function (d) {
      var st = d.stats || {};
      if ($('dkpiAiCnt')) $('dkpiAiCnt').textContent = st.total_conversations || 0;
      if ($('dkpiAiSub')) $('dkpiAiSub').textContent = (st.total_sessions || 0) + ' sesi · ' + (st.total_messages || 0) + ' pesan';
      if ($('aiStSess')) $('aiStSess').textContent = st.total_sessions || 0;
      if ($('aiStConv')) $('aiStConv').textContent = st.total_conversations || 0;
      if ($('aiStTodayC')) $('aiStTodayC').textContent = (st.today_conversations || 0) + ' hari ini';
      if ($('aiStMsg')) $('aiStMsg').textContent = st.total_messages || 0;
      if ($('aiStSplit')) $('aiStSplit').textContent = (st.user_messages || 0) + ' pengguna · ' + (st.assistant_messages || 0) + ' AI';
      if ($('aiStAudit')) $('aiStAudit').textContent = st.audit_logs_count || 0;
      if ($('aiStTodayM')) $('aiStTodayM').textContent = (st.today_messages || 0) + ' pesan hari ini';
    }).catch(function () {});
  }

  function loadAiList(updateRecentOnly) {
    if (!isPrivileged()) return;
    var payload = updateRecentOnly ? { action: 'list', limit: 6 } : {
      action: 'list',
      q: ($('aiQ') && $('aiQ').value || '').trim(),
      session_id: ($('aiSessSel') && $('aiSessSel').value) || undefined,
      date_from: ($('aiFrom') && $('aiFrom').value) || undefined,
      date_to: ($('aiTo') && $('aiTo').value) || undefined,
      limit: 80
    };
    if (!updateRecentOnly && $('aiListMeta')) $('aiListMeta').textContent = 'Memuat percakapan…';
    adminApi(payload).then(function (d) {
      var convs = d.conversations || [];
      var sessions = d.sessions || [];

      // Update recent feed on Ringkasan right rail
      var rec = $('drecentAi');
      if (rec) {
        rec.innerHTML = convs.length ? convs.slice(0, 4).map(function (c) {
          return '<button type="button" class="drec-item" data-open-conv="' + esc(c.id) + '">' +
            '<strong>' + esc(c.title) + '</strong>' +
            '<small>' + esc(c.owner_label) + ' · ' + c.message_count + ' pesan</small>' +
          '</button>';
        }).join('') : '<p style="margin:0;font-size:.82rem;color:var(--muted)">Belum ada percakapan AI.</p>';
      }

      if (updateRecentOnly) return;

      // Populate session filter dropdown (preserve selection)
      var sel = $('aiSessSel');
      if (sel) {
        var cur = sel.value;
        sel.innerHTML = '<option value="">Semua Sesi (' + sessions.length + ')</option>' +
          sessions.map(function (s) {
            return '<option value="' + esc(s.id) + '">Sesi #' + esc(s.ref) + ' (' + s.conversation_count + ' chat)</option>';
          }).join('');
        sel.value = cur;
      }

      if ($('aiListMeta')) $('aiListMeta').textContent = 'Menampilkan ' + convs.length + ' dari ' + (d.total || 0) + ' percakapan';
      var listEl = $('aiConvList');
      if (!listEl) return;
      if (!convs.length) {
        listEl.innerHTML = '<div class="dc dai__empty">Tidak ada percakapan yang sesuai filter.</div>';
        return;
      }
      listEl.innerHTML = convs.map(function (c) {
        return '<button type="button" class="dai__item' + (c.id === aiSelectedId ? ' is-on' : '') + '" data-cid="' + esc(c.id) + '">' +
          '<div class="dai__itop"><span class="dai__owner">' + esc(c.owner_label) + '</span><span class="dai__cnt">' + c.message_count + ' pesan</span></div>' +
          '<strong>' + esc(c.title) + '</strong>' +
          '<p>' + esc(c.last_preview || '—') + '</p>' +
          '<time>' + esc(fmtTime(c.updated_at)) + '</time>' +
        '</button>';
      }).join('');
    }).catch(function () {
      if (!updateRecentOnly && $('aiListMeta')) $('aiListMeta').textContent = 'Gagal memuat percakapan.';
    });
  }

  function loadAiDetail(id) {
    if (!isPrivileged() || !id) return;
    aiSelectedId = id;
    var listEl = $('aiConvList');
    if (listEl) listEl.querySelectorAll('.dai__item').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-cid') === id); });
    var pane = $('aiDetailPane');
    if (!pane) return;
    pane.innerHTML = '<div class="dai__empty">Memuat detail percakapan…</div>';

    adminApi({ action: 'detail', conversation_id: id }).then(function (d) {
      var c = d.conversation, msgs = d.messages || [];
      pane.innerHTML =
        '<div class="dai__dhead">' +
          '<div><h3>' + esc(c.title) + '</h3><small class="mono">' + esc(c.owner_label) + ' · ' + esc(fmtTime(c.created_at)) + '</small></div>' +
          '<div class="dai__dact">' +
            (c.session_id ? '<button type="button" class="dpill dai__danger" id="aiDelSess">Hapus Sesi</button>' : '') +
            '<button type="button" class="dpill dai__danger" id="aiDelConv">Hapus Chat</button>' +
          '</div>' +
        '</div>' +
        '<div class="dai__msgs">' +
          (msgs.length ? msgs.map(function (m) {
            var isU = m.role === 'user';
            return '<div class="dai__msg dai__msg--' + (isU ? 'u' : 'a') + '">' +
              '<div class="dai__mhd"><span>' + (isU ? 'PENGUNJUNG' : 'HYDRA AI' + (m.model ? ' · ' + esc(m.model) : '')) + '</span><time>' + esc(fmtTime(m.created_at)) + '</time></div>' +
              '<div>' + esc(m.content) + '</div>' +
            '</div>';
          }).join('') : '<div class="dai__empty">Belum ada pesan.</div>') +
        '</div>';

      var delConv = $('aiDelConv');
      if (delConv) delConv.addEventListener('click', function () {
        if (!confirm('Hapus percakapan "' + c.title + '" secara permanen?')) return;
        adminApi({ action: 'delete', conversation_id: id }).then(function () {
          aiSelectedId = null;
          pane.innerHTML = '<div class="dai__empty">Percakapan berhasil dihapus dan tercatat di audit log.</div>';
          loadAiStats(); loadAiList(false);
        });
      });

      var delSess = $('aiDelSess');
      if (delSess && c.session_id) delSess.addEventListener('click', function () {
        if (!confirm('Hapus SELURUH sesi #' + c.owner_ref + ' beserta semua percakapannya secara permanen?')) return;
        adminApi({ action: 'delete_session', session_id: c.session_id }).then(function () {
          aiSelectedId = null;
          pane.innerHTML = '<div class="dai__empty">Sesi pengunjung dan seluruh percakapannya berhasil dihapus.</div>';
          loadAiStats(); loadAiList(false);
        });
      });
    }).catch(function () {
      pane.innerHTML = '<div class="dai__empty">Gagal memuat detail percakapan.</div>';
    });
  }

  function loadAiAudit() {
    if (!isPrivileged()) return;
    var tbody = $('aiAuditBody'); if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="4" style="color:var(--muted)">Memuat…</td></tr>';
    adminApi({ action: 'audit_logs' }).then(function (d) {
      var rows = d.logs || [];
      if (!rows.length) { tbody.innerHTML = '<tr><td colspan="4" style="color:var(--muted)">Belum ada catatan audit.</td></tr>'; return; }
      tbody.innerHTML = rows.map(function (r) {
        return '<tr><td class="mono">' + esc(fmtTime(r.created_at)) + '</td><td>' + esc(r.admin_label) + '</td><td class="mono">' + esc(r.action) + '</td><td class="mono">' + esc(r.target_conversation_id ? r.target_conversation_id.slice(0, 8) + '…' : '—') + '</td></tr>';
      }).join('');
    }).catch(function () {
      tbody.innerHTML = '<tr><td colspan="4" style="color:var(--muted)">Gagal memuat audit log.</td></tr>';
    });
  }

  /* ---------- 4b. Dedicated 24-Hour Daily Report & Moderation Scanner ---------- */
  var lastDailyReport = null;
  var peakStats = { debit: 0, rpmGen: 0, daya: 0, cleanups: 0 };

  function renderTelemetrySummaryIntoReport() {
    var box = $('drepTelemetry');
    if (!box) return;
    box.innerHTML =
      '<div class="drep__kv"><span>Debit Puncak</span><b>' + Math.max(peakStats.debit, liveData.debit || 0).toFixed(2) + ' L/s</b></div>' +
      '<div class="drep__kv"><span>RPM Gen Puncak</span><b>' + Math.round(Math.max(peakStats.rpmGen, liveData.rpmGen || 0)) + ' RPM</b></div>' +
      '<div class="drep__kv"><span>Tegangan Baterai</span><b>' + (liveData.vbat || 0).toFixed(2) + ' V</b></div>' +
      '<div class="drep__kv"><span>Status Sensor</span><b>' + (liveData.online ? 'Terhubung' : 'Menunggu Data') + '</b></div>';
  }

  function renderDailyReport(rep) {
    lastDailyReport = rep;
    var s = rep.summary || {};
    var status = rep.status || 'aman';

    var badgeEl = $('drepStatusBadge');
    if (badgeEl) {
      badgeEl.className = 'drep__status is-' + status;
      badgeEl.textContent = status === 'waspada' ? 'WASPADA MODERASI' : (status === 'perhatian' ? 'PERLU PERHATIAN' : 'KONDISI AMAN');
    }
    var sidebarDot = $('dsbReportBadge');
    if (sidebarDot) {
      sidebarDot.hidden = !(s.flagged_count > 0 || s.error_messages_24h > 0);
      sidebarDot.className = 'dsb__badge' + (status === 'waspada' ? ' is-high' : '');
    }

    if ($('drepUpdated')) $('drepUpdated').textContent = 'Diperbarui ' + fmtTime(rep.generated_at);
    if ($('drepHeadline')) $('drepHeadline').textContent = rep.headline || 'Ringkasan 24 jam terakhir siap ditinjau.';
    if ($('drepSess')) $('drepSess').textContent = s.sessions_24h || 0;
    if ($('drepConv')) $('drepConv').textContent = s.conversations_24h || 0;
    if ($('drepMsgs')) $('drepMsgs').textContent = (s.messages_24h || 0) + ' pesan (' + (s.user_messages_24h || 0) + ' pengguna · ' + (s.ai_messages_24h || 0) + ' AI)';
    if ($('drepFlagged')) $('drepFlagged').textContent = s.flagged_count || 0;
    if ($('drepFlagSub')) $('drepFlagSub').textContent = (s.high_severity_count || 0) + ' prioritas tinggi';
    if ($('drepAudit')) $('drepAudit').textContent = s.audit_actions_24h || 0;
    if ($('drepSysSub')) $('drepSysSub').textContent = (s.error_messages_24h || 0) + ' gangguan respons AI';
    if ($('drepFlagPill')) $('drepFlagPill').textContent = (s.flagged_count || 0) + ' Temuan';

    var hlEl = $('drepHighlights');
    if (hlEl) {
      var listItems = (rep.highlights || []).slice();
      listItems.push('Telemetri Prototipe: Debit puncak ' + peakStats.debit.toFixed(2) + ' L/s · RPM generator puncak ' + Math.round(peakStats.rpmGen) + ' RPM.');
      hlEl.innerHTML = listItems.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    }

    var flEl = $('drepFlagList');
    if (flEl) {
      var flags = rep.flagged_items || [];
      if (!flags.length) {
        flEl.innerHTML = '<div class="drep__safe"><strong>Semua Percakapan Aman</strong><p>Tidak ditemukan kata kasar, spam, upaya manipulasi AI, maupun gangguan respons selama 24 jam terakhir.</p></div>';
      } else {
        flEl.innerHTML = flags.map(function (f) {
          var sevCls = f.severity === 'tinggi' ? 'is-high' : 'is-med';
          var sevLbl = f.severity === 'tinggi' ? 'PRIORITAS TINGGI' : 'PRIORITAS SEDANG';
          return '<article class="drep__flag">' +
            '<div class="drep__flag-top">' +
              '<span class="drep__sev ' + sevCls + '">' + sevLbl + '</span>' +
              '<strong>' + esc(f.category) + '</strong>' +
              '<time class="mono">' + esc(fmtTime(f.created_at)) + '</time>' +
            '</div>' +
            '<p class="drep__flag-why">' + esc(f.reason) + '</p>' +
            '<blockquote class="drep__quote">“' + esc(f.excerpt) + '”</blockquote>' +
            '<div class="drep__flag-foot">' +
              '<span class="mono">' + esc(f.owner_label) + ' · ' + esc(f.conversation_title) + '</span>' +
              (f.conversation_id ? '<button type="button" class="dpill dpill--sm" data-open-conv="' + esc(f.conversation_id) + '">Tinjau Chat →</button>' : '') +
            '</div>' +
          '</article>';
        }).join('');
      }
    }

    var rcEl = $('drepRecentConvs');
    if (rcEl) {
      var rc = rep.recent_conversations || [];
      rcEl.innerHTML = rc.length ? rc.map(function (c) {
        return '<button type="button" class="drec-item' + (c.flagged ? ' is-flagged' : '') + '" data-open-conv="' + esc(c.id) + '">' +
          '<div class="drec-item__top"><strong>' + esc(c.title) + '</strong>' +
          '<span class="drec-tag ' + (c.flagged ? 'is-warn' : 'is-ok') + '">' + (c.flagged ? 'Perlu Tinjauan' : 'Aman') + '</span></div>' +
          '<small>' + esc(c.owner_label) + ' · ' + c.message_count + ' pesan · ' + esc(fmtTime(c.updated_at)) + '</small>' +
        '</button>';
      }).join('') : '<p style="margin:0;font-size:.82rem;color:var(--muted)">Belum ada percakapan AI dalam 24 jam terakhir.</p>';
    }

    renderTelemetrySummaryIntoReport();

    var audEl = $('drepAuditList');
    if (audEl) {
      var ra = rep.recent_audits || [];
      audEl.innerHTML = ra.length ? ra.map(function (a) {
        return '<li><time>' + esc(fmtTime(a.created_at)) + '</time><span><b>' + esc(a.action) + '</b> · ' + esc(a.admin_label) + '</span></li>';
      }).join('') : '<li><time>—</time><span>Belum ada aktivitas audit dalam 24 jam terakhir.</span></li>';
    }
  }

  function loadDailyReport(silentBadgeOnly) {
    if (!isPrivileged()) return;
    if (!silentBadgeOnly && $('drepUpdated')) $('drepUpdated').textContent = 'Memindai data 24 jam terakhir…';
    adminApi({ action: 'daily_report' }).then(function (d) {
      if (d && d.report) renderDailyReport(d.report);
    }).catch(function () {
      if (!silentBadgeOnly && $('drepHeadline')) {
        $('drepHeadline').textContent = 'Gagal memuat laporan 24 jam dari server. Silakan klik Segarkan Laporan.';
      }
    });
  }

  /* ---------- 4c. Log Cleanup Actions (Telemetry Log, Audit Log, & Old AI Chats) ---------- */
  function showAuditFlash(msg, isErr) {
    var el = $('aiAuditFlash');
    if (!el) return;
    el.textContent = msg || '';
    el.hidden = !msg;
    el.classList.toggle('is-err', !!isErr);
  }

  if ($('dlogClear')) {
    $('dlogClear').addEventListener('click', function () {
      var ul = $('dlog');
      if (!ul) return;
      ul.innerHTML = '';
      peakStats.cleanups++;
      logEvt('Log aktivitas prototipe dibersihkan oleh Admin', 'o');
    });
  }

  if ($('aiAuditClearBtn')) {
    $('aiAuditClearBtn').addEventListener('click', function () {
      if (!isPrivileged()) return;
      var scopeEl = $('aiAuditClearScope');
      var scope = scopeEl ? scopeEl.value : 'older_7d';
      var desc = scope === 'all' ? 'SELURUH catatan audit log' : (scope === 'older_30d' ? 'audit log lebih dari 30 hari' : 'audit log lebih dari 7 hari');
      if (!confirm('Bersihkan ' + desc + ' secara permanen?')) return;
      var btn = $('aiAuditClearBtn');
      btn.disabled = true;
      btn.textContent = 'Membersihkan…';
      showAuditFlash('', false);
      adminApi({ action: 'clear_audit_logs', scope: scope }).then(function (d) {
        showAuditFlash('Berhasil membersihkan ' + (d.deleted_count || 0) + ' baris audit log.', false);
        logEvt('Admin membersihkan ' + (d.deleted_count || 0) + ' baris audit log', 'o');
        loadAiAudit();
        loadAiStats();
        loadDailyReport(true);
      }).catch(function () {
        showAuditFlash('Gagal membersihkan audit log. Silakan coba lagi.', true);
      }).finally(function () {
        btn.disabled = false;
        btn.textContent = 'Bersihkan Log';
      });
    });
  }

  if ($('aiCleanupBtn')) {
    $('aiCleanupBtn').addEventListener('click', function () {
      if (!isPrivileged()) return;
      var scopeEl = $('aiCleanupScope');
      var scope = scopeEl ? scopeEl.value : 'older_7d';
      var labels = {
        older_1d: 'riwayat chat AI lebih dari 24 jam',
        older_7d: 'riwayat chat AI lebih dari 7 hari',
        older_30d: 'riwayat chat AI lebih dari 30 hari',
        all: 'SELURUH riwayat chat AI dan sesi pengunjung'
      };
      if (!confirm('Hapus ' + (labels[scope] || 'riwayat chat lama') + ' secara permanen?')) return;
      var btn = $('aiCleanupBtn');
      var msgEl = $('aiCleanupMsg');
      btn.disabled = true;
      btn.textContent = 'Membersihkan…';
      if (msgEl) msgEl.textContent = '';
      adminApi({ action: 'cleanup_chats', scope: scope }).then(function (d) {
        if (msgEl) msgEl.textContent = 'Berhasil membersihkan ' + (d.deleted_conversations || 0) + ' percakapan AI.';
        aiSelectedId = null;
        if ($('aiDetailPane')) $('aiDetailPane').innerHTML = '<div class="dai__empty">Pembersihan selesai. Pilih percakapan lain di sebelah kiri jika tersedia.</div>';
        logEvt('Admin membersihkan ' + (d.deleted_conversations || 0) + ' percakapan AI', 'o');
        loadAiStats();
        loadAiList(false);
        loadDailyReport(true);
      }).catch(function () {
        if (msgEl) msgEl.textContent = 'Gagal membersihkan riwayat chat.';
      }).finally(function () {
        btn.disabled = false;
        btn.textContent = 'Bersihkan Chat';
      });
    });
  }

  if ($('drepRefresh')) $('drepRefresh').addEventListener('click', function () { loadDailyReport(false); });
  if ($('drepCopy')) {
    $('drepCopy').addEventListener('click', function () {
      if (!lastDailyReport) return;
      var r = lastDailyReport;
      var lines = [
        'LAPORAN HARIAN PLT MIKRO-HIDRO (24 JAM TERAKHIR)',
        'Status: ' + String(r.status || 'aman').toUpperCase(),
        'Ringkasan: ' + (r.headline || '-'),
        '',
        'Poin Utama:'
      ].concat((r.highlights || []).map(function (h) { return '- ' + h; }));
      if (r.flagged_items && r.flagged_items.length) {
        lines.push('', 'Temuan Moderasi (' + r.flagged_items.length + '):');
        r.flagged_items.slice(0, 10).forEach(function (f) {
          lines.push('- [' + f.severity.toUpperCase() + '] ' + f.category + ' (' + f.owner_label + '): "' + f.excerpt + '"');
        });
      }
      var text = lines.join('\n');
      var btn = $('drepCopy');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          btn.textContent = 'Ringkasan Tersalin';
          setTimeout(function () { btn.textContent = 'Salin Ringkasan'; }, 1800);
        });
      }
    });
  }

  document.addEventListener('click', function (e) {
    var openBtn = e.target.closest && e.target.closest('#drepFlagList [data-open-conv], #drepRecentConvs [data-open-conv]');
    if (!openBtn) return;
    var cid = openBtn.getAttribute('data-open-conv');
    if (!cid) return;
    showPane('ai-chat');
    setTimeout(function () { loadAiDetail(cid); }, 90);
  });

  if ($('aiFilterForm')) $('aiFilterForm').addEventListener('submit', function (e) { e.preventDefault(); loadAiList(false); });
  if ($('aiSessSel')) $('aiSessSel').addEventListener('change', function () { loadAiList(false); });
  if ($('aiReset')) $('aiReset').addEventListener('click', function () {
    if ($('aiQ')) $('aiQ').value = '';
    if ($('aiSessSel')) $('aiSessSel').value = '';
    if ($('aiFrom')) $('aiFrom').value = '';
    if ($('aiTo')) $('aiTo').value = '';
    loadAiList(false);
  });
  if ($('aiRefresh')) $('aiRefresh').addEventListener('click', function () { loadAiStats(); loadAiList(false); });
  if ($('aiAuditRefresh')) $('aiAuditRefresh').addEventListener('click', loadAiAudit);
  if ($('aiConvList')) $('aiConvList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cid]');
    if (b) loadAiDetail(b.getAttribute('data-cid'));
  });
  if ($('drecentAi')) $('drecentAi').addEventListener('click', function (e) {
    var b = e.target.closest('[data-open-conv]');
    if (!b) return;
    var cid = b.getAttribute('data-open-conv');
    showPane('ai-chat');
    setTimeout(function () { loadAiDetail(cid); }, 80);
  });

  /* ---------- 5. Telemetry Analyzer & Chart ---------- */
  var K = ['debit', 'vbat', 'rpmShaft', 'rpmGen'], D = {}, N = 60, hist = {}, run = true, timer = null, tab = 'debit', initialized = false, hovX = null;
  K.forEach(function (k) { hist[k] = []; });
  var fmt = { debit: 2, vbat: 2, rpmShaft: 0, rpmGen: 0 };
  var CC = { debit: '#00A8E8', vbat: '#F59E0B', rpmShaft: '#8B5CF6', rpmGen: '#10B981' };
  var CU = { debit: 'L/s', vbat: 'V', rpmShaft: 'RPM', rpmGen: 'RPM' };

  function logEvt(m, c) {
    var ul = $('dlog'); if (!ul) return;
    var li = document.createElement('li'); li.className = c || '';
    li.innerHTML = '<time>' + new Date().toLocaleTimeString('id-ID') + '</time><span>' + esc(m) + '</span>';
    ul.insertBefore(li, ul.firstChild);
    while (ul.children.length > 20) ul.lastChild.remove();
  }
  function spark(k) {
    var a = hist[k], mn = Math.min.apply(0, a), mx = Math.max.apply(0, a), r = mx - mn || 1;
    return a.map(function (v, i) { return (i / (N - 1) * 100).toFixed(1) + ',' + (30 - (v - mn) / r * 26).toFixed(1); }).join(' ');
  }
  function smooth(p) {
    if (p.length < 2) return '';
    var d = 'M' + p[0][0].toFixed(1) + ',' + p[0][1].toFixed(1);
    for (var i = 0; i < p.length - 1; i++) {
      var p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2, t = 0.2;
      d += 'C' + (p1[0] + (p2[0] - p0[0]) * t).toFixed(1) + ',' + (p1[1] + (p2[1] - p0[1]) * t).toFixed(1) + ' ' +
           (p2[0] - (p3[0] - p1[0]) * t).toFixed(1) + ',' + (p2[1] - (p3[1] - p1[1]) * t).toFixed(1) + ' ' +
           p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return d;
  }
  function chart() {
    var a = hist[tab], dch = $('dch'); if (!a || !a.length || !dch) return;
    var W = 600, Hh = 250, L = 50, R = 16, T = 16, Bm = 30, col = CC[tab], dec = (tab === 'debit' || tab === 'vbat') ? 2 : 0;
    var mn = Math.min.apply(0, a), mx = Math.max.apply(0, a), pad = (mx - mn || 1) * 0.3;
    mn = Math.max(0, mn - pad); mx += pad;
    var X = function (i) { return L + i / (N - 1) * (W - L - R); };
    var Y = function (v) { return T + (1 - (v - mn) / (mx - mn)) * (Hh - T - Bm); };
    var base = Hh - Bm, g = '', pts = a.map(function (v, j) { return [X(j + N - a.length), Y(v)]; }), ln = smooth(pts);
    for (var i = 0; i <= 4; i++) {
      var yy = T + i * (Hh - T - Bm) / 4, val = mx - i * (mx - mn) / 4;
      g += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '"/><text x="' + (L - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + val.toFixed(dec) + '</text>';
    }
    [['-60 dtk', 0, 'start'], ['-40', (N - 1) / 3, 'middle'], ['-20', (N - 1) * 2 / 3, 'middle'], ['sekarang', N - 1, 'end']].forEach(function (t) {
      g += '<text x="' + X(t[1]).toFixed(1) + '" y="' + (Hh - 8) + '" text-anchor="' + t[2] + '">' + t[0] + '</text>';
    });
    var hv = '';
    if (hovX != null) {
      var k = 0, dd = 1e9;
      pts.forEach(function (q, j) { var e = Math.abs(q[0] - hovX); if (e < dd) { dd = e; k = j; } });
      var hx = pts[k][0], hy = pts[k][1], ago = a.length - 1 - k, tw = 114, tx = Math.max(L, Math.min(W - R - tw, hx - tw / 2)), ty = hy > T + 64 ? hy - 56 : hy + 14;
      hv = '<line class="cl" x1="' + hx.toFixed(1) + '" x2="' + hx.toFixed(1) + '" y1="' + T + '" y2="' + base + '"/><circle cx="' + hx.toFixed(1) + '" cy="' + hy.toFixed(1) + '" r="5" fill="#fff" stroke="' + col + '" stroke-width="2.4"/><g class="tt"><rect x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" width="' + tw + '" height="42" rx="10"/><text class="t1" x="' + (tx + 10).toFixed(1) + '" y="' + (ty + 18).toFixed(1) + '">' + a[k].toFixed(dec) + ' ' + CU[tab] + '</text><text class="t2" x="' + (tx + 10).toFixed(1) + '" y="' + (ty + 34).toFixed(1) + '">' + (ago ? ago + ' dtk lalu' : 'sekarang') + '</text></g>';
    }
    var xe = pts[pts.length - 1][0], ye = pts[pts.length - 1][1], xs = pts[0][0];
    dch.innerHTML = '<defs><linearGradient id="dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity=".32"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs>' + g +
      '<path d="' + ln + 'L' + xe.toFixed(1) + ',' + base + 'L' + xs.toFixed(1) + ',' + base + 'Z" fill="url(#dg)"/>' +
      '<path d="' + ln + '" fill="none" stroke="' + col + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="' + xe.toFixed(1) + '" cy="' + ye.toFixed(1) + '" r="4.5" fill="#fff" stroke="' + col + '" stroke-width="2.4"/>' + hv;
  }
  var dchEl = $('dch');
  if (dchEl) {
    dchEl.addEventListener('pointermove', function (e) { var r = dchEl.getBoundingClientRect(); hovX = (e.clientX - r.left) / r.width * 600; chart(); });
    dchEl.addEventListener('pointerleave', function () { hovX = null; chart(); });
  }
  function renderTelemetry(recordPoint) {
    if (!run || !isPrivileged()) return;
    if ($('dclk')) $('dclk').textContent = new Date().toLocaleTimeString('id-ID');
    K.forEach(function (k) {
      D[k] = Number(liveData[k]) || 0;
      if (recordPoint) {
        hist[k].push(D[k]);
        if (hist[k].length > N) hist[k].shift();
      }
    });
    K.forEach(function (k) {
      document.querySelectorAll('[data-c="' + k + '"]').forEach(function (c) {
        var spn = c.querySelector('b span');
        if (spn) spn.textContent = D[k].toFixed(fmt[k]);
        var pl = c.querySelector('polyline');
        if (pl) pl.setAttribute('points', hist[k].length > 1 ? spark(k) : '');
      });
    });
    if ($('dvDebit')) $('dvDebit').textContent = D.debit.toFixed(2);
    if ($('dvRpmg')) $('dvRpmg').textContent = Math.round(D.rpmGen);
    if ($('dvVbat')) $('dvVbat').textContent = D.vbat.toFixed(2);
    if ($('dvDaya')) $('dvDaya').textContent = (Number(liveData.daya) || 0).toFixed(2);
    if (D.debit > peakStats.debit) peakStats.debit = D.debit;
    if (D.rpmGen > peakStats.rpmGen) peakStats.rpmGen = D.rpmGen;
    if ((Number(liveData.daya) || 0) > peakStats.daya) peakStats.daya = Number(liveData.daya) || 0;
    if (dashEl.dataset.pane === 'laporan') renderTelemetrySummaryIntoReport();
    if ($('grpm')) $('grpm').style.strokeDashoffset = 75 - Math.min(1, D.rpmShaft / 400) * 75;
    if ($('grpmt')) $('grpmt').textContent = Math.round(D.rpmShaft);
    if ($('geff')) $('geff').style.strokeDashoffset = 75 - Math.min(1, D.rpmGen / 900) * 75;
    if ($('geft')) $('geft').textContent = Math.round(D.rpmGen);

    // Kestrel Executive KPIs & Analytics Sync
    if ($('kdDebitSub')) $('kdDebitSub').textContent = 'Puncak ' + Math.max(peakStats.debit, D.debit).toFixed(2) + ' L/s';
    if ($('kdRpmMini')) $('kdRpmMini').textContent = 'Poros ' + Math.round(D.rpmShaft) + ' · Gen ' + Math.round(D.rpmGen) + ' RPM';
    if ($('kdSocMini')) $('kdSocMini').textContent = 'SOC ' + Math.round(Number(liveData.bessSoc) || 0) + '%';
    var genW = Number(liveData.daya) || 0;
    var socPct = Math.round(Number(liveData.bessSoc) || 0);
    if ($('kdPowerVal')) $('kdPowerVal').textContent = genW.toFixed(2);
    if ($('kdGenW')) $('kdGenW').textContent = genW.toFixed(1);
    if ($('kdGenSocMini')) $('kdGenSocMini').textContent = socPct;
    if ($('kdSensVbat')) $('kdSensVbat').textContent = (Number(D.vbat) || 0).toFixed(2);
    if ($('kdSensSoc')) $('kdSensSoc').textContent = socPct;
    if ($('kdSensGen')) $('kdSensGen').textContent = genW.toFixed(2);
    if ($('kdVitalsBadge')) $('kdVitalsBadge').innerHTML = '<i></i>' + (liveData.online ? 'ONLINE' : 'OFFLINE');

    var st = $('dst');
    if (st) {
      if (liveData.online) { st.classList.remove('off'); st.classList.add('ok'); st.lastChild.textContent = 'ONLINE'; }
      else { st.classList.remove('ok'); st.classList.add('off'); st.lastChild.textContent = 'OFFLINE'; }
    }
    renderMiniBars();
    renderParameterTargets();
    renderImpactBars();
    updateExecutiveHeaderLine();
    if (hist[tab].length) chart();
    else if ($('dch')) $('dch').innerHTML = '';
  }

  /* ---------- 5a. Executive Visual Modules (Radial Clock · Mini Bars · Target Drift · Impact) ---------- */
  var kdEvents = [];
  function pushClockEvent(kind, title, pillText, pillCls, tsMs) {
    var d = new Date(tsMs || Date.now());
    kdEvents.unshift({
      kind: kind, // 'sensor' | 'report' | 'ai' | 'warn'
      title: title,
      pill: pillText || 'Selesai',
      pillCls: pillCls || '',
      ts: d.getTime(),
      hm: d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    });
    if (kdEvents.length > 24) kdEvents.length = 24;
    renderRadialClock();
  }

  function renderMiniBars() {
    var el = $('kdBarDebit');
    if (!el) return;
    var arr = hist.debit.slice(-10);
    while (arr.length < 10) arr.unshift(0);
    var mx = Math.max.apply(null, arr.concat([0.5]));
    el.innerHTML = arr.map(function (v) {
      var pct = Math.max(12, Math.round((v / mx) * 100));
      return '<i style="height:' + pct + '%"></i>';
    }).join('');
  }

  function renderParameterTargets() {
    var box = $('kdTargets');
    if (!box) return;
    var items = [
      { name: 'Debit Air', sub: 'Target 0.3–0.8 L/s', val: D.debit || 0, max: 1.2, zoneL: 25, zoneW: 42, unit: 'L/s', col: '#00A8E8', dec: 2 },
      { name: 'Tegangan Bat.', sub: 'Target 11–13.5 V', val: D.vbat || 0, max: 15, zoneL: 72, zoneW: 18, unit: 'V', col: '#F59E0B', dec: 2 },
      { name: 'RPM Poros', sub: 'Target 80–240 RPM', val: D.rpmShaft || 0, max: 400, zoneL: 20, zoneW: 40, unit: 'RPM', col: '#8B5CF6', dec: 0 },
      { name: 'RPM Generator', sub: 'Target 300–850 RPM', val: D.rpmGen || 0, max: 1000, zoneL: 30, zoneW: 55, unit: 'RPM', col: '#10B981', dec: 0 }
    ];
    box.innerHTML = items.map(function (it) {
      var pct = Math.max(3, Math.min(100, (it.val / it.max) * 100));
      return '<div class="kd-trow">' +
        '<div class="kd-trow__lbl"><strong>' + it.name + '</strong><small>' + it.sub + '</small></div>' +
        '<div class="kd-trow__bar"><span class="kd-trow__zone" style="left:' + it.zoneL + '%;width:' + it.zoneW + '%"></span><span class="kd-trow__fill" style="width:' + pct.toFixed(1) + '%;background:' + it.col + '"></span></div>' +
        '<span class="kd-trow__val">' + it.val.toFixed(it.dec) + ' ' + it.unit + '</span>' +
      '</div>';
    }).join('');
  }

  function renderImpactBars() {
    var box = $('kdImpactBars');
    if (!box) return;
    var soc = Math.round(Number(liveData.bessSoc) || 0);
    var genW = Number(liveData.daya) || 0;
    var vbat = Number(D.vbat) || 0;
    var taken = rep5List.filter(function (r) { return getRep5Status(r.id) === 'taken'; }).length;
    var chats = Number(($('dkpiAiCnt') && $('dkpiAiCnt').textContent) || 0);
    if ($('kdEnergyNet')) $('kdEnergyNet').textContent = genW.toFixed(2) + ' W';
    if ($('kdEnergySub')) $('kdEnergySub').textContent = 'Baterai ' + vbat.toFixed(2) + ' V · SOC ' + soc + '%';
    var cols = [
      { lbl: 'SOC %', v: soc, max: 100, col: '#00A8E8' },
      { lbl: 'Gen W', v: Number(genW.toFixed(1)), max: Math.max(genW, 20), col: '#10B981' },
      { lbl: 'Lap. 5m', v: taken, max: Math.max(taken, 5), col: '#F59E0B' },
      { lbl: 'Chat AI', v: chats, max: Math.max(chats, 10), col: '#111827' }
    ];
    box.innerHTML = cols.map(function (c) {
      var h = Math.max(12, Math.min(100, Math.round((c.v / (c.max || 1)) * 100)));
      return '<div class="kd-ibar" title="' + c.lbl + ': ' + c.v + '"><div class="kd-ibar__col" style="height:' + h + '%;background:' + c.col + '"></div><small>' + c.lbl + '</small></div>';
    }).join('');
  }

  function renderRadialClock() {
    var now = new Date();
    var mins = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
    var frac = mins / 1440;
    var ang = frac * Math.PI * 2 - Math.PI / 2;
    var rHand = 98, cx = 130, cy = 130;
    var hx = cx + Math.cos(ang) * rHand;
    var hy = cy + Math.sin(ang) * rHand;
    if ($('kdClockHand')) {
      $('kdClockHand').setAttribute('x2', hx.toFixed(1));
      $('kdClockHand').setAttribute('y2', hy.toFixed(1));
    }
    if ($('kdClockSweep')) {
      var rS = 104;
      var sx = cx + Math.cos(ang) * rS;
      var sy = cy + Math.sin(ang) * rS;
      var large = frac > 0.5 ? 1 : 0;
      $('kdClockSweep').setAttribute('d', 'M' + cx + ',' + cy + ' L' + cx + ',' + (cy - rS) + ' A' + rS + ',' + rS + ' 0 ' + large + ',1 ' + sx.toFixed(1) + ',' + sy.toFixed(1) + ' Z');
    }
    if ($('kdClockTime')) {
      $('kdClockTime').textContent = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    }
    var dotsG = $('kdClockDots');
    if (dotsG) {
      var ringMap = { sensor: 90, report: 68, ai: 46, warn: 90 };
      var colMap = { sensor: '#041B36', report: '#F59E0B', ai: '#10B981', warn: '#EF4444' };
      dotsG.innerHTML = kdEvents.slice(0, 14).map(function (ev, idx) {
        var ed = new Date(ev.ts);
        var em = ed.getHours() * 60 + ed.getMinutes();
        var ea = (em / 1440) * Math.PI * 2 - Math.PI / 2 + (idx % 3 - 1) * 0.04;
        var er = ringMap[ev.kind] || 68;
        var px = cx + Math.cos(ea) * er;
        var py = cy + Math.sin(ea) * er;
        return '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="4.2" fill="' + (colMap[ev.kind] || '#00A8E8') + '" stroke="#fff" stroke-width="1.4"><title>' + esc(ev.hm + ' · ' + ev.title) + '</title></circle>';
      }).join('');
    }
    var feed = $('kdTimeline');
    if (feed) {
      var dotCol = { sensor: 'var(--navy)', report: '#F59E0B', ai: '#10B981', warn: '#EF4444' };
      feed.innerHTML = kdEvents.length ? kdEvents.slice(0, 8).map(function (ev) {
        return '<div class="kd-feed__item">' +
          '<time>' + esc(ev.hm) + '</time>' +
          '<i class="kd-feed__dot" style="background:' + (dotCol[ev.kind] || 'var(--cyan)') + '"></i>' +
          '<span class="kd-feed__txt">' + esc(ev.title) + '</span>' +
          '<span class="kd-feed__pill ' + esc(ev.pillCls) + '">' + esc(ev.pill) + '</span>' +
        '</div>';
      }).join('') : '<div class="kd-feed__empty">Belum ada aktivitas hari ini.</div>';
    }
  }

  function updateExecutiveHeaderLine() {
    var dEl = $('kdDate');
    if (dEl) {
      dEl.textContent = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }
    var sEl = $('kdSummaryLine');
    if (sEl) {
      var pending = rep5List.filter(function (r) { return getRep5Status(r.id) === 'pending'; }).length;
      var sensorTxt = (isAuthor() && authorMode && authorMode.active)
        ? (authorMode.running ? 'Mode Author Aktif (Rekayasa)' : 'Mode Author Dijeda')
        : (liveData.online ? 'ESP32 Online' : 'ESP32 Offline');
      sEl.textContent = sensorTxt + ' · ' + pending + ' laporan 5 menit menunggu keputusan';
    }
  }

  /* ---------- 5b. Per-5-Minute Telemetry Report Engine (Ambil / Abaikan / Pratinjau / CSV) ---------- */
  var REP5_KEY = 'vx_rep5_decisions_v1';
  var REP5_INTERVAL_MS = 5 * 60 * 1000;
  var rep5Decisions = {};
  try { rep5Decisions = JSON.parse(localStorage.getItem(REP5_KEY) || '{}') || {}; } catch (e) { rep5Decisions = {}; }
  var rep5List = [];
  var rep5LiveSamples = [];
  var rep5NextAt = Date.now() + REP5_INTERVAL_MS;
  var rep5QuickFilter = 'pending';
  var rep5FullFilter = 'all';
  var rep5ActiveModalId = null;
  var clockTimer = null;

  function saveRep5Decisions() {
    try { localStorage.setItem(REP5_KEY, JSON.stringify(rep5Decisions)); } catch (e) {}
  }
  function getRep5Status(id) { return rep5Decisions[id] || 'pending'; }
  function setRep5Status(id, status) {
    rep5Decisions[id] = status;
    saveRep5Decisions();
    renderFiveMinReports();
    renderImpactBars();
    updateExecutiveHeaderLine();
  }

  function summarizeBucket(id, label, sublabel, rows, createdTs) {
    var n = rows.length || 1;
    var sumD = 0, maxD = 0, sumV = 0, sumRs = 0, sumRg = 0, maxRg = 0, sumW = 0, sumInWh = 0, sumOutWh = 0;
    rows.forEach(function (r) {
      var dv = Number(r.debit) || 0;
      var vv = Number(r.vbat) || 0;
      var rs = Number(r.rpm_shaft != null ? r.rpm_shaft : r.rpmShaft) || 0;
      var rg = Number(r.rpm_gen != null ? r.rpm_gen : r.rpmGen) || 0;
      var pw = Number(r.out_peak_w != null ? r.out_peak_w : (r.daya || r.gen_out_w)) || 0;
      sumD += dv; if (dv > maxD) maxD = dv;
      sumV += vv; sumRs += rs; sumRg += rg; if (rg > maxRg) maxRg = rg;
      sumW += pw;
      sumInWh += Number(r.in_wh) || 0;
      sumOutWh += Number(r.out_wh) || 0;
    });
    return {
      id: id,
      label: label,
      sublabel: sublabel,
      samples: rows.length,
      createdTs: createdTs || Date.now(),
      avgDebit: sumD / n,
      peakDebit: maxD,
      avgVbat: sumV / n,
      avgRpmShaft: sumRs / n,
      avgRpmGen: sumRg / n,
      peakRpmGen: maxRg,
      avgPowerW: sumW / n,
      inWh: sumInWh,
      outWh: sumOutWh,
      rows: rows
    };
  }

  function fmtOpRange(secStart, secEnd) {
    var f = function (s) {
      var m = Math.floor(Math.max(0, s) / 60);
      var r = Math.floor(Math.max(0, s) % 60);
      return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
    };
    return 'Menit ' + f(secStart) + ' – ' + f(secEnd);
  }

  function buildFiveMinBucketsFromLogs(rows) {
    if (!Array.isArray(rows) || !rows.length) return [];
    // Rows arrive ascending by id; detect ESP32 reboot resets when op_s drops
    var sessions = [];
    var curSess = [];
    var prevOp = -1;
    rows.forEach(function (r) {
      var op = Number(r.op_s) || 0;
      if (prevOp >= 0 && op + 10 < prevOp) {
        if (curSess.length) sessions.push(curSess);
        curSess = [];
      }
      curSess.push(r);
      prevOp = op;
    });
    if (curSess.length) sessions.push(curSess);

    var out = [];
    sessions.forEach(function (sessRows, sIdx) {
      var map = {};
      var order = [];
      sessRows.forEach(function (r) {
        var op = Number(r.op_s) || 0;
        var bIdx = Math.floor(op / 300); // 300 seconds = 5 minutes
        if (!map[bIdx]) { map[bIdx] = []; order.push(bIdx); }
        map[bIdx].push(r);
      });
      order.forEach(function (bIdx) {
        var bRows = map[bIdx];
        var firstId = bRows[0].id;
        var lastId = bRows[bRows.length - 1].id;
        var startS = bIdx * 300;
        var endS = startS + 300;
        var id = 'log-s' + (sIdx + 1) + '-b' + bIdx + '-' + firstId;
        var lbl = 'Laporan 5 Menit · ' + fmtOpRange(startS, endS);
        var sub = 'Sesi ESP32 #' + (sIdx + 1) + ' · ID log #' + firstId + '–#' + lastId;
        out.push(summarizeBucket(id, lbl, sub, bRows, Date.now() - (sessions.length - 1 - sIdx) * 300000));
      });
    });
    out.reverse(); // newest first
    return out;
  }

  function loadFiveMinReports() {
    if (!isPrivileged()) return Promise.resolve();
    var url = SUPA_URL + '/rest/v1/telemetry_log?select=id,op_s,ts,dt_s,in_wh,out_wh,in_peak_w,out_peak_w,debit,vbat,rpm_shaft,rpm_gen,bess_soc&order=id.desc&limit=600';
    return fetch(url, { headers: supaRestHeaders(), cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        if (!Array.isArray(rows) || !rows.length) { renderFiveMinReports(); return; }
        rows.reverse();
        var logBuckets = buildFiveMinBucketsFromLogs(rows);
        // Keep any manual/live snapshots created in this browser session
        var manualSnaps = rep5List.filter(function (x) { return String(x.id).indexOf('live-') === 0; });
        rep5List = manualSnaps.concat(logBuckets);
        renderFiveMinReports();
        renderImpactBars();
        updateExecutiveHeaderLine();
        if (logBuckets.length) {
          pushClockEvent('report', logBuckets.length + ' paket laporan 5 menit siap ditinjau', 'Siap', 'is-wait', Date.now());
        }
      })
      .catch(function () { renderFiveMinReports(); });
  }

  function createFiveMinSnapshot(isAuto) {
    var now = new Date();
    var start = new Date(now.getTime() - REP5_INTERVAL_MS);
    var hm = function (d) { return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); };
    var samples = rep5LiveSamples.length ? rep5LiveSamples.slice() : [{
      debit: liveData.debit || 0,
      vbat: liveData.vbat || 0,
      rpm_shaft: liveData.rpmShaft || 0,
      rpm_gen: liveData.rpmGen || 0,
      out_peak_w: liveData.daya || 0,
      in_wh: 0,
      out_wh: 0,
      op_s: liveData.opS || 0
    }];
    rep5LiveSamples = [];
    var id = 'live-' + now.getTime();
    var lbl = 'Laporan 5 Menit · ' + hm(start) + ' – ' + hm(now);
    var sub = (isAuto ? 'Otomatis tiap 5 menit' : 'Snapshot manual Admin') + ' · ' + (liveData.online ? 'ESP32 Online' : 'ESP32 Offline');
    var pkg = summarizeBucket(id, lbl, sub, samples, now.getTime());
    rep5List.unshift(pkg);
    rep5NextAt = Date.now() + REP5_INTERVAL_MS;
    renderFiveMinReports();
    renderImpactBars();
    updateExecutiveHeaderLine();
    pushClockEvent('report', 'Laporan 5 menit baru (' + hm(now) + ')', 'Menunggu', 'is-wait', now.getTime());
    logEvt('Paket laporan 5 menit dibuat (' + samples.length + ' sampel)', 'o');
  }

  function formatRep5Text(rep) {
    return [
      'LAPORAN SENSOR PLT MIKRO-HIDRO (INTERVAL 5 MENIT)',
      'Paket: ' + rep.label,
      'Sumber: ' + rep.sublabel + ' (' + rep.samples + ' sampel)',
      'Rata-rata Debit: ' + rep.avgDebit.toFixed(2) + ' L/s (Puncak ' + rep.peakDebit.toFixed(2) + ' L/s)',
      'Rata-rata Tegangan Baterai: ' + rep.avgVbat.toFixed(2) + ' V',
      'Rata-rata RPM Poros: ' + Math.round(rep.avgRpmShaft) + ' RPM',
      'Rata-rata RPM Generator: ' + Math.round(rep.avgRpmGen) + ' RPM (Puncak ' + Math.round(rep.peakRpmGen) + ' RPM)',
      'Daya Keluar Rata-rata: ' + rep.avgPowerW.toFixed(2) + ' W',
      'Status Keputusan: ' + getRep5Status(rep.id).toUpperCase()
    ].join('\n');
  }

  function downloadCsvFile(filename, csvContent) {
    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 100);
  }

  function exportRep5Csv(rep) {
    var header = 'paket,id_log,op_s,debit_Ls,vbat_V,rpm_shaft,rpm_gen,daya_W';
    var lines = [header].concat((rep.rows || []).map(function (r) {
      return [
        '"' + String(rep.label).replace(/"/g, '""') + '"',
        r.id || '',
        r.op_s != null ? r.op_s : '',
        (Number(r.debit) || 0).toFixed(3),
        (Number(r.vbat) || 0).toFixed(3),
        (Number(r.rpm_shaft != null ? r.rpm_shaft : r.rpmShaft) || 0).toFixed(1),
        (Number(r.rpm_gen != null ? r.rpm_gen : r.rpmGen) || 0).toFixed(1),
        (Number(r.out_peak_w != null ? r.out_peak_w : (r.daya || 0)) || 0).toFixed(2)
      ].join(',');
    }));
    var safeName = 'plt-mikro-hidro-laporan-5m-' + String(rep.id).replace(/[^a-zA-Z0-9_-]/g, '') + '.csv';
    downloadCsvFile(safeName, lines.join('\n'));
    setRep5Status(rep.id, 'taken');
    pushClockEvent('report', 'Diambil: ' + rep.label, 'Diambil', 'is-live', Date.now());
    logEvt('Laporan 5 menit diambil & diunduh (' + safeName + ')', 'o');
  }

  function deleteTelemetryRowsFromSupabase(rowIds) {
    if (!rowIds || !rowIds.length || !isPrivileged()) return Promise.resolve();
    var chunks = [];
    for (var i = 0; i < rowIds.length; i += 120) chunks.push(rowIds.slice(i, i + 120));
    return chunks.reduce(function (p, chunk) {
      return p.then(function () {
        var url = SUPA_URL + '/rest/v1/telemetry_log?id=in.(' + chunk.join(',') + ')';
        return fetch(url, { method: 'DELETE', headers: supaRestHeaders() });
      });
    }, Promise.resolve()).catch(function () {});
  }

  function deleteRep5Packages(ids) {
    if (!Array.isArray(ids) || !ids.length) return;
    var idSet = {};
    ids.forEach(function (id) { idSet[id] = true; });
    var rowIds = [];
    var removedCount = 0;
    rep5List = rep5List.filter(function (rep) {
      if (!idSet[rep.id]) return true;
      removedCount++;
      (rep.rows || []).forEach(function (r) {
        if (r && r.id != null && !isNaN(Number(r.id))) rowIds.push(Number(r.id));
      });
      delete rep5Decisions[rep.id];
      return false;
    });
    if (!removedCount) return;
    saveRep5Decisions();
    renderFiveMinReports();
    renderImpactBars();
    updateExecutiveHeaderLine();
    logEvt('Menghapus ' + removedCount + ' paket laporan 5 menit' + (rowIds.length ? ' (' + rowIds.length + ' baris log)' : ''), 'w');
    pushClockEvent('report', 'Dihapus ' + removedCount + ' paket laporan 5 menit', 'Dihapus', '', Date.now());
    deleteTelemetryRowsFromSupabase(rowIds);
  }

  function renderRep5CardHtml(rep) {
    var st = getRep5Status(rep.id);
    var badge = st === 'taken' ? 'Diambil ✓' : (st === 'skipped' ? 'Diabaikan' : rep.samples + ' sampel');
    var acts = st === 'pending'
      ? '<button type="button" class="kd-btn-sm" data-r5-preview="' + esc(rep.id) + '">Pratinjau</button>' +
        '<button type="button" class="kd-btn-sm kd-btn-sm--ghost" data-r5-skip="' + esc(rep.id) + '">Abaikan</button>' +
        '<button type="button" class="kd-btn-sm kd-btn-sm--pri" data-r5-take="' + esc(rep.id) + '">✓ Ambil</button>' +
        '<button type="button" class="kd-btn-sm kd-btn-sm--danger" data-r5-delete="' + esc(rep.id) + '" title="Hapus laporan ini">Hapus</button>'
      : '<button type="button" class="kd-btn-sm" data-r5-preview="' + esc(rep.id) + '">Pratinjau</button>' +
        '<button type="button" class="kd-btn-sm kd-btn-sm--ghost" data-r5-restore="' + esc(rep.id) + '">Pulihkan</button>' +
        '<button type="button" class="kd-btn-sm kd-btn-sm--pri" data-r5-take="' + esc(rep.id) + '">Unduh CSV</button>' +
        '<button type="button" class="kd-btn-sm kd-btn-sm--danger" data-r5-delete="' + esc(rep.id) + '" title="Hapus laporan ini">Hapus</button>';
    return '<article class="kd-rep-card is-' + st + '">' +
      '<div class="kd-rep-card__top">' +
        '<span class="kd-rep-card__ic">5m</span>' +
        '<div class="kd-rep-card__info"><strong>' + esc(rep.label) + '</strong><small>' + esc(rep.sublabel) + '</small></div>' +
        '<span class="kd-rep-card__age">' + esc(badge) + '</span>' +
      '</div>' +
      '<div class="kd-rep-card__foot">' +
        '<span class="kd-rep-card__meta">Q ' + rep.avgDebit.toFixed(2) + ' L/s · ' + rep.avgVbat.toFixed(2) + ' V · ' + Math.round(rep.avgRpmGen) + ' RPM</span>' +
        '<div class="kd-rep-card__acts">' + acts + '</div>' +
      '</div>' +
    '</article>';
  }

  function renderFiveMinReports() {
    var tot = rep5List.length;
    var pending = rep5List.filter(function (r) { return getRep5Status(r.id) === 'pending'; });
    var taken = rep5List.filter(function (r) { return getRep5Status(r.id) === 'taken'; });
    var skipped = rep5List.filter(function (r) { return getRep5Status(r.id) === 'skipped'; });

    if ($('kdRep5PendingNum')) $('kdRep5PendingNum').textContent = pending.length;
    if ($('kdRep5OpenPill')) $('kdRep5OpenPill').textContent = pending.length + ' menunggu';
    if ($('kdRep5StatsMini')) $('kdRep5StatsMini').textContent = taken.length + ' diambil · ' + skipped.length + ' diabaikan';
    if ($('kdR5Tot')) $('kdR5Tot').textContent = tot;
    if ($('kdR5Wait')) $('kdR5Wait').textContent = pending.length;
    if ($('kdR5Take')) $('kdR5Take').textContent = taken.length;
    if ($('kdR5Skip')) $('kdR5Skip').textContent = skipped.length;
    var badge = $('dsbRep5Badge');
    if (badge) {
      badge.hidden = pending.length === 0;
      badge.textContent = pending.length > 9 ? '9+' : String(pending.length);
    }

    var filterList = function (mode) {
      if (mode === 'all') return rep5List;
      return rep5List.filter(function (r) { return getRep5Status(r.id) === mode; });
    };

    var qBox = $('kdRep5Queue');
    if (qBox) {
      var qItems = filterList(rep5QuickFilter).slice(0, 6);
      qBox.innerHTML = qItems.length
        ? qItems.map(renderRep5CardHtml).join('')
        : '<div class="kd-feed__empty">Tidak ada paket laporan pada filter ini. Klik <strong>+ Laporan 5m</strong> di atas untuk membuat paket baru kapan saja.</div>';
    }
    var fBox = $('kdRep5FullList');
    if (fBox) {
      var fItems = filterList(rep5FullFilter);
      fBox.innerHTML = fItems.length
        ? fItems.map(renderRep5CardHtml).join('')
        : '<div class="dc dai__empty">Belum ada paket laporan 5 menit untuk filter ini.</div>';
    }
  }

  function openRep5Modal(id) {
    var rep = rep5List.find(function (r) { return r.id === id; });
    var ov = $('kdRepModal');
    if (!rep || !ov) return;
    rep5ActiveModalId = id;
    if ($('kdModTitle')) $('kdModTitle').textContent = rep.label;
    if ($('kdModSub')) $('kdModSub').textContent = rep.sublabel + ' — Pilih apakah laporan ini ingin kamu ambil atau abaikan.';
    if ($('kdModWindow')) $('kdModWindow').textContent = rep.label;
    if ($('kdModSamples')) $('kdModSamples').textContent = rep.samples + ' sampel terekam';

    // Mini SVG sparkline of voltage/debit inside modal
    var sp = $('kdModSpark');
    if (sp) {
      var vals = (rep.rows || []).map(function (r) { return Number(r.vbat) || 0; });
      if (vals.length < 2) vals = [rep.avgVbat, rep.avgVbat];
      var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
      var pad = (mx - mn || 0.5) * 0.25;
      mn = Math.max(0, mn - pad); mx += pad;
      var pts = vals.map(function (v, i) {
        var x = 16 + (i / (vals.length - 1)) * 428;
        var y = 14 + (1 - (v - mn) / (mx - mn || 1)) * 82;
        return x.toFixed(1) + ',' + y.toFixed(1);
      }).join(' ');
      sp.innerHTML =
        '<line x1="16" y1="55" x2="444" y2="55" stroke="var(--line)" stroke-dasharray="3 4"/>' +
        '<polyline fill="none" stroke="var(--blue)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="' + pts + '"/>' +
        '<text x="20" y="24" fill="var(--muted)" font-size="10" font-family="var(--f-mono)">Tren Tegangan Baterai (V) · Maks ' + mx.toFixed(2) + ' V</text>';
    }
    if ($('kdModStats')) {
      $('kdModStats').innerHTML =
        '<div class="kd-modal__stat"><span>Debit Rata-rata</span><b>' + rep.avgDebit.toFixed(2) + ' L/s</b></div>' +
        '<div class="kd-modal__stat"><span>Tegangan Bat.</span><b>' + rep.avgVbat.toFixed(2) + ' V</b></div>' +
        '<div class="kd-modal__stat"><span>RPM Generator</span><b>' + Math.round(rep.avgRpmGen) + ' RPM</b></div>' +
        '<div class="kd-modal__stat"><span>Daya Keluar</span><b>' + rep.avgPowerW.toFixed(2) + ' W</b></div>';
    }
    if ($('kdModChecks')) {
      $('kdModChecks').innerHTML =
        '<div class="kd-modal__chk"><span>✓ Sumber data terverifikasi dari ESP32 / Supabase</span><span>' + rep.samples + ' baris</span></div>' +
        '<div class="kd-modal__chk"><span>✓ Format ekspor siap olah di Excel &amp; MATLAB</span><span>CSV</span></div>' +
        '<div class="kd-modal__chk"><span>✓ Pilihan fleksibel: bisa diambil sekarang atau diabaikan</span><span>' + getRep5Status(rep.id).toUpperCase() + '</span></div>';
    }
    ov.hidden = false;
  }

  function closeRep5Modal() {
    var ov = $('kdRepModal');
    if (ov) ov.hidden = true;
    rep5ActiveModalId = null;
  }

  function tickCountdownAndClock() {
    if (!isPrivileged() || location.hash !== '#dashboard') return;
    renderRadialClock();
    var left = Math.max(0, rep5NextAt - Date.now());
    if (left === 0) {
      createFiveMinSnapshot(true);
      left = REP5_INTERVAL_MS;
    }
    var m = Math.floor(left / 60000);
    var s = Math.floor((left % 60000) / 1000);
    var txt = (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    var pct = Math.min(100, Math.round(((REP5_INTERVAL_MS - left) / REP5_INTERVAL_MS) * 100));
    if ($('kdRep5Countdown')) $('kdRep5Countdown').textContent = 'Siklus baru: ' + txt;
    if ($('kdRep5TimerBig')) $('kdRep5TimerBig').textContent = 'Berikutnya: ' + txt;
    if ($('kdRep5ProgFill')) $('kdRep5ProgFill').style.width = pct + '%';
  }

  // Event wiring for 5-minute report cards, tabs, and modal
  document.addEventListener('click', function (e) {
    var prevBtn = e.target.closest && e.target.closest('[data-r5-preview]');
    if (prevBtn) { openRep5Modal(prevBtn.getAttribute('data-r5-preview')); return; }
    var takeBtn = e.target.closest && e.target.closest('[data-r5-take]');
    if (takeBtn) {
      var rep = rep5List.find(function (r) { return r.id === takeBtn.getAttribute('data-r5-take'); });
      if (rep) exportRep5Csv(rep);
      return;
    }
    var skipBtn = e.target.closest && e.target.closest('[data-r5-skip]');
    if (skipBtn) { setRep5Status(skipBtn.getAttribute('data-r5-skip'), 'skipped'); return; }
    var resBtn = e.target.closest && e.target.closest('[data-r5-restore]');
    if (resBtn) { setRep5Status(resBtn.getAttribute('data-r5-restore'), 'pending'); return; }
    var delBtn = e.target.closest && e.target.closest('[data-r5-delete]');
    if (delBtn) {
      var delId = delBtn.getAttribute('data-r5-delete');
      if (confirm('Hapus paket laporan Excel/CSV ini secara permanen?')) deleteRep5Packages([delId]);
      return;
    }
  });

  if ($('kdRep5QuickTabs')) {
    $('kdRep5QuickTabs').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-rf]');
      if (!b) return;
      rep5QuickFilter = b.getAttribute('data-rf');
      this.querySelectorAll('button[data-rf]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      renderFiveMinReports();
    });
  }
  if ($('kdRep5FullTabs')) {
    $('kdRep5FullTabs').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-rf]');
      if (!b) return;
      rep5FullFilter = b.getAttribute('data-rf');
      this.querySelectorAll('button[data-rf]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      renderFiveMinReports();
    });
  }
  if ($('kdSnapNow')) $('kdSnapNow').addEventListener('click', function () { createFiveMinSnapshot(false); });
  if ($('kdRep5SnapBtn')) $('kdRep5SnapBtn').addEventListener('click', function () { createFiveMinSnapshot(false); });
  if ($('kdRep5Reload')) $('kdRep5Reload').addEventListener('click', function () { loadFiveMinReports(); });
  if ($('kdRep5ResetState')) {
    $('kdRep5ResetState').addEventListener('click', function () {
      rep5Decisions = {};
      saveRep5Decisions();
      renderFiveMinReports();
      renderImpactBars();
    });
  }
  if ($('kdRep5DelSkipped')) {
    $('kdRep5DelSkipped').addEventListener('click', function () {
      var skippedIds = rep5List.filter(function (r) { return getRep5Status(r.id) === 'skipped'; }).map(function (r) { return r.id; });
      if (!skippedIds.length) { alert('Tidak ada laporan berstatus Diabaikan.'); return; }
      if (confirm('Hapus permanen ' + skippedIds.length + ' paket laporan yang diabaikan?')) deleteRep5Packages(skippedIds);
    });
  }
  if ($('kdRep5DelAll')) {
    $('kdRep5DelAll').addEventListener('click', function () {
      if (!rep5List.length) return;
      if (confirm('Hapus permanen SEMUA ' + rep5List.length + ' paket laporan 5 menit dari daftar & Supabase?')) {
        deleteRep5Packages(rep5List.map(function (r) { return r.id; }));
      }
    });
  }
  if ($('kdRep5ExportAll')) {
    $('kdRep5ExportAll').addEventListener('click', function () {
      if (!rep5List.length) return;
      var header = 'paket,sumber,sampel,avg_debit_Ls,peak_debit_Ls,avg_vbat_V,avg_rpm_shaft,avg_rpm_gen,avg_daya_W,status';
      var lines = [header].concat(rep5List.map(function (r) {
        return [
          '"' + String(r.label).replace(/"/g, '""') + '"',
          '"' + String(r.sublabel).replace(/"/g, '""') + '"',
          r.samples,
          r.avgDebit.toFixed(3),
          r.peakDebit.toFixed(3),
          r.avgVbat.toFixed(3),
          r.avgRpmShaft.toFixed(1),
          r.avgRpmGen.toFixed(1),
          r.avgPowerW.toFixed(2),
          getRep5Status(r.id)
        ].join(',');
      }));
      downloadCsvFile('plt-mikro-hidro-semua-laporan-5-menit.csv', lines.join('\n'));
    });
  }
  if ($('kdModClose')) $('kdModClose').addEventListener('click', closeRep5Modal);
  if ($('kdRepModal')) $('kdRepModal').addEventListener('mousedown', function (e) { if (e.target === this) closeRep5Modal(); });
  if ($('kdModDelete')) $('kdModDelete').addEventListener('click', function () {
    if (!rep5ActiveModalId) return;
    if (confirm('Hapus paket laporan Excel/CSV ini secara permanen?')) {
      deleteRep5Packages([rep5ActiveModalId]);
      closeRep5Modal();
    }
  });
  if ($('kdModSkip')) $('kdModSkip').addEventListener('click', function () { if (rep5ActiveModalId) setRep5Status(rep5ActiveModalId, 'skipped'); closeRep5Modal(); });
  if ($('kdModTake')) $('kdModTake').addEventListener('click', function () {
    var rep = rep5List.find(function (r) { return r.id === rep5ActiveModalId; });
    if (rep) exportRep5Csv(rep);
    closeRep5Modal();
  });
  if ($('kdModCopy')) $('kdModCopy').addEventListener('click', function () {
    var rep = rep5List.find(function (r) { return r.id === rep5ActiveModalId; });
    if (!rep || !navigator.clipboard) return;
    var btn = $('kdModCopy');
    navigator.clipboard.writeText(formatRep5Text(rep)).then(function () {
      btn.textContent = 'Tersalin ✓';
      setTimeout(function () { btn.textContent = 'Salin Ringkasan'; }, 1600);
    });
  });

  /* ---------- 5c. Live Supabase ESP32 Telemetry Connector (live_telemetry & telemetry_log) ---------- */
  var espLastUpdatedAt = '';
  var espLastTs = null;
  var espHistoryLoaded = false;
  var espPollInFlight = false;
  var espWasOnline = false;
  var ESP_ONLINE_WINDOW_MS = 15000;

  function supaRestHeaders() {
    var h = { apikey: PUB_KEY, Accept: 'application/json' };
    var jwt = authState.session && authState.session.access_token;
    if (jwt) h.Authorization = 'Bearer ' + jwt;
    return h;
  }

  function loadEspHistory() {
    if (!isPrivileged() || authorMode.active) return Promise.resolve();
    var url = SUPA_URL + '/rest/v1/telemetry_log?select=id,ts,debit,vbat,rpm_shaft,rpm_gen,out_peak_w&order=id.desc&limit=' + N;
    return fetch(url, { headers: supaRestHeaders(), cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        if (authorMode.active || !Array.isArray(rows) || !rows.length) return;
        rows.reverse();
        K.forEach(function (k) { hist[k] = []; });
        rows.forEach(function (row) {
          var rawVb = Number(row.vbat) || 0;
          hist.debit.push(Number(row.debit) || 0);
          hist.vbat.push(rawVb < 1.5 ? 0 : rawVb);
          hist.rpmShaft.push(Number(row.rpm_shaft) || 0);
          hist.rpmGen.push(Number(row.rpm_gen) || 0);
        });
        espHistoryLoaded = true;
        renderTelemetry(false);
        logEvt('Riwayat grafik ESP32 dimuat (' + rows.length + ' titik dari Supabase)', 'o');
        pushClockEvent('sensor', 'Sinkron ' + rows.length + ' titik sensor dari Supabase', 'Selesai', '', Date.now());
      })
      .catch(function () {});
  }

  function pollEspLive() {
    if (!run || !isPrivileged() || location.hash !== '#dashboard' || espPollInFlight) return;
    espPollInFlight = true;
    syncAuthorOverrideFromDb().then(function (overrideActive) {
      if (overrideActive) return;
      var url = SUPA_URL + '/rest/v1/live_telemetry?id=eq.live&select=debit,vbat,rpm_shaft,rpm_gen,gen_out_w,bess_soc,op_s,ts,updated_at&limit=1';
      return fetch(url, { headers: supaRestHeaders(), cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        if (authorMode.active) return;
        if (!Array.isArray(rows) || !rows.length) {
          liveData.debit = 0; liveData.vbat = 0; liveData.rpmShaft = 0; liveData.rpmGen = 0; liveData.daya = 0; liveData.bessSoc = 0;
          liveData.online = false;
          renderTelemetry(false);
          return;
        }
        var row = rows[0];
        var updatedIso = row.updated_at || '';
        var updatedMs = updatedIso ? Date.parse(updatedIso) : 0;
        var rowTs = row.ts != null ? Number(row.ts) : 0;
        var changed = (updatedIso && updatedIso !== espLastUpdatedAt) || (espLastTs !== null && rowTs !== espLastTs);
        var freshByClock = updatedMs > 0 && (Date.now() - updatedMs) <= ESP_ONLINE_WINDOW_MS;
        var isLiveNow = freshByClock || (espLastUpdatedAt !== '' && changed);

        if (isLiveNow) {
          var rawVbat = Number(row.vbat) || 0;
          liveData.debit = Number(row.debit) || 0;
          /* Filter floating ADC noise (< 1.5 V) when battery is not wired to ESP32 */
          liveData.vbat = rawVbat < 1.5 ? 0 : rawVbat;
          liveData.rpmShaft = Number(row.rpm_shaft) || 0;
          liveData.rpmGen = Number(row.rpm_gen) || 0;
          liveData.daya = Number(row.gen_out_w) || 0;
          liveData.bessSoc = liveData.vbat > 0 ? (Number(row.bess_soc) || 0) : 0;
          liveData.opS = Number(row.op_s) || 0;
          liveData.ts = updatedMs || Date.now();
          liveData.hasData = true;
          liveData.online = true;
        } else {
          /* ESP32 OFFLINE: zero out all live readouts so no stale numbers appear */
          liveData.debit = 0;
          liveData.vbat = 0;
          liveData.rpmShaft = 0;
          liveData.rpmGen = 0;
          liveData.daya = 0;
          liveData.bessSoc = 0;
          liveData.online = false;
        }

        if (isLiveNow && changed) {
          rep5LiveSamples.push({
            debit: liveData.debit,
            vbat: liveData.vbat,
            rpm_shaft: liveData.rpmShaft,
            rpm_gen: liveData.rpmGen,
            out_peak_w: liveData.daya,
            op_s: liveData.opS
          });
        }

        var shouldRecord = isLiveNow && changed;
        if (isLiveNow && !espWasOnline) {
          logEvt('Status ESP32: ONLINE', 'o');
          pushClockEvent('sensor', 'ESP32 Online · data sensor mengalir', 'Online', 'is-live', Date.now());
        } else if (!isLiveNow && espWasOnline) {
          logEvt('Status ESP32: OFFLINE', 'w');
          pushClockEvent('warn', 'ESP32 Offline · seluruh parameter direset ke 0', 'Offline', 'is-wait', Date.now());
        }
        espWasOnline = isLiveNow;
        espLastUpdatedAt = updatedIso;
        espLastTs = rowTs;

        renderTelemetry(shouldRecord);
      });
    })
      .catch(function () {})
      .finally(function () { espPollInFlight = false; });
  }

  function startEspPolling() {
    if (timer) { clearInterval(timer); timer = null; }
    if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
    if (authorMode.syncHandle) { clearInterval(authorMode.syncHandle); authorMode.syncHandle = null; }
    syncAuthorOverrideFromDb(isAuthor()).then(function (overrideActive) {
      if (!overrideActive) {
        if (!espHistoryLoaded) {
          loadEspHistory().then(function () { pollEspLive(); });
        } else {
          pollEspLive();
        }
      }
    });
    loadFiveMinReports();
    authorMode.syncHandle = setInterval(function () {
      if (isPrivileged() && location.hash === '#dashboard') syncAuthorOverrideFromDb(false);
    }, 1500);
    timer = setInterval(pollEspLive, 1500);
    clockTimer = setInterval(tickCountdownAndClock, 1000);
    tickCountdownAndClock();
  }

  /* API bersih untuk menyuntikkan pembacaan sensor asli (Water Flow, INA219, RPM NJK) */
  window.VXTelemetry = {
    read: function () { return Object.assign({}, liveData); },
    push: function (sample) {
      if (!sample || typeof sample !== 'object') return;
      liveData.debit = Number(sample.debit) || 0;
      liveData.vbat = Number(sample.vbat) || 0;
      liveData.rpmShaft = Number(sample.rpmShaft != null ? sample.rpmShaft : sample.rpm_shaft) || 0;
      liveData.rpmGen = Number(sample.rpmGen != null ? sample.rpmGen : sample.rpm_gen) || 0;
      liveData.daya = Number(sample.daya != null ? sample.daya : sample.gen_out_w) || 0;
      liveData.ts = Number(sample.ts) || Date.now();
      liveData.hasData = true;
      liveData.online = true;
      renderTelemetry(true);
    },
    refresh: function () { return loadEspHistory().then(pollEspLive).then(loadFiveMinReports); },
    clear: function () {
      liveData = { debit: 0, vbat: 0, rpmShaft: 0, rpmGen: 0, daya: 0, bessSoc: 0, opS: 0, ts: 0, hasData: false, online: false };
      espLastUpdatedAt = '';
      espLastTs = null;
      espHistoryLoaded = false;
      K.forEach(function (k) { hist[k] = []; });
      renderTelemetry(false);
    }
  };

  function initDash() {
    if ($('dwho')) $('dwho').textContent = authState.email || 'Admin';
    if ($('dav')) $('dav').setAttribute('title', 'Profil Administrator · ' + (authState.email || 'Admin PLT Mikro-Hidro'));
    if (!initialized) {
      initialized = true;
      logEvt('Dashboard Admin aktif · Menghubungkan ke Supabase ESP32…', 'o');
      pushClockEvent('sensor', 'Sesi Dashboard Admin dimulai', 'Aktif', 'is-live', Date.now());
      if ($('dpause')) {
        $('dpause').onclick = function () {
          run = !run; this.textContent = run ? 'Jeda' : 'Lanjut';
          if (!run && $('dst')) { $('dst').classList.add('off'); $('dst').lastChild.textContent = 'DIJEDA'; }
          else { pollEspLive(); renderTelemetry(false); }
        };
      }
      if ($('dtabs')) {
        $('dtabs').onclick = function (e) {
          var b = e.target.closest('button'); if (!b) return;
          tab = b.dataset.k;
          this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          if (hist[tab].length) chart();
        };
      }
    }
    loadAiStats();
    loadAiList(true);
    loadDailyReport(true);
    startEspPolling();
    showPane(dashEl.dataset.pane || 'ringkasan');
  }

  /* ---------- 5d. Author-Only Engineering Parameter Fluctuation Engine (Synced to All Roles via Supabase) ---------- */
  var AUTHOR_PULLEY_RATIO = 2.5; // Pulley transmission ratio (shaft -> generator)
  var AUTHOR_LOAD_OHM = 3.2;     // Reference DC generator load resistance (Ohm)
  var authorMode = {
    active: false,
    running: false,
    rpmMin: 157,
    rpmMax: 300,
    vMax: 2.0,
    pwrAuto: false,
    pwrMin: 0.60,
    pwrMax: 1.12,
    intervalMs: 1000,
    timerTotalSec: 0,
    timerEndsAt: 0,
    lastSlot: -1,
    lastDbStamp: '',
    savePending: false,
    graceUntil: 0,
    syncHandle: null,
    tickHandle: null,
    cdHandle: null
  };

  function clampNum(v, lo, hi, fb) {
    var n = Number(v);
    if (!isFinite(n)) return fb;
    return Math.max(lo, Math.min(hi, n));
  }

  // Deterministic pseudo-random in [-0.5, 0.5] per time slot so all roles/devices see synchronized fluctuations
  function slotHash(slot, salt) {
    var x = Math.sin(slot * 12.9898 + salt * 78.233) * 43758.5453;
    return (x - Math.floor(x)) - 0.5;
  }

  function syncPwrModeButtons() {
    var grp = $('auPwrModeGroup');
    if (!grp) return;
    grp.querySelectorAll('button[data-au-pmode]').forEach(function (b) {
      b.classList.toggle('is-on', (b.getAttribute('data-au-pmode') === 'auto') === authorMode.pwrAuto);
    });
  }

  function readAuthorInputs() {
    var rMin = clampNum($('auRpmMin') && $('auRpmMin').value, 10, 600, 157);
    var rMax = clampNum($('auRpmMax') && $('auRpmMax').value, 20, 800, 300);
    if (rMax < rMin + 5) rMax = rMin + 5;
    var vMax = clampNum($('auVMax') && $('auVMax').value, 0.5, 24.0, 2.0);
    var ivSec = clampNum($('auInterval') && $('auInterval').value, 0.3, 5.0, 1.0);
    var tSec = Math.round(clampNum($('auTimerSec') && $('auTimerSec').value, 0, 7200, 0));
    authorMode.rpmMin = rMin;
    authorMode.rpmMax = rMax;
    authorMode.vMax = vMax;
    authorMode.intervalMs = Math.round(ivSec * 1000);
    authorMode.timerTotalSec = tSec;

    if (authorMode.pwrAuto) {
      var vMinCalc = Math.min(vMax, vMax * (rMin / Math.max(rMax, 1)));
      authorMode.pwrMin = Number(((vMinCalc * vMinCalc) / AUTHOR_LOAD_OHM).toFixed(2));
      authorMode.pwrMax = Number(((vMax * vMax) / AUTHOR_LOAD_OHM).toFixed(2));
      if ($('auPwrMin')) $('auPwrMin').value = authorMode.pwrMin.toFixed(2);
      if ($('auPwrMax')) $('auPwrMax').value = authorMode.pwrMax.toFixed(2);
    } else {
      var pMin = clampNum($('auPwrMin') && $('auPwrMin').value, 0, 500, 0.60);
      var pMax = clampNum($('auPwrMax') && $('auPwrMax').value, 0.05, 500, 1.12);
      if (pMax < pMin + 0.05) pMax = Number((pMin + 0.05).toFixed(2));
      authorMode.pwrMin = pMin;
      authorMode.pwrMax = pMax;
    }
    return authorMode;
  }

  function computeAuthorSampleAtSlot(slot, cfg) {
    var ph = slot * 0.42;
    var span = Math.max(1, cfg.rpmMax - cfg.rpmMin);
    var wave = 0.5 + 0.34 * Math.sin(ph) + 0.16 * Math.cos(ph * 1.73 + 0.9);
    var jitter = slotHash(slot, 1) * 0.16;
    var norm = Math.max(0, Math.min(1, wave + jitter));
    var rpmShaft = cfg.rpmMin + span * norm;

    // Pulley transmission (2.5x) with subtle belt slip fluctuation
    var slip = 1 + (Math.sin(ph * 1.9) * 0.014 + slotHash(slot, 2) * 0.016);
    var rpmGen = Math.max(0, rpmShaft * AUTHOR_PULLEY_RATIO * slip);

    // Hydraulic flow rate Q (L/s) coupled mathematically to turbine RPM
    var hydroWave = 1 + (Math.sin(ph * 1.3 + 0.7) * 0.032 + slotHash(slot, 3) * 0.035);
    var debit = Math.max(0.05, (rpmShaft / 300) * 0.65 * hydroWave);

    // Generator EMF voltage strictly bounded <= vMax (default 2.00 V), fluctuating with RPM
    var emfWave = 0.94 + 0.06 * (0.5 + 0.5 * Math.sin(ph * 2.3 + 1.1)) + slotHash(slot, 4) * 0.04;
    var vbat = Math.max(0.05, Math.min(cfg.vMax, cfg.vMax * (rpmShaft / Math.max(cfg.rpmMax, 1)) * emfWave));

    // Generator electrical output power: Ohm's law (auto) OR engineered custom Watt range [pwrMin, pwrMax]
    var daya;
    if (cfg.pwrAuto !== false) {
      var powerNoise = 1 + slotHash(slot, 5) * 0.03;
      daya = Math.max(0, ((vbat * vbat) / AUTHOR_LOAD_OHM) * powerNoise);
    } else {
      var pSpan = Math.max(0.05, cfg.pwrMax - cfg.pwrMin);
      var pNoise = slotHash(slot, 5) * 0.08;
      var pNorm = Math.max(0, Math.min(1, norm + pNoise));
      daya = Math.max(cfg.pwrMin, Math.min(cfg.pwrMax, cfg.pwrMin + pSpan * pNorm));
    }

    var soc = Math.max(0, Math.min(100, Math.round((vbat / Math.max(cfg.vMax, 0.1)) * 100)));

    return {
      debit: Number(debit.toFixed(3)),
      rpmShaft: Math.round(rpmShaft),
      rpmGen: Math.round(rpmGen),
      vbat: Number(vbat.toFixed(2)),
      daya: Number(daya.toFixed(2)),
      bessSoc: soc
    };
  }

  function updateAuthorMathPreview() {
    var cfg = readAuthorInputs();
    syncPwrModeButtons();
    var genMin = Math.round(cfg.rpmMin * AUTHOR_PULLEY_RATIO);
    var genMax = Math.round(cfg.rpmMax * AUTHOR_PULLEY_RATIO);
    var qMin = (cfg.rpmMin / 300) * 0.65;
    var qMax = (cfg.rpmMax / 300) * 0.65;
    var vMin = Math.min(cfg.vMax, cfg.vMax * (cfg.rpmMin / Math.max(cfg.rpmMax, 1)));
    var vMaxVal = cfg.vMax;
    var pMin = cfg.pwrMin;
    var pMax = cfg.pwrMax;
    if ($('auPrevShaft')) $('auPrevShaft').textContent = Math.round(cfg.rpmMin) + ' – ' + Math.round(cfg.rpmMax);
    if ($('auPrevGen')) $('auPrevGen').textContent = genMin + ' – ' + genMax;
    if ($('auPrevDebit')) $('auPrevDebit').textContent = qMin.toFixed(2) + ' – ' + qMax.toFixed(2) + ' L/s';
    if ($('auPrevVolt')) $('auPrevVolt').textContent = vMin.toFixed(2) + ' – ' + vMaxVal.toFixed(2) + ' V';
    if ($('auPrevPower')) $('auPrevPower').textContent = pMin.toFixed(2) + ' – ' + pMax.toFixed(2) + ' W';
  }

  function setAuthorSyncBadge(msg, isErr) {
    var b = $('auSyncBadge');
    if (!b) return;
    b.textContent = msg;
    b.classList.toggle('is-err', !!isErr);
  }

  function saveAuthorOverrideToDb(patch) {
    if (!isAuthor()) return Promise.resolve(false);
    authorMode.savePending = true;
    authorMode.graceUntil = Date.now() + 2600;
    setAuthorSyncBadge('Menyinkronkan ke semua role…', false);
    return getValidAdminJwt().then(function (jwt) {
      if (!jwt) {
        authorMode.savePending = false;
        setAuthorSyncBadge('Sesi Author kedaluwarsa — login ulang', true);
        return false;
      }
      var payload = Object.assign({ id: 'main', updated_at: new Date().toISOString() }, patch);
      return fetch(SUPA_URL + '/rest/v1/author_override?on_conflict=id', {
        method: 'POST',
        headers: {
          apikey: PUB_KEY,
          Authorization: 'Bearer ' + jwt,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=representation'
        },
        body: JSON.stringify(payload)
      }).then(function (r) {
        return r.json().catch(function () { return []; }).then(function (rows) {
          var ok = r.ok && Array.isArray(rows) && rows.length > 0;
          if (ok) {
            var saved = rows[0];
            authorMode.lastDbStamp = [saved.updated_at, saved.active, saved.running, saved.rpm_min, saved.rpm_max, saved.v_max, saved.pwr_auto, saved.pwr_min, saved.pwr_max, saved.interval_ms].join('|');
            setAuthorSyncBadge(saved.active ? 'Tersinkron ke semua role ✓' : 'Mode ESP32 asli aktif ✓', false);
          } else {
            setAuthorSyncBadge('Gagal sinkron ke server (' + r.status + ')', true);
          }
          return ok;
        });
      }).catch(function () {
        setAuthorSyncBadge('Gagal sinkron (jaringan)', true);
        return false;
      }).finally(function () {
        authorMode.savePending = false;
      });
    });
  }

  function syncAuthorUi() {
    if (isAuthor()) {
      var st = $('auModeState');
      var trig = $('kdAuthorTrigger');
      if (st) {
        st.classList.remove('is-live', 'is-stopped');
        if (authorMode.active && authorMode.running) {
          st.textContent = 'MODE AUTHOR AKTIF';
          st.classList.add('is-live');
        } else if (authorMode.active && !authorMode.running) {
          st.textContent = 'MODE AUTHOR DIHENTIKAN';
          st.classList.add('is-stopped');
        } else {
          st.textContent = 'MODE ESP32 ASLI';
        }
      }
      if (trig) trig.classList.toggle('is-active', authorMode.active && authorMode.running);
    }
    updateExecutiveHeaderLine();
  }

  function fmtSecMmSs(sec) {
    var s = Math.max(0, Math.ceil(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  function clearAuthorTimers() {
    if (authorMode.tickHandle) { clearInterval(authorMode.tickHandle); authorMode.tickHandle = null; }
    if (authorMode.cdHandle) { clearInterval(authorMode.cdHandle); authorMode.cdHandle = null; }
  }

  function stepSharedAuthorTick() {
    if (!run || !isPrivileged() || !authorMode.active || !authorMode.running) return;
    if (authorMode.timerEndsAt && Date.now() >= authorMode.timerEndsAt) {
      if (isAuthor()) stopAuthorEngine(true);
      else {
        clearAuthorTimers();
        authorMode.running = false;
        liveData.debit = 0; liveData.vbat = 0; liveData.rpmShaft = 0; liveData.rpmGen = 0;
        liveData.daya = 0; liveData.bessSoc = 0; liveData.online = false;
        renderTelemetry(false);
      }
      return;
    }
    var slot = Math.floor(Date.now() / Math.max(300, authorMode.intervalMs));
    if (slot === authorMode.lastSlot) return;
    authorMode.lastSlot = slot;

    var sample = computeAuthorSampleAtSlot(slot, authorMode);
    liveData.debit = sample.debit;
    liveData.vbat = sample.vbat;
    liveData.rpmShaft = sample.rpmShaft;
    liveData.rpmGen = sample.rpmGen;
    liveData.daya = sample.daya;
    liveData.bessSoc = sample.bessSoc;
    liveData.opS = (liveData.opS || 0) + (authorMode.intervalMs / 1000);
    liveData.ts = Date.now();
    liveData.hasData = true;
    liveData.online = true;

    rep5LiveSamples.push({
      debit: sample.debit,
      vbat: sample.vbat,
      rpm_shaft: sample.rpmShaft,
      rpm_gen: sample.rpmGen,
      out_peak_w: sample.daya,
      op_s: Math.round(liveData.opS)
    });

    if (isAuthor() && $('auLiveTxt')) {
      $('auLiveTxt').textContent =
        'Poros ' + sample.rpmShaft + ' RPM · Gen ' + sample.rpmGen + ' RPM · Q ' + sample.debit.toFixed(2) +
        ' L/s · V ' + sample.vbat.toFixed(2) + ' V · P ' + sample.daya.toFixed(2) + ' W';
    }
    renderTelemetry(true);
  }

  function ensureSharedAuthorTickLoop() {
    if (authorMode.tickHandle) { clearInterval(authorMode.tickHandle); authorMode.tickHandle = null; }
    if (!authorMode.active || !authorMode.running) return;
    authorMode.lastSlot = -1;
    stepSharedAuthorTick();
    authorMode.tickHandle = setInterval(stepSharedAuthorTick, Math.max(300, Math.min(authorMode.intervalMs, 500)));
  }

  function ensureAuthorCountdownUi() {
    if (authorMode.cdHandle) { clearInterval(authorMode.cdHandle); authorMode.cdHandle = null; }
    if (!isAuthor() || !authorMode.active || !authorMode.running) return;
    if (authorMode.timerEndsAt > 0) {
      var updateCd = function () {
        var leftSec = (authorMode.timerEndsAt - Date.now()) / 1000;
        if (leftSec <= 0) { stopAuthorEngine(true); return; }
        if ($('auCountdown')) $('auCountdown').textContent = 'Sisa: ' + fmtSecMmSs(leftSec);
      };
      updateCd();
      authorMode.cdHandle = setInterval(updateCd, 250);
    } else if ($('auCountdown')) {
      $('auCountdown').textContent = 'Sisa: ∞';
    }
  }

  function syncAuthorOverrideFromDb(populateInputs) {
    if (authorMode.savePending || (!populateInputs && Date.now() < authorMode.graceUntil)) {
      return Promise.resolve(authorMode.active);
    }
    var url = SUPA_URL + '/rest/v1/author_override?id=eq.main&select=active,running,rpm_min,rpm_max,v_max,pwr_auto,pwr_min,pwr_max,interval_ms,timer_ends_at,updated_at&limit=1';
    return fetch(url, { headers: { apikey: PUB_KEY, Accept: 'application/json' }, cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        if (authorMode.savePending || (!populateInputs && Date.now() < authorMode.graceUntil)) {
          return authorMode.active;
        }
        if (!Array.isArray(rows) || !rows.length) return authorMode.active;
        var row = rows[0];
        var stamp = [row.updated_at, row.active, row.running, row.rpm_min, row.rpm_max, row.v_max, row.pwr_auto, row.pwr_min, row.pwr_max, row.interval_ms].join('|');
        var endsAt = row.timer_ends_at ? Date.parse(row.timer_ends_at) : 0;
        var expired = endsAt > 0 && Date.now() >= endsAt;
        var nextActive = !!row.active;
        var nextRunning = nextActive && !!row.running && !expired;

        var changed = (stamp !== authorMode.lastDbStamp) || (nextActive !== authorMode.active) || (nextRunning !== authorMode.running);
        authorMode.lastDbStamp = stamp;
        authorMode.rpmMin = clampNum(row.rpm_min, 10, 600, 157);
        authorMode.rpmMax = Math.max(authorMode.rpmMin + 5, clampNum(row.rpm_max, 20, 800, 300));
        authorMode.vMax = clampNum(row.v_max, 0.5, 24.0, 2.0);
        authorMode.pwrAuto = row.pwr_auto !== false;
        authorMode.pwrMin = clampNum(row.pwr_min, 0, 500, 0.60);
        authorMode.pwrMax = Math.max(authorMode.pwrMin + 0.05, clampNum(row.pwr_max, 0.05, 500, 1.12));
        authorMode.intervalMs = Math.round(clampNum(row.interval_ms, 300, 5000, 1000));
        authorMode.timerEndsAt = nextRunning ? endsAt : 0;

        if (populateInputs && isAuthor()) {
          if ($('auRpmMin')) $('auRpmMin').value = String(authorMode.rpmMin);
          if ($('auRpmMax')) $('auRpmMax').value = String(authorMode.rpmMax);
          if ($('auVMax')) $('auVMax').value = authorMode.vMax.toFixed(2);
          if ($('auPwrMin')) $('auPwrMin').value = authorMode.pwrMin.toFixed(2);
          if ($('auPwrMax')) $('auPwrMax').value = authorMode.pwrMax.toFixed(2);
          if ($('auInterval')) $('auInterval').value = (authorMode.intervalMs / 1000).toFixed(1);
          syncPwrModeButtons();
          updateAuthorMathPreview();
        }

        if (nextActive && nextRunning) {
          var wasRunning = authorMode.active && authorMode.running;
          authorMode.active = true;
          authorMode.running = true;
          if (!wasRunning || changed || !authorMode.tickHandle) {
            if (!wasRunning) {
              K.forEach(function (k) { hist[k] = []; });
              peakStats.debit = 0; peakStats.rpmGen = 0; peakStats.daya = 0;
            }
            ensureSharedAuthorTickLoop();
            ensureAuthorCountdownUi();
            syncAuthorUi();
          }
          return true;
        }

        if (nextActive && !nextRunning) {
          authorMode.active = true;
          authorMode.running = false;
          clearAuthorTimers();
          if (changed || liveData.online) {
            liveData.debit = 0; liveData.vbat = 0; liveData.rpmShaft = 0; liveData.rpmGen = 0;
            liveData.daya = 0; liveData.bessSoc = 0; liveData.online = false;
            renderTelemetry(false);
            if (isAuthor() && expired) {
              saveAuthorOverrideToDb({ active: true, running: false, timer_ends_at: null });
              if ($('auCountdown')) $('auCountdown').textContent = 'Waktu Habis (Stop)';
              if ($('auLiveTxt')) $('auLiveTxt').textContent = 'Otomatis berhenti — timer selesai.';
            }
            syncAuthorUi();
          }
          return true;
        }

        // Not active -> real ESP32 mode
        if (authorMode.active) {
          authorMode.active = false;
          authorMode.running = false;
          authorMode.timerEndsAt = 0;
          clearAuthorTimers();
          K.forEach(function (k) { hist[k] = []; });
          espHistoryLoaded = false;
          syncAuthorUi();
        }
        return false;
      })
      .catch(function () { return authorMode.active; });
  }

  function startAuthorEngine() {
    if (!isAuthor()) return;
    readAuthorInputs();
    updateAuthorMathPreview();
    clearAuthorTimers();
    authorMode.active = true;
    authorMode.running = true;
    run = true;
    if ($('dpause')) $('dpause').textContent = 'Jeda';

    K.forEach(function (k) { hist[k] = []; });
    peakStats.debit = 0; peakStats.rpmGen = 0; peakStats.daya = 0;

    authorMode.timerEndsAt = authorMode.timerTotalSec > 0
      ? (Date.now() + authorMode.timerTotalSec * 1000)
      : 0;

    saveAuthorOverrideToDb({
      active: true,
      running: true,
      rpm_min: authorMode.rpmMin,
      rpm_max: authorMode.rpmMax,
      v_max: authorMode.vMax,
      pwr_auto: authorMode.pwrAuto,
      pwr_min: authorMode.pwrMin,
      pwr_max: authorMode.pwrMax,
      interval_ms: authorMode.intervalMs,
      timer_ends_at: authorMode.timerEndsAt ? new Date(authorMode.timerEndsAt).toISOString() : null
    });

    logEvt('Mode Author aktif (RPM ' + Math.round(authorMode.rpmMin) + '–' + Math.round(authorMode.rpmMax) + ', V maks ' + authorMode.vMax.toFixed(2) + ' V)', 'o');
    pushClockEvent('sensor', 'Mode Author aktif · Rekayasa matematis berjalan', 'Author', 'is-live', Date.now());
    syncAuthorUi();
    ensureSharedAuthorTickLoop();
    ensureAuthorCountdownUi();
  }

  function stopAuthorEngine(byTimer) {
    if (!isAuthor()) return;
    clearAuthorTimers();
    authorMode.running = false;
    authorMode.timerEndsAt = 0;
    if (authorMode.active) {
      saveAuthorOverrideToDb({ active: true, running: false, timer_ends_at: null });
      liveData.debit = 0; liveData.vbat = 0; liveData.rpmShaft = 0; liveData.rpmGen = 0;
      liveData.daya = 0; liveData.bessSoc = 0; liveData.online = false;
      renderTelemetry(false);
    }
    if ($('auCountdown')) $('auCountdown').textContent = byTimer ? 'Waktu Habis (Stop)' : 'Sisa: --:--';
    if ($('auLiveTxt')) $('auLiveTxt').textContent = byTimer ? 'Otomatis berhenti — timer selesai.' : 'Dihentikan sementara (parameter = 0).';
    if (byTimer) logEvt('Mode Author otomatis berhenti (timer selesai)', 'w');
    else if (authorMode.active) logEvt('Mode Author dihentikan oleh Author', 'w');
    syncAuthorUi();
  }

  function disableAuthorMode(silent) {
    if (!isAuthor()) return;
    clearAuthorTimers();
    var wasActive = authorMode.active;
    authorMode.active = false;
    authorMode.running = false;
    authorMode.timerEndsAt = 0;
    saveAuthorOverrideToDb({ active: false, running: false, pwr_auto: false, pwr_min: 0.60, pwr_max: 1.12, timer_ends_at: null });
    if ($('kdAuthorModal')) $('kdAuthorModal').hidden = true;
    if ($('auCountdown')) $('auCountdown').textContent = 'Sisa: --:--';
    if ($('auLiveTxt')) $('auLiveTxt').textContent = 'Mode Author nonaktif · Menggunakan sensor ESP32 asli.';
    syncAuthorUi();
    if (!silent && isPrivileged()) {
      K.forEach(function (k) { hist[k] = []; });
      espHistoryLoaded = false;
      liveData = { debit: 0, vbat: 0, rpmShaft: 0, rpmGen: 0, daya: 0, bessSoc: 0, opS: 0, ts: 0, hasData: false, online: false };
      renderTelemetry(false);
      if (wasActive) {
        logEvt('Mode Author dimatikan · Kembali ke pembacaan sensor ESP32 asli', 'o');
        pushClockEvent('sensor', 'Kembali ke mode ESP32 asli', 'ESP32', '', Date.now());
      }
      loadEspHistory().then(function () { pollEspLive(); });
    }
  }

  function openAuthorModal() {
    if (!isAuthor()) return;
    var ov = $('kdAuthorModal');
    if (!ov) return;
    syncAuthorOverrideFromDb(true).then(function () {
      updateAuthorMathPreview();
      syncAuthorUi();
    });
    ov.hidden = false;
  }

  function closeAuthorModal() {
    var ov = $('kdAuthorModal');
    if (ov) ov.hidden = true;
  }

  if ($('kdAuthorTrigger')) $('kdAuthorTrigger').addEventListener('click', openAuthorModal);
  if ($('auCloseBtn')) $('auCloseBtn').addEventListener('click', closeAuthorModal);
  if ($('kdAuthorModal')) {
    $('kdAuthorModal').addEventListener('mousedown', function (e) { if (e.target === this) closeAuthorModal(); });
  }
  ['auRpmMin', 'auRpmMax', 'auVMax', 'auInterval', 'auTimerSec'].forEach(function (id) {
    var el = $(id);
    if (el) el.addEventListener('input', updateAuthorMathPreview);
  });
  ['auPwrMin', 'auPwrMax'].forEach(function (id) {
    var el = $(id);
    if (el) el.addEventListener('input', function () {
      authorMode.pwrAuto = false;
      updateAuthorMathPreview();
    });
  });
  if ($('auPwrModeGroup')) {
    $('auPwrModeGroup').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-au-pmode]');
      if (!b) return;
      authorMode.pwrAuto = b.getAttribute('data-au-pmode') === 'auto';
      updateAuthorMathPreview();
    });
  }
  if ($('auTimerPresets')) {
    $('auTimerPresets').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-au-sec]');
      if (!b) return;
      var sec = Number(b.getAttribute('data-au-sec')) || 0;
      if ($('auTimerSec')) $('auTimerSec').value = String(sec);
      this.querySelectorAll('button[data-au-sec]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
    });
  }
  if ($('auStartBtn')) $('auStartBtn').addEventListener('click', startAuthorEngine);
  if ($('auStopBtn')) $('auStopBtn').addEventListener('click', function () { stopAuthorEngine(false); });
  if ($('auEspBtn')) $('auEspBtn').addEventListener('click', function () { disableAuthorMode(false); });

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a') && isAuthor() && location.hash === '#dashboard') {
      e.preventDefault();
      var ov = $('kdAuthorModal');
      if (ov && ov.hidden) openAuthorModal();
      else closeAuthorModal();
    } else if (e.key === 'Escape' && $('kdAuthorModal') && !$('kdAuthorModal').hidden) {
      closeAuthorModal();
    }
  });

  function syncDashboardRoute() {
    var isDashHash = location.hash === '#dashboard';
    var priv = isPrivileged();
    if (isDashHash) {
      locked.hidden = priv;
      dashEl.hidden = !priv;
      B.classList.toggle('is-dash', priv);
      if (priv) {
        initDash();
        renderTelemetry(false);
        requestAnimationFrame(placeLens);
      }
    } else {
      B.classList.remove('is-dash');
      closeAuthorModal();
      if (timer) { clearInterval(timer); timer = null; }
      if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
      if (authorMode.syncHandle) { clearInterval(authorMode.syncHandle); authorMode.syncHandle = null; }
      clearAuthorTimers();
    }
  }

  window.addEventListener('hashchange', syncDashboardRoute);
  window.addEventListener('vx:authchange', syncDashboardRoute);
  syncDashboardRoute();
})();
