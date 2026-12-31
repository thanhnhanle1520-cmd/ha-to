/* ============================================================================
 * store.js — đăng nhập Google, lưu dữ liệu lên Drive, bộ nhớ đệm IndexedDB, và cầu nối google.script.run
 * (nhờ cầu nối này toàn bộ giao diện cũ chạy nguyên không sửa).
 * Chế độ thử không cần Google: mở trang với ?local=1 (dữ liệu chỉ nằm trong trình duyệt này).
 * ========================================================================== */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search), LOCAL = Q.get('local') === '1';
  var T0 = (window.performance && performance.now) ? performance.now() : 0, PERF = { ready: 0, from: '', syncs: [] };     // đo tốc độ thật trên máy người dùng
  var SCOPE = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email';
  /* Bản thử (đường dẫn có chữ "test", vd /ha-to-test/): bộ nhớ trình duyệt + thư mục Drive riêng — không bao giờ chạm dữ liệu thật */
  function nsOf(path) { return /(^|\/)[^\/]*test[^\/]*\//i.test(String(path || '')) ? '_test' : ''; }
  var NS = nsOf(location.pathname); window.__hatoNS = NS; window.__hatoNsOf = nsOf;
  var ROOT_NAME = NS ? 'HA TO TEST' : 'HA TO', DATA_NAME = 'data', BACKUP_NAME = 'Sao lưu', DBN = (LOCAL ? 'hato_local' : 'hato_app') + NS;
  var CLIENT_ID = (window.HATO_CLIENT_ID || '') || localStorage.getItem('hato_client_id') || '';
  /* bản 165: NHẬT KÝ TỐC ĐỘ — ghi trên máy này (localStorage) những lúc app chậm khi dùng thật: thao tác / mở trang chậm, đứng màn hình,
     bấm/gõ phản hồi chậm, đồng bộ Drive, vẽ lại trang do dữ liệu mới, gia hạn đăng nhập. Giữ 400 dòng gần nhất. Xem ở Cấu hình → Nhật ký tốc độ. */
  var SPD_KEY = 'hato_speed' + NS, SPD_MAX = 400, spd = null, spdT = null, spdLast = '', netN = 0;
  function spdLoad() { if (spd) return spd; try { spd = JSON.parse(localStorage.getItem(SPD_KEY) || '[]'); if (!Array.isArray(spd)) spd = []; } catch (e) { console.warn('[HATO] Nhật ký tốc độ hỏng, bắt đầu lại:', e); spd = []; } return spd; }
  function spdPage() { return String(location.hash || '#/').replace(/[?&].*$/, '').replace(/\/[A-Za-z]{1,4}[0-9a-f]{6,}\b/g, '/…'); }      // bỏ mã bản ghi: chỉ giữ loại trang
  function spdSave() { clearTimeout(spdT); spdT = setTimeout(function () { try { localStorage.setItem(SPD_KEY, JSON.stringify(spd.slice(-SPD_MAX))); } catch (e) { console.warn('[HATO] Không ghi được Nhật ký tốc độ (bộ nhớ trình duyệt đầy?):', e); } }, 1500); }
  function hatoSpeed(k, ms, m) { var a = spdLoad(); a.push({ t: Date.now(), k: k, ms: Math.round(ms || 0), p: spdPage(), m: String(m || '').slice(0, 200) }); if (a.length > SPD_MAX + 50) spd = a.slice(-SPD_MAX); spdSave(); }
  window.hatoSpeed = hatoSpeed;
  window.hatoSpeedLast = function (x) { spdLast = String(x || ''); };      // thao tác vừa làm (để biết đứng màn hình lúc nào)
  window.hatoSpeedList = function () { return spdLoad().slice(); };
  /* bản 178: lúc hộp in của trình duyệt đang mở, trang dừng chờ (print() chặn) — không tính là "đứng màn hình" / "bấm chậm" */
  var PRINTS = [];
  function inPrint(e) { var a = e.startTime, b = e.startTime + e.duration; return PRINTS.some(function (r) { return a < r[1] + 200 && b > r[0] - 200; }); }
  window.hatoPrint = function (w) {
    var r = [performance.now(), 0], done = function () { r[1] = Math.max(r[1], performance.now()); };
    PRINTS.push(r); if (PRINTS.length > 20) PRINTS.shift();
    try { w.addEventListener('afterprint', done, { once: true }); } catch (e) { console.warn('[HATO] Không theo dõi được lúc đóng hộp in:', e.message); }
    w.focus(); try { w.print(); } finally { done(); if (r[1] - r[0] >= 1000) hatoSpeed('in', r[1] - r[0], 'Hộp in mở (thời gian anh chọn máy in/lưu PDF, không tính là đứng)'); }
  };
  window.hatoSpeedClear = function () { spd = []; clearTimeout(spdT); try { localStorage.removeItem(SPD_KEY); } catch (e) { console.warn('[HATO] Không xóa được Nhật ký tốc độ:', e); } };
  if (window.PerformanceObserver) {
    try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { if (e.duration >= 200 && !inPrint(e)) hatoSpeed('dung', e.duration, spdLast ? 'sau: ' + spdLast : ''); }); }).observe({ type: 'longtask', buffered: true }); } catch (e) { console.warn('[HATO] Trình duyệt không đo được lúc đứng màn hình:', e.message); }
    try { new PerformanceObserver(function (l) { l.getEntries().forEach(function (e) { if (e.duration < 300 || inPrint(e) || !/^(click|pointerdown|pointerup|keydown|keyup|input|change|mousedown)$/.test(e.name)) return; var t = e.target, lb = t ? (t.getAttribute && (t.getAttribute('aria-label') || t.getAttribute('title')) || String(t.textContent || '').trim().slice(0, 40) || t.tagName) : ''; hatoSpeed('bam', e.duration, e.name + (lb ? ' · ' + lb : '')); }); }).observe({ type: 'event', durationThreshold: 104, buffered: true }); } catch (e) { console.warn('[HATO] Trình duyệt không đo được độ trễ khi bấm/gõ:', e.message); }
  }
  var env = GasShim.create({ email: localStorage.getItem('hato_email') || '' }), wb = env.wb;
  Object.keys(env.globals).forEach(function (k) { window[k] = env.globals[k]; });

  /* ---------- tiện ích ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, attrs, kids) { var e = document.createElement(tag); Object.keys(attrs || {}).forEach(function (k) { if (k === 'style') e.style.cssText = attrs[k]; else if (k.slice(0, 2) === 'on') e[k] = attrs[k]; else e.setAttribute(k, attrs[k]); }); [].concat(kids || []).forEach(function (c) { e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }); return e; }
  function clone(x) { return x === undefined ? x : JSON.parse(JSON.stringify(x)); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* DRIVE_CALL_BEGIN — bản 43: mỗi lần gọi Google Drive có giới hạn thời gian và số lần thử lại (quy tắc 7).
     Lỗi đổi sang câu tiếng Việt cho người dùng; chi tiết gốc (e.detail) để ghi Nhật ký đồng bộ.
     POST (tạo tệp / thư mục mới) không thử lại khi mất mạng / quá giờ vì có thể Drive đã tạo xong → tránh tạo trùng. */
  var DRIVE_CFG = { timeout: 30000, bigTimeout: 120000, tries: 3, wait: [1500, 4000] };
  function driveErr(status, body) {
    var b = String(body || ''), m;
    if (status === 0) m = 'Không kết nối được Google Drive (mất mạng hoặc mạng quá chậm). App sẽ tự thử lại.';
    else if (status === 401) m = 'Phiên đăng nhập Google đã hết hạn, bấm Đăng nhập lại.';
    else if (status === 429 || (status === 403 && /rateLimit|quota/i.test(b))) m = 'Google Drive đang giới hạn số lần gọi. App sẽ tự thử lại sau ít phút.';
    else if (status === 403) m = 'Tài khoản Google này không có quyền với tệp trên Drive.';
    else if (status === 404) m = 'Không tìm thấy tệp trên Google Drive (có thể đã bị xóa hoặc bỏ vào thùng rác).';
    else if (status >= 500) m = 'Google Drive đang lỗi tạm thời (mã ' + status + '). App sẽ tự thử lại.';
    else m = 'Google Drive từ chối yêu cầu (mã ' + status + ').';
    var e = new Error(m); e.status = status; e.detail = ('Drive ' + status + ': ' + b).slice(0, 300); e.vi = true; return e;
  }
  function driveRetryable(e, method) {
    var s = e.status, b = e.detail || '';
    if (s === 429 || s === 503 || (s === 403 && /rateLimit/i.test(b))) return true;      // Drive chưa xử lý yêu cầu → thử lại an toàn
    if (method === 'POST') return false;
    return s === 0 || s >= 500;
  }
  /* Gọi fetch có giới hạn thời gian. o.read(r): đọc thân (json/text…) trong cùng giới hạn. o.ok(r): trạng thái nào coi là được (mặc định r.ok). */
  function timedFetch(fetchFn, url, opts, o) {
    if (typeof netN === 'number') netN++;      // bản 165: đếm lượt gọi Drive cho Nhật ký tốc độ (đoạn này còn được test drive43 chạy riêng)
    o = o || {}; var lim = o.timeout || DRIVE_CFG.timeout, ac = typeof AbortController !== 'undefined' ? new AbortController() : null, timer;
    var limit = new Promise(function (_, rej) { timer = setTimeout(function () { if (ac) ac.abort(); rej(driveErr(0, 'quá ' + Math.max(1, Math.round(lim / 1000)) + ' giây không trả lời')); }, lim); });
    var go = Promise.resolve().then(function () { return fetchFn(url, Object.assign({}, opts || {}, ac ? { signal: ac.signal } : {})); }).then(function (r) {
      if (o.ok ? o.ok(r) : r.ok) return o.read ? o.read(r) : r;
      return r.text().then(function (t) { throw driveErr(r.status, t); }, function () { throw driveErr(r.status, ''); });
    }, function (e) { if (e && e.vi) throw e; throw driveErr(0, String((e && e.message) || e)); });
    return Promise.race([go, limit]).then(function (v) { clearTimeout(timer); return v; }, function (e) { clearTimeout(timer); if (e && !e.vi) e = driveErr(0, String(e.message || e)); throw e; });
  }
  function driveCall(fetchFn, url, opts, o) {
    o = o || {}; var method = String((opts && opts.method) || 'GET').toUpperCase(), tries = o.tries || DRIVE_CFG.tries, wait = o.wait || DRIVE_CFG.wait, nap = o.sleep || sleep;
    function attempt(i) {
      return timedFetch(fetchFn, url, opts, o).catch(function (e) {
        if (i + 1 >= tries || !driveRetryable(e, method)) throw e;
        if (o.onRetry) o.onRetry(e, i + 1);
        return nap(wait[Math.min(i, wait.length - 1)]).then(function () { return attempt(i + 1); });
      });
    }
    return attempt(0);
  }
  window.__hatoDriveCall = driveCall; window.__hatoDriveErr = driveErr;
  /* DRIVE_CALL_END */

  /* ---------- IndexedDB: bản sao dữ liệu trong máy (mở app tức thì, dùng được khi mất mạng) ---------- */
  var IDB = (function () {
    var dbp = null;
    function open() { if (dbp) return dbp; dbp = new Promise(function (res, rej) { var r = indexedDB.open(DBN, 1); r.onupgradeneeded = function () { r.result.createObjectStore('kv'); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); return dbp; }
    function tx(mode, fn) { return open().then(function (db) { return new Promise(function (res, rej) { var t = db.transaction('kv', mode), s = t.objectStore('kv'), out = fn(s); t.oncomplete = function () { res(out && out.result !== undefined ? out.result : undefined); }; t.onerror = function () { rej(t.error); }; }); }); }
    return {
      get: function (k) { return tx('readonly', function (s) { return s.get(k); }); },
      set: function (k, v) { return tx('readwrite', function (s) { s.put(v, k); }); },
      del: function (k) { return tx('readwrite', function (s) { s.delete(k); }); }
    };
  })();

  /* ---------- Trạng thái đồng bộ ---------- */
  var meta = { email: '', versions: {}, dirty: {}, lastBackup: 0, lastSync: 0, log: [] };     // versions[name] = { id, version }
  /* Nhật ký đồng bộ: 40 sự kiện gần nhất (kéo về, gửi lên, gộp, lỗi, sao lưu, khôi phục) — xem trong menu "Dữ liệu và đồng bộ" */
  function logEv(kind, text) { meta.log = (meta.log || []).concat([{ t: Date.now(), k: kind, m: String(text || '').slice(0, 300) }]).slice(-40); }
  var state = { phase: 'init', msg: '', needLogin: false, conflict: false }, chip;
  function setState(patch) { Object.assign(state, patch); drawChip(); }
  function drawChip() {
    /* Trạng thái đồng bộ: biểu tượng nhỏ trên thanh tiêu đề (chấm màu + chữ ngắn), câu đầy đủ ở dòng gợi ý khi rê chuột */
    var bar = document.getElementById('bar');
    if (!chip) { chip = el('div', { id: 'hato-sync', role: 'status', style: 'position:fixed;left:50%;transform:translateX(-50%);bottom:10px;z-index:9999;font:13px system-ui,sans-serif;background:#fff;border:1px solid #d1d5db;border-radius:999px;padding:6px 12px;box-shadow:0 2px 10px rgba(0,0,0,.12);display:flex;gap:8px;align-items:center' }); document.body.appendChild(chip); }
    if (bar && chip.parentNode !== bar) { bar.appendChild(chip); chip.className = 'inbar'; }
    chip.innerHTML = '';
    var nd = Object.keys(meta.dirty).length, txt, full, col = '#16a34a';
    var qn = confPending().length;
    if (qn) { txt = 'Chọn bản báo giá'; full = qn + ' báo giá đã sửa ở hai máy, cần chọn bản để giữ'; col = '#d97706'; }
    else if (state.bad && state.bad.length) { txt = 'Tệp lỗi trên Drive'; full = 'Bỏ qua tệp lỗi trên Drive: ' + state.bad.join(', ') + ' — đang giữ dữ liệu máy này. Bấm để xử lý.'; col = '#dc2626'; }
    else if (state.note) { txt = 'Đã gộp thay đổi'; full = state.note; col = '#2563eb'; }
    else if (state.needLogin) { txt = 'Chưa đồng bộ'; full = 'Chưa đồng bộ — cần đăng nhập Google' + (nd ? ' (' + nd + ' bảng chỉ mới lưu trên máy)' : ''); col = '#d97706'; }
    else if (state.phase === 'syncing') { txt = 'Đang đồng bộ…'; full = 'Đang đồng bộ với Google Drive'; col = '#2563eb'; }
    else if (!LOCAL && !navigator.onLine) { txt = 'Mất mạng' + (nd ? ' · ' + nd + ' chờ gửi' : ''); full = 'Mất mạng — ' + (nd ? nd + ' bảng đã lưu trên máy, sẽ gửi khi có mạng' : 'đang dùng dữ liệu trên máy'); col = '#d97706'; }
    else if (state.err && nd) { txt = 'Chưa gửi được'; full = 'Chưa gửi được lên Drive (' + nd + ' bảng lưu trên máy) — bấm để xem'; col = '#dc2626'; }
    else if (nd) { txt = 'Chờ gửi · ' + nd; full = 'Đã lưu trên máy · ' + nd + ' bảng chờ gửi lên Drive'; col = '#d97706'; }
    else if (LOCAL) { txt = 'Chế độ thử'; full = 'Chế độ thử (chỉ lưu trong trình duyệt)'; col = '#7c3aed'; }
    else { txt = 'Đã lưu'; full = 'Đã lưu lên Google Drive'; }
    chip.style.color = '#374151';
    chip.appendChild(el('span', { class: 'dot', style: 'background:' + col + ';width:8px;height:8px;border-radius:50%;display:inline-block' }));
    chip.appendChild(el('span', { class: 'tx' }, txt));
    if (state.needLogin) chip.appendChild(el('button', { style: 'border:0;background:#0b5ca8;color:#fff;border-radius:6px;padding:2px 9px;cursor:pointer', onclick: function () { signIn(true).then(function () { return syncNow(); }); } }, 'Đăng nhập'));
    if (qn) chip.appendChild(el('button', { id: 'btnQConf', style: 'border:0;background:#0b5ca8;color:#fff;border-radius:6px;padding:2px 9px;cursor:pointer', onclick: function () { askConf(true); } }, 'Chọn'));
    chip.title = full + (state.msg && state.msg !== full ? '\n' + state.msg : '') + '\nBấm để mở menu Dữ liệu và đồng bộ'; chip.setAttribute('aria-label', full); chip.style.cursor = 'pointer';
    chip.onclick = function (e) { if (e.target.tagName !== 'BUTTON' && window.HatoMigrate) HatoMigrate.openMenu(); };
  }

  /* ---------- Ổ đĩa: Google Drive thật hoặc giả lập trong trình duyệt (?local=1) ---------- */
  var token = { v: '', exp: 0 }, tokenClient = null;
  function loadGsi() { return new Promise(function (res, rej) { if (window.google && google.accounts && google.accounts.oauth2) return res(); var s = el('script', { src: 'https://accounts.google.com/gsi/client' }); s.onload = function () { res(); }; s.onerror = function () { rej(new Error('Không tải được thư viện đăng nhập Google (kiểm tra mạng).')); }; document.head.appendChild(s); }); }
  function signIn(interactive) {
    if (LOCAL) { token = { v: 'local', exp: Date.now() + 3e9 }; if (!env.email) { env.email = meta.email = 'local@hato'; } return Promise.resolve(env.email); }
    if (token.v && token.exp - 60000 > Date.now() && meta.email) return Promise.resolve(meta.email);
    if (!CLIENT_ID) return Promise.reject(new Error('Chưa có Client ID Google.'));
    return new Promise(function (res, rej) {
      if (!(token.v && token.exp - 60000 > Date.now())) {                       // dùng token đã lưu sau lần đăng nhập chuyển trang
        try { var st = JSON.parse(localStorage.getItem('hato_token') || 'null'); if (st && st.v && st.exp - 60000 > Date.now()) token = st; } catch (e) { }
      }
      if (token.v && token.exp - 60000 > Date.now()) return res();
      if (!interactive) return rej(new Error('Cần đăng nhập Google.'));
      if (gsiReady() && (meta.email || localStorage.getItem('hato_email'))) return silentToken().then(res, function () { redirectLogin(); });     // bản 59: đã từng đăng nhập → xin vé mới bằng cửa sổ Google tự đóng, không tải lại trang
      redirectLogin();
    }).then(function () {
      return timedFetch(fetch.bind(window), 'https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + token.v } }, { read: function (r) { return r.json(); } }).then(function (u) {
        if (!u.email) throw new Error('Không lấy được email Google.');
        meta.email = u.email; env.email = u.email; localStorage.setItem('hato_email', u.email); setState({ needLogin: false }); return u.email;
      });
    });
  }
  function redirectLogin() {
      var rs = Math.random().toString(36).slice(2) + Date.now().toString(36), hint = localStorage.getItem('hato_email') || '';
      sessionStorage.setItem('hato_state', rs); window.__redirecting = true;
      location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + ['client_id=' + encodeURIComponent(CLIENT_ID), 'redirect_uri=' + encodeURIComponent(location.origin + location.pathname), 'response_type=token', 'scope=' + encodeURIComponent(SCOPE), 'include_granted_scopes=true', 'state=' + rs, hint ? 'login_hint=' + encodeURIComponent(hint) : 'prompt=select_account'].join('&');
  }
  /* Bản 59: giữ đăng nhập. Vé Google (kiểu không có máy chủ) chỉ dùng được 1 giờ. Còn dưới 10 phút (hoặc đã hết) thì ở lần bấm chuột kế tiếp
     xin vé mới bằng cửa sổ Google tự đóng (prompt rỗng: không hỏi gì nếu trình duyệt còn đăng nhập Google), không tải lại trang.
     Phải gọi ngay trong lúc bấm (trình duyệt chặn cửa sổ mở sau) → thư viện GSI tải sẵn khi mở app. Thất bại: ghi nhật ký, 1 phút sau mới thử lại.
     Bản 179: có lúc Google trả lại vé cũ chỉ còn vài phút (24/12: còn 6 phút) → vé ngắn (short) dùng tới khi còn dưới 1 phút mới xin vé khác,
     và hai lần mở cửa sổ cách nhau ít nhất 1 phút dù lần trước thành công; trước đây mỗi lần bấm lại mở cửa sổ Google. */
  var RENEW_BEFORE = 10 * 60000, RENEW_WAIT = 60000, TOKEN_MIN = 60000, renewing = null, renewFailAt = 0, renewOkAt = 0;
  function gsiReady() { return !!(window.google && google.accounts && google.accounts.oauth2 && google.accounts.oauth2.initTokenClient); }
  function newToken(v, sec) {           // vé vừa nhận từ Google: ghi nhớ trong máy
    var ms = (+sec || 3600) * 1000; token = { v: v, exp: Date.now() + ms, short: ms <= RENEW_BEFORE };
    try { localStorage.setItem('hato_token', JSON.stringify(token)); } catch (e) { console.warn('[HATO] Không lưu được vé đăng nhập vào máy:', e); }
  }
  function tokenLeft() { return token.v ? token.exp - Date.now() : 0; }
  function silentToken() {
    if (renewing) return renewing;
    if (!gsiReady()) return Promise.reject(new Error('Chưa tải được thư viện đăng nhập Google.'));
    var tA = Date.now();
    renewing = new Promise(function (res, rej) {
      var hint = meta.email || localStorage.getItem('hato_email') || '';
      var tc = google.accounts.oauth2.initTokenClient({ client_id: CLIENT_ID, scope: SCOPE, prompt: '', login_hint: hint, hint: hint,
        callback: function (r) {
          if (!r || !r.access_token) return rej(new Error('Google không cấp vé đăng nhập mới' + (r && r.error ? ' (' + r.error + ')' : '') + '.'));
          newToken(r.access_token, r.expires_in); res();
        },
        error_callback: function (e) { rej(new Error('Không mở được cửa sổ đăng nhập Google' + (e && e.type ? ' (' + e.type + ')' : '') + '.')); } });
      tc.requestAccessToken({ prompt: '', login_hint: hint });
    }).then(function () { renewing = null; renewFailAt = 0; renewOkAt = Date.now(); logEv('auth', 'Đã gia hạn đăng nhập Google'); hatoSpeed('dangnhap', Date.now() - tA, 'Gia hạn đăng nhập Google (cửa sổ Google tự mở rồi đóng)'); setState({ needLogin: false }); }, function (e) { renewing = null; renewFailAt = Date.now(); logEv('error', 'Gia hạn đăng nhập: ' + e.message); hatoSpeed('dangnhap', Date.now() - tA, 'Gia hạn đăng nhập lỗi: ' + e.message); throw e; });
    return renewing;
  }
  function renewOnGesture() {
    if ((LOCAL && !window.__hatoAuthTest) || !isReady || renewing || Date.now() - renewFailAt < RENEW_WAIT) return;
    if (!token.v) { try { var st = JSON.parse(localStorage.getItem('hato_token') || 'null'); if (st && st.v) token = st; } catch (e) { } }
    if (token.v && Date.now() - renewOkAt < RENEW_WAIT) return;                      // vừa xin được vé
    if (!state.needLogin && tokenLeft() > (token.short ? TOKEN_MIN : RENEW_BEFORE)) return;
    silentToken().then(function () { syncNow(); }, function () { });
  }
  document.addEventListener('pointerdown', renewOnGesture, true);
  document.addEventListener('keydown', renewOnGesture, true);

  var authErr = '';
  (function readAuthHash() {
    var h = location.hash || ''; if (h.indexOf('access_token=') < 0 && h.indexOf('error=') < 0) return;
    var q = {}; h.replace(/^#/, '').split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
    history.replaceState(null, '', location.pathname + location.search);
    if (q.error) { authErr = 'Google từ chối: ' + q.error; return; }
    if (q.state !== sessionStorage.getItem('hato_state')) { authErr = 'Phiên đăng nhập không khớp, hãy thử lại.'; return; }
    newToken(q.access_token, q.expires_in);
  })();

  var Drive = (function () {
    if (LOCAL) {                                     // giả lập: mỗi "file" là một khoá trong IndexedDB
      var mem = null, memP = null, ver = 0;
      function all() { return memP || (memP = IDB.get('localdrive').then(function (m) { mem = m || { files: {}, n: 0 }; return mem; })); }
      function save() { return IDB.set('localdrive', mem); }
      return {
        init: function () { return all().then(function () { return 'local'; }); },
        list: function () { return all().then(function (m) { return Promise.all(Object.keys(m.files).filter(function (k) { return k.indexOf('data/') === 0; }).map(function (k) { return sha256(m.files[k].text).then(function (h) { return { id: k, name: k.slice(5).replace(/#.*$/, ''), version: String(m.files[k].v), sha256Checksum: h }; }); })); }); },     // tên sau dấu # = tệp trùng tên (chỉ dùng trong kiểm thử)
        readText: function (id) { return all().then(function (m) { return m.files[id].text; }); },
        read: function (id) { return all().then(function (m) { return JSON.parse(m.files[id].text); }); },
        version: function (id) { return all().then(function (m) { return m.files[id] ? String(m.files[id].v) : null; }); },
        meta: function (id) { return all().then(function (m) { var f = m.files[id]; return f ? sha256(f.text).then(function (h) { return { version: String(f.v), sha: h }; }) : { version: null, sha: '' }; }); },
        write: function (name, obj, existing) { return all().then(function (m) { var id = existing || ('data/' + name), txt = JSON.stringify(obj); m.files[id] = { text: txt, v: (m.files[id] ? m.files[id].v : 0) + 1 }; return Promise.all([save(), sha256(txt)]).then(function (x) { return { id: id, version: String(m.files[id].v), sha: x[1] }; }); }); },
        upload: function (path, blob) { return all().then(function (m) { m.n++; var id = 'files/' + m.n + '/' + blob.getName(), bb = null; try { bb = new Uint8Array(blob.getBytes()).buffer; } catch (e) { } m.files[id] = { text: '(tệp thử)', bin: bb, v: 1 };      /* bản 108: giữ nội dung để xem thử */ return save().then(function () { return { id: id, url: 'https://local.invalid/' + encodeURIComponent(id) }; }); }); },
        trash: function (id) { return all().then(function (m) { if (String(id).indexOf('data/') === 0 && m.files[id]) { delete m.files[id]; return save(); } }); }, backup: function (name, obj) { return all().then(function (m) { m.files['backup/' + name] = { text: JSON.stringify(obj), v: 1, t: Date.now() }; return save(); }); }, pruneBackups: function () { return Promise.resolve(); },
        putBlob: function (segs, name, blob) { return all().then(function (m) { return blob.arrayBuffer().then(function (ab) { m.n++; var id = 'files/' + m.n + '/' + name; m.files[id] = { text: '', bin: ab, v: 1 }; return save().then(function () { return { id: id, url: 'https://local.invalid/' + encodeURIComponent(id) }; }); }); }); },
        download: function (id) { return all().then(function (m) { var f = m.files[id]; if (!f || !f.bin) throw new Error('Không tìm thấy file trên Drive (thử).'); return f.bin; }); },
        listBackups: function () { return all().then(function (m) { return Object.keys(m.files).filter(function (k) { return k.indexOf('backup/') === 0; }).map(function (k) { return { id: k, name: k.slice(7), t: m.files[k].t || 0, size: m.files[k].text.length }; }).sort(function (a, b) { return b.t - a.t; }); }); }
      };
    }
    var folderIds = {}, API = 'https://www.googleapis.com/drive/v3/', UP = 'https://www.googleapis.com/upload/drive/v3/';
    function f(url, opts, retry, o) {        // bản 43: qua driveCall (giới hạn thời gian + thử lại); hết phiên (401) → đăng nhập lại 1 lần
      return signIn(false).then(function () {
        opts = opts || {}; opts.headers = Object.assign({}, opts.headers || {}, { Authorization: 'Bearer ' + token.v });     // mã đăng nhập mới nhất (lần gọi lại sau 401 không dùng mã cũ)
        return driveCall(fetch.bind(window), url, opts, Object.assign({ onRetry: function (e, n) { logEv('retry', 'Thử lại lần ' + n + ' sau lỗi Drive: ' + e.detail); } }, o || {}));
      }).catch(function (e) {
        if (e && e.status === 401 && !retry) { token = { v: '', exp: 0 }; return f(url, opts, true, o); }
        throw e;
      });
    }
    function rd(how) { return { read: function (r) { return r[how](); } }; }
    function j(url, opts) { return f(url, opts, false, rd('json')); }
    function q(s) { return encodeURIComponent(s); }
    function esc(s) { return String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"); }
    function ensureFolder(name, parent) {
      var key = (parent || 'root') + '/' + name; if (folderIds[key]) return Promise.resolve(folderIds[key]);
      var query = "name='" + esc(name) + "' and mimeType='application/vnd.google-apps.folder' and trashed=false" + (parent ? " and '" + parent + "' in parents" : " and 'root' in parents");
      return j(API + 'files?q=' + q(query) + '&fields=files(id,name)&pageSize=5').then(function (r) {
        if (r.files && r.files.length) return r.files[0].id;
        return j(API + 'files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name, mimeType: 'application/vnd.google-apps.folder', parents: [parent || 'root'] }) }).then(function (c) { return c.id; });
      }).then(function (id) { folderIds[key] = id; return id; });
    }
    function ensurePath(segs) { return segs.reduce(function (p, s) { return p.then(function (par) { return ensureFolder(s, par); }); }, Promise.resolve(null)); }
    function multipart(meta0, blobOrText, mime, id) {
      var b = '-----hato' + Math.random().toString(36).slice(2), body = new Blob(['--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta0) + '\r\n--' + b + '\r\nContent-Type: ' + mime + '\r\n\r\n', blobOrText, '\r\n--' + b + '--']);
      return j(UP + 'files' + (id ? '/' + id : '') + '?uploadType=multipart&fields=id,version,webViewLink', { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: body });
    }
    var dataFolder = null;
    return {
      init: function () { return ensurePath([ROOT_NAME, DATA_NAME]).then(function (id) { dataFolder = id; return id; }); },
      list: function () { return j(API + 'files?q=' + q("'" + dataFolder + "' in parents and trashed=false") + '&orderBy=createdTime&fields=files(id,name,version,sha256Checksum,createdTime)&pageSize=200').then(function (r) { return r.files || []; }); },     // bản 41: cũ nhất trước (giữ tệp gốc khi có tệp trùng tên)
      readText: function (id) { return f(API + 'files/' + id + '?alt=media', null, false, rd('text')); },
      read: function (id) { return f(API + 'files/' + id + '?alt=media', null, false, rd('json')); },
      version: function (id) { return j(API + 'files/' + id + '?fields=version').then(function (r) { return r.version == null ? null : String(r.version); }); },
      meta: function (id) { return j(API + 'files/' + id + '?fields=version,sha256Checksum').then(function (r) { return { version: r.version == null ? null : String(r.version), sha: String(r.sha256Checksum || '').toLowerCase() }; }); },     // bản 177: số phiên bản + mã kiểm tra nội dung
      write: function (name, obj, existing) { var txt = JSON.stringify(obj); return Promise.all([multipart(existing ? {} : { name: name, parents: [dataFolder], mimeType: 'application/json' }, txt, 'application/json', existing), sha256(txt)]).then(function (x) { return { id: x[0].id, version: String(x[0].version), sha: x[1] }; }); },     // bản 177: nhớ mã kiểm tra bản vừa gửi
      uploadBig: function (path, file) {       // tải lên dạng "resumable", từng khúc 8MB (file lớn đến 50MB)
        var segs = path.slice(); if (segs[0] === 'HATO ERP') segs[0] = ROOT_NAME;
        var CH = 8 * 1024 * 1024, mime = file.type || 'application/octet-stream';
        return ensurePath(segs).then(function (par) {
          return f(UP + 'files?uploadType=resumable&fields=id,webViewLink', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': mime, 'X-Upload-Content-Length': String(file.size) }, body: JSON.stringify({ name: file.name, parents: [par] }) });
        }).then(function (r) {
          var loc = r.headers.get('Location'); if (!loc) throw new Error('Drive không trả địa chỉ tải lên.');
          function put(start, tries) {
            var end = Math.min(start + CH, file.size);
            // bản 43: mỗi khúc tối đa 2 phút; lỗi mạng / 5xx gửi lại đúng khúc đó (an toàn: Drive ghép theo vị trí byte)
            return timedFetch(fetch.bind(window), loc, { method: 'PUT', headers: { 'Content-Range': 'bytes ' + start + '-' + (end - 1) + '/' + file.size }, body: file.slice(start, end) }, { timeout: DRIVE_CFG.bigTimeout, ok: function (x) { return x.ok || x.status === 308; } }).then(function (x) {
              if (x.status === 308) { if (window.__hatoUpProgress) window.__hatoUpProgress(end, file.size); return put(end, 0); }
              return x.json();
            }, function (e) { if (tries < 3 && (e.status === 0 || e.status >= 500)) { logEv('retry', 'Gửi lại khúc tệp ' + file.name + ' sau lỗi Drive: ' + e.detail); return sleep(1500 * (tries + 1)).then(function () { return put(start, tries + 1); }); } throw e; });
          }
          return put(0, 0);
        }).then(function (r) { return { id: r.id, url: r.webViewLink || ('https://drive.google.com/file/d/' + r.id + '/view') }; });
      },
      upload: function (path, blob) {
        var segs = path.slice(); if (segs[0] === 'HATO ERP') segs[0] = ROOT_NAME;
        return ensurePath(segs).then(function (par) { return multipart({ name: blob.getName(), parents: [par] }, new Blob([blob.getBytes()], { type: blob.getContentType() }), blob.getContentType() || 'application/octet-stream'); }).then(function (r) { return { id: r.id, url: r.webViewLink || ('https://drive.google.com/file/d/' + r.id + '/view') }; });
      },
      putBlob: function (segs, name, blob) { return ensurePath(segs).then(function (par) { return multipart({ name: name, parents: [par] }, blob, blob.type || 'application/octet-stream'); }).then(function (r) { return { id: r.id, url: r.webViewLink || ('https://drive.google.com/file/d/' + r.id + '/view') }; }); },
      download: function (id) { return f(API + 'files/' + id + '?alt=media', null, false, Object.assign(rd('arrayBuffer'), { timeout: DRIVE_CFG.bigTimeout })); },
      trash: function (id) { return j(API + 'files/' + id + '?fields=id', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) }).catch(function (e) { logEv('error', 'Chưa bỏ được tệp thừa vào thùng rác Drive (sẽ gộp lại lần sau): ' + (e.detail || e.message)); }); },
      backup: function (name, obj) { return ensurePath([ROOT_NAME, BACKUP_NAME]).then(function (par) { return multipart({ name: name, parents: [par], mimeType: 'application/json' }, JSON.stringify(obj), 'application/json'); }); },
      listBackups: function () { return ensurePath([ROOT_NAME, BACKUP_NAME]).then(function (par) { return j(API + 'files?q=' + q("'" + par + "' in parents and trashed=false") + '&orderBy=createdTime desc&fields=files(id,name,createdTime,size)&pageSize=100'); }).then(function (r) { return (r.files || []).map(function (x) { return { id: x.id, name: x.name, t: Date.parse(x.createdTime) || 0, size: +x.size || 0 }; }); }); },
      pruneBackups: function (keep) {
        return ensurePath([ROOT_NAME, BACKUP_NAME]).then(function (par) { return j(API + 'files?q=' + q("'" + par + "' in parents and trashed=false") + '&orderBy=createdTime desc&fields=files(id,name,createdTime)&pageSize=1000'); }).then(function (r) { return Promise.all(backupTrashList((r.files || []).map(function (x) { return { id: x.id, t: Date.parse(x.createdTime) || 0 }; }), keep).map(function (id) { return Drive.trash(id); })); }).catch(function () { });
      }
    };
  })();

  /* Giữ sao lưu: 30 bản mới nhất + bản mới nhất của mỗi tháng cũ hơn; trả về danh sách id cần bỏ vào thùng rác. */
  function backupTrashList(files, keep) {
    var a = files.slice().sort(function (x, y) { return y.t - x.t; }), seenM = {}, out = [];
    a.forEach(function (x, i) {
      var d = new Date(x.t + 7 * 3600e3), m = d.getUTCFullYear() + '-' + d.getUTCMonth();
      if (i < keep) { seenM[m] = 1; return; }
      if (!seenM[m]) { seenM[m] = 1; return; }
      out.push(x.id);
    });
    return out;
  }
  window.__hatoBackupTrashList = backupTrashList;

  function sha256(txt) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.resolve('');
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
  }
  function verCmp(a, b) { var x = String(a || '0').split('.'), y = String(b || '0').split('.'); for (var i = 0; i < 3; i++) { var d = (+x[i] || 0) - (+y[i] || 0); if (d) return d; } return 0; }
  /* bản 41: máy này chạy bản cũ hơn dữ liệu trên Drive (máy khác đã lên bản mới) → khóa, mời tải lại, không cho bản cũ ghi đè */
  var tooOld = '';
  function lockOld(v) {
    if (tooOld) return; tooOld = String(v); passive = true; isReady = false; clearTimeout(pushTimer); window.__redirecting = true;
    logEv('error', 'Dữ liệu đang dùng bản ' + v + ', máy này còn bản ' + APP_VERSION + ' → tạm khóa, cần tải lại');
    IDB.set('meta', clone(meta)).catch(function () { });
    showGate([el('h2', { style: 'margin:0 0 6px;color:#dc2626' }, 'Cần tải lại HA TO'), el('p', { style: 'color:#374151;margin:0' }, 'Dữ liệu đang dùng bản ' + v + ' nhưng máy này còn chạy bản ' + APP_VERSION + '. Để không ghi đè dữ liệu mới, máy này tạm khóa.'),
      el('button', { id: 'hato-reload', style: BTN, onclick: function () { var go = function () { location.reload(); }; if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(function (r) { return r && r.update(); }).then(go, go); else go(); } }, 'Tải lại bản mới')]);
  }
  function checkSchema(props) { var v = props && props.SCHEMA; if (v && typeof APP_VERSION !== 'undefined' && verCmp(v, APP_VERSION) > 0) { lockOld(v); return true; } return false; }

  /* ---------- Kiểm tra tệp JSON trước khi nhận (tệp hỏng / rỗng bất thường thì không ghi đè dữ liệu máy này) ---------- */
  var acceptEmpty = {};
  function checkPayload(n, p) {
    if (!p || typeof p !== 'object') return 'không phải JSON hợp lệ';
    if (n === '_props') return (p.props && typeof p.props === 'object') ? '' : 'thiếu phần props';
    if (n === TOMB) return (p.tomb && typeof p.tomb === 'object') ? '' : 'thiếu danh sách đã xóa';
    if (!Array.isArray(p.rows)) return 'thiếu danh sách dòng';
    for (var i = 0; i < p.rows.length; i++) if (!Array.isArray(p.rows[i])) return 'dòng ' + (i + 1) + ' sai cấu trúc';
    if (p.rows.length && !(p.rows[0] || []).length) return 'mất dòng tiêu đề';
    var sh = wb.sheets[n], have = sh ? Math.max(0, sh.exportRows().length - 1) : 0;
    if (have >= 5 && p.rows.length <= 1 && !LOGT[n] && !acceptEmpty[n]) return 'rỗng bất thường (máy này đang có ' + have + ' dòng)';
    return '';
  }
  function readChecked(n, id, sha) {
    return Drive.readText(id).then(function (txt) {
      return (sha ? sha256(txt) : Promise.resolve('')).then(function (h) {
        if (h && h !== String(sha).toLowerCase()) { var st = new Error('Drive chưa cập nhật xong nội dung'); st.stale = true; throw st; }    // bản 41: nội dung tải về không khớp mã kiểm tra → dữ liệu cũ, không nhận
        var p; try { p = JSON.parse(txt); } catch (e) { throw new Error('không phải JSON hợp lệ'); }
        return p;
      });
    }, function (e) { throw new Error('không đọc được (' + ((e && e.message) || e) + ')'); }).then(function (p) { var e = checkPayload(n, p); if (e) throw new Error(e); return p; });
  }

  /* ---------- Lưu / nạp dữ liệu ---------- */
  var FILE = function (n) { return n + '.json'; };
  var LOGT = { AUDIT: 1, ERRLOG: 1 };
  /* Ghi nhớ dòng đã xóa (tệp _deleted.json trên Drive, gộp từ mọi thiết bị): máy / tab còn dữ liệu cũ không làm dòng đã xóa sống lại */
  var TOMB_T = { PROJECTS: 1, QUOTES: 1, QUOTE_ITEMS: 1, DOCS: 1, DOC_ITEMS: 1, DELIVERIES: 1, DELIVERY_ITEMS: 1, COSTS: 1, ADVANCES: 1, PAYMENTS: 1, GUARANTEES: 1, WARRANTIES: 1, CERTS: 1, FILES: 1, CUSTOMERS: 1, SUPPLIERS: 1, PURCHASES: 1, PURCHASE_ITEMS: 1, RECEIPTS: 1, RECEIPT_ITEMS: 1, TASKS: 1, RFQS: 1, SETTLEMENTS: 1, SETTLEMENT_LINES: 1 };
  var TOMB = '_deleted';
  function tombOf(n) { var t = meta.tomb && meta.tomb[n]; if (!t) return null; var c = meta.tombCleared || 0, o = null; Object.keys(t).forEach(function (k) { if (t[k] > c) (o = o || {})[k] = 1; }); return o; }
  function tombUnion(p) {        // gộp danh sách đã xóa từ Drive vào máy này
    if (!p) return; meta.tomb = meta.tomb || {}; meta.tombCleared = Math.max(meta.tombCleared || 0, p.cleared || 0);
    Object.keys(p.tomb || {}).forEach(function (n) { var a = meta.tomb[n] = meta.tomb[n] || {}; Object.keys(p.tomb[n] || {}).forEach(function (k) { if (!(a[k] >= p.tomb[n][k])) a[k] = p.tomb[n][k]; }); });
  }
  function tombPrune() { var lim = Date.now() - 400 * 864e5; Object.keys(meta.tomb || {}).forEach(function (n) { var a = meta.tomb[n]; Object.keys(a).forEach(function (k) { if (a[k] < lim || a[k] <= (meta.tombCleared || 0)) delete a[k]; }); }); }
  function tombDetect(names) {   // dòng có trong bản đồng bộ trước mà máy này không còn = máy này đã xóa
    return seq(names.filter(function (n) { return TOMB_T[n] && wb.sheets[n]; }), function (n) {
      return IDB.get('base:' + n).then(function (b) {
        if (!b || !b.rows) return; var cur = {}, now = Date.now(), add = 0;
        wb.sheets[n].exportRows().slice(1).forEach(function (r) { if (r && r[0] !== '' && r[0] != null) cur[String(r[0])] = 1; });
        meta.tomb = meta.tomb || {}; var t = meta.tomb[n] = meta.tomb[n] || {};
        b.rows.slice(1).forEach(function (r) { var k = r && r[0]; if (k === '' || k == null) return; k = String(k); if (!cur[k] && !(t[k] > (meta.tombCleared || 0))) { t[k] = now; add++; } });
        if (add) meta.dirty[TOMB] = 1;
      });
    });
  }
  function sheetPayload(n) { if (n === TOMB) { tombPrune(); return { tomb: meta.tomb || {}, cleared: meta.tombCleared || 0 }; } return n === '_props' ? { props: wb.props } : { rows: wb.sheets[n].exportRows() }; }
  function applyPayload(n, p) { if (n === TOMB) { tombUnion(p); return; } if (n === '_props') { wb.props = p.props || {}; return; } var s = wb.sheets[n]; if (!s) { wb.addSheet(n, p.rows || []); return; } s.g = p.rows || []; s.max = Math.max(1000, s.g.length + 200); }

  function persistLocal(names) {                      // ghi các bảng đã đổi vào IndexedDB
    var jobs = names.filter(function (n) { return n !== TOMB; }).map(function (n) { return IDB.set('sheet:' + n, sheetPayload(n)); });
    jobs.push(IDB.set('meta', clone(meta)));
    return Promise.all(jobs);
  }
  function loadLocal() {
    return IDB.get('meta').then(function (m) {
      if (!m) return false;
      meta = Object.assign(meta, m); if (meta.email) env.email = meta.email;
      var names = Object.keys(meta.versions || {}).concat(Object.keys(meta.dirty || {})).filter(function (v, i, a) { return a.indexOf(v) === i; });
      return Promise.all(names.map(function (n) { return IDB.get('sheet:' + n).then(function (p) { return [n, p]; }); })).then(function (list) {
        var snap = { sheets: {}, props: {} }; var any = false;
        list.forEach(function (x) { if (!x[1]) return; any = true; if (x[0] === '_props') snap.props = x[1].props || {}; else snap.sheets[x[0]] = x[1].rows || []; });
        if (!any) return false; wb.load(snap); return true;
      });
    }).catch(function () { return false; });
  }


  var pushing = Promise.resolve(), pushTimer = null, queued = false;
  var PUSH_MS = 300, POLL_MS = 10000;     // bản 39: lưu xong gửi lên Drive sau 0,3 giây; đang mở app thì 10 giây hỏi Drive một lần
  wb.onChange = function (n) { meta.dirty[n] = 1; };
  function afterApi() {                                // gọi sau mỗi lần chạy api()
    var names = Object.keys(wb.dirty); if (!names.length) return;
    wb.dirty = {}; names.forEach(function (n) { meta.dirty[n] = 1; });
    persistLocal(names).catch(function () { }); drawChip();
    clearTimeout(pushTimer); pushTimer = setTimeout(function () { syncNow(); }, PUSH_MS);
  }
  function syncNow() {
    if (passive) return Promise.resolve();
    if (queued) return pushing;                         // đã có một lượt đang chờ chạy → không xếp thêm
    queued = true;
    var go = function () { queued = false; return doSync(); };
    pushing = pushing.then(go, go); return pushing;
  }
  /* ---------- Gộp dữ liệu 3 bên: bản nền (lần đồng bộ trước) · máy này · Drive ----------
     Hai thiết bị sửa khác dòng → gộp, không báo xung đột. Cùng một dòng bị sửa khác nhau → bản có updated_at mới hơn thắng.
     Dòng bị xóa ở một bên (và bên kia không sửa) → xóa theo. Một bên xóa, bên kia sửa → giữ bản đã sửa. */
  function rowSig(r) { var a = r.slice(); while (a.length && (a[a.length - 1] === '' || a[a.length - 1] == null)) a.pop(); return JSON.stringify(a); }
  function mapRows(rows) {
    var m = {}, order = [];
    for (var i = 1; i < rows.length; i++) {
      var r = rows[i]; if (!r || !r.length) continue; var sg = rowSig(r); if (sg === '[]') continue;
      var k = (r[0] === '' || r[0] == null) ? '' : String(r[0]); if (k === '') k = '\u0001' + sg;
      if (!(k in m)) order.push(k); m[k] = r;
    }
    return { m: m, order: order };
  }
  function mergeRows(name, base, local, remote, tomb) {
    var hL = local[0] || [], hR = remote[0] || [], hdr = hL.length > hR.length ? hL : (hR.length ? hR : hL), out = [hdr];
    if (LOGT[name]) {                                   // nhật ký: hợp hai bên, không trùng
      var seen = {}; remote.slice(1).forEach(function (r) { if (r && r.length) { seen[rowSig(r)] = 1; out.push(r); } });
      local.slice(1).forEach(function (r) { if (r && r.length && !seen[rowSig(r)]) out.push(r); }); return out;
    }
    var L = mapRows(local), R = mapRows(remote), B = base ? mapRows(base) : null, tsI = hdr.indexOf('updated_at');
    var order = R.order.concat(L.order.filter(function (k) { return !(k in R.m); }));
    order.forEach(function (k) {
      var l = L.m[k], r = R.m[k], b = B ? B.m[k] : undefined, take = null;
      if (l && r) {
        var sl = rowSig(l), sr = rowSig(r);
        if (sl === sr) take = r;
        else if (b && sl === rowSig(b)) take = r;            // chỉ Drive sửa
        else if (b && sr === rowSig(b)) take = l;            // chỉ máy này sửa
        else if (name === 'COUNTERS') take = Number(l[1]) > Number(r[1]) ? l : r;
        else if (tsI > 0 && String(r[tsI] || '') > String(l[tsI] || '')) take = r;
        else take = l;
      } else if (l) take = (b && rowSig(l) === rowSig(b)) ? null : l;      // Drive đã xóa (máy này không sửa) → xóa theo
      else take = (b && rowSig(r) === rowSig(b)) ? null : r;               // máy này đã xóa (Drive không sửa) → xóa theo
      if (take && tomb && tomb[k]) take = null;                            // đã bị xóa ở máy khác / tab khác → không cho sống lại
      if (take) out.push(take);
    });
    return out;
  }
  function saveBase(n, p) { return n === '_props' || n === TOMB ? Promise.resolve() : IDB.set('base:' + n, { rows: (p && p.rows) || [] }); }
  function seq(list, fn) { return list.reduce(function (p, x) { return p.then(function () { return fn(x); }); }, Promise.resolve()); }
  /* bản 177: chạy nhiều bảng cùng lúc (tối đa lim lượt gọi Drive song song); chờ tất cả xong rồi mới báo lỗi (ưu tiên lỗi thật hơn lỗi "thử lại") */
  var PAR_MAX = 4;
  function par(list, fn, lim) {
    var i = 0, errs = [];
    function next() { if (i >= list.length) return Promise.resolve(); var x = list[i++]; return Promise.resolve().then(function () { return fn(x); }).catch(function (e) { errs.push(e); }).then(next); }
    var w = []; for (var k = 0; k < Math.min(lim || PAR_MAX, list.length); k++) w.push(next());
    return Promise.all(w).then(function () { if (errs.length) throw errs.filter(function (e) { return e === LOCKED; })[0] || errs.filter(function (e) { return e !== RETRY; })[0] || errs[0]; });
  }
  function tombFirst(list, isTomb, fn) { var t = list.filter(isTomb), o = list.filter(function (x) { return !isTomb(x); }); return seq(t, fn).then(function () { return par(o, fn); }); }     // danh sách đã xóa luôn đi trước, rồi các bảng khác cùng lúc
  var RETRY = { retry: true }, LOCKED = { locked: true }, staleN = {};
  function nameOf(x) { return x.name.replace(/\.json$/, ''); }
  /* bản 41: Drive có 2 tệp cùng tên (vd hai cửa sổ cùng tạo TASKS.json khi bảng còn trống) → app nhận xen kẽ hai tệp, dữ liệu lúc ẩn lúc hiện.
     Gộp dòng của mọi tệp trùng tên vào máy này, ghi lại vào một tệp (tệp đang dùng / cũ nhất), các tệp thừa bỏ vào thùng rác sau khi ghi xong. */
  function fixDupes(remote, ctx) {
    var by = {}; remote.forEach(function (x) { var n = nameOf(x); (by[n] = by[n] || []).push(x); });
    var dups = Object.keys(by).filter(function (n) { return by[n].length > 1; });
    if (!dups.length) return Promise.resolve(remote);
    return seq(dups, function (n) {
      var list = by[n], known = meta.versions[n], keep = list.filter(function (x) { return known && x.id === known.id; })[0] || list[0];
      return seq(list, function (x) {
        return readChecked(n, x.id, x.sha256Checksum).then(function (p) {
          if (n === TOMB) tombUnion(p);
          else if (n === '_props') { if (checkSchema(p.props)) throw LOCKED; wb.props = Object.assign({}, p.props || {}, wb.props || {}); }
          else { var loc = wb.sheets[n] ? wb.sheets[n].exportRows() : []; applyPayload(n, { rows: mergeRows(n, null, loc, p.rows || [], tombOf(n)) }); }
        });
      }).then(function () {
        meta.versions[n] = { id: keep.id, version: keep.version }; meta.dirty[n] = 1; ctx.pulled = true;
        list.forEach(function (x) { if (x !== keep) ctx.trash.push({ n: n, id: x.id }); });
        by[n] = [keep]; logEv('merge', 'Drive có ' + list.length + ' tệp ' + FILE(n) + ' trùng tên → gộp dữ liệu vào một tệp, bỏ tệp thừa');
        return IDB.del('base:' + n).then(function () { return persistLocal([n]); });       // không dùng bản nền cũ (lấy từ một trong các tệp) → không xóa nhầm dòng của tệp kia
      }, function (e) { if (e === LOCKED) throw e; by[n] = []; ctx.bad.push(n); logEv('error', 'Chưa gộp được các tệp ' + FILE(n) + ' trùng tên: ' + ((e && e.message) || e) + ' — sẽ thử lại'); });
    }).then(function () { return remote.filter(function (x) { return by[nameOf(x)].indexOf(x) >= 0; }); });
  }
  function doSync(attempt) {
    attempt = typeof attempt === 'number' ? attempt : 0;
    if (state.conflict) return Promise.resolve();
    var ts = Date.now(), net0 = netN; if (Object.keys(meta.dirty).length) setState({ phase: 'syncing' });     // hỏi Drive định kỳ không làm nhấp nháy biểu tượng
    var merged = [], pulled = false, bad = [], pushed = [], got = [], stale = [], ctx = { pulled: false, trash: [], bad: bad, q: {} };
    return signIn(false).then(function () { return Drive.init(); }).then(function () { return Drive.list(); }).then(function (remote) { return fixDupes(remote, ctx); }).then(function (remote) {
      if (ctx.pulled) pulled = true;
      var tasks = [];
      remote.forEach(function (x) {
        var n = x.name.replace(/\.json$/, ''), known = meta.versions[n];
        if (known && known.version === x.version && known.id === x.id) return;             // Drive không đổi
        if (known && known.id === x.id && known.sha && x.sha256Checksum && known.sha === String(x.sha256Checksum).toLowerCase()) { known.version = x.version; return; }     // bản 177: Drive tự tăng số phiên bản sau khi ghi, nội dung vẫn đúng bản máy này đã có → không tải lại
        if (bad.indexOf(n) >= 0) return;
        tasks.push({ n: n, x: x, merge: !!meta.dirty[n] });
      });
      tasks.sort(function (a, b) { return (b.n === TOMB) - (a.n === TOMB); });          // nhận danh sách đã xóa trước khi gộp các bảng
      return tombFirst(tasks, function (t) { return t.n === TOMB; }, function (t) {
        var sk = t.n + '@' + t.x.version, sha = (staleN[sk] || 0) >= 5 ? '' : t.x.sha256Checksum;      // đã thử 5 lần vẫn lệch mã → nhận (tránh kẹt mãi)
        return readChecked(t.n, t.x.id, sha).then(function (p) {
          delete staleN[sk];
          if (t.n === '_props' && checkSchema(p.props)) throw LOCKED;                 // bản 41: dữ liệu đã lên bản mới hơn máy này
          if (t.n === TOMB) { tombUnion(p); meta.versions[t.n] = { id: t.x.id, version: t.x.version, sha: String(t.x.sha256Checksum || '').toLowerCase() }; return IDB.set('meta', clone(meta)); }
          var dirtyNow = !!(meta.dirty[t.n] || (wb.dirty && wb.dirty[t.n]));     // bản 39: xét lại lúc dữ liệu về — người dùng có thể vừa lưu trong lúc đang tải từ Drive
          if (dirtyNow && !t.merge) { t.merge = true; logEv('merge', t.n + ': có thay đổi mới trong lúc đang tải từ Drive → gộp, không ghi đè'); }
          if (!t.merge) { if (t.n === 'QUOTE_ITEMS' && wb.sheets[t.n]) { var c0 = wb.sheets[t.n].exportRows(); ctx.q[t.n] = { b: c0, l: c0, r: p.rows }; } applyPayload(t.n, p); meta.versions[t.n] = { id: t.x.id, version: t.x.version, sha: String(t.x.sha256Checksum || '').toLowerCase() }; pulled = true; got.push(t.n); return saveBase(t.n, p).then(function () { return persistLocal([t.n]); }); }
          if (t.n === '_props') { wb.props = Object.assign({}, p.props || {}, wb.props || {}); meta.versions[t.n] = { id: t.x.id, version: t.x.version, sha: String(t.x.sha256Checksum || '').toLowerCase() }; pulled = true; return persistLocal([t.n]); }
          return IDB.get('base:' + t.n).then(function (b) {
            var loc = wb.sheets[t.n] ? wb.sheets[t.n].exportRows() : [];
            if (t.n === 'QUOTES' || t.n === 'QUOTE_ITEMS') ctx.q[t.n] = { b: b && b.rows, l: loc, r: p.rows, merged: true };
            applyPayload(t.n, { rows: mergeRows(t.n, b && b.rows, loc, p.rows || [], tombOf(t.n)) });
            if (t.n === 'QUOTES') ctx.q[t.n].out = wb.sheets[t.n].exportRows();
            meta.versions[t.n] = { id: t.x.id, version: t.x.version, sha: String(t.x.sha256Checksum || '').toLowerCase() }; pulled = true; merged.push(t.n); return persistLocal([t.n]);
          });
        }, function (e) {
          if (e === LOCKED) throw e;
          if (e && e.stale) { staleN[sk] = (staleN[sk] || 0) + 1; stale.push(t.n); if (staleN[sk] === 1) logEv('pull', t.n + ': Drive chưa cập nhật xong (nội dung lệch mã kiểm tra) → chưa nhận, thử lại sau vài giây'); return; }
          bad.push(t.n); logEv('error', t.n + '.json trên Drive ' + e.message + ' — giữ dữ liệu máy này, không ghi đè');
        });
      });
    }).then(function () { return quoteStep(ctx); }).then(function () {
      if (pulled) { hatoSpeed('velai', 0, 'Có dữ liệu mới từ Drive (' + got.concat(merged).join(', ') + ') → hỏi lại trang đang xem'); env.resetCache(); try { if (typeof refreshIfPageChanged === 'function') refreshIfPageChanged(); else if (typeof softRefresh === 'function') softRefresh(); if (window.refreshReminders) refreshReminders(); } catch (e) { } }     // bản 39: hỏi lại dữ liệu trang đang xem (không dùng bản nhớ cũ)
      return tombDetect(Object.keys(meta.dirty));
    }).then(function () {          // dòng đã xóa (ở đâu đó) mà máy này vẫn còn (tab cũ, máy cũ) → bỏ trước khi gửi
      var fixed = [];
      Object.keys(meta.dirty).forEach(function (n) {
        var t = TOMB_T[n] && wb.sheets[n] ? tombOf(n) : null; if (!t) return;
        var rows = wb.sheets[n].exportRows(), keep = rows.filter(function (r, i) { return i === 0 || !(r && r[0] !== '' && r[0] != null && t[String(r[0])]); });
        if (keep.length < rows.length) { applyPayload(n, { rows: keep }); fixed.push(n + ' (' + (rows.length - keep.length) + ')'); }
      });
      if (fixed.length) { env.resetCache(); logEv('merge', 'Bỏ dòng đã bị xóa nhưng còn trong máy: ' + fixed.join(', ')); return persistLocal(Object.keys(meta.dirty).filter(function (n) { return wb.sheets[n]; })); }
    }).then(function () {
      var names = Object.keys(meta.dirty).filter(function (n) { return (n === '_props' || n === TOMB || wb.sheets[n]) && bad.indexOf(n) < 0 && stale.indexOf(n) < 0; });     // bản 41: bảng nhận về chưa khớp mã → chưa gửi (tránh ghi đè bằng dữ liệu cũ)
      names.sort(function (a, b) { return (b === TOMB) - (a === TOMB); });              // gửi danh sách đã xóa trước   // bảng có tệp lỗi: không ghi đè, chờ xử lý
      return tombFirst(names, function (n) { return n === TOMB; }, function (n) {
        var k = meta.versions[n], pl;
        return (n !== '_props' && n !== TOMB && merged.indexOf(n) < 0 && k && k.id ? IDB.get('base:' + n) : Promise.resolve(null)).then(function (b) {
          pl = sheetPayload(n);                                                              // bản 39: chụp dữ liệu ngay lúc gửi (không phải trước khi đọc bản nền)
          if (b && JSON.stringify(b.rows) === JSON.stringify(pl.rows)) { delete meta.dirty[n]; return IDB.set('meta', clone(meta)); }   // giống bản đã đồng bộ → khỏi ghi lên Drive
          meta.dirty[n] = 2;                                                                  // đang gửi; nếu trong lúc gửi có sửa thêm thì onChange đặt lại = 1
          return (k && k.id ? Drive.meta(k.id) : Drive.list().then(function (rm) { return rm.some(function (x) { return x.name === FILE(n); }) ? 'exists' : null; })).then(function (v) {
            if (!(k && k.id) && v === 'exists') { meta.dirty[n] = 1; throw RETRY; }   // bản 41: thiết bị khác vừa tạo tệp này → gộp vào tệp đó, không tạo tệp thứ hai
            var ver = v && typeof v === 'object' ? v.version : v, same = v && typeof v === 'object' && k.sha && v.sha && v.sha === k.sha;     // bản 177: chỉ đổi số phiên bản, nội dung = bản máy này đã có → ghi luôn
            if (k && k.id && ver != null && String(ver) !== String(k.version) && !same) { meta.dirty[n] = 1; throw RETRY; }   // thiết bị khác vừa ghi: gộp lại trước khi ghi
            return Drive.write(FILE(n), pl, k && k.id);
          }).then(function (r) {
            meta.versions[n] = r; if (meta.dirty[n] === 2) delete meta.dirty[n]; pushed.push(n);
            return saveBase(n, pl).then(function () { return persistLocal([n]); });     // bản trong máy luôn khớp bản vừa gửi lên Drive
          }, function (e) { if (meta.dirty[n] === 2) meta.dirty[n] = 1; throw e; });
        });
      });
    }).then(function () {
      meta.lastSync = Date.now();
      if (got.length) logEv('pull', 'Nhận từ Drive: ' + got.join(', '));
      if (merged.length) { logEv('merge', 'Gộp với thiết bị khác: ' + merged.join(', ')); setState({ note: 'Đã gộp thay đổi từ thiết bị khác (' + merged.join(', ') + ')' }); setTimeout(function () { setState({ note: '' }); }, 8000); }
      if (pushed.length) logEv('push', 'Gửi lên Drive: ' + pushed.join(', '));
      if (stale.length) setTimeout(syncNow, 3000);
      var tr = ctx.trash.filter(function (x) { return pushed.indexOf(x.n) >= 0; });      // chỉ bỏ tệp thừa sau khi đã ghi bản gộp lên tệp giữ lại
      if (tr.length) return Promise.all(tr.map(function (x) { return Drive.trash(x.id); })).then(function () { logEv('merge', 'Đã bỏ ' + tr.length + ' tệp trùng tên vào thùng rác Drive: ' + tr.map(function (x) { return FILE(x.n); }).join(', ')); });
    }).then(function () {
      PERF.syncs = PERF.syncs.concat([{ t: Date.now(), ms: Date.now() - ts, n: got.length + merged.length + pushed.length }]).slice(-20);
      if (pushed.length || got.length || merged.length || Date.now() - ts >= 3000) hatoSpeed('dongbo', Date.now() - ts, (pushed.length ? 'Gửi: ' + pushed.join(', ') + '. ' : '') + (got.length ? 'Nhận: ' + got.join(', ') + '. ' : '') + (merged.length ? 'Gộp: ' + merged.join(', ') + '. ' : '') + (netN - net0) + ' lượt gọi Drive');
      return IDB.set('meta', clone(meta)).then(maybeBackup);
    }).then(function () { setState({ phase: 'idle', needLogin: false, msg: bad.length ? 'Tệp lỗi trên Drive: ' + bad.join(', ') : '', err: false, bad: bad }); askConf(false); }, function (e) {
      if (e === LOCKED) { setState({ phase: 'idle' }); return; }
      if (e === RETRY) { if (attempt < 3) return doSync(attempt + 1); setState({ phase: 'idle', msg: 'Thiết bị khác đang ghi liên tục — sẽ thử lại.' }); setTimeout(syncNow, 15000); return; }
      var m = String((e && e.message) || e), login = /popup|access_denied|immediate_failed|login|consent|401|Client ID|đăng nhập/i.test(m);
      if (!login) { logEv('error', m + (e && e.detail ? ' [' + e.detail + ']' : '')); IDB.set('meta', clone(meta)).catch(function (x) { console.error('[HATO] Không lưu được nhật ký đồng bộ vào máy:', x); }); }
      setState({ phase: 'idle', needLogin: login, msg: m, err: !login }); if (!login && !LOCAL) setTimeout(function () { if (Object.keys(meta.dirty).length) syncNow(); }, 30000);
    });
  }
  /* ---------- Bản 212: hai máy cùng sửa một báo giá ----------
     Gộp theo dòng có thể trộn nửa bản này nửa bản kia. Với báo giá: lấy TRỌN một bản (thông tin + dòng hàng), bản sửa sau cùng được dùng tạm;
     hai máy sửa khác nhau thì giữ cả hai bản trong meta.qconf và hỏi người dùng. Chỉ một bên sửa nội dung → lấy bên đó, không hỏi. */
  function rowObj(hdr, r) { var o = {}; (hdr || []).forEach(function (c, i) { if (c) o[c] = r[i] == null ? '' : r[i]; }); return o; }
  function qSide(sd, id) { var hq = sd.hq, hi = sd.hi, qi = hi.indexOf('quote_id'); var q = null; sd.q.some(function (r, i) { if (i && r && String(r[0]) === id) { q = r; return true; } }); return { q: q, it: sd.i.filter(function (r, i) { return i && r && String(r[qi]) === id; }), hq: hq, hi: hi }; }
  function qSig(s) {
    var skip = { updated_at: 1, plan: 1, converted_to: 1, status: 1 }, f = function (h, r) { return rowSig(h.map(function (c, i) { return skip[c] ? '' : r[i] == null ? '' : r[i]; })); };
    return JSON.stringify([f(s.hq, s.q), s.it.map(function (r) { return f(s.hi, r); }).sort()]);
  }
  function quoteMerge3(b, l, r) {        // b, l, r: qSide của bản nền, máy này, Drive
    var hq = l.hq.length >= r.hq.length ? l.hq : r.hq, ti = hq.indexOf('updated_at'), sl = qSig(l), sr = qSig(r), sb = qSig(b), ts = function (s) { return String(s.q[ti] || ''); };
    var newer = ts(r) > ts(l) ? 'r' : 'l', win = sl === sr ? newer : sl === sb ? 'r' : sr === sb ? 'l' : newer, W = win === 'l' ? l : r, O = win === 'l' ? r : l, row = W.q.slice();
    ['plan', 'converted_to', 'status'].forEach(function (c) { var i = hq.indexOf(c); if (i < 0) return; var v = function (s) { return s.q[i] == null ? '' : s.q[i]; }; if (v(W) === v(b) && v(O) !== v(b)) row[i] = v(O); });      // cột hệ thống: bên nào đổi thì lấy bên đó
    if (ts(O) > ts(W)) row[ti] = O.q[ti];
    return { win: win, conf: sl !== sr && sl !== sb && sr !== sb, row: row, it: W.it };
  }
  /* QUOTE_CONF_END */
  function putRows(n, id, col, rows) {      // thay các dòng của một báo giá trong bảng n; id dòng đã có trong danh sách xóa thì cấp id mới (không thì bị bỏ khi đồng bộ)
    var all = wb.sheets[n].exportRows(), hdr = all[0], ci = hdr.indexOf(col), t = tombOf(n) || {}, k = 0;
    applyPayload(n, { rows: [hdr].concat(all.slice(1).filter(function (r) { return !(r && String(r[ci]) === id); }), rows.map(function (r) { r = r.slice(); if (n === 'QUOTE_ITEMS' && t[String(r[0])]) r[0] = 'QI' + Date.now().toString(36) + (k++) + Math.random().toString(36).slice(2, 7); return r; })) });
  }
  function addConf(c) {
    var a = (meta.qconf || []).filter(function (x) { return !x.done || Date.now() - x.t < 30 * 864e5; });
    a.forEach(function (x) { if (x.id === c.id) x.done = true; });       // chỉ hỏi lần mới nhất; lần trước vẫn xem lại được
    c.t = Date.now(); c.k = 'c' + c.t + Math.random().toString(36).slice(2, 6); a.push(clone(c));
    while (a.length > 40) { var i = a.findIndex(function (x) { return x.done; }); a.splice(i < 0 ? 0 : i, 1); }
    meta.qconf = a; return c.k;
  }
  function quoteStep(ctx) {        // chạy sau khi gộp xong các bảng, trước khi gửi lên Drive
    var Q = ctx.q.QUOTES; if (!Q || !Q.merged || !Q.b || !wb.sheets.QUOTE_ITEMS) return Promise.resolve();
    var I0 = ctx.q.QUOTE_ITEMS, cand = [], B = mapRows(Q.b).m, L = mapRows(Q.l).m, R = mapRows(Q.r).m, tq = tombOf('QUOTES') || {};
    Object.keys(L).forEach(function (k) { if (R[k] && B[k] && !tq[k] && rowSig(L[k]) !== rowSig(B[k]) && rowSig(R[k]) !== rowSig(B[k]) && rowSig(L[k]) !== rowSig(R[k])) cand.push(k); });
    if (!cand.length) return Promise.resolve();
    return (I0 ? Promise.resolve(I0) : IDB.get('base:QUOTE_ITEMS').then(function (b) { var cur = wb.sheets.QUOTE_ITEMS.exportRows(); b = b && b.rows; return { b: b || cur, l: cur, r: b || cur }; })).then(function (I) {
      if (!I.b) I.b = I.l; var hdr = I.l[0] && I.l[0].length ? I.l[0] : I.r[0] || [], ask = [];
      cand.forEach(function (id) {
        var sd = function (s) { return qSide({ q: Q[s], i: I[s], hq: Q[s][0], hi: I[s][0] || hdr }, id); }, l = sd('l'), r = sd('r'), m;
        var now = qSide({ q: wb.sheets.QUOTES.exportRows(), i: wb.sheets.QUOTE_ITEMS.exportRows(), hq: Q.l[0], hi: hdr }, id), was = mapRows(Q.out).m[id];
        if (now.q && was && rowSig(now.q) !== rowSig(was)) l = now;      // vừa lưu thêm trong lúc đang gộp → lấy nội dung mới nhất của máy này
        m = quoteMerge3(sd('b'), l, r);
        putRows('QUOTES', id, 'id', [m.row]); putRows('QUOTE_ITEMS', id, 'quote_id', m.it); meta.dirty.QUOTES = 1; meta.dirty.QUOTE_ITEMS = 1;
        if (!m.conf) return;
        var ob = function (s) { var q = rowObj(s.hq, s.q); delete q.plan; return { quote: q, items: s.it.map(function (x) { return rowObj(s.hi, x); }) }; }, o = { id: id, code: String(l.q[Q.l[0].indexOf('code')] || ''), a: ob(l), b: ob(r), win: m.win === 'l' ? 'a' : 'b', done: false };
        addConf(o); ask.push(o.code);
      });
      if (ask.length) logEv('merge', 'Hai máy cùng sửa báo giá ' + ask.join(', ') + ' → đang dùng bản sửa sau cùng, giữ cả hai bản để chọn');
      env.resetCache(); return persistLocal(['QUOTES', 'QUOTE_ITEMS']);
    });
  }
  function confPending() { return (meta.qconf || []).filter(function (x) { return !x.done; }); }
  function askConf(force) { if (window.quoteConfOpen && confPending().length) window.quoteConfOpen(force); }
  var QC = {
    list: function () { return clone(meta.qconf || []); }, pending: function () { return clone(confPending()); },
    add: function (c) { var k = addConf(c); drawChip(); IDB.set('meta', clone(meta)).catch(function (e) { logEv('error', 'Chưa ghi được bản báo giá giữ lại vào máy: ' + e.message); }); return k; },
    set: function (k, p) { (meta.qconf || []).forEach(function (x) { if (x.k === k) Object.assign(x, p); }); drawChip(); return IDB.set('meta', clone(meta)); },
    fresh: function (s) { s = clone(s); var t = tombOf('QUOTE_ITEMS') || {}; s.items.forEach(function (x) { if (t[x.id]) x.id = ''; }); return s; }      // dòng đã bị xóa trước đó: cấp id mới khi ghi lại
  };

  /* ---------- Sao lưu ---------- */
  /* Bản sao lưu được chụp NGAY lúc gọi (không phải lúc tải lên), giữ 30 bản mới nhất + 1 bản/tháng trong thư mục "HA TO/Sao lưu". */
  function stamp() { return Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH-mm'); }
  function backupNow(name) {
    var snap = clone(wb.snapshot());
    return signIn(false).then(function () { return Drive.init(); }).then(function () { return Drive.backup(name, snap); }).then(function () { return Drive.pruneBackups(30); })
      .then(function () { meta.lastBackup = Date.now(); logEv('backup', name); return IDB.set('meta', clone(meta)); })
      .catch(function (e) { logEv('error', 'Sao lưu lỗi: ' + e.message); setState({ msg: 'Sao lưu lỗi: ' + e.message }); throw e; });
  }
  function queueBackup(name) { return backupNow(name).catch(function () { }); }
  function checkSnapshot(sn) {
    if (!sn || typeof sn !== 'object' || !sn.sheets || typeof sn.sheets !== 'object') return 'Tệp sao lưu không đúng cấu trúc.';
    var ns = Object.keys(sn.sheets); if (!ns.length) return 'Tệp sao lưu không có bảng nào.';
    for (var i = 0; i < ns.length; i++) { var r = sn.sheets[ns[i]]; if (!Array.isArray(r) || r.some(function (x) { return !Array.isArray(x); })) return 'Bảng ' + ns[i] + ' trong tệp sao lưu bị lỗi.'; }
    if (!sn.sheets.PROJECTS && !sn.sheets.CUSTOMERS) return 'Tệp không phải bản sao lưu HA TO.';
    return '';
  }
  function listBackups() { return signIn(false).then(function () { return Drive.init(); }).then(function () { return Drive.listBackups(); }); }
  function restoreBackup(id, name) {
    var sn;
    return Drive.read(id).then(function (x) { sn = x; var e = checkSnapshot(sn); if (e) throw new Error(e); })
      .then(function () { return backupNow('HA TO trước khi khôi phục ' + stamp() + '.json'); })          // giữ lại dữ liệu hiện tại trước đã
      .then(function () {
        var counters = wb.sheets.COUNTERS ? wb.sheets.COUNTERS.exportRows() : null;
        wb.load({ sheets: sn.sheets, props: sn.props || {} }); env.resetCache();
        if (counters && wb.sheets.COUNTERS) wb.sheets.COUNTERS.g = mergeRows('COUNTERS', null, wb.sheets.COUNTERS.exportRows(), counters);   // giữ số thứ tự lớn nhất để không cấp trùng số chứng từ
        Object.keys(wb.sheets).forEach(function (n) { meta.dirty[n] = 1; }); meta.dirty._props = 1;
        meta.tombCleared = Date.now(); meta.dirty[TOMB] = 1;         // khôi phục: các dòng trong bản sao lưu được sống lại
        logEv('restore', 'Khôi phục từ ' + name);
        return persistLocal(Object.keys(wb.sheets).concat(['_props']));
      }).then(function () { return syncNow(); });
  }
  function maybeBackup() {
    if (Date.now() - (meta.lastBackup || 0) < 24 * 3600e3 || !Object.keys(wb.sheets).length) return Promise.resolve();
    queueBackup('HA TO sao lưu ' + stamp() + '.json'); return Promise.resolve();
  }

  /* ---------- Tệp đính kèm: Code.gs "tạo file" giả → tải lên Drive thật rồi thay đường dẫn ---------- */
  window.__hatoTrash = function (id) { if (/^pending-/.test(id)) return; Drive.trash(id); };
  function flushUploads(res) {
    var jobs = env.pending.splice(0); if (!jobs.length) return Promise.resolve(res);
    return Drive.init().then(function () {
      return Promise.all(jobs.map(function (jb) { return (jb.blob.bigKey && window.__hatoBig && window.__hatoBig[jb.blob.bigKey] ? Drive.uploadBig(jb.path, window.__hatoBig[jb.blob.bigKey]) : Drive.upload(jb.path, jb.blob)).then(function (r) { return [jb.token, r.url]; }); }));
    }).then(function (pairs) {
      var map = {}; pairs.forEach(function (p) { map[p[0]] = p[1]; });
      var cols = TABLES.FILES, ui = cols.indexOf('url'), sh = wb.sheets.FILES;
      if (sh) sh.g.forEach(function (row) { if (row && map[row[ui]]) row[ui] = map[row[ui]]; });
      wb.touch('FILES'); if (res && res.data && map[res.data.url]) res.data.url = map[res.data.url];
      return res;
    }, function (e) {
      if (res && res.ok && res.data && res.data.id) { try { RT = {}; ACTIONS.remove({ email: env.email, role: 'ADMIN' }, { table: 'files', id: res.data.id }); } catch (x) { } }
      throw new Error('Không tải được file lên Drive: ' + e.message);
    });
  }

  /* ---------- Cầu nối google.script.run ---------- */
  var readyResolve, readyP = new Promise(function (r) { readyResolve = r; }), isReady = false;
  function Runner(ok, fail) { this.ok = ok; this.fail = fail; }
  Runner.prototype.withSuccessHandler = function (f) { return new Runner(f, this.fail); };
  Runner.prototype.withFailureHandler = function (f) { return new Runner(this.ok, f); };
  Runner.prototype.api = function (action, payload) {
    var self = this;
    readyP.then(function () {
      var res = clone(api(action, clone(payload) || {})); afterApi();
      return flushUploads(res).then(function (r) { afterApi(); return r; });
    }).then(function (r) { if (self.ok) self.ok(clone(r)); }, function (e) { if (self.fail) self.fail(e); });
  };
  function attachScript() { window.google = window.google || {}; if (!window.google.script) window.google.script = { run: new Runner(null, null) }; }
  attachScript(); setInterval(attachScript, 500);

  /* ---------- Màn hình khởi động / đăng nhập ---------- */
  var gate = null;
  function showGate(content) {
    if (!gate) { gate = el('div', { id: 'hato-gate', style: 'position:fixed;inset:0;background:#0f1b3d;z-index:10001;display:flex;align-items:center;justify-content:center;font:15px system-ui,sans-serif;color:#111' }); document.body.appendChild(gate); }
    gate.innerHTML = ''; gate.appendChild(el('div', { style: 'background:#fff;border-radius:14px;padding:26px;max-width:420px;width:calc(100% - 32px);text-align:center' }, content));
  }
  function hideGate() { if (gate) { gate.remove(); gate = null; } }
  var BTN = 'padding:11px 18px;border-radius:9px;border:0;background:#e11d48;color:#fff;font-size:15px;cursor:pointer;width:100%;margin-top:12px';
  function askClientId() {
    var inp = el('input', { placeholder: 'xxxxxxxx.apps.googleusercontent.com', style: 'width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;margin-top:10px;box-sizing:border-box' });
    showGate([el('h2', { style: 'margin:0 0 6px' }, 'HA TO'), el('p', { style: 'color:#6b7280;margin:0' }, 'Dán Client ID Google của bạn (làm một lần, xem HUONG_DAN.md).'), inp,
      el('button', { style: BTN, onclick: function () { var v = inp.value.trim(); if (!/\.apps\.googleusercontent\.com$/.test(v)) { inp.style.borderColor = '#dc2626'; return; } localStorage.setItem('hato_client_id', v); CLIENT_ID = v; boot0(); } }, 'Lưu và tiếp tục')]);
  }
  function askLogin(msg) {
    showGate([el('h2', { style: 'margin:0 0 6px' }, 'HA TO'), el('p', { style: 'color:#6b7280;margin:0' }, 'Đăng nhập Google để mở dữ liệu trên Drive của bạn.'), msg ? el('p', { style: 'color:#dc2626;font-size:13px' }, msg) : '',
      el('button', { style: BTN, onclick: function () { showGate([el('p', null, 'Đang đăng nhập…')]); firstLoad(true); } }, 'Đăng nhập Google')]);
  }
  function firstLoad(interactive) {
    signIn(interactive).then(function () { showGate([el('p', null, 'Đang tải dữ liệu từ Drive…')]); return Drive.init(); }).then(function () { return Drive.list(); }).then(function (remote) {
      return Promise.all(remote.map(function (x) { var n = x.name.replace(/\.json$/, ''); return readChecked(n, x.id).catch(function (e) { throw new Error('Tệp ' + x.name + ' trên Drive ' + e.message + '. Hãy khôi phục từ thư mục "HA TO/Sao lưu".'); }).then(function (p) { applyPayload(n, p); meta.versions[n] = { id: x.id, version: x.version, sha: String(x.sha256Checksum || "").toLowerCase() }; return saveBase(n, p).then(function () { return n; }); }); }));
    }).then(function (names) { return persistLocal(names); }).then(function () { PERF.firstLoad = Math.round(performance.now() - T0); start(); }).catch(function (e) { askLogin('Không đăng nhập được: ' + e.message); });
  }
  function start() {
    var from = wb.props && wb.props.SCHEMA, to = (typeof APP_VERSION !== 'undefined') ? APP_VERSION : '';
    if (checkSchema(wb.props)) return;                 // bản 41: dữ liệu đã lên bản mới hơn → không mở bằng bản cũ
    if (from && to && from !== to) {                 // bản mới sẽ thêm cột / đổi cấu trúc: chụp dữ liệu cũ trước (lưu cả trong máy lẫn trên Drive)
      var snap = clone(wb.snapshot()); IDB.set('preupgrade', { from: from, to: to, t: Date.now(), snap: snap }).catch(function () { });
      logEv('backup', 'Chụp dữ liệu trước nâng cấp ' + from + ' → ' + to);
      signIn(false).then(function () { return Drive.init(); }).then(function () { return Drive.backup('HA TO trước nâng cấp ' + from + ' sang ' + to + ' ' + stamp() + '.json', snap); }).catch(function () { });
    }
    isReady = true; hideGate(); readyResolve(); drawChip(); syncNow();
    if (!LOCAL) loadGsi().catch(function (e) { logEv('error', e.message); });     // bản 59: tải sẵn để gia hạn đăng nhập ngay trong lần bấm
    PERF.ready = Math.round(performance.now() - T0);
    hatoSpeed('moapp', PERF.ready, PERF.firstLoad ? 'Mở app lần đầu (tải từ Drive)' : 'Mở app (dữ liệu có sẵn trong máy)');
  }
  function perfInfo() {               // dung lượng từng bảng + thời gian mở app / đồng bộ
    var sizes = Object.keys(wb.sheets).map(function (n) { var len = 0; try { len = JSON.stringify(wb.sheets[n].exportRows()).length; } catch (e) { } return { name: n, bytes: len, rows: Math.max(0, wb.sheets[n].exportRows().length - 1) }; }).sort(function (a, b) { return b.bytes - a.bytes; });
    return { ready: PERF.ready, firstLoad: PERF.firstLoad || 0, syncs: PERF.syncs.slice(), sizes: sizes, total: sizes.reduce(function (s, x) { return s + x.bytes; }, 0) };
  }
  /* ---------- Chỉ một tab được làm việc (tab khác dùng chung bộ nhớ trình duyệt → gộp sai, dữ liệu cũ sống lại) ---------- */
  var TABN = 'hato_tab_' + DBN, tabCh = null, tabRelease = null, passive = false;
  function tabBusy(msg) {
    showGate([el('h2', { style: 'margin:0 0 6px' }, 'HA TO'), el('p', { style: 'color:#374151;margin:0' }, msg || 'App đang mở ở một tab khác của trình duyệt này. Để không ghi đè dữ liệu, mỗi lúc chỉ một tab được làm việc.'),
      el('button', { id: 'hato-take', style: BTN, onclick: takeOver }, 'Dùng tab này')]);
  }
  function takeOver() {
    showGate([el('p', null, 'Đang chuyển sang tab này…')]);
    try { tabCh && tabCh.postMessage('take'); } catch (e) { }
    var ac = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ac) ac.abort(); tabBusy('Tab kia chưa trả quyền (có thể đang chạy bản cũ). Hãy đóng tab đó rồi bấm lại.'); }, 6000);
    navigator.locks.request(TABN, ac ? { signal: ac.signal } : {}, function () { clearTimeout(to); window.__redirecting = true; try { sessionStorage.setItem('hato_take', '1'); } catch (e) { } location.reload(); return new Promise(function () { }); }).catch(function () { });
  }
  var giving = false;
  function giveUp() {               // tab khác xin làm việc: lưu + gửi nốt dữ liệu rồi nhường
    if (giving || passive) return; giving = true; clearTimeout(pushTimer);
    showGate([el('p', null, 'Đang chuyển sang tab khác…')]);
    var done = function () { passive = true; isReady = false; window.__redirecting = true; tabBusy('Đã chuyển sang làm việc ở tab khác. Tab này tạm khóa để không ghi đè dữ liệu.'); if (tabRelease) { tabRelease(); tabRelease = null; } };
    var names = Object.keys(meta.dirty).filter(function (n) { return n === '_props' || wb.sheets[n]; });
    persistLocal(names).catch(function () { }).then(function () {
      return isReady && Object.keys(meta.dirty).length ? Promise.race([pushing.then(doSync, doSync), sleep(4000)]).catch(function () { }) : null;
    }).then(done, done);
  }
  function tabLock(go) {
    if (!navigator.locks || !window.BroadcastChannel) return go();
    try { tabCh = new BroadcastChannel(TABN); tabCh.onmessage = function (e) { if (e.data === 'take' && tabRelease) giveUp(); }; } catch (e) { }
    var tries = 0, again = false; try { again = sessionStorage.getItem('hato_take') === '1'; sessionStorage.removeItem('hato_take'); } catch (e) { }
    (function attempt() {
      navigator.locks.request(TABN, { ifAvailable: true }, function (lock) {
        if (!lock) { if (++tries < (again ? 20 : 4)) setTimeout(attempt, 250); else tabBusy(); return; }
        go(); return new Promise(function (r) { tabRelease = r; });
      });
    })();
  }
  function boot() { tabLock(boot0); }
  function boot0() {
    if (!LOCAL && !CLIENT_ID) return askClientId();
    loadLocal().then(function (has) {
      if (has) { start(); return; }
      if (LOCAL || token.v) return firstLoad(false);
      askLogin(authErr);
    });
  }
  window.addEventListener('beforeunload', function (e) { if (!window.__redirecting && Object.keys(meta.dirty).length && !state.needLogin) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('online', function () { syncNow(); });
  window.addEventListener('offline', function () { drawChip(); });
  /* Đăng xuất: xóa token và toàn bộ dữ liệu trong máy (dữ liệu vẫn nằm trên Drive). Không cho đăng xuất khi còn dữ liệu chưa gửi lên Drive. */
  function signOut() {
    var nd = Object.keys(meta.dirty).length;
    if (nd && !LOCAL) return Promise.reject(new Error('Còn ' + nd + ' bảng chưa gửi lên Drive. Hãy đồng bộ xong rồi mới đăng xuất.'));
    var t = token.v; token = { v: '', exp: 0 };
    ['hato_token', 'hato_email'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { } });
    if (t && !LOCAL) fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(t), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }).catch(function () { });
    window.__redirecting = true;
    return new Promise(function (res) { var r = indexedDB.deleteDatabase(DBN); r.onsuccess = r.onerror = r.onblocked = function () { res(); }; }).then(function () { location.replace(location.pathname + location.search); });
  }
  setInterval(function () { if (isReady && document.visibilityState === 'visible' && !LOCAL) syncNow(); }, POLL_MS);     // tự lấy thay đổi từ thiết bị khác (bản 39: 10 giây)
  window.addEventListener('focus', function () { if (isReady && !LOCAL) syncNow(); });
  function flushHidden() { if (!isReady) return; clearTimeout(pushTimer); if (Object.keys(meta.dirty || {}).length) syncNow(); }
  document.addEventListener('visibilitychange', function () { if (!isReady) return; if (document.visibilityState === 'visible') syncNow(); else flushHidden(); });
  window.addEventListener('pagehide', flushHidden);
  if (LOCAL) window.__hatoDrive = Drive;      // chỉ chế độ thử: để kiểm tra gộp dữ liệu giữa hai "thiết bị"
  /* Xử lý bảng có tệp lỗi trên Drive: dùng bản trên Drive (kể cả rỗng) hoặc ghi bản máy này đè lên */
  function useRemote(n) { acceptEmpty[n] = 1; delete meta.versions[n]; delete meta.dirty[n]; logEv('restore', 'Chọn dùng bản trên Drive cho ' + n); return syncNow(); }
  function useLocal(n) {
    return Drive.init().then(function () { return Drive.list(); }).then(function (rm) {
      rm.forEach(function (x) { if (x.name === FILE(n)) meta.versions[n] = { id: x.id, version: x.version }; });
      meta.dirty[n] = 1; logEv('restore', 'Chọn ghi bản máy này lên Drive cho ' + n);
      return IDB.del('base:' + n).then(function () { return syncNow(); });      // bản 212: bỏ bản nền, không thì máy này chưa sửa gì sẽ bị coi là "đã đồng bộ" và tệp lỗi trên Drive còn nguyên
    });
  }
  /* File gốc của khách (nhập Excel): lưu lên Drive + giữ một bản trong máy để dùng khi mất mạng / xuất ngược nhanh */
  function putFile(key, file, segs) {
    return file.arrayBuffer().then(function (ab) {
      return IDB.set('file:' + key, { name: file.name, type: file.type, bin: ab }).then(function () {
        return signIn(false).then(function () { return Drive.init(); }).then(function () { return Drive.putBlob([ROOT_NAME].concat(segs || []), file.name, new Blob([ab], { type: file.type || 'application/octet-stream' })); })
          .then(function (r) { logEv('push', 'Tải file lên Drive: ' + file.name); return r; }, function (e) { logEv('error', 'Chưa tải được file ' + file.name + ' lên Drive: ' + e.message + ' (vẫn giữ trong máy)'); return { id: '', url: '', err: e.message }; });
      });
    });
  }
  function getFile(key, driveId) {
    return IDB.get('file:' + key).then(function (x) {
      if (x && x.bin) return x.bin;
      if (!driveId) throw new Error('Không tìm thấy file gốc trong máy và chưa có bản trên Drive.');
      return signIn(false).then(function () { return Drive.download(driveId); }).then(function (ab) { IDB.set('file:' + key, { bin: ab }).catch(function () { }); return ab; });
    });
  }
  window.HatoStore = { quoteConf: QC, auth: { left: tokenLeft, set: function (t) { token = t; }, renew: renewOnGesture, silent: silentToken, get: function () { return { token: token, renewing: !!renewing, failAt: renewFailAt }; } }, perf: perfInfo, putFile: putFile, getFile: getFile, useRemote: useRemote, useLocal: useLocal, queueBackup: queueBackup, backupNow: backupNow, listBackups: listBackups, restoreBackup: restoreBackup, signOut: signOut, syncNow: syncNow, meta: function () { return meta; }, state: state, env: env, ready: readyP, signIn: signIn, isLocal: LOCAL,
    importWorkbook: function (snap) { wb.load(snap); env.resetCache(); Object.keys(wb.sheets).forEach(function (n) { meta.dirty[n] = 1; }); meta.dirty._props = 1; return persistLocal(Object.keys(wb.sheets).concat(['_props'])).then(function () { return syncNow(); }); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  if ('serviceWorker' in navigator && !LOCAL) {
    var hadCtl = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(function (reg) { setInterval(function () { reg.update().catch(function () { }); }, 30 * 60e3); }).catch(function () { });
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (hadCtl) showUpdate(); hadCtl = true; });
  }
  function showUpdate() {                           // bản mới đã tải xong ngầm: mời tải lại (không tự tải lại để khỏi mất dữ liệu đang nhập)
    if (document.getElementById('hato-upd')) return;
    var b = el('div', { id: 'hato-upd', style: 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:10002;background:#0f1b3d;color:#fff;border-radius:10px;padding:9px 14px;font:14px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.25);display:flex;gap:10px;align-items:center' }, [
      el('span', null, '✨ Đã có bản HA TO mới'),
      el('button', { style: 'border:0;background:#e11d48;color:#fff;border-radius:6px;padding:5px 12px;cursor:pointer', onclick: function () { if (window.ACTIVE_DRAFTS) ACTIVE_DRAFTS.forEach(function (c) { try { c.flush(); } catch (e) { } }); location.reload(); } }, 'Tải lại'),
      el('button', { style: 'border:0;background:transparent;color:#cbd5e1;cursor:pointer', onclick: function () { b.remove(); } }, 'Để sau')]);
    document.body.appendChild(b);
  }
  window.__hatoShowUpdate = showUpdate;
})();
